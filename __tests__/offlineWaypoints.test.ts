import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  enqueueWaypoints,
  flushWaypointQueue,
  getPersistedActiveHikeId,
  getQueuedWaypoints,
  setPersistedActiveHikeId,
  submitWaypointsWithRetry,
} from '@/lib/utils/offlineWaypoints';
import * as queries from '@/lib/supabase/queries';

jest.mock('@/lib/supabase/queries', () => ({
  insertWaypoints: jest.fn(),
}));

const mockInsertWaypoints = queries.insertWaypoints as jest.MockedFunction<typeof queries.insertWaypoints>;

describe('offlineWaypoints', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('persists and clears active hike id', async () => {
    expect(await getPersistedActiveHikeId()).toBeNull();
    await setPersistedActiveHikeId('hike-123');
    expect(await getPersistedActiveHikeId()).toBe('hike-123');
    await setPersistedActiveHikeId(null);
    expect(await getPersistedActiveHikeId()).toBeNull();
  });

  it('queues waypoints when offline and flushes when back online', async () => {
    mockInsertWaypoints.mockRejectedValueOnce(new Error('Network request failed'));

    const sent = await submitWaypointsWithRetry('hike-1', [
      { latitude: 7.1, longitude: 80.1, type: 'track' },
    ]);

    expect(sent).toBe(false);
    const queued = await getQueuedWaypoints();
    expect(queued).toHaveLength(1);
    expect(queued[0].hikeId).toBe('hike-1');
    expect(queued[0].points).toHaveLength(1);

    mockInsertWaypoints.mockResolvedValue(undefined);
    const result = await flushWaypointQueue();

    expect(result).toEqual({ flushed: 1, remaining: 0 });
    expect(await getQueuedWaypoints()).toEqual([]);
  });

  it('preserves remaining batches in order if flush fails partway', async () => {
    await enqueueWaypoints('hike-1', [{ latitude: 7.1, longitude: 80.1 }]);
    await enqueueWaypoints('hike-2', [{ latitude: 7.2, longitude: 80.2 }]);

    mockInsertWaypoints
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('Offline again'));

    const result = await flushWaypointQueue();

    expect(result).toEqual({ flushed: 1, remaining: 1 });
    const remaining = await getQueuedWaypoints();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].hikeId).toBe('hike-2');
  });
});
