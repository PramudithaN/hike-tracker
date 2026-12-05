// app/(tabs)/hike.tsx — Real Maps (Leaflet on Web, MapView on Native), Unified GPS, Battery Batching
import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
  Modal,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import type * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Crosshair,
  Compass,
  Flag,
  Square,
  Pause,
  Play,
  CheckCircle2,
  ArrowUpRight,
  Mountain,
  MapPin,
} from 'lucide-react-native';
import WebLeafletMap from '@/components/WebLeafletMap';
import { useAuthStore, useHikeStore } from '@/store';
import { useLocationTracking } from '@/lib/hooks/useLocationTracking';
import {
  createHike,
  markSummit,
  endHike,
  fetchUserProfile,
  fetchUserAchievements,
  fetchHikeWaypoints,
} from '@/lib/supabase/queries';
import { formatElapsed, evaluateAchievements } from '@/lib/utils/achievements';
import {
  calculateRouteMetrics,
  shouldAcceptWaypoint,
  type GeoPoint,
} from '@/lib/utils/geo';
import {
  getQueuedCountForHike,
  getQueuedPointsForHike,
  queueAndMaybeFlushWaypoints,
} from '@/lib/utils/offlineWaypoints';
import { COLORS, DARK_GOOGLE_MAP_STYLE, RADII, SHADOWS, useAppTheme } from '@/lib/theme';
import type { Hike } from '@/types';

const DEFAULT_CENTER = { latitude: 7.4501, longitude: 80.7834 }; // Knuckles / Sri Lanka

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export default function HikeScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const {
    activeHike,
    status,
    elapsedSeconds,
    isPaused,
    setActiveHike,
    setStatus,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    resetHike,
  } = useHikeStore();
  const {
    checkServicesEnabled,
    promptEnableGps,
    requestPermissions,
    getCurrentPosition,
    startTracking,
    pauseTracking,
    resumeTracking,
    stopTracking,
    watchForegroundPosition,
  } = useLocationTracking();

  const [loading, setLoading] = useState(false);
  const [waypoints, setWaypoints] = useState<GeoPoint[]>([]);
  const [currentCoords, setCurrentCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapCenter, setMapCenter] = useState<{ latitude: number; longitude: number }>(DEFAULT_CENTER);
  const [queuedCount, setQueuedCount] = useState(0);
  const [bgWarning, setBgWarning] = useState<string | null>(null);
  const [gpsOffPrompt, setGpsOffPrompt] = useState<string | null>(null);
  const [completedSummary, setCompletedSummary] = useState<{
    hike: Hike;
    earnedBadges: string[];
  } | null>(null);

  const mapRef = useRef<MapView>(null);
  const lastAcceptedRef = useRef<GeoPoint | null>(null);

  // Always center map on device location on mount; prompt if GPS is turned off
  useEffect(() => {
    let cancelled = false;
    async function initDeviceLocation() {
      const enabled = await checkServicesEnabled();
      if (!enabled) {
        if (!cancelled) setGpsOffPrompt('GPS is turned off. Turn on location services to center the map.');
        return;
      }
      try {
        await requestPermissions();
        const loc = await getCurrentPosition();
        if (cancelled) return;
        const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
        setCurrentCoords(coords);
        setMapCenter(coords);
        setGpsOffPrompt(null);
        mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.008, longitudeDelta: 0.008 }, 500);
      } catch (e: unknown) {
        if (!cancelled) {
          setGpsOffPrompt(getErrorMessage(e));
        }
      }
    }
    initDeviceLocation();
    return () => {
      cancelled = true;
    };
  }, []);

  // Restore timer & polyline if app was reopened with an active hike
  useEffect(() => {
    if (!activeHike || status === 'idle') return;
    if (!isPaused) startTimer();

    Promise.all([
      fetchHikeWaypoints(activeHike.id).catch(() => []),
      getQueuedPointsForHike(activeHike.id).catch(() => []),
    ]).then(([remotePts, localPts]) => {
      const merged: GeoPoint[] = [
        ...remotePts.map((w) => ({
          latitude: w.latitude,
          longitude: w.longitude,
          altitude: w.altitude,
        })),
        ...localPts.map((w) => ({
          latitude: w.latitude,
          longitude: w.longitude,
          altitude: w.altitude ?? null,
        })),
      ];
      if (merged.length > 0) {
        setWaypoints(merged);
        const last = merged[merged.length - 1];
        lastAcceptedRef.current = last;
        setCurrentCoords({ latitude: last.latitude, longitude: last.longitude });
        setMapCenter({ latitude: last.latitude, longitude: last.longitude });
      }
      setQueuedCount(localPts.length);
    });
  }, [activeHike?.id]);

  // Unified foreground location watch (replaces duplicate 15s polling)
  useEffect(() => {
    if (!activeHike || status === 'idle' || isPaused) return;

    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    watchForegroundPosition(async (loc) => {
      if (cancelled) return;
      const point: GeoPoint = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        altitude: loc.coords.altitude,
      };
      setCurrentCoords({ latitude: point.latitude, longitude: point.longitude });
      setMapCenter({ latitude: point.latitude, longitude: point.longitude });
      mapRef.current?.animateToRegion(
        { latitude: point.latitude, longitude: point.longitude, latitudeDelta: 0.005, longitudeDelta: 0.005 },
        500,
      );

      if (!shouldAcceptWaypoint(lastAcceptedRef.current, point, loc.coords.accuracy)) {
        return;
      }

      lastAcceptedRef.current = point;
      setWaypoints((prev) => [...prev, point]);

      const { queued } = await queueAndMaybeFlushWaypoints(
        activeHike.id,
        [
          {
            latitude: point.latitude,
            longitude: point.longitude,
            altitude: point.altitude ?? undefined,
            type: 'track',
            recorded_at: new Date(loc.timestamp).toISOString(),
          },
        ],
        { batchSize: 10, maxAgeMs: 60_000 },
      );
      setQueuedCount(queued);
    })
      .then((s) => {
        if (cancelled) s.remove();
        else sub = s;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      try {
        sub?.remove?.();
      } catch {
        // Ignore web/native subscription teardown errors
      }
    };
  }, [activeHike?.id, status, isPaused]);

  function notify(title: string, msg: string) {
    if (Platform.OS === 'web') {
      globalThis.alert?.(`${title}\n${msg}`);
    } else {
      Alert.alert(title, msg);
    }
  }

  async function handleStartHike() {
    try {
      setLoading(true);
      setGpsOffPrompt(null);
      const enabled = await checkServicesEnabled();
      if (!enabled) {
        setGpsOffPrompt('GPS is turned off. Turn on location services to start tracking.');
        await promptEnableGps();
        return;
      }
      const { bgGranted } = await requestPermissions();
      const loc = await getCurrentPosition();
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      const startPoint: GeoPoint = { ...coords, altitude: loc.coords.altitude };

      const hike = await createHike(user!.id, coords);
      const { bgActive } = await startTracking(hike.id);

      if (Platform.OS !== 'web' && (!bgGranted || !bgActive)) {
        setBgWarning('Background location off — keep screen on or allow Always location.');
      } else {
        setBgWarning(null);
      }

      setActiveHike(hike);
      setStatus('active');
      startTimer();
      lastAcceptedRef.current = startPoint;
      setCurrentCoords(coords);
      setMapCenter(coords);
      setWaypoints([startPoint]);
      setQueuedCount(0);

      mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.005, longitudeDelta: 0.005 }, 800);
    } catch (e: unknown) {
      const msg = getErrorMessage(e);
      setGpsOffPrompt(msg);
      notify('Location unavailable', msg);
    } finally {
      setLoading(false);
    }
  }

  async function handlePauseOrResume() {
    if (!activeHike) return;
    try {
      if (isPaused) {
        resumeTimer();
        await resumeTracking(activeHike.id).catch(() => {});
      } else {
        pauseTimer();
        await pauseTracking().catch(() => {});
        const count = await getQueuedCountForHike(activeHike.id).catch(() => 0);
        setQueuedCount(count);
      }
    } catch (e: unknown) {
      notify('Error', getErrorMessage(e));
    }
  }

  async function handleMarkSummit() {
    if (!activeHike) return;
    try {
      setLoading(true);
      const loc = await getCurrentPosition();
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      const updated = await markSummit(activeHike.id, coords);
      setActiveHike(updated);
      setStatus('summited');
      notify('Summit reached!', `Time to summit: ${formatElapsed(elapsedSeconds)}`);
    } catch (e: unknown) {
      notify('Error', getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function executeEndHike() {
    if (!activeHike) return;
    try {
      setLoading(true);
      const loc = await getCurrentPosition().catch(() => null);
      const endPoint: GeoPoint = loc
        ? {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            altitude: loc.coords.altitude,
          }
        : lastAcceptedRef.current ?? {
            latitude: activeHike.start_latitude,
            longitude: activeHike.start_longitude,
          };

      const allPoints = [...waypoints, endPoint];
      const { distanceKm, elevationGainM } = calculateRouteMetrics(allPoints);
      const completed = await endHike(
        activeHike.id,
        { latitude: endPoint.latitude, longitude: endPoint.longitude },
        { distanceKm, elevationGainM },
      );
      await stopTracking();
      stopTimer();

      let earned: string[] = [];
      const [profile, existing] = await Promise.all([
        fetchUserProfile(user!.id),
        fetchUserAchievements(user!.id),
      ]);
      if (profile) {
        earned = await evaluateAchievements(
          user!.id,
          completed,
          profile,
          new Set(existing.map((a) => a.key)),
        );
      }

      setCompletedSummary({ hike: completed, earnedBadges: earned });
      resetHike();
      lastAcceptedRef.current = null;
      setWaypoints([]);
      setQueuedCount(0);
      setBgWarning(null);
    } catch (e: unknown) {
      notify('Error', getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleEndHike() {
    if (!activeHike) return;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Are you sure you want to finish this hike?')) {
        await executeEndHike();
      }
      return;
    }
    Alert.alert('End hike?', 'Are you sure you want to finish this hike?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'End hike', style: 'destructive', onPress: executeEndHike },
    ]);
  }

  async function handleCenterOnLocation() {
    try {
      setGpsOffPrompt(null);
      const enabled = await checkServicesEnabled();
      if (!enabled) {
        setGpsOffPrompt('GPS is turned off. Please enable location services.');
        await promptEnableGps();
        return;
      }
      await requestPermissions();
      const loc = await getCurrentPosition();
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      setCurrentCoords(coords);
      setMapCenter(coords);
      mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.005, longitudeDelta: 0.005 }, 500);
    } catch (e: unknown) {
      setGpsOffPrompt(getErrorMessage(e));
    }
  }

  const initialRegion = currentCoords
    ? { ...currentCoords, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : { ...DEFAULT_CENTER, latitudeDelta: 0.08, longitudeDelta: 0.08 };

  const isTracking = status !== 'idle';
  const progressSteps = status === 'idle' ? 0 : status === 'active' ? 1 : 2;
  const liveMetrics = calculateRouteMetrics(waypoints);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Map Viewport */}
      <View style={styles.mapWrap}>
        {Platform.OS === 'web' ? (
          <WebLeafletMap
            center={mapCenter}
            zoom={currentCoords ? 15 : 12}
            userLocation={currentCoords}
            waypoints={waypoints}
            isDark={isDark}
            startPoint={
              activeHike
                ? { latitude: activeHike.start_latitude, longitude: activeHike.start_longitude }
                : null
            }
            summitPoint={
              activeHike?.summit_latitude != null && activeHike?.summit_longitude != null
                ? { latitude: activeHike.summit_latitude, longitude: activeHike.summit_longitude }
                : null
            }
          />
        ) : (
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={initialRegion}
            userInterfaceStyle={isDark ? 'dark' : 'light'}
            customMapStyle={isDark ? DARK_GOOGLE_MAP_STYLE : []}
            showsUserLocation
            showsMyLocationButton={false}
          >
            {waypoints.length > 1 && (
              <Polyline coordinates={waypoints} strokeColor={COLORS.lime} strokeWidth={4} />
            )}
            {activeHike && (
              <Marker
                coordinate={{ latitude: activeHike.start_latitude, longitude: activeHike.start_longitude }}
                title="Start"
                pinColor={COLORS.forest}
              />
            )}
            {activeHike?.summit_latitude != null && activeHike?.summit_longitude != null && (
              <Marker
                coordinate={{
                  latitude: activeHike.summit_latitude,
                  longitude: activeHike.summit_longitude,
                }}
                title="Summit"
                pinColor={COLORS.lime}
              />
            )}
          </MapView>
        )}

        {/* Floating Top Controls */}
        <View style={[styles.topOverlay, { top: Math.max(insets.top + 12, 20) }]}>
          <TouchableOpacity
            style={[
              styles.floatingCircleBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={handleCenterOnLocation}
            activeOpacity={0.85}
          >
            <Crosshair size={19} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>

          <View style={styles.statusPill}>
            <View
              style={[
                styles.liveDot,
                isTracking && !isPaused && styles.liveDotActive,
                isPaused && styles.liveDotPaused,
              ]}
            />
            <Text style={styles.statusPillText}>
              {status === 'idle'
                ? 'GPS Ready'
                : isPaused
                  ? `${formatElapsed(elapsedSeconds)} · Paused`
                  : status === 'summited'
                    ? `${formatElapsed(elapsedSeconds)} · Descending`
                    : `${formatElapsed(elapsedSeconds)} · Hiking`}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.floatingCircleBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={handleCenterOnLocation}
            activeOpacity={0.85}
          >
            <Compass size={19} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {(gpsOffPrompt || bgWarning) && (
          <View style={[styles.noticeBanner, { top: Math.max(insets.top + 64, 72) }]}>
            <Text style={styles.noticeText} numberOfLines={2}>
              {gpsOffPrompt ?? bgWarning}
            </Text>
            {gpsOffPrompt && (
              <TouchableOpacity
                style={styles.noticeActionBtn}
                onPress={handleCenterOnLocation}
                activeOpacity={0.85}
              >
                <Text style={styles.noticeActionText}>Turn on GPS</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Bottom Sheet Panel */}
      <View
        style={[
          styles.sheet,
          isTracking
            ? styles.sheetDark
            : [styles.sheetLight, { backgroundColor: colors.surface, borderColor: colors.border }],
          { paddingBottom: Math.max(insets.bottom + 16, 22) },
        ]}
      >
        <View style={[styles.handle, { backgroundColor: isTracking ? COLORS.forestBorder : colors.border }]} />

        {status === 'idle' ? (
          <View style={styles.sheetBody}>
            <View style={styles.sheetHeaderRow}>
              <View>
                <Text style={[styles.sheetEyebrow, { color: colors.textMuted }]}>EXPEDITION</Text>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Trail Mission</Text>
              </View>
              <View style={styles.readyBadge}>
                <Text style={styles.readyBadgeText}>GPS · Batched</Text>
              </View>
            </View>

            <View style={styles.stepRow}>
              <StepPill label="01 Start" active={false} colors={colors} />
              <StepPill label="02 Summit" active={false} colors={colors} />
              <StepPill label="03 Finish" active={false} colors={colors} />
            </View>

            <TouchableOpacity
              style={styles.startBtn}
              onPress={handleStartHike}
              disabled={loading}
              activeOpacity={0.9}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.textOnDark} />
              ) : (
                <>
                  <Text style={styles.startBtnText}>Start Hike</Text>
                  <View style={styles.startIconCircle}>
                    <ArrowUpRight size={17} color={COLORS.charcoal} strokeWidth={2.4} />
                  </View>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.sheetBody}>
            <View style={styles.sheetHeaderRow}>
              <View>
                <Text style={styles.sheetEyebrowDark}>
                  {isPaused
                    ? 'GPS PAUSED'
                    : `GPS HIGH · BATCHED · ${queuedCount} QUEUED`}
                </Text>
                <Text style={styles.timerBig}>{formatElapsed(elapsedSeconds)}</Text>
              </View>
              <View style={styles.waypointPill}>
                <MapPin size={13} color={COLORS.lime} />
                <Text style={styles.waypointText}>
                  {liveMetrics.distanceKm.toFixed(2)} km · {waypoints.length} pts
                </Text>
              </View>
            </View>

            <View style={styles.segmentTrack}>
              {[0, 1, 2].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.segmentBar,
                    idx <= progressSteps ? styles.segmentBarActive : styles.segmentBarIdle,
                  ]}
                />
              ))}
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.pauseBtn}
                onPress={handlePauseOrResume}
                disabled={loading}
                activeOpacity={0.9}
              >
                {isPaused ? (
                  <Play size={17} color={COLORS.textOnDark} strokeWidth={2.2} />
                ) : (
                  <Pause size={17} color={COLORS.textOnDark} strokeWidth={2.2} />
                )}
              </TouchableOpacity>

              {status === 'active' && (
                <TouchableOpacity
                  style={styles.summitBtn}
                  onPress={handleMarkSummit}
                  disabled={loading}
                  activeOpacity={0.9}
                >
                  <Flag size={18} color={COLORS.charcoal} strokeWidth={2.2} />
                  <Text style={styles.summitBtnText}>At summit</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={status === 'summited' ? styles.finishBtn : styles.endBtn}
                onPress={handleEndHike}
                disabled={loading}
                activeOpacity={0.9}
              >
                {status === 'summited' ? (
                  <CheckCircle2 size={18} color={COLORS.charcoal} strokeWidth={2.3} />
                ) : (
                  <Square size={16} color={COLORS.textOnDark} strokeWidth={2.2} />
                )}
                <Text style={status === 'summited' ? styles.finishBtnText : styles.endBtnText}>
                  {status === 'summited' ? 'Finish hike' : 'End hike'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Hike Complete Summary Modal */}
      <Modal
        visible={completedSummary !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setCompletedSummary(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryCheckCircle}>
              <CheckCircle2 size={32} color={COLORS.lime} strokeWidth={2.2} />
            </View>
            <Text style={styles.summaryTitle}>Hike complete</Text>
            <Text style={styles.summarySub}>Route saved to your journal</Text>

            <View style={styles.summaryStats}>
              <View style={styles.summaryStatBox}>
                <Text style={styles.summaryStatVal}>
                  {(completedSummary?.hike.distance_km ?? 0).toFixed(2)} km
                </Text>
                <Text style={styles.summaryStatLbl}>Distance</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryStatBox}>
                <Text style={styles.summaryStatVal}>
                  {formatElapsed(completedSummary?.hike.elapsed_seconds ?? 0)}
                </Text>
                <Text style={styles.summaryStatLbl}>Time</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryStatBox}>
                <Text style={styles.summaryStatVal}>
                  {completedSummary?.hike.elevation_gain_m ?? 0} m
                </Text>
                <Text style={styles.summaryStatLbl}>Elevation</Text>
              </View>
            </View>

            {completedSummary && completedSummary.earnedBadges.length > 0 && (
              <View style={styles.badgeNotice}>
                <Mountain size={16} color={COLORS.lime} />
                <Text style={styles.badgeNoticeText}>
                  Unlocked: {completedSummary.earnedBadges.join(', ')}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.summaryDoneBtn}
              onPress={() => setCompletedSummary(null)}
              activeOpacity={0.9}
            >
              <Text style={styles.summaryDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StepPill({
  label,
  active,
  colors,
}: Readonly<{ label: string; active: boolean; colors: ReturnType<typeof useAppTheme>['colors'] }>) {
  return (
    <View
      style={[
        styles.stepPill,
        { backgroundColor: colors.bg, borderColor: colors.border },
        active && styles.stepPillActive,
      ]}
    >
      <Text
        style={[
          styles.stepPillText,
          { color: colors.textSecondary },
          active && styles.stepPillTextActive,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  topOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    zIndex: 10,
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
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(20, 21, 20, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    ...SHADOWS.floating,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.sage,
  },
  liveDotActive: {
    backgroundColor: COLORS.lime,
  },
  liveDotPaused: {
    backgroundColor: COLORS.amber,
  },
  statusPillText: {
    color: COLORS.textOnDark,
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  noticeBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: 'rgba(20, 21, 20, 0.92)',
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    zIndex: 10,
  },
  noticeText: {
    color: COLORS.textOnDark,
    fontSize: 12,
    flex: 1,
  },
  noticeActionBtn: {
    backgroundColor: COLORS.lime,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  noticeActionText: {
    color: COLORS.charcoal,
    fontSize: 11,
    fontWeight: '700',
  },
  sheet: {
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    paddingTop: 10,
    paddingHorizontal: 20,
    marginTop: -22,
    zIndex: 20,
    ...SHADOWS.sheet,
  },
  sheetLight: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  sheetDark: {
    backgroundColor: '#0b0d0c',
    borderTopWidth: 1,
    borderColor: '#252B28',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  handleDark: {
    backgroundColor: COLORS.forestBorder,
  },
  sheetBody: {
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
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
  },
  readyBadge: {
    backgroundColor: COLORS.limeSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  readyBadgeText: {
    color: COLORS.forest,
    fontSize: 12,
    fontWeight: '700',
  },
  stepRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  stepPill: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepPillActive: {
    backgroundColor: COLORS.forest,
    borderColor: COLORS.forest,
  },
  stepPillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  stepPillTextActive: {
    color: COLORS.textOnDark,
  },
  startBtn: {
    backgroundColor: COLORS.charcoal,
    borderRadius: RADII.pill,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  startBtnText: {
    color: COLORS.textOnDark,
    fontSize: 15,
    fontWeight: '700',
  },
  startIconCircle: {
    width: 28,
    height: 28,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetEyebrowDark: {
    color: COLORS.lime,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  timerBig: {
    color: COLORS.textOnDark,
    fontSize: 32,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6,
  },
  waypointPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.forestCard,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
  },
  waypointText: {
    color: COLORS.textOnDark,
    fontSize: 12,
    fontWeight: '600',
  },
  segmentTrack: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  segmentBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  segmentBarActive: {
    backgroundColor: COLORS.lime,
  },
  segmentBarIdle: {
    backgroundColor: COLORS.forestBorder,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pauseBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.forestCard,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summitBtn: {
    flex: 1,
    backgroundColor: COLORS.lime,
    paddingVertical: 14,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  summitBtnText: {
    color: COLORS.charcoal,
    fontSize: 15,
    fontWeight: '700',
  },
  endBtn: {
    flex: 1,
    backgroundColor: COLORS.forestCard,
    paddingVertical: 14,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  endBtnText: {
    color: COLORS.textOnDark,
    fontSize: 15,
    fontWeight: '600',
  },
  finishBtn: {
    flex: 1,
    backgroundColor: COLORS.lime,
    paddingVertical: 14,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  finishBtnText: {
    color: COLORS.charcoal,
    fontSize: 15,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 25, 18, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  summaryCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.forestDeep,
    borderRadius: RADII.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
  },
  summaryCheckCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.forestCard,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
  },
  summaryTitle: {
    color: COLORS.textOnDark,
    fontSize: 24,
    fontWeight: '700',
  },
  summarySub: {
    color: COLORS.textOnDarkMuted,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
  },
  summaryStats: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: COLORS.forestCard,
    borderRadius: RADII.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    marginBottom: 16,
  },
  summaryStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: COLORS.forestBorder,
  },
  summaryStatVal: {
    color: COLORS.textOnDark,
    fontSize: 16,
    fontWeight: '700',
  },
  summaryStatLbl: {
    color: COLORS.textOnDarkMuted,
    fontSize: 11,
    marginTop: 2,
  },
  badgeNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.forestCard,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    marginBottom: 16,
    width: '100%',
  },
  badgeNoticeText: {
    color: COLORS.lime,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  summaryDoneBtn: {
    width: '100%',
    backgroundColor: COLORS.surface,
    paddingVertical: 14,
    borderRadius: RADII.pill,
    alignItems: 'center',
  },
  summaryDoneText: {
    color: COLORS.charcoal,
    fontSize: 15,
    fontWeight: '700',
  },
});
