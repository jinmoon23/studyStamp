import { getNearbyStudySpots } from '@/src/services/firebase/firestore';
import { checkInToSpot, checkOut as doCheckOut } from '@/src/services/location/checkin';
import {
    checkPermissions,
    getCurrentLocation,
    requestBackgroundPermission,
    requestForegroundPermission,
} from '@/src/services/location/permissions';
import { useLocationStore } from '@/src/stores/locationStore';
import type { StudySpot } from '@/src/types';
import { NEARBY_RADIUS } from '@/src/types';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';

export function useLocation() {
  const {
    foregroundPermission,
    backgroundPermission,
    currentLocation,
    nearbySpots,
    checkedInSpot,
    setNearbySpots,
  } = useLocationStore();

  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check permissions on mount and refresh location once granted
  useEffect(() => {
    (async () => {
      const perms = await checkPermissions();
      if (perms.foreground) {
        refreshLocationInner();
      }
    })();
  }, []);

  // Inner refresh (no permission gate, called after permission confirmed)
  const refreshLocationInner = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const location = await getCurrentLocation();
      if (location) {
        const spots = await getNearbyStudySpots(
          location.coords.latitude,
          location.coords.longitude,
          NEARBY_RADIUS
        );
        setNearbySpots(spots);
      } else {
        setError('위치를 가져올 수 없습니다');
      }
    } catch (err) {
      setError('위치 조회 중 오류가 발생했습니다');
      console.error('[useLocation] refreshLocation error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [setNearbySpots]);

  // Public refresh (checks permission first)
  const refreshLocation = useCallback(async () => {
    const perms = await checkPermissions();
    if (!perms.foreground) {
      const granted = await requestForegroundPermission();
      if (!granted) {
        setError('위치 권한이 필요합니다');
        return;
      }
    }
    await refreshLocationInner();
  }, [refreshLocationInner]);

  // Check in to a study spot
  const checkIn = useCallback(async (spot: StudySpot) => {
    setIsCheckingIn(true);
    setError(null);

    try {
      const result = await checkInToSpot(spot);

      if (result.success) {
        Alert.alert('체크인 완료', `${spot.name}에 체크인했습니다!\n타이머 탭에서 학습을 시작하세요.`);
      } else {
        setError(result.error);
        Alert.alert('체크인 실패', result.error ?? '알 수 없는 오류');
      }

      return result;
    } catch (err) {
      const msg = '체크인 중 오류가 발생했습니다';
      setError(msg);
      console.error('[useLocation] checkIn error:', err);
      return { success: false, spot: null, snapshot: null, error: msg };
    } finally {
      setIsCheckingIn(false);
    }
  }, []);

  // Check out from current spot
  const checkOutFromSpot = useCallback(() => {
    doCheckOut();
  }, []);

  return {
    foregroundPermission,
    backgroundPermission,
    currentLocation,
    nearbySpots,
    checkedInSpot,
    isLoading,
    isCheckingIn,
    error,
    requestForegroundPermission,
    requestBackgroundPermission,
    refreshLocation,
    checkIn,
    checkOut: checkOutFromSpot,
  };
}
