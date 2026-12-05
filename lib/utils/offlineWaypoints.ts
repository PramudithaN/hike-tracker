// lib/utils/offlineWaypoints.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { insertWaypoints } from '@/lib/supabase/queries';

export const OFFLINE_WAYPOINTS_STORAGE_KEY = '@trailmark/offline-waypoints';
export const ACTIVE_HIKE_ID_STORAGE_KEY = '@trailmark/active-hike-id';
const LAST_FLUSH_TIME_KEY = '@trailmark/last-waypoint-flush';

export interface WaypointInput {
  latitude: number;
  longitude: number;
  altitude?: number;
  type?: 'track' | 'start' | 'summit' | 'end';
  recorded_at?: string;
}

export interface QueuedWaypointBatch {
  hikeId: string;
  points: WaypointInput[];
}

export async function setPersistedActiveHikeId(hikeId: string | null): Promise<void> {
  if (hikeId) {
    await AsyncStorage.setItem(ACTIVE_HIKE_ID_STORAGE_KEY, hikeId);
  } else {
    await AsyncStorage.removeItem(ACTIVE_HIKE_ID_STORAGE_KEY);
  }
}

export async function getPersistedActiveHikeId(): Promise<string | null> {
  return AsyncStorage.getItem(ACTIVE_HIKE_ID_STORAGE_KEY);
}

export async function getQueuedWaypoints(): Promise<QueuedWaypointBatch[]> {
  const raw = await AsyncStorage.getItem(OFFLINE_WAYPOINTS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QueuedWaypointBatch =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as QueuedWaypointBatch).hikeId === 'string' &&
        Array.isArray((item as QueuedWaypointBatch).points),
    );
  } catch {
    return [];
  }
}

async function saveQueuedWaypoints(batches: QueuedWaypointBatch[]): Promise<void> {
  if (batches.length === 0) {
    await AsyncStorage.removeItem(OFFLINE_WAYPOINTS_STORAGE_KEY);
    return;
  }
  await AsyncStorage.setItem(OFFLINE_WAYPOINTS_STORAGE_KEY, JSON.stringify(batches));
}

export async function enqueueWaypoints(hikeId: string, points: WaypointInput[]): Promise<void> {
  if (points.length === 0) return;
  const existing = await getQueuedWaypoints();
  const stamped = points.map((p) => ({
    ...p,
    recorded_at: p.recorded_at ?? new Date().toISOString(),
  }));

  const last = existing[existing.length - 1];
  if (last && last.hikeId === hikeId) {
    last.points.push(...stamped);
  } else {
    existing.push({ hikeId, points: stamped });
  }

  await saveQueuedWaypoints(existing);
}

/**
 * Attempts to upload any queued offline waypoint batches to Supabase.
 * Failed batches remain queued in order for the next retry.
 */
export async function flushWaypointQueue(): Promise<{ flushed: number; remaining: number }> {
  const queue = await getQueuedWaypoints();
  if (queue.length === 0) return { flushed: 0, remaining: 0 };

  const remainingBatches: QueuedWaypointBatch[] = [];
  let flushed = 0;

  for (let i = 0; i < queue.length; i++) {
    const batch = queue[i];
    try {
      await insertWaypoints(batch.hikeId, batch.points);
      flushed += batch.points.length;
    } catch {
      // Preserve this and any subsequent batches in order on failure
      remainingBatches.push(...queue.slice(i));
      break;
    }
  }

  await saveQueuedWaypoints(remainingBatches);
  const remaining = remainingBatches.reduce((sum, b) => sum + b.points.length, 0);
  return { flushed, remaining };
}

/**
 * Flushes any previously queued waypoints and submits the new points.
 * If submission fails (e.g. offline), queues the new points for later retry.
 */
export async function submitWaypointsWithRetry(
  hikeId: string,
  points: WaypointInput[],
): Promise<boolean> {
  if (points.length === 0) return true;

  const stamped = points.map((p) => ({
    ...p,
    recorded_at: p.recorded_at ?? new Date().toISOString(),
  }));

  await flushWaypointQueue();

  try {
    await insertWaypoints(hikeId, stamped);
    return true;
  } catch {
    await enqueueWaypoints(hikeId, stamped);
    return false;
  }
}

export async function getQueuedPointsForHike(hikeId: string): Promise<WaypointInput[]> {
  const queue = await getQueuedWaypoints();
  return queue.filter((b) => b.hikeId === hikeId).flatMap((b) => b.points);
}

export async function getQueuedCountForHike(hikeId: string): Promise<number> {
  const pts = await getQueuedPointsForHike(hikeId);
  return pts.length;
}

/**
 * Battery-friendly batched sync: buffers waypoints locally in AsyncStorage and only
 * wakes the network radio to flush when batchSize (default 10) or maxAgeMs (60s) is reached.
 */
export async function queueAndMaybeFlushWaypoints(
  hikeId: string,
  points: WaypointInput[],
  options: { batchSize?: number; maxAgeMs?: number } = {},
): Promise<{ queued: number; flushed: number }> {
  if (points.length === 0) {
    return { queued: await getQueuedCountForHike(hikeId), flushed: 0 };
  }

  const batchSize = options.batchSize ?? 10;
  const maxAgeMs = options.maxAgeMs ?? 60_000;

  await enqueueWaypoints(hikeId, points);
  const queuedCount = await getQueuedCountForHike(hikeId);

  const rawLastFlush = await AsyncStorage.getItem(LAST_FLUSH_TIME_KEY);
  const lastFlush = rawLastFlush ? Number(rawLastFlush) : 0;
  const ageMs = Date.now() - lastFlush;

  if (queuedCount >= batchSize || ageMs >= maxAgeMs) {
    const res = await flushWaypointQueue();
    if (res.flushed > 0) {
      await AsyncStorage.setItem(LAST_FLUSH_TIME_KEY, String(Date.now()));
    }
    return { queued: res.remaining, flushed: res.flushed };
  }

  return { queued: queuedCount, flushed: 0 };
}
