import type { User, StudySession, StudySpot, Badge } from '@/src/types';
import { COLLECTIONS } from '@/src/utils/constants';

// ============================================
// Firestore Service
// Phase 2: Local-first implementation
// Data is stored in Zustand (persisted to AsyncStorage)
// Will sync to Firestore when Firebase is configured
// ============================================

/**
 * Save or update user profile
 */
export async function saveUserProfile(user: User): Promise<void> {
  // TODO: Firestore write to users/{uid}
  console.log(`[Firestore] Saving user profile: ${user.uid}`);
}

/**
 * Get user profile by UID
 */
export async function getUserProfile(uid: string): Promise<User | null> {
  // TODO: Firestore read from users/{uid}
  console.log(`[Firestore] Getting user profile: ${uid}`);
  return null;
}

/**
 * Save study session
 */
export async function saveSession(session: StudySession): Promise<void> {
  // TODO: Firestore write to sessions/{sessionId}
  console.log(`[Firestore] Saving session: ${session.id}`);
}

/**
 * Get user sessions
 */
export async function getUserSessions(
  uid: string,
  limit: number = 20
): Promise<StudySession[]> {
  // TODO: Firestore query sessions where userId == uid
  console.log(`[Firestore] Getting sessions for: ${uid}, limit: ${limit}`);
  return [];
}

/**
 * Get nearby study spots
 */
export async function getNearbyStudySpots(
  latitude: number,
  longitude: number,
  radiusMeters: number = 500
): Promise<StudySpot[]> {
  // TODO: Firestore geospatial query on studySpots collection
  console.log(`[Firestore] Getting nearby spots at ${latitude},${longitude} r=${radiusMeters}m`);

  // Return seed data for MVP testing
  return getSeedStudySpots(latitude, longitude);
}

/**
 * Get user badges
 */
export async function getUserBadges(uid: string): Promise<Badge[]> {
  // TODO: Firestore query badges where userId == uid
  console.log(`[Firestore] Getting badges for: ${uid}`);
  return [];
}

/**
 * Update user stats (totalStudySeconds, streakDays)
 */
export async function updateUserStats(
  uid: string,
  updates: { totalStudySeconds?: number; streakDays?: number; longestStreak?: number; lastStudyDate?: string }
): Promise<void> {
  // TODO: Firestore update users/{uid} with stats
  console.log(`[Firestore] Updating user stats: ${uid}`, updates);
}

// ============================================
// Seed Data for MVP Testing
// ============================================

function getSeedStudySpots(lat: number, lng: number): StudySpot[] {
  // Generate test spots near the current location
  return [
    {
      id: 'spot_1',
      name: '스타벅스 강남역점',
      category: 'cafe',
      latitude: lat + 0.001,
      longitude: lng + 0.001,
      radius: 100,
      address: '서울특별시 강남구 테헤란로 101',
      isActive: true,
    },
    {
      id: 'spot_2',
      name: '강남도서관',
      category: 'library',
      latitude: lat - 0.002,
      longitude: lng + 0.002,
      radius: 150,
      address: '서울특별시 강남구 선릉로 610',
      isActive: true,
    },
    {
      id: 'spot_3',
      name: '투썸플레이스 역삼점',
      category: 'cafe',
      latitude: lat + 0.003,
      longitude: lng - 0.001,
      radius: 100,
      address: '서울특별시 강남구 역삼로 220',
      isActive: true,
    },
  ];
}
