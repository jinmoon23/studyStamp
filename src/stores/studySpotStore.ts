import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StudySpot } from '@/src/types';

interface StudySpotState {
  // User-registered study spots
  mySpots: StudySpot[];

  // Actions
  addSpot: (spot: StudySpot) => void;
  removeSpot: (id: string) => void;
  updateSpot: (id: string, updates: Partial<StudySpot>) => void;
  toggleSpotActive: (id: string) => void;
}

export const useStudySpotStore = create<StudySpotState>()(
  persist(
    (set, get) => ({
      mySpots: [],

      addSpot: (spot) =>
        set((state) => ({
          mySpots: [...state.mySpots, spot],
        })),

      removeSpot: (id) =>
        set((state) => ({
          mySpots: state.mySpots.filter((s) => s.id !== id),
        })),

      updateSpot: (id, updates) =>
        set((state) => ({
          mySpots: state.mySpots.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        })),

      toggleSpotActive: (id) =>
        set((state) => ({
          mySpots: state.mySpots.map((s) =>
            s.id === id ? { ...s, isActive: !s.isActive } : s
          ),
        })),
    }),
    {
      name: 'study-spots',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
