// store/index.ts  — Zustand stores for auth and active hike
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import { DEMO_USER, isDemoModeEnabled, setDemoModeEnabled } from '@/lib/supabase/mockData';
import type { Hike } from '@/types';

// ── Auth store ───────────────────────────────────────────────────────────────

interface AuthState {
  user: User | null;
  loading: boolean;
  isDemoMode: boolean;
  listenToAuthChanges: () => () => void;
  signInDemo: () => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  isDemoMode: false,

  listenToAuthChanges: () => {
    // Seed initial session
    supabase.auth.getSession().then(({ data }) => {
      if (isDemoModeEnabled()) return;
      set({ user: data.session?.user ?? null, loading: false });
    }).catch(() => {
      if (!isDemoModeEnabled()) set({ loading: false });
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isDemoModeEnabled()) return;
      set({ user: session?.user ?? null, loading: false });
    });

    return () => subscription.unsubscribe();
  },

  signInDemo: () => {
    setDemoModeEnabled(true);
    set({ user: DEMO_USER, isDemoMode: true, loading: false });
  },

  signOut: async () => {
    if (isDemoModeEnabled()) {
      setDemoModeEnabled(false);
      set({ user: null, isDemoMode: false });
      return;
    }
    await supabase.auth.signOut();
    set({ user: null, isDemoMode: false });
  },
}));

// ── Hike store ───────────────────────────────────────────────────────────────

type HikeStatus = 'idle' | 'active' | 'summited';

interface HikeState {
  activeHike: Hike | null;
  status: HikeStatus;
  elapsedSeconds: number;
  isPaused: boolean;
  pausedDurationMs: number;
  lastResumedAtMs: number | null;
  _intervalId: ReturnType<typeof setInterval> | null;
  setActiveHike: (hike: Hike) => void;
  setStatus: (status: HikeStatus) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => void;
  resetHike: () => void;
}

function computeElapsedSeconds(pausedDurationMs: number, lastResumedAtMs: number | null): number {
  const activeMs = lastResumedAtMs ? Math.max(0, Date.now() - lastResumedAtMs) : 0;
  return Math.floor((pausedDurationMs + activeMs) / 1000);
}

export const useHikeStore = create<HikeState>()(
  persist(
    (set, get) => ({
      activeHike: null,
      status: 'idle',
      elapsedSeconds: 0,
      isPaused: false,
      pausedDurationMs: 0,
      lastResumedAtMs: null,
      _intervalId: null,

      setActiveHike: (hike) => set({ activeHike: hike }),
      setStatus: (status) => set({ status }),

      startTimer: () => {
        const existing = get()._intervalId;
        if (existing) clearInterval(existing);

        const state = get();
        const lastResumedAtMs = state.isPaused ? null : (state.lastResumedAtMs ?? Date.now());
        const elapsedSeconds = computeElapsedSeconds(state.pausedDurationMs, lastResumedAtMs);

        const id = setInterval(() => {
          const s = get();
          if (s.isPaused || !s.lastResumedAtMs) return;
          set({ elapsedSeconds: computeElapsedSeconds(s.pausedDurationMs, s.lastResumedAtMs) });
        }, 1000);

        set({ lastResumedAtMs, elapsedSeconds, _intervalId: id });
      },

      pauseTimer: () => {
        const state = get();
        if (state.isPaused) return;
        const id = state._intervalId;
        if (id) clearInterval(id);
        const accumulatedMs =
          state.pausedDurationMs +
          (state.lastResumedAtMs ? Math.max(0, Date.now() - state.lastResumedAtMs) : 0);

        set({
          isPaused: true,
          pausedDurationMs: accumulatedMs,
          lastResumedAtMs: null,
          elapsedSeconds: Math.floor(accumulatedMs / 1000),
          _intervalId: null,
        });
      },

      resumeTimer: () => {
        const state = get();
        if (!state.isPaused) return;
        set({ isPaused: false, lastResumedAtMs: Date.now() });
        get().startTimer();
      },

      stopTimer: () => {
        const id = get()._intervalId;
        if (id) clearInterval(id);
        set({ _intervalId: null });
      },

      resetHike: () => {
        const id = get()._intervalId;
        if (id) clearInterval(id);
        set({
          activeHike: null,
          status: 'idle',
          elapsedSeconds: 0,
          isPaused: false,
          pausedDurationMs: 0,
          lastResumedAtMs: null,
          _intervalId: null,
        });
      },
    }),
    {
      name: '@trailmark/hike-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        activeHike: state.activeHike,
        status: state.status,
        elapsedSeconds: state.elapsedSeconds,
        isPaused: state.isPaused,
        pausedDurationMs: state.pausedDurationMs,
        lastResumedAtMs: state.lastResumedAtMs,
      }),
    },
  ),
);

// ── Theme store ──────────────────────────────────────────────────────────────

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: (currentlyDark: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      setThemeMode: (themeMode) => set({ themeMode }),
      toggleTheme: (currentlyDark) => set({ themeMode: currentlyDark ? 'light' : 'dark' }),
    }),
    {
      name: '@trailmark/theme-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
