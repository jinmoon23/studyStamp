// ============================================
// StudyProof Core Types
// ============================================

// --- User ---
export interface User {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  walletAddress: string | null;
  totalStudySeconds: number;
  streakDays: number;
  longestStreak: number;
  lastStudyDate: string | null; // ISO date string
  createdAt: number; // timestamp
  updatedAt: number;
}

// --- Study Spot ---
export interface StudySpot {
  id: string;
  name: string;
  category: 'cafe' | 'library' | 'coworking' | 'other';
  latitude: number;
  longitude: number;
  radius: number; // meters
  address: string;
  isActive: boolean;
}

// --- GPS Snapshot ---
export interface GpsSnapshot {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  timestamp: number;
  mocked: boolean;
}

// --- Session Validation ---
export interface SessionValidation {
  isValid: boolean;
  checks: {
    durationMatch: boolean;
    gpsConsistency: boolean;
    noMockDetected: boolean;
    noSpeedAnomaly: boolean;
    minSamplesReached: boolean;
    accuracyStable: boolean;
  };
  failReasons: string[];
  validatedAt: number;
}

// --- On-chain Record ---
export interface OnChainRecord {
  txHash: string;
  sessionHash: string;
  recordedAt: number;
  blockNumber: number;
}

// --- Study Session ---
export type SessionStatus =
  | 'active'
  | 'completed'
  | 'validated'
  | 'recorded'
  | 'invalid';

export interface StudySession {
  id: string;
  userId: string;
  locationId: string;
  locationName: string;
  startTime: number;
  endTime: number | null;
  duration: number; // seconds
  gpsSnapshots: GpsSnapshot[];
  status: SessionStatus;
  validation: SessionValidation | null;
  onChain: OnChainRecord | null;
  createdAt: number;
  // Crew mode fields
  crewRoomId?: string;
  multiplier?: number; // e.g. 1.5 for group study
  gameResult?: 'crew_win' | 'impostor_win' | 'classic' | null;
}

// --- Badge / SBT ---
export type BadgeType = 'HOURS_100' | 'HOURS_500' | 'HOURS_1000' | 'IMPOSTOR_HUNTER' | 'CREW_VETERAN';

export interface Badge {
  id: string;
  userId: string;
  badgeType: BadgeType;
  tokenId: number;
  txHash: string;
  contractAddress: string;
  totalHoursAtMint: number;
  mintedAt: number;
}

export const BADGE_THRESHOLDS: Record<BadgeType, number> = {
  HOURS_100: 100 * 3600,
  HOURS_500: 500 * 3600,
  HOURS_1000: 1000 * 3600,
  IMPOSTOR_HUNTER: 5,  // 5 impostors caught
  CREW_VETERAN: 50,    // 50 crew sessions
};

export const BADGE_LABELS: Record<BadgeType, string> = {
  HOURS_100: '100시간 학자',
  HOURS_500: '500시간 마스터',
  HOURS_1000: '1000시간 레전드',
  IMPOSTOR_HUNTER: '임포스터 헌터',
  CREW_VETERAN: '크루 베테랑',
};

// --- App State ---
export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

export interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  elapsed: number; // seconds
  sessionId: string | null;
}

// --- Geofencing ---
export interface GeofenceRegion {
  identifier: string;
  latitude: number;
  longitude: number;
  radius: number;
  notifyOnEnter: boolean;
  notifyOnExit: boolean;
}

// --- Constants ---
export const GEOFENCE_RADIUS = 100; // meters
export const NEARBY_RADIUS = 500; // meters
export const GPS_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes in ms
export const MIN_SESSION_DURATION = 10 * 60; // 10 minutes in seconds
export const MAX_SPEED_KMH = 30; // km/h threshold for spoofing
export const MIN_GPS_SAMPLES = 3;
export const MAX_ACCURACY_VARIANCE = 100; // meters
