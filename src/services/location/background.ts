import { useSessionStore } from '@/src/stores/sessionStore';
import type { GpsSnapshot } from '@/src/types';
import { BACKGROUND_LOCATION_TASK } from '@/src/utils/constants';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

// ============================================
// Background Location Tracking
// Periodically captures GPS snapshots during active sessions
// ============================================

/**
 * Define the background location task handler
 * Wrapped in try-catch for Expo Go compatibility
 */
try {
  TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }: any) => {
    if (error) {
      console.error('[BgLocation] Task error:', error.message);
      return;
    }

    if (data?.locations) {
      const locations: Location.LocationObject[] = data.locations;
      const store = useSessionStore.getState();

      if (!store.currentSession) return;

      for (const loc of locations) {
        const snapshot: GpsSnapshot = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          accuracy: loc.coords.accuracy,
          altitude: loc.coords.altitude,
          timestamp: loc.timestamp,
          mocked: (loc as any).mocked ?? false,
        };

        store.addGpsSnapshot(snapshot);
        console.log(
          `[BgLocation] Snapshot: ${snapshot.latitude.toFixed(4)}, ${snapshot.longitude.toFixed(4)} acc=${snapshot.accuracy?.toFixed(0)}m`
        );
      }
    }
  });
} catch (e) {
  console.warn('[BgLocation] Failed to define task (Expo Go?):', e);
}

/**
 * Start background location tracking for a study session
 */
export async function startBackgroundTracking(): Promise<boolean> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(
      BACKGROUND_LOCATION_TASK
    );
    if (isRegistered) {
      console.log('[BgLocation] Already tracking');
      return true;
    }

    const locationOptions: Location.LocationOptions & Record<string, any> = {
      accuracy: Location.Accuracy.High,
      timeInterval: 5 * 60 * 1000, // every 5 minutes
      distanceInterval: 50, // or every 50 meters
      deferredUpdatesInterval: 5 * 60 * 1000,
      showsBackgroundLocationIndicator: true,
    };

    // foregroundService is Android-only and may crash in Expo Go
    if (Platform.OS === 'android') {
      locationOptions.foregroundService = {
        notificationTitle: 'StudyProof 학습 중',
        notificationBody: '백그라운드에서 위치를 검증하고 있습니다',
        notificationColor: '#4F46E5',
      };
    }

    await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, locationOptions);

    console.log('[BgLocation] Started tracking');
    return true;
  } catch (error) {
    console.error('[BgLocation] Failed to start:', error);
    return false;
  }
}

/**
 * Stop background location tracking
 */
export async function stopBackgroundTracking(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(
      BACKGROUND_LOCATION_TASK
    );
    if (isRegistered) {
      await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      console.log('[BgLocation] Stopped tracking');
    }
  } catch (error) {
    console.error('[BgLocation] Failed to stop:', error);
  }
}

/**
 * Check if background tracking is currently active
 */
export async function isBackgroundTrackingActive(): Promise<boolean> {
  return TaskManager.isTaskRegisteredAsync(BACKGROUND_LOCATION_TASK);
}
