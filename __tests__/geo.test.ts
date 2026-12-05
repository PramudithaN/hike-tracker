import { calculateRouteMetrics, haversineDistanceKm } from '@/lib/utils/geo';

describe('geo utilities', () => {
  it('computes zero distance for identical points', () => {
    const p = { latitude: 7.2906, longitude: 80.6337 };
    expect(haversineDistanceKm(p, p)).toBe(0);
  });

  it('computes approximate distance between Kandy and Colombo', () => {
    const colombo = { latitude: 6.9271, longitude: 79.8612 };
    const kandy = { latitude: 7.2906, longitude: 80.6337 };
    const km = haversineDistanceKm(colombo, kandy);
    expect(km).toBeGreaterThan(90);
    expect(km).toBeLessThan(105);
  });

  it('computes route distance and positive elevation gain only', () => {
    const metrics = calculateRouteMetrics([
      { latitude: 7.0, longitude: 80.0, altitude: 100 },
      { latitude: 7.009, longitude: 80.0, altitude: 150 },
      { latitude: 7.018, longitude: 80.0, altitude: 120 },
      { latitude: 7.027, longitude: 80.0, altitude: 180 },
    ]);

    expect(metrics.distanceKm).toBeCloseTo(3.0, 1);
    expect(metrics.elevationGainM).toBe(110); // +50 + 0 + 60
  });
});
