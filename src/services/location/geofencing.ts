import { useLocationStore } from '@/src/stores/locationStore';
import type { GeofenceRegion, StudySpot } from '@/src/types';
import { GEOFENCE_TASK } from '@/src/utils/constants';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

// ============================================
// Geofencing Service
// Monitors entry/exit of study spot regions
// ============================================

/**
 * Define the geofence task handler
 * Wrapped in try-catch for Expo Go compatibility
 */
try {
  TaskManager.defineTask(GEOFENCE_TASK, async ({ data, error }: any) => {
    if (error) {
      console.error('[Geofence] Task error:', error.message);
      return;
    }

    if (data?.eventType && data?.region) {
      const { eventType, region } = data;

      if (eventType === Location.GeofencingEventType.Enter) {
        console.log(`[Geofence] Entered region: ${region.identifier}`);
      } else if (eventType === Location.GeofencingEventType.Exit) {
        console.log(`[Geofence] Exited region: ${region.identifier}`);
      }
    }
  });
} catch (e) {
  console.warn('[Geofence] Failed to define task (Expo Go?):', e);
}

/**
 * Start monitoring geofence regions for given study spots
 */
export async function startGeofencing(spots: StudySpot[]): Promise<boolean> {
  try {
    const { backgroundPermission } = useLocationStore.getState();
    if (!backgroundPermission) {
      console.warn('[Geofence] Background permission not granted');
      return false;
    }

    const regions: GeofenceRegion[] = spots.map((spot) => ({
      identifier: spot.id,
      latitude: spot.latitude,
      longitude: spot.longitude,
      radius: spot.radius,
      notifyOnEnter: true,
      notifyOnExit: true,
    }));

    await Location.startGeofencingAsync(GEOFENCE_TASK, regions);
    console.log(`[Geofence] Started monitoring ${regions.length} regions`);
    return true;
  } catch (error) {
    console.error('[Geofence] Failed to start:', error);
    return false;
  }
}

/**
 * Stop all geofence monitoring
 */
export async function stopGeofencing(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK);
    if (isRegistered) {
      await Location.stopGeofencingAsync(GEOFENCE_TASK);
      console.log('[Geofence] Stopped monitoring');
    }
  } catch (error) {
    console.error('[Geofence] Failed to stop:', error);
  }
}

/**
 * Check if geofencing is currently active
 */
export async function isGeofencingActive(): Promise<boolean> {
  return TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK);
}
