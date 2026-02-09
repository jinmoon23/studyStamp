import { GOOGLE_WEB_CLIENT_ID } from '@/src/config/firebase';
import { useAuthStore } from '@/src/stores/authStore';
import type { User } from '@/src/types';
import auth from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// ============================================
// Firebase Auth Service
// Google Sign-In + Firebase Auth + Guest fallback
// ============================================

// Configure Google Sign-In
GoogleSignin.configure({
  iosClientId: GOOGLE_WEB_CLIENT_ID,
});

/**
 * Convert Firebase user to app User type
 */
function firebaseUserToAppUser(fbUser: { uid: string; displayName: string | null; email: string | null; photoURL: string | null }): User {
  const now = Date.now();
  const existing = useAuthStore.getState().user;
  return {
    uid: fbUser.uid,
    displayName: fbUser.displayName,
    email: fbUser.email,
    photoURL: fbUser.photoURL,
    walletAddress: existing?.walletAddress ?? null,
    totalStudySeconds: existing?.totalStudySeconds ?? 0,
    streakDays: existing?.streakDays ?? 0,
    longestStreak: existing?.longestStreak ?? 0,
    lastStudyDate: existing?.lastStudyDate ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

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
 * Sign in with Google via @react-native-google-signin + Firebase Auth
 */
export async function signInWithGoogle(): Promise<User | null> {
  try {
    // Check if Google Play Services are available (Android)
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    // Trigger Google Sign-In flow
    const response = await GoogleSignin.signIn();

    if (!response.data?.idToken) {
      console.error('[Auth] No ID token from Google Sign-In');
      return null;
    }

    // Create Firebase credential with Google ID token
    const googleCredential = auth.GoogleAuthProvider.credential(response.data.idToken);

    // Sign in to Firebase with the credential
    const userCredential = await auth().signInWithCredential(googleCredential);
    const fbUser = userCredential.user;

    console.log('[Auth] Google Sign-In success:', fbUser.email);

    // Convert to app User and save to store
    const appUser = firebaseUserToAppUser(fbUser);
    useAuthStore.getState().setUser(appUser);

    return appUser;
  } catch (error: any) {
    console.error('[Auth] Google Sign-In error:', error);
    throw error;
  }
}

/**
 * Sign in with Apple (placeholder)
 */
export async function signInWithApple(): Promise<User | null> {
  // TODO: Implement with expo-apple-authentication + Firebase Auth
  throw new Error('Apple Sign-In은 아직 구현되지 않았습니다.');
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<void> {
  try {
    // Sign out from Firebase
    if (auth().currentUser) {
      await auth().signOut();
    }
    // Sign out from Google
    try {
      await GoogleSignin.signOut();
    } catch (_) {
      // Google sign out may fail if not signed in with Google
    }
  } catch (error) {
    console.error('[Auth] Sign out error:', error);
  }
  // Always reset local state
  useAuthStore.getState().reset();
}

/**
 * Check and restore auth state on app startup
 */
export async function checkAuthState(): Promise<void> {
  const store = useAuthStore.getState();

  // Check if Firebase has a current user
  const fbUser = auth().currentUser;
  if (fbUser) {
    const appUser = firebaseUserToAppUser(fbUser);
    store.setUser(appUser);
    return;
  }

  // Check if we have a locally persisted user (guest)
  if (store.user) {
    store.setStatus('authenticated');
  } else {
    store.setStatus('unauthenticated');
  }
}
