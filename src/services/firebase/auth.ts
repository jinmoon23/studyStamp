import { useAuthStore } from '@/src/stores/authStore';
import type { User } from '@/src/types';
import { isFirebaseConfigured } from '@/src/config/firebase';

// ============================================
// Firebase Auth Service
// Phase 2: Placeholder implementation
// Will integrate @react-native-firebase/auth when
// Firebase project is created in Console
// ============================================

/**
 * Create a guest user for MVP testing
 */
export function createGuestUser(): User {
  const now = Date.now();
  return {
    uid: `guest_${now}`,
    displayName: '게스트',
    email: null,
    photoURL: null,
    walletAddress: null,
    totalStudySeconds: 0,
    streakDays: 0,
    longestStreak: 0,
    lastStudyDate: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Sign in as guest (no Firebase required)
 */
export async function signInAsGuest(): Promise<User> {
  const guestUser = createGuestUser();
  const { setUser } = useAuthStore.getState();
  setUser(guestUser);
  return guestUser;
}

/**
 * Sign in with Google
 * TODO: Implement with @react-native-firebase/auth + expo-auth-session
 */
export async function signInWithGoogle(): Promise<User | null> {
  if (!isFirebaseConfigured()) {
    console.warn('[Auth] Firebase not configured. Use guest login.');
    return null;
  }
  // Placeholder - will be implemented in Phase 2 full integration
  throw new Error('Google Sign-In not yet implemented. Configure Firebase first.');
}

/**
 * Sign in with Apple
 * TODO: Implement with @react-native-firebase/auth + expo-apple-authentication
 */
export async function signInWithApple(): Promise<User | null> {
  if (!isFirebaseConfigured()) {
    console.warn('[Auth] Firebase not configured. Use guest login.');
    return null;
  }
  // Placeholder - will be implemented in Phase 2 full integration
  throw new Error('Apple Sign-In not yet implemented. Configure Firebase first.');
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<void> {
  const { reset } = useAuthStore.getState();
  reset();
}

/**
 * Check and restore auth state on app startup
 */
export async function checkAuthState(): Promise<void> {
  const { user, setStatus } = useAuthStore.getState();
  if (user) {
    setStatus('authenticated');
  } else {
    setStatus('unauthenticated');
  }
}
