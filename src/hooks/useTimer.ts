import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useSessionStore } from '@/src/stores/sessionStore';

/**
 * Timer hook that ticks every second when running
 * Handles app backgrounding by calculating elapsed time from timestamps
 */
export function useTimer() {
  const { timer, tickTimer, updateTimer } = useSessionStore();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const backgroundTimestampRef = useRef<number | null>(null);

  // Start the interval timer
  const startTicking = useCallback(() => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(() => {
      tickTimer();
    }, 1000);
  }, [tickTimer]);

  // Stop the interval timer
  const stopTicking = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        // Save timestamp when going to background
        if (timer.isRunning && !timer.isPaused) {
          backgroundTimestampRef.current = Date.now();
          stopTicking();
        }
      } else if (nextState === 'active') {
        // Calculate elapsed time while in background
        if (timer.isRunning && !timer.isPaused && backgroundTimestampRef.current) {
          const bgDuration = Math.floor(
            (Date.now() - backgroundTimestampRef.current) / 1000
          );
          updateTimer({ elapsed: timer.elapsed + bgDuration });
          backgroundTimestampRef.current = null;
          startTicking();
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [timer.isRunning, timer.isPaused, timer.elapsed, startTicking, stopTicking, updateTimer]);

  // Start/stop interval based on timer state
  useEffect(() => {
    if (timer.isRunning && !timer.isPaused) {
      startTicking();
    } else {
      stopTicking();
    }

    return () => stopTicking();
  }, [timer.isRunning, timer.isPaused, startTicking, stopTicking]);

  return {
    elapsed: timer.elapsed,
    isRunning: timer.isRunning,
    isPaused: timer.isPaused,
    sessionId: timer.sessionId,
  };
}
