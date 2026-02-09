import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GpsSnapshot, StudySession, TimerState } from '@/src/types';

interface SessionState {
  // Current active session
  currentSession: StudySession | null;
  timer: TimerState;

  // History
  recentSessions: StudySession[];

  // Actions
  startSession: (session: StudySession) => void;
  endSession: () => void;
  addGpsSnapshot: (snapshot: GpsSnapshot) => void;
  updateTimer: (updates: Partial<TimerState>) => void;
  tickTimer: () => void;
  setCurrentSession: (session: StudySession | null) => void;
  addToHistory: (session: StudySession) => void;
  updateSessionInHistory: (sessionId: string, updates: Partial<StudySession>) => void;
  reset: () => void;
}

const initialTimerState: TimerState = {
  isRunning: false,
  isPaused: false,
  elapsed: 0,
  sessionId: null,
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      currentSession: null,
      timer: initialTimerState,
      recentSessions: [],

      startSession: (session) =>
        set({
          currentSession: session,
          timer: {
            isRunning: true,
            isPaused: false,
            elapsed: 0,
            sessionId: session.id,
          },
        }),

      endSession: () => {
        const { currentSession, timer } = get();
        if (currentSession) {
          const completed: StudySession = {
            ...currentSession,
            endTime: Date.now(),
            duration: timer.elapsed,
            status: 'completed',
          };
          set((state) => ({
            currentSession: null,
            timer: initialTimerState,
            recentSessions: [completed, ...state.recentSessions].slice(0, 50),
          }));
        }
      },

      addGpsSnapshot: (snapshot) =>
        set((state) => ({
          currentSession: state.currentSession
            ? {
                ...state.currentSession,
                gpsSnapshots: [...state.currentSession.gpsSnapshots, snapshot],
              }
            : null,
        })),

      updateTimer: (updates) =>
        set((state) => ({
          timer: { ...state.timer, ...updates },
        })),

      tickTimer: () =>
        set((state) => ({
          timer: state.timer.isRunning && !state.timer.isPaused
            ? { ...state.timer, elapsed: state.timer.elapsed + 1 }
            : state.timer,
        })),

      setCurrentSession: (session) => set({ currentSession: session }),

      addToHistory: (session) =>
        set((state) => ({
          recentSessions: [session, ...state.recentSessions].slice(0, 50),
        })),

      updateSessionInHistory: (sessionId, updates) =>
        set((state) => ({
          recentSessions: state.recentSessions.map((s) =>
            s.id === sessionId ? { ...s, ...updates } : s
          ),
        })),

      reset: () =>
        set({
          currentSession: null,
          timer: initialTimerState,
          recentSessions: [],
        }),
    }),
    {
      name: 'session-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentSession: state.currentSession,
        timer: state.timer,
        recentSessions: state.recentSessions.slice(0, 10),
      }),
    }
  )
);
