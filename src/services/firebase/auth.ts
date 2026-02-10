import { app, GOOGLE_IOS_CLIENT_ID } from '@/src/config/firebase';
import { initializeWallet } from '@/src/services/blockchain/walletService';
import { useAuthStore } from '@/src/stores/authStore';
import type { User } from '@/src/types';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import {
    signOut as firebaseSignOut,
    getAuth,
    GoogleAuthProvider,
    initializeAuth,
    onAuthStateChanged,
    signInAnonymously,
    signInWithCredential,
} from 'firebase/auth';
// @ts-ignore – getReactNativePersistence exists in RN bundle but not in TS types
import { getReactNativePersistence } from 'firebase/auth';

// ============================================
// Firebase Auth Service (JS SDK)
// Google Sign-In (native) + Firebase Auth (JS) + Guest fallback
// ============================================

// Initialize Firebase Auth with persistent storage
// Use try-catch to handle HMR / double-initialization
let firebaseAuth: ReturnType<typeof getAuth>;
try {
  firebaseAuth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
} catch (e: any) {
  // auth/already-initialized → reuse existing instance
  firebaseAuth = getAuth(app);
}

// Configure Google Sign-In
GoogleSignin.configure({
  iosClientId: GOOGLE_IOS_CLIENT_ID,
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
 * Sign in as guest (Firebase Anonymous Auth for RTDB access)
 */
export async function signInAsGuest(): Promise<User> {
  try {
    const userCredential = await signInAnonymously(firebaseAuth);
    const fbUser = userCredential.user;
    console.log('[Auth] Anonymous sign-in success:', fbUser.uid);

    const now = Date.now();
    const guestUser: User = {
      uid: fbUser.uid,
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
    useAuthStore.getState().setUser(guestUser);
    return guestUser;
  } catch (error) {
    console.error('[Auth] Anonymous sign-in failed, falling back to local:', error);
    const guestUser = createGuestUser();
    useAuthStore.getState().setUser(guestUser);
    return guestUser;
  }
}

/**
 * Sign in with Google via @react-native-google-signin + Firebase Auth (JS SDK)
 */
export async function signInWithGoogle(): Promise<User | null> {
  try {
    // Check if Google Play Services are available (Android)
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    // Trigger native Google Sign-In flow
    const response = await GoogleSignin.signIn();

    if (!response.data?.idToken) {
      console.error('[Auth] No ID token from Google Sign-In');
      return null;
    }

    // Create Firebase credential with Google ID token
    const credential = GoogleAuthProvider.credential(response.data.idToken);

    // Sign in to Firebase with the credential (JS SDK)
    const userCredential = await signInWithCredential(firebaseAuth, credential);
    const fbUser = userCredential.user;

    console.log('[Auth] Google Sign-In success:', fbUser.email);

    // Convert to app User and save to store
    const appUser = firebaseUserToAppUser(fbUser);
    useAuthStore.getState().setUser(appUser);

    // Auto-generate embedded wallet (Account Abstraction)
    try {
      await initializeWallet(fbUser.uid);
    } catch (walletErr) {
      console.warn('[Auth] Wallet auto-init failed (non-blocking):', walletErr);
    }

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
    if (firebaseAuth.currentUser) {
      await firebaseSignOut(firebaseAuth);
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

  // Listen for Firebase auth state (JS SDK)
  return new Promise<void>((resolve) => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (fbUser) => {
      unsubscribe();
      if (fbUser) {
        const appUser = firebaseUserToAppUser(fbUser);
        store.setUser(appUser);
        // Restore wallet on app startup
        initializeWallet(fbUser.uid).catch(() => {});
      } else if (store.user) {
        // Locally persisted user (guest)
        store.setStatus('authenticated');
      } else {
        store.setStatus('unauthenticated');
      }
      resolve();
    });
  });
}
