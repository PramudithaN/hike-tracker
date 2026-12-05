// app/(tabs)/profile.tsx — Clean editorial Profile, Username editor, & Account settings
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
  TextInput,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  User as UserIcon,
  Footprints,
  MapPin,
  Mail,
  LogOut,
  ShieldCheck,
  Pencil,
  Check,
  X,
  Moon,
} from 'lucide-react-native';
import { useAuthStore, type ThemeMode } from '@/store';
import { fetchUserProfile, updateUsername } from '@/lib/supabase/queries';
import { COLORS, RADII, SHADOWS, useAppTheme } from '@/lib/theme';
import type { UserProfile } from '@/types';

export default function ProfileScreen() {
  const { user, isDemoMode, signOut } = useAuthStore();
  const { colors, themeMode, setThemeMode } = useAppTheme();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    try {
      const p = await fetchUserProfile(user.id);
      setProfile(p);
      if (p) setDraftName(p.username);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  async function handleSaveUsername() {
    if (!user) return;
    try {
      setSaving(true);
      const updated = await updateUsername(user.id, draftName);
      setProfile(updated);
      setEditing(false);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to update username.';
      if (Platform.OS === 'web') {
        globalThis.alert?.(msg);
      } else {
        Alert.alert('Error', msg);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.('Are you sure you want to sign out?')) {
        await signOut();
      }
      return;
    }
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.lime} size="large" />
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
        <Text style={[styles.eyebrow, { color: colors.textMuted }]}>ACCOUNT</Text>
        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>Profile</Text>

        {/* Identity Card */}
        <View style={styles.identityCard}>
          <View style={styles.avatarRing}>
            <UserIcon size={34} color={COLORS.lime} strokeWidth={1.8} />
          </View>

          {editing ? (
            <View style={styles.editRow}>
              <TextInput
                style={styles.editInput}
                value={draftName}
                onChangeText={setDraftName}
                placeholder="Username"
                placeholderTextColor={COLORS.textOnDarkMuted}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.editActionBtn}
                onPress={handleSaveUsername}
                disabled={saving}
              >
                <Check size={16} color={COLORS.charcoal} strokeWidth={2.4} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={() => {
                  setEditing(false);
                  setDraftName(profile?.username ?? '');
                }}
              >
                <X size={16} color={COLORS.textOnDark} strokeWidth={2.2} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.nameRow}
              onPress={() => setEditing(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.username}>{profile?.username ?? user?.email}</Text>
              <Pencil size={14} color={COLORS.lime} />
            </TouchableOpacity>
          )}

          <Text style={styles.email}>{user?.email}</Text>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.statIconCircle}>
              <Footprints size={18} color={COLORS.textOnDark} strokeWidth={2} />
            </View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {String(profile?.total_hikes ?? 0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total hikes</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.statIconCircle}>
              <MapPin size={18} color={COLORS.textOnDark} strokeWidth={2} />
            </View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>
              {(profile?.total_distance_km ?? 0).toFixed(1)} km
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Distance</Text>
          </View>
        </View>

        {/* Details Card */}
        <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <Mail size={16} color={colors.textSecondary} />
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Email</Text>
            </View>
            <Text style={[styles.detailValue, { color: colors.textPrimary }]} numberOfLines={1}>
              {user?.email ?? '—'}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <Moon size={16} color={colors.textSecondary} />
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Theme</Text>
            </View>
            <View style={[styles.themePills, { backgroundColor: colors.surfaceMuted }]}>
              {(['system', 'light', 'dark'] as ThemeMode[]).map((m) => {
                const active = themeMode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.themePill, active && { backgroundColor: COLORS.forest }]}
                    onPress={() => setThemeMode(m)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.themePillText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {m.charAt(0).toUpperCase() + m.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <ShieldCheck size={16} color={colors.textSecondary} />
              <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Sync status</Text>
            </View>
            <View style={styles.syncPill}>
              <Text style={styles.syncPillText}>{isDemoMode ? 'Demo Mode' : 'Connected'}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.signOutBtn, { backgroundColor: colors.dangerBg }]}
          onPress={handleSignOut}
          activeOpacity={0.85}
        >
          <LogOut size={18} color={COLORS.danger} strokeWidth={2} />
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  pageTitle: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginBottom: 18,
  },
  identityCard: {
    backgroundColor: COLORS.forest,
    borderRadius: RADII.lg,
    padding: 24,
    alignItems: 'center',
    marginBottom: 14,
    ...SHADOWS.card,
  },
  avatarRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.forestDeep,
    borderWidth: 2,
    borderColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  username: {
    color: COLORS.textOnDark,
    fontSize: 20,
    fontWeight: '700',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  editInput: {
    backgroundColor: COLORS.forestDeep,
    color: COLORS.textOnDark,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontSize: 15,
    minWidth: 160,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
  },
  editActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCancelBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.forestDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  email: {
    color: COLORS.textOnDarkMuted,
    fontSize: 13,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  statIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.forest,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    ...SHADOWS.card,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    gap: 12,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  detailValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  syncPill: {
    backgroundColor: COLORS.limeSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  syncPillText: {
    color: COLORS.forest,
    fontSize: 11,
    fontWeight: '700',
  },
  themePills: {
    flexDirection: 'row',
    borderRadius: RADII.pill,
    padding: 3,
    gap: 2,
  },
  themePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  themePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.dangerBg,
  },
  signOutText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
});
