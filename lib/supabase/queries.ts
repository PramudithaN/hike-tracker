// lib/supabase/queries.ts
import { supabase } from './client';
import {
  addDemoAchievement,
  addDemoWaypoints,
  createDemoHike,
  DEMO_LEADERBOARD,
  endDemoHike,
  getDemoAchievements,
  getDemoHikeById,
  getDemoHikes,
  getDemoProfile,
  getDemoWaypoints,
  isDemoModeEnabled,
  markDemoSummit,
  updateDemoUsername,
} from './mockData';
import { calculateRouteMetrics } from '@/lib/utils/geo';
import type { Hike, UserProfile, Achievement, LeaderboardEntry, Waypoint } from '@/types';

// ── Hike mutations ───────────────────────────────────────────────────────────

export async function createHike(
  userId: string,
  coords: { latitude: number; longitude: number },
): Promise<Hike> {
  if (isDemoModeEnabled()) return createDemoHike(coords);
  const { data, error } = await supabase
    .from('hikes')
    .insert({
      user_id: userId,
      status: 'active',
      start_time: new Date().toISOString(),
      start_latitude: coords.latitude,
      start_longitude: coords.longitude,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Hike;
}

export async function markSummit(
  hikeId: string,
  coords: { latitude: number; longitude: number },
): Promise<Hike> {
  if (isDemoModeEnabled()) return markDemoSummit(hikeId, coords);
  const { data, error } = await supabase
    .from('hikes')
    .update({
      status: 'summited',
      summit_time: new Date().toISOString(),
      summit_latitude: coords.latitude,
      summit_longitude: coords.longitude,
    })
    .eq('id', hikeId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Hike;
}

export async function endHike(
  hikeId: string,
  coords: { latitude: number; longitude: number },
  metrics?: { distanceKm: number; elevationGainM: number },
): Promise<Hike> {
  if (isDemoModeEnabled()) {
    const resolved = metrics ?? calculateRouteMetrics(getDemoWaypoints(hikeId));
    return endDemoHike(hikeId, coords, resolved);
  }
  // Pull start time to compute elapsed
  const { data: existing, error: fetchErr } = await supabase
    .from('hikes')
    .select('start_time, summit_time')
    .eq('id', hikeId)
    .single();

  if (fetchErr) throw new Error(fetchErr.message);

  let resolvedMetrics = metrics;
  if (!resolvedMetrics) {
    const waypoints = await fetchHikeWaypoints(hikeId);
    resolvedMetrics = calculateRouteMetrics(waypoints);
  }

  const now = new Date();
  const startTime = new Date(existing.start_time);
  const elapsedSeconds = Math.round((now.getTime() - startTime.getTime()) / 1000);
  const summitElapsedSeconds = existing.summit_time
    ? Math.round((new Date(existing.summit_time).getTime() - startTime.getTime()) / 1000)
    : null;

  const { data, error } = await supabase
    .from('hikes')
    .update({
      status: 'completed',
      end_time: now.toISOString(),
      end_latitude: coords.latitude,
      end_longitude: coords.longitude,
      elapsed_seconds: elapsedSeconds,
      summit_elapsed_seconds: summitElapsedSeconds,
      distance_km: resolvedMetrics.distanceKm,
      elevation_gain_m: resolvedMetrics.elevationGainM,
    })
    .eq('id', hikeId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Hike;
}

// ── Queries ──────────────────────────────────────────────────────────────────

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (isDemoModeEnabled()) return getDemoProfile();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) return null;
  return data as UserProfile;
}

export async function updateUsername(userId: string, username: string): Promise<UserProfile> {
  const trimmed = username.trim();
  if (!trimmed) throw new Error('Username cannot be empty.');
  if (isDemoModeEnabled()) return updateDemoUsername(trimmed);

  const { data, error } = await supabase
    .from('users')
    .update({ username: trimmed })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as UserProfile;
}

export async function fetchHikeById(hikeId: string): Promise<Hike | null> {
  if (isDemoModeEnabled()) return getDemoHikeById(hikeId);
  const { data, error } = await supabase
    .from('hikes')
    .select('*')
    .eq('id', hikeId)
    .single();

  if (error) return null;
  return data as Hike;
}

export async function fetchHikeWaypoints(hikeId: string): Promise<Waypoint[]> {
  if (isDemoModeEnabled()) return getDemoWaypoints(hikeId);
  const { data, error } = await supabase
    .from('waypoints')
    .select('*')
    .eq('hike_id', hikeId)
    .order('recorded_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Waypoint[];
}

export async function fetchRecentHikes(userId: string): Promise<Hike[]> {
  if (isDemoModeEnabled()) return getDemoHikes();
  const { data, error } = await supabase
    .from('hikes')
    .select('*')
    .eq('user_id', userId)
    .order('start_time', { ascending: false })
    .limit(20);

  if (error) throw new Error(error.message);
  return (data ?? []) as Hike[];
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  if (isDemoModeEnabled()) return DEMO_LEADERBOARD;
  const { data, error } = await supabase
    .from('users')
    .select('id, username, total_hikes')
    .order('total_hikes', { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);

  const entries: LeaderboardEntry[] = await Promise.all(
    (data ?? []).map(async (u) => {
      const { data: bestHike } = await supabase
        .from('hikes')
        .select('elapsed_seconds')
        .eq('user_id', u.id)
        .eq('status', 'completed')
        .order('elapsed_seconds', { ascending: true })
        .limit(1)
        .maybeSingle();

      return {
        username: u.username,
        total_hikes: u.total_hikes ?? 0,
        best_elapsed_seconds: bestHike?.elapsed_seconds ?? 0,
      };
    }),
  );

  return entries;
}

export async function fetchUserAchievements(userId: string): Promise<Achievement[]> {
  if (isDemoModeEnabled()) return getDemoAchievements();
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
  return (data ?? []) as Achievement[];
}

export async function insertAchievement(userId: string, key: string): Promise<void> {
  if (isDemoModeEnabled()) {
    addDemoAchievement(key);
    return;
  }
  await supabase
    .from('achievements')
    .insert({ user_id: userId, key })
    .throwOnError();
}

export async function insertWaypoints(
  hikeId: string,
  points: { latitude: number; longitude: number; altitude?: number; type?: string; recorded_at?: string }[],
): Promise<void> {
  if (isDemoModeEnabled()) {
    addDemoWaypoints(hikeId, points);
    return;
  }
  const rows = points.map((p) => ({
    hike_id: hikeId,
    latitude: p.latitude,
    longitude: p.longitude,
    altitude: p.altitude ?? null,
    type: p.type ?? 'track',
    recorded_at: p.recorded_at ?? new Date().toISOString(),
  }));

  await supabase.from('waypoints').insert(rows).throwOnError();
}
