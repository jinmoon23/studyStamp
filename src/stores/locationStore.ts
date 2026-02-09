import { create } from 'zustand';
import type { GpsSnapshot, StudySpot } from '@/src/types';

interface LocationState {
  // Permissions
  foregroundPermission: boolean;
  backgroundPermission: boolean;

  // Current location
  currentLocation: GpsSnapshot | null;

  // Study spots
  nearbySpots: StudySpot[];
  checkedInSpot: StudySpot | null;

  // Actions
  setForegroundPermission: (granted: boolean) => void;
  setBackgroundPermission: (granted: boolean) => void;
  setCurrentLocation: (location: GpsSnapshot | null) => void;
  setNearbySpots: (spots: StudySpot[]) => void;
  setCheckedInSpot: (spot: StudySpot | null) => void;
  reset: () => void;
}

export const useLocationStore = create<LocationState>()((set) => ({
  foregroundPermission: false,
  backgroundPermission: false,
  currentLocation: null,
  nearbySpots: [],
  checkedInSpot: null,

  setForegroundPermission: (granted) =>
    set({ foregroundPermission: granted }),

  setBackgroundPermission: (granted) =>
    set({ backgroundPermission: granted }),

  setCurrentLocation: (location) => set({ currentLocation: location }),

  setNearbySpots: (spots) => set({ nearbySpots: spots }),

  setCheckedInSpot: (spot) => set({ checkedInSpot: spot }),

  reset: () =>
    set({
      currentLocation: null,
      nearbySpots: [],
      checkedInSpot: null,
    }),
}));
