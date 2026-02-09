import { validateSession } from '@/src/services/firebase/functions';
import { startBackgroundTracking, stopBackgroundTracking } from '@/src/services/location/background';
import { checkOut } from '@/src/services/location/checkin';
import { getCurrentLocation } from '@/src/services/location/permissions';
import { useAuthStore } from '@/src/stores/authStore';
import { useLocationStore } from '@/src/stores/locationStore';
import { useSessionStore } from '@/src/stores/sessionStore';
import type { GpsSnapshot, SessionValidation, StudySession } from '@/src/types';
import { MIN_SESSION_DURATION } from '@/src/types';
import { generateSessionHash } from '@/src/utils/hash';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Session management hook
 * Handles creating, running, and ending study sessions
 */
export function useSession() {
  const { currentSession, timer, startSession, endSession, updateTimer, updateSessionInHistory } =
    useSessionStore();
  const { checkedInSpot, backgroundPermission } = useLocationStore();
  const { user } = useAuthStore();

  const [lastValidation, setLastValidation] = useState<SessionValidation | null>(null);
  const [lastSessionHash, setLastSessionHash] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);

  /**
   * Start a new study session
   */
  const beginSession = useCallback(async () => {
    if (!checkedInSpot) {
      Alert.alert('체크인 필요', '먼저 홈 탭에서 학습 장소에 체크인해주세요.');
      return false;
    }

    if (!user) {
      Alert.alert('로그인 필요', '세션을 시작하려면 로그인이 필요합니다.');
      return false;
    }

    // Get initial GPS snapshot
    const location = await getCurrentLocation();
    const initialSnapshot: GpsSnapshot | null = location
      ? {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
          altitude: location.coords.altitude,
          timestamp: location.timestamp,
          mocked: (location as any).mocked ?? false,
        }
      : null;

    const now = Date.now();
    const session: StudySession = {
      id: `session_${now}_${Math.random().toString(36).slice(2, 8)}`,
      userId: user.uid,
      locationId: checkedInSpot.id,
      locationName: checkedInSpot.name,
      startTime: now,
      endTime: null,
      duration: 0,
      gpsSnapshots: initialSnapshot ? [initialSnapshot] : [],
      status: 'active',
      validation: null,
      onChain: null,
      createdAt: now,
    };

    startSession(session);

    // Start background location tracking
    if (backgroundPermission) {
      await startBackgroundTracking();
    }

    console.log(`[Session] Started: ${session.id} at ${checkedInSpot.name}`);
    return true;
  }, [checkedInSpot, user, startSession, backgroundPermission]);

  /**
   * Pause the current session
   */
  const pauseSession = useCallback(() => {
    if (timer.isRunning && !timer.isPaused) {
      updateTimer({ isPaused: true });
      console.log('[Session] Paused');
    }
  }, [timer, updateTimer]);

  /**
   * Resume a paused session
   */
  const resumeSession = useCallback(() => {
    if (timer.isRunning && timer.isPaused) {
      updateTimer({ isPaused: false });
      console.log('[Session] Resumed');
    }
  }, [timer, updateTimer]);

  /**
   * End the current session
   */
  const finishSession = useCallback(async () => {
    if (!currentSession) return null;

    // Check minimum duration
    if (timer.elapsed < MIN_SESSION_DURATION) {
      Alert.alert(
        '세션이 너무 짧습니다',
        `최소 ${MIN_SESSION_DURATION / 60}분 이상 학습해야 유효한 세션으로 인정됩니다.\n현재: ${Math.floor(timer.elapsed / 60)}분`,
        [
          { text: '계속 학습', style: 'cancel' },
          {
            text: '그래도 종료',
            style: 'destructive',
            onPress: async () => {
              await doEndSession();
            },
          },
        ]
      );
      return null;
    }

    return await doEndSession();
  }, [currentSession, timer.elapsed]);

  const doEndSession = useCallback(async () => {
    // Save spot reference before checkout
    const spot = useLocationStore.getState().checkedInSpot;

    // Stop background tracking
    await stopBackgroundTracking();

    // Get final GPS snapshot
    const location = await getCurrentLocation();
    if (location) {
      useSessionStore.getState().addGpsSnapshot({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        altitude: location.coords.altitude,
        timestamp: location.timestamp,
        mocked: (location as any).mocked ?? false,
      });
    }

    // End session in store (moves to history)
    endSession();

    // Check out from spot
    checkOut();

    console.log('[Session] Ended');

    // Get the completed session
    const { recentSessions } = useSessionStore.getState();
    const completedSession = recentSessions[0] ?? null;

    if (completedSession) {
      // Run off-chain validation
      try {
        const validation = await validateSession(completedSession, spot);
        setLastValidation(validation);

        // Generate session hash
        const hash = await generateSessionHash(completedSession);
        setLastSessionHash(hash);

        // Update session in history with validation result
        updateSessionInHistory(completedSession.id, {
          validation,
          status: validation.isValid ? 'validated' : 'invalid',
        });

        setShowValidation(true);
        console.log(`[Session] Validation: ${validation.isValid ? 'VALID' : 'INVALID'}, hash: ${hash.slice(0, 18)}...`);
      } catch (err) {
        console.error('[Session] Validation error:', err);
      }
    }

    return completedSession;
  }, [endSession, updateSessionInHistory]);

  const dismissValidation = useCallback(() => {
    setShowValidation(false);
  }, []);

  return {
    currentSession,
    timer,
    isActive: timer.isRunning,
    isPaused: timer.isPaused,
    elapsed: timer.elapsed,
    lastValidation,
    lastSessionHash,
    showValidation,
    beginSession,
    pauseSession,
    resumeSession,
    finishSession,
    dismissValidation,
  };
}
