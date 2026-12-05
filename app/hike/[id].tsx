// app/hike/[id].tsx — Editorial Hike detail & route replay
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Clock, MapPin, Mountain, Flag } from 'lucide-react-native';
import WebLeafletMap from '@/components/WebLeafletMap';
import { fetchHikeById, fetchHikeWaypoints } from '@/lib/supabase/queries';
import { formatElapsed } from '@/lib/utils/achievements';
import { calculateRouteMetrics } from '@/lib/utils/geo';
import { COLORS, DARK_GOOGLE_MAP_STYLE, RADII, SHADOWS, useAppTheme } from '@/lib/theme';
import type { Hike, Waypoint } from '@/types';

export default function HikeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useAppTheme();

  const [hike, setHike] = useState<Hike | null>(null);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    Promise.all([fetchHikeById(id), fetchHikeWaypoints(id)])
      .then(([h, wp]) => {
        setHike(h);
        setWaypoints(wp);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.forest} size="large" />
      </View>
    );
  }

  if (!hike) {
    return (
      <View style={[styles.center, { paddingHorizontal: 24 }]}>
        <Text style={styles.errorText}>Hike not found.</Text>
        <TouchableOpacity style={styles.backFallback} onPress={() => router.back()}>
          <Text style={styles.backFallbackText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const routeCoords = waypoints.map((w) => ({
    latitude: w.latitude,
    longitude: w.longitude,
  }));

  const fallbackMetrics = calculateRouteMetrics(waypoints);
  const distanceKm = hike.distance_km ?? fallbackMetrics.distanceKm;
  const elevationGainM = hike.elevation_gain_m ?? fallbackMetrics.elevationGainM;

  const initialRegion = {
    latitude: hike.start_latitude,
    longitude: hike.start_longitude,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Map Area */}
      <View style={styles.mapWrap}>
        {Platform.OS === 'web' ? (
          <WebLeafletMap
            center={{ latitude: hike.start_latitude, longitude: hike.start_longitude }}
            zoom={14}
            isDark={isDark}
            waypoints={waypoints.map((w) => ({
              latitude: w.latitude,
              longitude: w.longitude,
              altitude: w.altitude,
            }))}
            startPoint={{ latitude: hike.start_latitude, longitude: hike.start_longitude }}
            summitPoint={
              hike.summit_latitude != null && hike.summit_longitude != null
                ? { latitude: hike.summit_latitude, longitude: hike.summit_longitude }
                : null
            }
            endPoint={
              hike.end_latitude != null && hike.end_longitude != null
                ? { latitude: hike.end_latitude, longitude: hike.end_longitude }
                : null
            }
          />
        ) : (
          <MapView
            style={styles.map}
            initialRegion={initialRegion}
            userInterfaceStyle={isDark ? 'dark' : 'light'}
            customMapStyle={isDark ? DARK_GOOGLE_MAP_STYLE : []}
          >
            {routeCoords.length > 1 && (
              <Polyline coordinates={routeCoords} strokeColor={COLORS.lime} strokeWidth={4} />
            )}
            <Marker
              coordinate={{ latitude: hike.start_latitude, longitude: hike.start_longitude }}
              title="Start"
              pinColor={COLORS.forest}
            />
            {hike.summit_latitude != null && hike.summit_longitude != null && (
              <Marker
                coordinate={{ latitude: hike.summit_latitude, longitude: hike.summit_longitude }}
                title="Summit"
                pinColor={COLORS.lime}
              />
            )}
            {hike.end_latitude != null && hike.end_longitude != null && (
              <Marker
                coordinate={{ latitude: hike.end_latitude, longitude: hike.end_longitude }}
                title="Finish"
                pinColor={COLORS.danger}
              />
            )}
          </MapView>
        )}

        {/* Floating Header Controls */}
        <View style={[styles.topOverlay, { top: Math.max(insets.top + 12, 20) }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.floatingCircleBtn}
            activeOpacity={0.85}
          >
            <ArrowLeft size={20} color={COLORS.textPrimary} strokeWidth={2.1} />
          </TouchableOpacity>

          <View style={styles.datePill}>
            <Text style={styles.datePillText}>
              {new Date(hike.start_time).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </Text>
          </View>

          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>{hike.status}</Text>
          </View>
        </View>
      </View>

      {/* Bottom Telemetry Sheet */}
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, borderColor: colors.border },
          { paddingBottom: Math.max(insets.bottom + 16, 24) },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        <View style={styles.sheetBody}>
          <Text style={[styles.sheetEyebrow, { color: colors.textMuted }]}>ROUTE REPLAY</Text>
          <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Hike Telemetry</Text>

          <View style={styles.metricsGrid}>
            <MetricCard
              icon={<Clock size={16} color={COLORS.textOnDark} strokeWidth={2} />}
              label="Duration"
              value={formatElapsed(hike.elapsed_seconds ?? 0)}
            />
            <MetricCard
              icon={<MapPin size={16} color={COLORS.textOnDark} strokeWidth={2} />}
              label="Distance"
              value={`${distanceKm.toFixed(2)} km`}
            />
            <MetricCard
              icon={<Mountain size={16} color={COLORS.textOnDark} strokeWidth={2} />}
              label="Elevation"
              value={`${elevationGainM} m`}
            />
            <MetricCard
              icon={<Flag size={16} color={COLORS.textOnDark} strokeWidth={2} />}
              label="Summit"
              value={
                hike.summit_elapsed_seconds != null
                  ? formatElapsed(hike.summit_elapsed_seconds)
                  : '—'
              }
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function MetricCard({
  icon,
  label,
  value,
}: Readonly<{ icon: React.ReactNode; label: string; value: string }>) {
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricIconCircle}>{icon}</View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  webMapContainer: {
    flex: 1,
    backgroundColor: '#ECEFE7',
  },
  topOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  floatingCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.floating,
  },
  datePill: {
    backgroundColor: 'rgba(20, 21, 20, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    ...SHADOWS.floating,
  },
  datePillText: {
    color: COLORS.textOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  statusPill: {
    backgroundColor: COLORS.limeSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusPillText: {
    color: COLORS.forest,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingTop: 10,
    paddingHorizontal: 20,
    marginTop: -22,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sheet,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetBody: {
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  sheetEyebrow: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  sheetTitle: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.bg,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.forest,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  metricValue: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  errorText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    marginBottom: 14,
    fontWeight: '600',
  },
  backFallback: {
    backgroundColor: COLORS.forest,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: RADII.pill,
  },
  backFallbackText: {
    color: COLORS.textOnDark,
    fontWeight: '600',
  },
});
