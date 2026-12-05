// app/tabs/profile.tsx
import { type ComponentProps, useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, TextInput } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '@/store';
import { fetchUserProfile, updateUsername } from '@/lib/supabase/queries';
import type { UserProfile } from '@/types';

type MCIName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();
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
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update username.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#7ec87e" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.avatarRow}>
        <View style={styles.avatar}>
          <MaterialCommunityIcons name="account-circle-outline" size={52} color="#7ec87e" />
        </View>
        {editing ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.editInput}
              value={draftName}
              onChangeText={setDraftName}
              autoCapitalize="none"
              placeholder="Username"
              placeholderTextColor="#5a7a5a"
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveUsername} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveText}>Save</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                setDraftName(profile?.username ?? '');
                setEditing(false);
              }}
              disabled={saving}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.usernameRow} onPress={() => setEditing(true)}>
            <Text style={styles.username}>{profile?.username ?? user?.email}</Text>
            <MaterialCommunityIcons name="pencil-outline" size={16} color="#7ec87e" />
          </TouchableOpacity>
        )}
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      <View style={styles.statsRow}>
        <StatCard label="Hikes" value={String(profile?.total_hikes ?? 0)} icon="hiking" />
        <StatCard
          label="Distance"
          value={`${(profile?.total_distance_km ?? 0).toFixed(1)} km`}
          icon="map-marker-distance"
        />
      </View>

      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <MaterialCommunityIcons name="logout" size={20} color="#e57373" />
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>
    </View>
  );
}

function StatCard({ label, value, icon }: Readonly<{ label: string; value: string; icon: MCIName }>) {
  return (
    <View style={styles.statCard}>
      <MaterialCommunityIcons name={icon} size={24} color="#7ec87e" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a2e1a' },
  avatarRow: { alignItems: 'center', paddingVertical: 32 },
  avatar: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: '#0f1f0f',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    borderWidth: 2, borderColor: '#2d5a27',
  },
  usernameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  username: { color: '#fff', fontSize: 20, fontWeight: '700' },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 },
  editInput: {
    flex: 1, backgroundColor: '#0f1f0f', color: '#fff', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: '#2d5a27',
  },
  saveBtn: { backgroundColor: '#2d5a27', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  saveText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  cancelBtn: { paddingHorizontal: 10, paddingVertical: 9 },
  cancelText: { color: '#5a7a5a', fontSize: 13 },
  email: { color: '#5a7a5a', fontSize: 13, marginTop: 4 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 32 },
  statCard: {
    flex: 1, backgroundColor: '#0f1f0f', borderRadius: 14, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: '#2d5a27',
  },
  statValue: { color: '#fff', fontSize: 22, fontWeight: '700', marginTop: 6 },
  statLabel: { color: '#5a7a5a', fontSize: 12, marginTop: 2 },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 20, padding: 16, borderRadius: 12, backgroundColor: '#1f0f0f',
    borderWidth: 1, borderColor: '#5a2020',
  },
  signOutText: { color: '#e57373', fontSize: 15, fontWeight: '600' },
});
