// app/(tabs)/index.tsx — Combined Explore/Home (Pilo clarity + Plan Your Next Adventure discovery)
import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  RefreshControl,
  TextInput,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Path, Circle as SvgCircle, Line, Defs, Pattern, Rect } from 'react-native-svg';
import {
  ArrowRight,
  ChevronRight,
  Search,
  Star,
  User as UserIcon,
  MapPin,
  Sun,
  Moon,
} from 'lucide-react-native';
import { useAuthStore } from '@/store';
import { fetchRecentHikes, fetchUserProfile } from '@/lib/supabase/queries';
import { formatElapsed } from '@/lib/utils/achievements';
import { COLORS, RADII, SHADOWS, TRAIL_IMAGES, useAppTheme } from '@/lib/theme';
import type { Hike, UserProfile } from '@/types';

const DISCOVERY_TRAILS = [
  { id: 't1', name: 'Fern Loop', meta: '2.8 km · Easy', image: TRAIL_IMAGES.heroForest },
  { id: 't2', name: 'Knuckles Ridge', meta: '6.4 km · Moderate', image: TRAIL_IMAGES.ridgeTrail },
  { id: 't3', name: 'Moss Creek', meta: '3.2 km · Easy', image: TRAIL_IMAGES.mossCreek },
  { id: 't4', name: 'Misty Valley', meta: '9.1 km · Hard', image: TRAIL_IMAGES.mistyValley },
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const router = useRouter();
  const { isDark, colors, toggleTheme } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hikes, setHikes] = useState<Hike[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedTab, setFeedTab] = useState<'recent' | 'explore'>('recent');
  const [query, setQuery] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [p, h] = await Promise.all([fetchUserProfile(user.id), fetchRecentHikes(user.id)]);
      setProfile(p);
      setHikes(h);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const filteredHikes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hikes;
    return hikes.filter((h) => {
      const dateStr = new Date(h.start_time).toLocaleDateString().toLowerCase();
      return dateStr.includes(q) || h.status.toLowerCase().includes(q);
    });
  }, [hikes, query]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.surface }]}>
        <ActivityIndicator color={isDark ? colors.lime : colors.forest} size="large" />
      </View>
    );
  }

  const totalKm = profile?.total_distance_km ?? 0;
  const totalHikes = profile?.total_hikes ?? 0;
  const firstName = (profile?.username ?? 'Explorer').split(/[\s._-]/)[0];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.surface }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadData();
          }}
          tintColor={isDark ? colors.lime : colors.forest}
        />
      }
    >
      <View style={styles.shell}>
        {/* Pilo-style Greeting Header + Theme Toggle + Lime-ringed Avatar */}
        <View style={styles.headerRow}>
          <View style={styles.greetingCol}>
            <Text style={[styles.greetingText, { color: colors.textPrimary }]}>
              {getTimeGreeting()},{'\n'}
              {firstName}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[
                styles.themeBtn,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
              onPress={toggleTheme}
              activeOpacity={0.85}
              accessibilityLabel="Toggle dark mode"
            >
              {isDark ? (
                <Sun size={18} color={colors.lime} strokeWidth={2.1} />
              ) : (
                <Moon size={18} color={colors.textPrimary} strokeWidth={2.1} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.avatarRing}
              onPress={() => router.push('/(tabs)/profile')}
              activeOpacity={0.85}
            >
              <UserIcon size={22} color={COLORS.charcoal} strokeWidth={2.1} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.subLabel, { color: colors.textPrimary }]}>Today's suggestion</Text>

        {/* Pilo-style Dark Route Preview Card */}
        <TouchableOpacity
          style={styles.darkMapCard}
          onPress={() => router.push('/(tabs)/hike')}
          activeOpacity={0.92}
        >
          <Svg width="100%" height="100%" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice">
            <Defs>
              <Pattern id="darkGrid" width="22" height="22" patternUnits="userSpaceOnUse">
                <Line x1="0" y1="0" x2="0" y2="22" stroke="#232623" strokeWidth="1" />
                <Line x1="0" y1="0" x2="22" y2="0" stroke="#232623" strokeWidth="1" />
              </Pattern>
            </Defs>
            <Rect width="360" height="190" fill="#141614" />
            <Rect width="360" height="190" fill="url(#darkGrid)" />
            {/* Subtle contour roads/trails */}
            <Path
              d="M -10 40 Q 90 95, 190 55 T 370 85"
              fill="none"
              stroke="#272B27"
              strokeWidth="2"
            />
            <Path
              d="M -10 155 Q 110 105, 220 140 T 370 120"
              fill="none"
              stroke="#272B27"
              strokeWidth="2"
            />
            {/* Glowing lime route line */}
            <Path
              d="M 78 122 L 195 122 Q 222 122, 222 96 L 222 78"
              fill="none"
              stroke={COLORS.lime}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <SvgCircle cx="78" cy="122" r="4.5" fill="#FFFFFF" />
            <SvgCircle cx="222" cy="70" r="9" fill={COLORS.lime} />
            <SvgCircle cx="222" cy="70" r="3.5" fill={COLORS.charcoal} />
          </Svg>

          <View style={styles.mapPinLabelLeft}>
            <Text style={styles.mapPinText}>Your location</Text>
          </View>
          <View style={styles.mapPinLabelRight}>
            <Text style={styles.mapPinLimeText}>Summit Trail</Text>
          </View>

          <View style={styles.mapConfirmPill}>
            <Text style={styles.mapConfirmText}>Open Map</Text>
          </View>
        </TouchableOpacity>

        {/* Pilo-style Full-Width Electric Lime CTA Pill */}
        <TouchableOpacity
          style={styles.limeActionBanner}
          onPress={() => router.push('/(tabs)/hike')}
          activeOpacity={0.9}
        >
          <View>
            <Text style={styles.limeActionTitle}>Start a hike</Text>
            <Text style={styles.limeActionSub}>GPS ready · Battery-optimized tracking</Text>
          </View>
          <View style={styles.limeActionArrow}>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.4} />
          </View>
        </TouchableOpacity>

        {/* Pilo-style 2-Column Contrast Stat Pills */}
        <View style={styles.contrastStatsRow}>
          <TouchableOpacity
            style={[styles.statPillLight, { backgroundColor: colors.surfaceMuted }]}
            onPress={() => router.push('/(tabs)/leaderboard')}
            activeOpacity={0.85}
          >
            <Text style={[styles.statPillLightVal, { color: colors.textPrimary }]}>{totalHikes}</Text>
            <Text style={[styles.statPillLightLbl, { color: colors.textSecondary }]}>
              Hikes completed
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statPillDark, isDark && { borderWidth: 1, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/achievements')}
            activeOpacity={0.85}
          >
            <View style={styles.statPillDarkRow}>
              <Star size={18} color={COLORS.lime} fill={COLORS.lime} />
              <Text style={styles.statPillDarkVal}>{totalKm.toFixed(1)} km</Text>
            </View>
            <Text style={styles.statPillDarkLbl}>Total distance</Text>
          </TouchableOpacity>
        </View>

        {/* Image 1-style Tabbed Discovery Strip */}
        <View style={styles.feedHeader}>
          <View style={styles.feedTabs}>
            <TouchableOpacity onPress={() => setFeedTab('recent')} activeOpacity={0.7}>
              <Text
                style={[
                  styles.feedTabText,
                  { color: colors.textMuted },
                  feedTab === 'recent' && { color: colors.textPrimary },
                ]}
              >
                My Hikes
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setFeedTab('explore')} activeOpacity={0.7}>
              <Text
                style={[
                  styles.feedTabText,
                  { color: colors.textMuted },
                  feedTab === 'explore' && { color: colors.textPrimary },
                ]}
              >
                Explore Trails
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.countBadge}>
            <MapPin size={12} color={colors.textSecondary} />
            <Text style={[styles.countText, { color: colors.textSecondary }]}>
              {feedTab === 'recent' ? `${hikes.length} logged` : `${DISCOVERY_TRAILS.length} trails`}
            </Text>
          </View>
        </View>

        {/* Horizontal Photo Thumbnail Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbStrip}
        >
          {DISCOVERY_TRAILS.map((trail) => (
            <TouchableOpacity
              key={trail.id}
              style={styles.thumbCard}
              onPress={() => router.push('/(tabs)/hike')}
              activeOpacity={0.86}
            >
              <Image source={{ uri: trail.image }} style={styles.thumbImg} />
              <Text style={[styles.thumbTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                {trail.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Search / Filter Bar */}
        <View style={[styles.searchBar, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder="Filter hikes by date or status..."
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        {/* Recent Hikes List */}
        {feedTab === 'explore' ? (
          <View style={styles.listWrap}>
            {DISCOVERY_TRAILS.map((trail) => (
              <TouchableOpacity
                key={trail.id}
                style={[styles.hikeRow, { backgroundColor: colors.bg, borderColor: colors.border }]}
                onPress={() => router.push('/(tabs)/hike')}
                activeOpacity={0.82}
              >
                <Image source={{ uri: trail.image }} style={styles.hikeThumb} />
                <View style={styles.hikeInfo}>
                  <Text style={[styles.hikeDate, { color: colors.textPrimary }]}>{trail.name}</Text>
                  <Text style={[styles.hikeStats, { color: colors.textSecondary }]}>{trail.meta}</Text>
                </View>
                <View style={[styles.statusPill, styles.statusDone]}>
                  <Text style={styles.statusDoneText}>Start</Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        ) : filteredHikes.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.bg, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No hikes found</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              {query ? 'Try a different filter.' : 'Tap Start a hike above to record your first route.'}
            </Text>
          </View>
        ) : (
          <View style={styles.listWrap}>
            {filteredHikes.map((item, idx) => (
              <HikeRow
                key={item.id}
                hike={item}
                thumbUri={DISCOVERY_TRAILS[idx % DISCOVERY_TRAILS.length].image}
                colors={colors}
                onPress={() => router.push(`/hike/${item.id}` as never)}
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function HikeRow({
  hike,
  thumbUri,
  colors,
  onPress,
}: Readonly<{
  hike: Hike;
  thumbUri: string;
  colors: ReturnType<typeof useAppTheme>['colors'];
  onPress: () => void;
}>) {
  const date = new Date(hike.start_time).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const isDone = hike.status === 'completed';

  return (
    <TouchableOpacity
      style={[styles.hikeRow, { backgroundColor: colors.bg, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <Image source={{ uri: thumbUri }} style={styles.hikeThumb} />
      <View style={styles.hikeInfo}>
        <Text style={[styles.hikeDate, { color: colors.textPrimary }]}>{date}</Text>
        <Text style={[styles.hikeStats, { color: colors.textSecondary }]}>
          {formatElapsed(hike.elapsed_seconds ?? 0)}
          {hike.distance_km == null ? '' : ` · ${hike.distance_km.toFixed(2)} km`}
        </Text>
      </View>
      <View style={[styles.statusPill, isDone ? styles.statusDone : styles.statusActive]}>
        <Text style={[styles.statusText, isDone ? styles.statusDoneText : styles.statusActiveText]}>
          {hike.status}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    paddingTop: 52,
    paddingBottom: 32,
    paddingHorizontal: 18,
  },
  shell: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  greetingCol: {
    flex: 1,
  },
  greetingText: {
    color: COLORS.charcoal,
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.9,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  themeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  darkMapCard: {
    height: 190,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#141614',
    position: 'relative',
    marginBottom: 12,
    ...SHADOWS.card,
  },
  mapPinLabelLeft: {
    position: 'absolute',
    left: 42,
    top: 94,
  },
  mapPinText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
  },
  mapPinLabelRight: {
    position: 'absolute',
    right: 68,
    top: 38,
  },
  mapPinLimeText: {
    color: COLORS.lime,
    fontSize: 11,
    fontWeight: '700',
  },
  mapConfirmPill: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.pill,
  },
  mapConfirmText: {
    color: COLORS.charcoal,
    fontSize: 13,
    fontWeight: '700',
  },
  limeActionBanner: {
    backgroundColor: COLORS.lime,
    borderRadius: 28,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  limeActionTitle: {
    color: COLORS.charcoal,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  limeActionSub: {
    color: '#3E5212',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  limeActionArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.charcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contrastStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  statPillLight: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'center',
  },
  statPillLightVal: {
    color: COLORS.charcoal,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  statPillLightLbl: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  statPillDark: {
    flex: 1,
    backgroundColor: COLORS.charcoal,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'center',
  },
  statPillDarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statPillDarkVal: {
    color: COLORS.lime,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  statPillDarkLbl: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  feedTabs: {
    flexDirection: 'row',
    gap: 16,
  },
  feedTabText: {
    color: COLORS.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  feedTabActive: {
    color: COLORS.charcoal,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  thumbStrip: {
    gap: 10,
    paddingBottom: 14,
  },
  thumbCard: {
    width: 82,
    alignItems: 'center',
  },
  thumbImg: {
    width: 82,
    height: 82,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceMuted,
    marginBottom: 5,
  },
  thumbTitle: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.bg,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  listWrap: {
    gap: 10,
  },
  hikeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 18,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  hikeThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
  },
  hikeInfo: {
    flex: 1,
  },
  hikeDate: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  hikeStats: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  statusDone: {
    backgroundColor: COLORS.limeSoft,
  },
  statusActive: {
    backgroundColor: COLORS.amberBg,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  statusDoneText: {
    color: COLORS.forest,
  },
  statusActiveText: {
    color: '#9A6B16',
  },
  emptyCard: {
    backgroundColor: COLORS.bg,
    borderRadius: RADII.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
