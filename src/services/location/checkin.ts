import { useLocationStore } from '@/src/stores/locationStore';
import { getCurrentLocation } from './permissions';
import { isWithinGeofence, isMockedLocation } from './validation';
import type { StudySpot, GpsSnapshot } from '@/src/types';

// ============================================
// Check-in Service
// Validates user presence at a study spot
// ============================================

export interface CheckInResult {
  success: boolean;
  spot: StudySpot | null;
  snapshot: GpsSnapshot | null;
  error: string | null;
}

/**
 * Attempt to check in to a study spot
 * Validates GPS position and accuracy
 */
export async function checkInToSpot(spot: StudySpot): Promise<CheckInResult> {
  try {
    const location = await getCurrentLocation();

    if (!location) {
      return {
        success: false,
        spot: null,
        snapshot: null,
        error: '현재 위치를 가져올 수 없습니다. 위치 권한을 확인해주세요.',
      };
    }

    const snapshot: GpsSnapshot = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy,
      altitude: location.coords.altitude,
      timestamp: location.timestamp,
      mocked: (location as any).mocked ?? false,
    };

    // Check for mocked location
    if (isMockedLocation(snapshot)) {
      return {
        success: false,
        spot,
        snapshot,
        error: '모의 위치가 감지되었습니다. 실제 위치에서 체크인해주세요.',
      };
    }

    // Check GPS accuracy (reject if too inaccurate)
    if (snapshot.accuracy !== null && snapshot.accuracy > 100) {
      return {
        success: false,
        spot,
        snapshot,
        error: `GPS 정확도가 낮습니다 (${Math.round(snapshot.accuracy)}m). 실외에서 다시 시도해주세요.`,
      };
    }

    // Check if within geofence
    if (!isWithinGeofence(snapshot.latitude, snapshot.longitude, spot)) {
      return {
        success: false,
        spot,
        snapshot,
        error: '학습 장소 범위 밖에 있습니다. 더 가까이 이동해주세요.',
      };
    }

    // Success - update store
    useLocationStore.getState().setCheckedInSpot(spot);
    useLocationStore.getState().setCurrentLocation(snapshot);

    return {
      success: true,
      spot,
      snapshot,
      error: null,
    };
  } catch (error) {
    console.error('[CheckIn] Error:', error);
    return {
      success: false,
      spot: null,
      snapshot: null,
      error: '체크인 중 오류가 발생했습니다.',
    };
  }
}

/**
 * Check out from current study spot
 */
export function checkOut(): void {
  useLocationStore.getState().setCheckedInSpot(null);
}

/**
 * Check if user is still within the checked-in spot
 */
export async function verifyStillCheckedIn(): Promise<boolean> {
  const { checkedInSpot } = useLocationStore.getState();
  if (!checkedInSpot) return false;

  const location = await getCurrentLocation();
  if (!location) return false;

  return isWithinGeofence(
    location.coords.latitude,
    location.coords.longitude,
    checkedInSpot,
    100 // extra tolerance for indoor GPS drift
  );
}
