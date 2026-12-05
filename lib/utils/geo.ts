// lib/utils/geo.ts

export interface GeoPoint {
  latitude: number;
  longitude: number;
  altitude?: number | null;
}

export interface RouteMetrics {
  distanceKm: number;
  elevationGainM: number;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes the great-circle distance in kilometers between two coordinates
 * using the Haversine formula.
 */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);

  const h =
    sinLat * sinLat +
    Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Computes total distance (km) and positive elevation gain (m) along a sequence of GPS points.
 */
export function calculateRouteMetrics(points: GeoPoint[]): RouteMetrics {
  if (points.length < 2) {
    return { distanceKm: 0, elevationGainM: 0 };
  }

  let distanceKm = 0;
  let elevationGainM = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];

    distanceKm += haversineDistanceKm(prev, curr);

    if (prev.altitude != null && curr.altitude != null) {
      const delta = curr.altitude - prev.altitude;
      if (delta > 0) {
        elevationGainM += delta;
      }
    }
  }

  return {
    distanceKm: Math.round(distanceKm * 100) / 100,
    elevationGainM: Math.round(elevationGainM),
  };
}

/**
 * Filters out low-accuracy GPS fixes and stationary jitter (< minDistanceM).
 */
export function shouldAcceptWaypoint(
  prev: GeoPoint | null,
  next: GeoPoint,
  accuracyMeters?: number | null,
  maxAccuracyM = 30,
  minDistanceM = 8,
): boolean {
  if (accuracyMeters != null && accuracyMeters > maxAccuracyM) {
    return false;
  }
  if (!prev) return true;
  const distMeters = haversineDistanceKm(prev, next) * 1000;
  return distMeters >= minDistanceM;
}
