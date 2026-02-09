import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthStatus, User } from '@/src/types';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  onboardingComplete: boolean;

  // Actions
  setUser: (user: User | null) => void;
  setStatus: (status: AuthStatus) => void;
  setOnboardingComplete: (complete: boolean) => void;
  updateUser: (updates: Partial<User>) => void;
  reset: () => void;
}

const initialState = {
  status: 'idle' as AuthStatus,
  user: null as User | null,
  onboardingComplete: false,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...initialState,

      setUser: (user) =>
        set({
          user,
          status: user ? 'authenticated' : 'unauthenticated',
        }),

      setStatus: (status) => set({ status }),

      setOnboardingComplete: (complete) =>
        set({ onboardingComplete: complete }),

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      reset: () => set(initialState),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        onboardingComplete: state.onboardingComplete,
      }),
    }
  )
);
