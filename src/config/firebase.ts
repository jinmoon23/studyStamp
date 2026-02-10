import { getApp, getApps, initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Firebase configuration
export const firebaseConfig = {
  apiKey: 'AIzaSyAVsQpHlMsiORRGbFPftl3k4ZYT-y9drpI',
  authDomain: 'studyproof-53c22.firebaseapp.com',
  projectId: 'studyproof-53c22',
  storageBucket: 'studyproof-53c22.firebasestorage.app',
  messagingSenderId: '873751063617',
  appId: '1:873751063617:ios:bc8a5f3900e39cc4276ac0',
  databaseURL: 'https://studyproof-53c22-default-rtdb.asia-southeast1.firebasedatabase.app',
};

// Initialize Firebase (JS SDK)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export { app };

// Realtime Database
export const database = getDatabase(app);

// Google Sign-In iOS Client ID (from GoogleService-Info.plist)
export const GOOGLE_IOS_CLIENT_ID = '873751063617-gqtnglu8bfkqtv219tpbbg2luebodq8f.apps.googleusercontent.com';

// Check if Firebase is configured
export function isFirebaseConfigured(): boolean {
  return getApps().length > 0;
}
