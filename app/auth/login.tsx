// app/auth/login.tsx
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  ImageBackground,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Mountain,
  ArrowUpRight,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Compass,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react-native';
import { supabase } from '@/lib/supabase/client';
import { useAuthStore } from '@/store';
import { COLORS, RADII, SHADOWS, TRAIL_IMAGES } from '@/lib/theme';

export default function LoginScreen() {
  const signInDemo = useAuthStore((s) => s.signInDemo);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);
    setInfo(null);
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp() {
    setError(null);
    setInfo(null);
    if (!email || !password || !username) {
      setError('Please fill in all fields.');
      return;
    }
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } },
      });
      if (error) throw error;

      if (!data.session) {
        setInfo('Account created! Check your email to confirm before signing in.');
        return;
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Enter your email address above first.');
      return;
    }
    try {
      setLoading(true);
      const redirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? `${window.location.origin}/auth/callback`
          : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (error) throw error;
      setInfo('Password reset email sent! Check your inbox.');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not send reset email.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.shell}>
          {/* Editorial Hero Card */}
          <View style={styles.heroWrap}>
            <ImageBackground
              source={{ uri: TRAIL_IMAGES.heroForest }}
              style={styles.heroBg}
              imageStyle={styles.heroImage}
            >
              <LinearGradient
                colors={['rgba(17,25,18,0.22)', 'rgba(17,25,18,0.88)']}
                style={styles.heroOverlay}
              >
                <View style={styles.brandRow}>
                  <View style={styles.brandBadge}>
                    <Mountain size={16} color={COLORS.charcoal} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.brandName}>TRAILMARK</Text>
                </View>

                <View style={styles.heroBottom}>
                  <View style={styles.heroPill}>
                    <Text style={styles.heroPillText}>GPS · SUMMIT LOGS</Text>
                  </View>
                  <Text style={styles.heroTitle}>Walks made{'\n'}for summits.</Text>
                  <Text style={styles.heroSub}>
                    Record routes, mark peaks, and track every kilometer on the trail.
                  </Text>
                </View>
              </LinearGradient>
            </ImageBackground>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <View style={styles.toggle}>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'signin' && styles.toggleActive]}
                onPress={() => {
                  setMode('signin');
                  setError(null);
                  setInfo(null);
                }}
                activeOpacity={0.85}
              >
                <Text style={[styles.toggleText, mode === 'signin' && styles.toggleTextActive]}>
                  Sign in
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'signup' && styles.toggleActive]}
                onPress={() => {
                  setMode('signup');
                  setError(null);
                  setInfo(null);
                }}
                activeOpacity={0.85}
              >
                <Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>
                  Sign up
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'signup' && (
              <View style={styles.inputWrap}>
                <UserIcon size={18} color={COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Username"
                  placeholderTextColor={COLORS.textMuted}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
              </View>
            )}

            <View style={styles.inputWrap}>
              <Mail size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.inputWrap}>
              <Lock size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={8}
                activeOpacity={0.7}
              >
                {showPassword ? (
                  <EyeOff size={18} color={COLORS.textMuted} />
                ) : (
                  <Eye size={18} color={COLORS.textMuted} />
                )}
              </TouchableOpacity>
            </View>

            {mode === 'signin' && (
              <TouchableOpacity
                style={styles.forgotBtn}
                onPress={handleForgotPassword}
                disabled={loading}
                activeOpacity={0.7}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.btn}
              onPress={mode === 'signin' ? handleSignIn : handleSignUp}
              disabled={loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.textOnDark} />
              ) : (
                <>
                  <Text style={styles.btnText}>
                    {mode === 'signin' ? 'Sign in' : 'Create account'}
                  </Text>
                  <View style={styles.btnIconCircle}>
                    <ArrowUpRight size={16} color={COLORS.charcoal} strokeWidth={2.4} />
                  </View>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.demoBtn}
              onPress={signInDemo}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Compass size={16} color={COLORS.forest} strokeWidth={2.1} />
              <Text style={styles.demoBtnText}>Explore Demo Mode</Text>
            </TouchableOpacity>

            {error && (
              <View style={styles.errorBox}>
                <AlertCircle size={16} color={COLORS.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {info && (
              <View style={[styles.errorBox, styles.infoBox]}>
                <CheckCircle2 size={16} color={COLORS.forest} />
                <Text style={[styles.errorText, styles.infoText]}>{info}</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
    paddingVertical: 32,
  },
  shell: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 16,
  },
  heroWrap: {
    borderRadius: RADII.lg,
    overflow: 'hidden',
    height: 240,
    backgroundColor: COLORS.forestDeep,
    ...SHADOWS.card,
  },
  heroBg: {
    flex: 1,
  },
  heroImage: {
    borderRadius: RADII.lg,
  },
  heroOverlay: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    width: 30,
    height: 30,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: COLORS.textOnDark,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  heroBottom: {
    gap: 6,
  },
  heroPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    marginBottom: 2,
  },
  heroPillText: {
    color: COLORS.lime,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heroTitle: {
    color: COLORS.textOnDark,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.pill,
    padding: 4,
    marginBottom: 18,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: COLORS.forest,
  },
  toggleText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: COLORS.textOnDark,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    paddingVertical: 14,
    fontSize: 15,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 12,
  },
  forgotText: {
    color: COLORS.forest,
    fontSize: 12,
    fontWeight: '600',
  },
  btn: {
    backgroundColor: COLORS.charcoal,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: RADII.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },
  btnText: {
    color: COLORS.textOnDark,
    fontSize: 15,
    fontWeight: '600',
  },
  btnIconCircle: {
    width: 28,
    height: 28,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBtn: {
    marginTop: 10,
    paddingVertical: 12,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.limeSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  demoBtnText: {
    color: COLORS.forest,
    fontSize: 14,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    flex: 1,
  },
  infoBox: {
    backgroundColor: COLORS.limeSoft,
  },
  infoText: {
    color: COLORS.forest,
  },
});
