import { useLocationStore } from '@/src/stores/locationStore';
import * as Location from 'expo-location';
import { Alert, Linking } from 'react-native';

/**
 * Request foreground location permission
 */
export async function requestForegroundPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  const granted = status === 'granted';
  useLocationStore.getState().setForegroundPermission(granted);

  if (!granted) {
    Alert.alert(
      '위치 권한 필요',
      '학습 장소 체크인을 위해 위치 권한이 필요합니다. 설정에서 권한을 허용해주세요.',
      [
        { text: '취소', style: 'cancel' },
        { text: '설정 열기', onPress: () => Linking.openSettings() },
      ]
    );
  }

  return granted;
}

/**
 * Request background location permission
 */
export async function requestBackgroundPermission(): Promise<boolean> {
  // Must have foreground first
  const fg = useLocationStore.getState().foregroundPermission;
  if (!fg) {
    const fgGranted = await requestForegroundPermission();
    if (!fgGranted) return false;
  }

  const { status } = await Location.requestBackgroundPermissionsAsync();
  const granted = status === 'granted';
  useLocationStore.getState().setBackgroundPermission(granted);

  if (!granted) {
    Alert.alert(
      '백그라운드 위치 권한',
      '학습 중 위치 검증을 위해 "항상 허용"이 필요합니다.\n설정에서 위치 권한을 "항상"으로 변경해주세요.',
      [
        { text: '나중에', style: 'cancel' },
        { text: '설정 열기', onPress: () => Linking.openSettings() },
      ]
    );
  }

  return granted;
}

/**
 * Check current permission status without prompting
 */
export async function checkPermissions(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  const fg = await Location.getForegroundPermissionsAsync();
  const bg = await Location.getBackgroundPermissionsAsync();

  const foreground = fg.status === 'granted';
  const background = bg.status === 'granted';

  const store = useLocationStore.getState();
  store.setForegroundPermission(foreground);
  store.setBackgroundPermission(background);

  return { foreground, background };
}

/**
 * Get current location with high accuracy
 * Always checks native permission status first to avoid Info.plist errors
 */
export async function getCurrentLocation(): Promise<Location.LocationObject | null> {
  try {
    // Always check native permission status (store state may be stale)
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('[Location] Foreground permission not granted, requesting...');
      const granted = await requestForegroundPermission();
      if (!granted) return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    useLocationStore.getState().setCurrentLocation({
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy,
      altitude: location.coords.altitude,
      timestamp: location.timestamp,
      mocked: (location as any).mocked ?? false,
    });

    return location;
  } catch (error) {
    console.error('[Location] Failed to get current position:', error);
    return null;
  }
}
