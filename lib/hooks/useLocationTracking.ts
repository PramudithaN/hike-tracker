// lib/hooks/useLocationTracking.ts
import { useRef } from 'react';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import {
  flushWaypointQueue,
  getPersistedActiveHikeId,
  setPersistedActiveHikeId,
  submitWaypointsWithRetry,
} from '@/lib/utils/offlineWaypoints';

const BACKGROUND_TASK = 'BACKGROUND_LOCATION_TASK';

interface BackgroundLocationTaskData {
  locations?: Location.LocationObject[];
}

// Register the background task once at module load.
// It fires whenever the OS delivers a new location update.
TaskManager.defineTask<BackgroundLocationTaskData>(BACKGROUND_TASK, async ({ data, error }) => {
  if (error) {
    console.error('[BG Location]', error.message);
    return;
  }
  const locations = data?.locations ?? [];
  if (locations.length === 0) return;

  // Retrieve the active hike id persisted in AsyncStorage
  const hikeId = await getPersistedActiveHikeId();
  if (!hikeId) return;

  await submitWaypointsWithRetry(
    hikeId,
    locations.map((l) => ({
      latitude: l.coords.latitude,
      longitude: l.coords.longitude,
      altitude: l.coords.altitude ?? undefined,
      type: 'track',
      recorded_at: new Date(l.timestamp).toISOString(),
    })),
  );
});

async function requestPermissions() {
  const { status: fg } = await Location.requestForegroundPermissionsAsync();
  if (fg !== 'granted') throw new Error('Foreground location permission denied.');

  // Background permission is optional — hike still works without it (no background tracking)
  await Location.requestBackgroundPermissionsAsync().catch(() => {});
}

async function getCurrentPosition(): Promise<Location.LocationObject> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Location timed out. Make sure GPS is enabled.')), 15_000),
  );
  try {
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation }),
      timeout,
    ]);
  } catch {
    // Fall back to balanced accuracy which resolves faster
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Location timed out. Make sure GPS is enabled.')), 10_000),
      ),
    ]);
  }
}

export function useLocationTracking() {
  const trackingRef = useRef(false);

  async function startTracking(hikeId: string) {
    if (trackingRef.current) return;
    await setPersistedActiveHikeId(hikeId);

    const { status: bg } = await Location.getBackgroundPermissionsAsync();
    if (bg !== 'granted') {
      // No background permission — skip background task, foreground updates handle it
      trackingRef.current = true;
      return;
    }

    const isRegistered = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_TASK).catch(() => false);
    if (!isRegistered) {
      await Location.startLocationUpdatesAsync(BACKGROUND_TASK, {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 15_000,       // every 15 s
        distanceInterval: 10,       // or every 10 m
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'TrailMark',
          notificationBody: 'Recording your hike route…',
        },
        pausesUpdatesAutomatically: false,
      });
    }
    trackingRef.current = true;
  }

  async function stopTracking() {
    if (!trackingRef.current) return;
    const isRegistered = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_TASK).catch(() => false);
    if (isRegistered) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_TASK);
    }
    await flushWaypointQueue().catch(() => {});
    await setPersistedActiveHikeId(null);
    trackingRef.current = false;
  }

  return { requestPermissions, getCurrentPosition, startTracking, stopTracking };
}
