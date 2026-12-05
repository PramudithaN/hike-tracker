// app/hike/[id].tsx — Hike detail & route replay
import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fetchHikeById, fetchHikeWaypoints } from '@/lib/supabase/queries';
import { formatElapsed } from '@/lib/utils/achievements';
import { calculateRouteMetrics } from '@/lib/utils/geo';
import type { Hike, Waypoint } from '@/types';

export default function HikeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
        <ActivityIndicator color="#7ec87e" />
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
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>{new Date(hike.start_time).toLocaleDateString()}</Text>
          <Text style={styles.subtitle}>{hike.status.toUpperCase()}</Text>
        </View>
      </View>

      <MapView style={styles.map} initialRegion={initialRegion}>
        {routeCoords.length > 1 && (
          <Polyline coordinates={routeCoords} strokeColor="#7ec87e" strokeWidth={3} />
        )}
        <Marker
          coordinate={{ latitude: hike.start_latitude, longitude: hike.start_longitude }}
          title="Start"
          pinColor="#4CAF50"
        />
        {hike.summit_latitude != null && hike.summit_longitude != null && (
          <Marker
            coordinate={{ latitude: hike.summit_latitude, longitude: hike.summit_longitude }}
            title="Summit"
            pinColor="#2196F3"
          />
        )}
        {hike.end_latitude != null && hike.end_longitude != null && (
          <Marker
            coordinate={{ latitude: hike.end_latitude, longitude: hike.end_longitude }}
            title="Finish"
            pinColor="#e57373"
          />
        )}
      </MapView>

      <View style={[styles.statsPanel, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <View style={styles.statsRow}>
          <MetricCard label="Duration" value={formatElapsed(hike.elapsed_seconds ?? 0)} />
          <MetricCard label="Distance" value={`${distanceKm.toFixed(2)} km`} />
        </View>
        <View style={styles.statsRow}>
          <MetricCard label="Elevation Gain" value={`${elevationGainM} m`} />
          <MetricCard
            label="Summit Time"
            value={hike.summit_elapsed_seconds != null ? formatElapsed(hike.summit_elapsed_seconds) : '—'}
          />
        </View>
      </View>
    </View>
  );
}

function MetricCard({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a2e1a' },
  errorText: { color: '#fff', fontSize: 16, marginBottom: 12 },
  backFallback: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#2d5a27', borderRadius: 10 },
  backFallbackText: { color: '#fff', fontWeight: '600' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12,
    backgroundColor: '#0f1f0f', borderBottomWidth: 1, borderBottomColor: '#2d5a27',
  },
  backBtn: { padding: 6, marginRight: 10 },
  headerText: { flex: 1 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  subtitle: { color: '#7ec87e', fontSize: 11, fontWeight: '600', marginTop: 2 },
  map: { flex: 1 },
  statsPanel: {
    backgroundColor: '#0f1f0f', paddingHorizontal: 16, paddingTop: 16, gap: 10,
    borderTopWidth: 1, borderTopColor: '#2d5a27',
  },
  statsRow: { flexDirection: 'row', gap: 10 },
  metricCard: {
    flex: 1, backgroundColor: '#1a2e1a', borderRadius: 12, padding: 14, alignItems: 'center',
    borderWidth: 1, borderColor: '#2d5a27',
  },
  metricValue: { color: '#fff', fontSize: 18, fontWeight: '700' },
  metricLabel: { color: '#5a7a5a', fontSize: 11, marginTop: 4 },
});
