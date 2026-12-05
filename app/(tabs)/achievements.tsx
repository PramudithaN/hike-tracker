// app/(tabs)/achievements.tsx — Mission-style Badges grid with progress bar & filter pills
import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Check, Lock } from 'lucide-react-native';
import { useAuthStore } from '@/store';
import { fetchUserAchievements } from '@/lib/supabase/queries';
import { ACHIEVEMENT_DEFS } from '@/lib/utils/achievements';
import { COLORS, RADII, SHADOWS, useAppTheme } from '@/lib/theme';
import type { Achievement } from '@/types';

export default function AchievementsScreen() {
  const user = useAuthStore((s) => s.user);
  const { colors, isDark } = useAppTheme();
  const [earned, setEarned] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');

  useEffect(() => {
    if (!user) return;
    fetchUserAchievements(user.id)
      .then((list: Achievement[]) => setEarned(new Set(list.map((a) => a.key))))
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = useMemo(() => {
    if (filter === 'earned') return ACHIEVEMENT_DEFS.filter((a) => earned.has(a.key));
    if (filter === 'locked') return ACHIEVEMENT_DEFS.filter((a) => !earned.has(a.key));
    return ACHIEVEMENT_DEFS;
  }, [earned, filter]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={isDark ? colors.lime : colors.forest} size="large" />
      </View>
    );
  }

  const total = ACHIEVEMENT_DEFS.length;
  const pct = total > 0 ? Math.round((earned.size / total) * 100) : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.shell}>
        <Text style={[styles.eyebrow, { color: colors.textMuted }]}>MILESTONES</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Badges</Text>

        {/* Progress Summary Card */}
        <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.progressTop}>
            <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>Collection progress</Text>
            <Text style={[styles.progressCount, { color: colors.textPrimary }]}>
              {earned.size} / {total}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(['all', 'earned', 'locked'] as const).map((f) => {
            const active = filter === f;
            return (
              <TouchableOpacity
                key={f}
                style={[
                  styles.filterPill,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  active && styles.filterPillActive,
                ]}
                onPress={() => setFilter(f)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: colors.textSecondary },
                    active && styles.filterTextActive,
                  ]}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 2-Column Badge Grid */}
        <View style={styles.grid}>
          {filtered.map((item) => (
            <BadgeCard
              key={item.key}
              emoji={item.emoji}
              title={item.title}
              description={item.description}
              unlocked={earned.has(item.key)}
              colors={colors}
            />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function BadgeCard({
  emoji,
  title,
  description,
  unlocked,
  colors,
}: Readonly<{
  emoji: string;
  title: string;
  description: string;
  unlocked: boolean;
  colors: ReturnType<typeof useAppTheme>['colors'];
}>) {
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        !unlocked && { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
      ]}
    >
      <View style={styles.cardTopRow}>
        <View
          style={[
            styles.emojiCircle,
            { backgroundColor: colors.surfaceSoft },
            unlocked && styles.emojiCircleUnlocked,
          ]}
        >
          <Text style={[styles.emoji, !unlocked && styles.emojiLocked]}>{emoji}</Text>
        </View>
        <View
          style={[
            styles.statusDot,
            unlocked
              ? styles.statusDotUnlocked
              : [styles.statusDotLocked, { backgroundColor: colors.surface, borderColor: colors.border }],
          ]}
        >
          {unlocked ? (
            <Check size={12} color={COLORS.charcoal} strokeWidth={2.8} />
          ) : (
            <Lock size={11} color={colors.textMuted} strokeWidth={2.2} />
          )}
        </View>
      </View>

      <Text style={[styles.cardTitle, { color: unlocked ? colors.textPrimary : colors.textMuted }]}>
        {title}
      </Text>
      <Text style={[styles.cardDesc, { color: unlocked ? colors.textSecondary : colors.textMuted }]}>
        {description}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    paddingTop: 56,
    paddingBottom: 32,
    paddingHorizontal: 16,
  },
  shell: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
  },
  eyebrow: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 16,
  },
  progressCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    ...SHADOWS.card,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  progressCount: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.lime,
    borderRadius: 4,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.forest,
    borderColor: COLORS.forest,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextActive: {
    color: COLORS.textOnDark,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  cardLocked: {
    backgroundColor: COLORS.surfaceMuted,
    borderColor: COLORS.border,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  emojiCircle: {
    width: 46,
    height: 46,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiCircleUnlocked: {
    backgroundColor: COLORS.limeSoft,
  },
  emoji: {
    fontSize: 22,
  },
  emojiLocked: {
    opacity: 0.45,
  },
  statusDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDotUnlocked: {
    backgroundColor: COLORS.lime,
  },
  statusDotLocked: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  cardDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  textLocked: {
    color: COLORS.textMuted,
  },
});
