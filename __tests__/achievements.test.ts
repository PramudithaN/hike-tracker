import { evaluateAchievements, formatElapsed } from '@/lib/utils/achievements';
import * as queries from '@/lib/supabase/queries';
import type { Hike, UserProfile } from '@/types';

jest.mock('@/lib/supabase/queries', () => ({
  insertAchievement: jest.fn(),
}));

const mockInsertAchievement = queries.insertAchievement as jest.MockedFunction<
  typeof queries.insertAchievement
>;

const baseProfile: UserProfile = {
  id: 'user-1',
  username: 'trailrunner',
  avatar_url: null,
  total_hikes: 1,
  total_distance_km: 12,
  created_at: '2026-01-01T00:00:00.000Z',
};

const baseHike: Hike = {
  id: 'hike-1',
  user_id: 'user-1',
  status: 'completed',
  start_time: '2026-12-05T06:00:00.000Z',
  summit_time: null,
  end_time: '2026-12-05T06:20:00.000Z',
  elapsed_seconds: 1200,
  summit_elapsed_seconds: null,
  start_latitude: 7.0,
  start_longitude: 80.0,
  summit_latitude: null,
  summit_longitude: null,
  end_latitude: 7.1,
  end_longitude: 80.1,
  distance_km: 10.5,
  elevation_gain_m: 350,
  created_at: '2026-12-05T06:00:00.000Z',
};

describe('achievements', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('formats elapsed seconds as MM:SS and HH:MM:SS', () => {
    expect(formatElapsed(65)).toBe('01:05');
    expect(formatElapsed(3661)).toBe('1:01:01');
  });

  it('evaluates newly unlocked achievements and skips already earned ones', async () => {
    mockInsertAchievement.mockResolvedValue(undefined);

    const unlocked = await evaluateAchievements(
      'user-1',
      baseHike,
      baseProfile,
      new Set(['first_hike']),
    );

    expect(unlocked).toEqual(['Speed Demon', '10K Club']);
    expect(mockInsertAchievement).toHaveBeenCalledTimes(2);
  });
});
