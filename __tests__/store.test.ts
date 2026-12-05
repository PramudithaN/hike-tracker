import AsyncStorage from '@react-native-async-storage/async-storage';
import { useHikeStore } from '@/store';
import type { Hike } from '@/types';

const sampleHike: Hike = {
  id: 'hike-1',
  user_id: 'user-1',
  status: 'active',
  start_time: '2026-12-05T06:00:00.000Z',
  summit_time: null,
  end_time: null,
  elapsed_seconds: null,
  summit_elapsed_seconds: null,
  start_latitude: 7.2906,
  start_longitude: 80.6337,
  summit_latitude: null,
  summit_longitude: null,
  end_latitude: null,
  end_longitude: null,
  distance_km: null,
  elevation_gain_m: null,
  created_at: '2026-12-05T06:00:00.000Z',
};

describe('useHikeStore', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
    useHikeStore.getState().resetHike();
  });

  afterEach(() => {
    useHikeStore.getState().stopTimer();
    jest.useRealTimers();
  });

  it('tracks active hike status and timer ticks', () => {
    const store = useHikeStore.getState();
    store.setActiveHike(sampleHike);
    store.setStatus('active');
    store.startTimer();

    jest.advanceTimersByTime(3000);

    const updated = useHikeStore.getState();
    expect(updated.activeHike?.id).toBe('hike-1');
    expect(updated.status).toBe('active');
    expect(updated.elapsedSeconds).toBe(3);
  });

  it('resets hike state cleanly', () => {
    const store = useHikeStore.getState();
    store.setActiveHike(sampleHike);
    store.setStatus('summited');
    store.startTimer();
    jest.advanceTimersByTime(2000);

    store.resetHike();

    const reset = useHikeStore.getState();
    expect(reset.activeHike).toBeNull();
    expect(reset.status).toBe('idle');
    expect(reset.elapsedSeconds).toBe(0);
    expect(reset._intervalId).toBeNull();
  });

  it('pauses and resumes without losing elapsed time', () => {
    const store = useHikeStore.getState();
    store.setActiveHike(sampleHike);
    store.setStatus('active');
    store.startTimer();

    jest.advanceTimersByTime(4000);
    expect(useHikeStore.getState().elapsedSeconds).toBe(4);

    store.pauseTimer();
    expect(useHikeStore.getState().isPaused).toBe(true);

    jest.advanceTimersByTime(5000);
    expect(useHikeStore.getState().elapsedSeconds).toBe(4);

    store.resumeTimer();
    expect(useHikeStore.getState().isPaused).toBe(false);
    jest.advanceTimersByTime(3000);
    expect(useHikeStore.getState().elapsedSeconds).toBe(7);
  });
});
