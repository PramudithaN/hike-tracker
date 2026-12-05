// lib/supabase/mockData.ts
import type { User } from '@supabase/supabase-js';
import type { Achievement, Hike, LeaderboardEntry, UserProfile, Waypoint } from '@/types';

export const DEMO_USER_ID = 'demo-user-0001';

let demoModeEnabled = false;

export function setDemoModeEnabled(enabled: boolean): void {
  demoModeEnabled = enabled;
}

export function isDemoModeEnabled(): boolean {
  return demoModeEnabled;
}

export const DEMO_USER: User = {
  id: DEMO_USER_ID,
  app_metadata: { provider: 'demo' },
  user_metadata: { username: 'pramuditha' },
  aud: 'authenticated',
  created_at: '2026-01-15T06:00:00.000Z',
  email: 'pramuditha@trailmark.demo',
};

let demoProfile: UserProfile = {
  id: DEMO_USER_ID,
  username: 'pramuditha',
  avatar_url: null,
  total_hikes: 6,
  total_distance_km: 42.8,
  created_at: '2026-01-15T06:00:00.000Z',
};

const demoHikes: Hike[] = [
  {
    id: 'demo-hike-1',
    user_id: DEMO_USER_ID,
    status: 'completed',
    start_time: '2026-12-01T05:30:00.000Z',
    summit_time: '2026-12-01T07:15:00.000Z',
    end_time: '2026-12-01T08:45:00.000Z',
    elapsed_seconds: 11700,
    summit_elapsed_seconds: 6300,
    start_latitude: 6.8096,
    start_longitude: 80.4994,
    summit_latitude: 6.8096,
    summit_longitude: 80.4994,
    end_latitude: 6.812,
    end_longitude: 80.502,
    distance_km: 11.4,
    elevation_gain_m: 980,
    created_at: '2026-12-01T05:30:00.000Z',
  },
  {
    id: 'demo-hike-2',
    user_id: DEMO_USER_ID,
    status: 'completed',
    start_time: '2026-11-24T06:00:00.000Z',
    summit_time: '2026-11-24T06:50:00.000Z',
    end_time: '2026-11-24T07:35:00.000Z',
    elapsed_seconds: 5700,
    summit_elapsed_seconds: 3000,
    start_latitude: 6.8667,
    start_longitude: 81.0467,
    summit_latitude: 6.8712,
    summit_longitude: 81.0511,
    end_latitude: 6.8669,
    end_longitude: 81.0469,
    distance_km: 6.8,
    elevation_gain_m: 410,
    created_at: '2026-11-24T06:00:00.000Z',
  },
  {
    id: 'demo-hike-3',
    user_id: DEMO_USER_ID,
    status: 'completed',
    start_time: '2026-11-10T07:00:00.000Z',
    summit_time: '2026-11-10T07:14:00.000Z',
    end_time: '2026-11-10T07:25:00.000Z',
    elapsed_seconds: 1500,
    summit_elapsed_seconds: 840,
    start_latitude: 7.45,
    start_longitude: 80.78,
    summit_latitude: 7.454,
    summit_longitude: 80.784,
    end_latitude: 7.45,
    end_longitude: 80.78,
    distance_km: 3.2,
    elevation_gain_m: 190,
    created_at: '2026-11-10T07:00:00.000Z',
  },
];

const demoWaypoints: Record<string, Waypoint[]> = {
  'demo-hike-1': [
    { id: 'wp-1', hike_id: 'demo-hike-1', latitude: 6.8096, longitude: 80.4994, altitude: 1200, type: 'start', recorded_at: '2026-12-01T05:30:00.000Z' },
    { id: 'wp-2', hike_id: 'demo-hike-1', latitude: 6.811, longitude: 80.501, altitude: 1680, type: 'track', recorded_at: '2026-12-01T06:15:00.000Z' },
    { id: 'wp-3', hike_id: 'demo-hike-1', latitude: 6.8135, longitude: 80.5035, altitude: 2180, type: 'summit', recorded_at: '2026-12-01T07:15:00.000Z' },
    { id: 'wp-4', hike_id: 'demo-hike-1', latitude: 6.812, longitude: 80.502, altitude: 1220, type: 'end', recorded_at: '2026-12-01T08:45:00.000Z' },
  ],
  'demo-hike-2': [
    { id: 'wp-5', hike_id: 'demo-hike-2', latitude: 6.8667, longitude: 81.0467, altitude: 1040, type: 'start', recorded_at: '2026-11-24T06:00:00.000Z' },
    { id: 'wp-6', hike_id: 'demo-hike-2', latitude: 6.8712, longitude: 81.0511, altitude: 1450, type: 'summit', recorded_at: '2026-11-24T06:50:00.000Z' },
    { id: 'wp-7', hike_id: 'demo-hike-2', latitude: 6.8669, longitude: 81.0469, altitude: 1045, type: 'end', recorded_at: '2026-11-24T07:35:00.000Z' },
  ],
  'demo-hike-3': [
    { id: 'wp-8', hike_id: 'demo-hike-3', latitude: 7.45, longitude: 80.78, altitude: 800, type: 'start', recorded_at: '2026-11-10T07:00:00.000Z' },
    { id: 'wp-9', hike_id: 'demo-hike-3', latitude: 7.454, longitude: 80.784, altitude: 990, type: 'summit', recorded_at: '2026-11-10T07:14:00.000Z' },
    { id: 'wp-10', hike_id: 'demo-hike-3', latitude: 7.45, longitude: 80.78, altitude: 800, type: 'end', recorded_at: '2026-11-10T07:25:00.000Z' },
  ],
};

const demoAchievements: Achievement[] = [
  { id: 'ach-1', user_id: DEMO_USER_ID, key: 'first_hike', earned_at: '2026-11-01T08:00:00.000Z' },
  { id: 'ach-2', user_id: DEMO_USER_ID, key: 'five_hikes', earned_at: '2026-11-24T08:00:00.000Z' },
  { id: 'ach-3', user_id: DEMO_USER_ID, key: 'fast_hike', earned_at: '2026-11-10T07:30:00.000Z' },
  { id: 'ach-4', user_id: DEMO_USER_ID, key: 'ten_km', earned_at: '2026-12-01T08:50:00.000Z' },
];

export const DEMO_LEADERBOARD: LeaderboardEntry[] = [
  { username: 'kavindi_summits', total_hikes: 14, best_elapsed_seconds: 1320 },
  { username: 'nimal_trails', total_hikes: 11, best_elapsed_seconds: 1410 },
  { username: 'pramuditha', total_hikes: 6, best_elapsed_seconds: 1500 },
  { username: 'ashan_peak', total_hikes: 4, best_elapsed_seconds: 2100 },
  { username: 'dilshan_trek', total_hikes: 2, best_elapsed_seconds: 3400 },
];

export function getDemoProfile(): UserProfile {
  return demoProfile;
}

export function updateDemoUsername(username: string): UserProfile {
  demoProfile = { ...demoProfile, username: username.trim() };
  return demoProfile;
}

export function getDemoHikes(): Hike[] {
  return demoHikes;
}

export function getDemoHikeById(hikeId: string): Hike | null {
  return demoHikes.find((h) => h.id === hikeId) ?? null;
}

export function getDemoWaypoints(hikeId: string): Waypoint[] {
  return demoWaypoints[hikeId] ?? [];
}

export function getDemoAchievements(): Achievement[] {
  return demoAchievements;
}

export function createDemoHike(coords: { latitude: number; longitude: number }): Hike {
  const hike: Hike = {
    id: `demo-hike-${Date.now()}`,
    user_id: DEMO_USER_ID,
    status: 'active',
    start_time: new Date().toISOString(),
    summit_time: null,
    end_time: null,
    elapsed_seconds: null,
    summit_elapsed_seconds: null,
    start_latitude: coords.latitude,
    start_longitude: coords.longitude,
    summit_latitude: null,
    summit_longitude: null,
    end_latitude: null,
    end_longitude: null,
    distance_km: null,
    elevation_gain_m: null,
    created_at: new Date().toISOString(),
  };
  demoHikes.unshift(hike);
  demoWaypoints[hike.id] = [];
  return hike;
}

export function markDemoSummit(hikeId: string, coords: { latitude: number; longitude: number }): Hike {
  const hike = demoHikes.find((h) => h.id === hikeId);
  if (!hike) throw new Error('Demo hike not found.');
  hike.status = 'summited';
  hike.summit_time = new Date().toISOString();
  hike.summit_latitude = coords.latitude;
  hike.summit_longitude = coords.longitude;
  return { ...hike };
}

export function endDemoHike(
  hikeId: string,
  coords: { latitude: number; longitude: number },
  metrics: { distanceKm: number; elevationGainM: number },
): Hike {
  const hike = demoHikes.find((h) => h.id === hikeId);
  if (!hike) throw new Error('Demo hike not found.');
  const now = new Date();
  const start = new Date(hike.start_time);
  hike.status = 'completed';
  hike.end_time = now.toISOString();
  hike.end_latitude = coords.latitude;
  hike.end_longitude = coords.longitude;
  hike.elapsed_seconds = Math.round((now.getTime() - start.getTime()) / 1000);
  hike.summit_elapsed_seconds = hike.summit_time
    ? Math.round((new Date(hike.summit_time).getTime() - start.getTime()) / 1000)
    : null;
  hike.distance_km = metrics.distanceKm;
  hike.elevation_gain_m = metrics.elevationGainM;

  demoProfile = {
    ...demoProfile,
    total_hikes: demoProfile.total_hikes + 1,
    total_distance_km: Math.round((demoProfile.total_distance_km + metrics.distanceKm) * 100) / 100,
  };
  return { ...hike };
}

export function addDemoAchievement(key: string): void {
  if (!demoAchievements.some((a) => a.key === key)) {
    demoAchievements.push({
      id: `ach-${Date.now()}`,
      user_id: DEMO_USER_ID,
      key,
      earned_at: new Date().toISOString(),
    });
  }
}

export function addDemoWaypoints(
  hikeId: string,
  points: { latitude: number; longitude: number; altitude?: number; type?: string; recorded_at?: string }[],
): void {
  const list = demoWaypoints[hikeId] ?? [];
  for (const p of points) {
    list.push({
      id: `wp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      hike_id: hikeId,
      latitude: p.latitude,
      longitude: p.longitude,
      altitude: p.altitude ?? null,
      type: (p.type as Waypoint['type']) ?? 'track',
      recorded_at: p.recorded_at ?? new Date().toISOString(),
    });
  }
  demoWaypoints[hikeId] = list;
}
