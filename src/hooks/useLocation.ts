import { useEffect, useCallback, useState } from 'react';
import { useLocationStore } from '@/src/stores/locationStore';
import {
  checkPermissions,
  requestForegroundPermission,
  requestBackgroundPermission,
  getCurrentLocation,
} from '@/src/services/location/permissions';
import { getNearbyStudySpots } from '@/src/services/firebase/firestore';
import { NEARBY_RADIUS } from '@/src/types';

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
  const [error, setError] = useState<string | null>(null);

  // Check permissions on mount
  useEffect(() => {
    checkPermissions();
  }, []);

  // Refresh current location and nearby spots
  const refreshLocation = useCallback(async () => {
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

  return {
    foregroundPermission,
    backgroundPermission,
    currentLocation,
    nearbySpots,
    checkedInSpot,
    isLoading,
    error,
    requestForegroundPermission,
    requestBackgroundPermission,
    refreshLocation,
  };
}
