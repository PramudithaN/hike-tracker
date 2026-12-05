// lib/hooks/useLocationTracking.ts — Unified foreground watch + battery-optimized background GPS
import { useRef } from 'react';
import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import {
  flushWaypointQueue,
  getPersistedActiveHikeId,
  queueAndMaybeFlushWaypoints,
  setPersistedActiveHikeId,
} from '@/lib/utils/offlineWaypoints';

const BACKGROUND_TASK = 'BACKGROUND_LOCATION_TASK';

interface BackgroundLocationTaskData {
  locations?: Location.LocationObject[];
}

// Register the background task once at module load (native only).
if (Platform.OS !== 'web') {
  TaskManager.defineTask<BackgroundLocationTaskData>(BACKGROUND_TASK, async ({ data, error }) => {
    if (error) {
      console.error('[BG Location]', error.message);
      return;
    }
    const locations = data?.locations ?? [];
    if (locations.length === 0) return;

    const hikeId = await getPersistedActiveHikeId();
    if (!hikeId) return;

    // Drop very noisy fixes (> 35m accuracy) before buffering
    const valid = locations.filter(
      (l) => l.coords.accuracy == null || l.coords.accuracy <= 35,
    );
    if (valid.length === 0) return;

    await queueAndMaybeFlushWaypoints(
      hikeId,
      valid.map((l) => ({
        latitude: l.coords.latitude,
        longitude: l.coords.longitude,
        altitude: l.coords.altitude ?? undefined,
        type: 'track',
        recorded_at: new Date(l.timestamp).toISOString(),
      })),
      { batchSize: 10, maxAgeMs: 60_000 },
    );
  });
}

async function requestPermissions(): Promise<{ bgGranted: boolean }> {
  const { status: fg } = await Location.requestForegroundPermissionsAsync();
  if (fg !== 'granted') throw new Error('Location permission denied.');

  if (Platform.OS === 'web') {
    return { bgGranted: false };
  }

  // Background permission is optional — hike still works without it (no background tracking)
  const bgRes = await Location.requestBackgroundPermissionsAsync().catch(() => ({
    status: 'denied',
  }));
  return { bgGranted: bgRes.status === 'granted' };
}

async function getCurrentPosition(): Promise<Location.LocationObject> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Location timed out. Make sure GPS is enabled.')), 15_000),
  );
  try {
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      timeout,
    ]);
  } catch {
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Location timed out. Make sure GPS is enabled.')), 10_000),
      ),
    ]);
  }
}

async function checkServicesEnabled(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return typeof navigator !== 'undefined' && 'geolocation' in navigator;
  }
  return Location.hasServicesEnabledAsync().catch(() => true);
}

async function promptEnableGps(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Location.enableNetworkProviderAsync();
      return;
    } catch {
      await Linking.openSettings().catch(() => {});
      return;
    }
  }
  if (Platform.OS === 'ios') {
    await Linking.openSettings().catch(() => {});
  }
}

export function useLocationTracking() {
  const trackingRef = useRef(false);

  async function startBackgroundUpdates() {
    if (Platform.OS === 'web') return false;
    const { status: bg } = await Location.getBackgroundPermissionsAsync();
    if (bg !== 'granted') return false;

    const isRegistered = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_TASK).catch(
      () => false,
    );
    if (!isRegistered) {
      await Location.startLocationUpdatesAsync(BACKGROUND_TASK, {
        accuracy: Location.Accuracy.High,
        activityType: Location.ActivityType.Fitness,
        timeInterval: 15_000,
        distanceInterval: 15,
        deferredUpdatesInterval: 60_000,
        deferredUpdatesDistance: 50,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'TrailMark',
          notificationBody: 'Recording your hike route (battery-optimized)',
        },
        pausesUpdatesAutomatically: false,
      });
    }
    return true;
  }

  async function stopBackgroundUpdates() {
    if (Platform.OS === 'web') return;
    const isRegistered = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_TASK).catch(
      () => false,
    );
    if (isRegistered) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_TASK);
    }
  }

  async function startTracking(hikeId: string): Promise<{ bgActive: boolean }> {
    if (trackingRef.current) return { bgActive: Platform.OS !== 'web' };
    await setPersistedActiveHikeId(hikeId);
    const bgActive = await startBackgroundUpdates();
    trackingRef.current = true;
    return { bgActive };
  }

  async function pauseTracking() {
    await stopBackgroundUpdates();
    await flushWaypointQueue().catch(() => {});
    trackingRef.current = false;
  }

  async function resumeTracking(hikeId: string) {
    await setPersistedActiveHikeId(hikeId);
    await startBackgroundUpdates();
    trackingRef.current = true;
  }

  async function stopTracking() {
    await stopBackgroundUpdates();
    await flushWaypointQueue().catch(() => {});
    await setPersistedActiveHikeId(null);
    trackingRef.current = false;
  }

  async function watchForegroundPosition(
    onLocation: (loc: Location.LocationObject) => void,
  ): Promise<Location.LocationSubscription> {
    return Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 8,
      },
      onLocation,
    );
  }

  return {
    checkServicesEnabled,
    promptEnableGps,
    requestPermissions,
    getCurrentPosition,
    startTracking,
    pauseTracking,
    resumeTracking,
    stopTracking,
    watchForegroundPosition,
  };
}
