// app/(tabs)/leaderboard.tsx — Editorial Leaderboard with featured #1 forest card
import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { Trophy, Clock } from 'lucide-react-native';
import { fetchLeaderboard } from '@/lib/supabase/queries';
import { formatElapsed } from '@/lib/utils/achievements';
import { COLORS, RADII, SHADOWS, useAppTheme } from '@/lib/theme';
import type { LeaderboardEntry } from '@/types';

export default function LeaderboardScreen() {
  const { colors, isDark } = useAppTheme();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard()
      .then(setEntries)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={isDark ? colors.lime : colors.forest} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.shell}>
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: colors.textMuted }]}>COMMUNITY</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Leaderboard</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Top trailblazers by completed hikes
          </Text>
        </View>

        {entries.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.emptyIconCircle}>
              <Trophy size={24} color={COLORS.forest} strokeWidth={1.8} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No completed hikes yet</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Complete a hike to claim the #1 spot on the board.
            </Text>
          </View>
        ) : (
          <View style={styles.listWrap}>
            {entries.map((entry, idx) => (
              <LeaderRow key={`${entry.username}-${idx}`} entry={entry} rank={idx + 1} colors={colors} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function LeaderRow({
  entry,
  rank,
  colors,
}: Readonly<{
  entry: LeaderboardEntry;
  rank: number;
  colors: ReturnType<typeof useAppTheme>['colors'];
}>) {
  const isFirst = rank === 1;
  const rankStr = String(rank).padStart(2, '0');

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border },
        isFirst && styles.rowFirst,
      ]}
    >
      <View
        style={[
          styles.rankBadge,
          { backgroundColor: colors.surfaceMuted },
          isFirst && styles.rankBadgeFirst,
        ]}
      >
        {isFirst ? (
          <Trophy size={16} color={COLORS.charcoal} strokeWidth={2.2} />
        ) : (
          <Text style={[styles.rankText, { color: colors.textPrimary }]}>{rankStr}</Text>
        )}
      </View>

      <View style={styles.info}>
        <Text
          style={[styles.username, { color: colors.textPrimary }, isFirst && styles.usernameFirst]}
          numberOfLines={1}
        >
          {entry.username}
        </Text>
        <View style={styles.subRow}>
          <Clock size={12} color={isFirst ? COLORS.textOnDarkMuted : colors.textMuted} />
          <Text style={[styles.sub, { color: colors.textSecondary }, isFirst && styles.subFirst]}>
            Best {formatElapsed(entry.best_elapsed_seconds)}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.countPill,
          { backgroundColor: colors.bg, borderColor: colors.border },
          isFirst && styles.countPillFirst,
        ]}
      >
        <Text style={[styles.hikes, isFirst && styles.hikesFirst]}>{entry.total_hikes}</Text>
        <Text style={[styles.hikesLabel, { color: colors.textSecondary }, isFirst && styles.hikesLabelFirst]}>
          {entry.total_hikes === 1 ? 'hike' : 'hikes'}
        </Text>
      </View>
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
  header: {
    marginBottom: 20,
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
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  listWrap: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.card,
  },
  rowFirst: {
    backgroundColor: COLORS.forest,
    borderColor: COLORS.forest,
    paddingVertical: 18,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeFirst: {
    backgroundColor: COLORS.lime,
  },
  rankText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  info: {
    flex: 1,
  },
  username: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  usernameFirst: {
    color: COLORS.textOnDark,
    fontSize: 17,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  sub: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  subFirst: {
    color: COLORS.textOnDarkMuted,
  },
  countPill: {
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  countPillFirst: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.2)',
  },
  hikes: {
    color: COLORS.forest,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 19,
  },
  hikesFirst: {
    color: COLORS.lime,
  },
  hikesLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  hikesLabelFirst: {
    color: COLORS.textOnDarkMuted,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
