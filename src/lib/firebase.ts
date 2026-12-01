import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAnalytics, isSupported, Analytics } from 'firebase/analytics';

function cleanEnvValue(val: string | undefined, fallback: string): string {
  const trimmed = val?.trim();
  if (!trimmed || /your_|placeholder|example|replace_/i.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

const rawApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '';
const apiKeyIsPlaceholder = /your_|placeholder|example|replace_/i.test(rawApiKey);
const effectiveApiKey = apiKeyIsPlaceholder ? '' : rawApiKey;

const firebaseConfig = {
  apiKey: effectiveApiKey,
  authDomain: cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, ''),
  projectId: cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, ''),
  storageBucket: cleanEnvValue(
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    ''
  ),
  messagingSenderId: cleanEnvValue(
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    ''
  ),
  appId: cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID, ''),
  measurementId: cleanEnvValue(
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    ''
  ),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.authDomain &&
    firebaseConfig.appId
);

/**
 * Checks non-secret structural consistency of client Firebase configuration
 * (e.g., mismatched sender ID vs app ID, or non-Web-API-key format).
 */
export function getFirebaseConfigWarnings(): string[] {
  const warnings: string[] = [];
  if (!firebaseConfig.apiKey) {
    warnings.push('NEXT_PUBLIC_FIREBASE_API_KEY is missing.');
    return warnings;
  }
  if (!firebaseConfig.apiKey.startsWith('AIza')) {
    warnings.push(
      'NEXT_PUBLIC_FIREBASE_API_KEY does not look like a Firebase Web API key (expected AIza... prefix). Do not place a Gemini API key in NEXT_PUBLIC_FIREBASE_API_KEY.'
    );
  }
  const appIdSender = firebaseConfig.appId.split(':')[1];
  if (
    appIdSender &&
    firebaseConfig.messagingSenderId &&
    appIdSender !== firebaseConfig.messagingSenderId
  ) {
    warnings.push(
      `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID (${firebaseConfig.messagingSenderId}) does not match the project number in NEXT_PUBLIC_FIREBASE_APP_ID (${appIdSender}). Ensure all Firebase keys come from the same Web App in Firebase Console.`
    );
  }
  return warnings;
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let analyticsInitialized = false;

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === 'undefined' || !isFirebaseConfigured) {
    return null;
  }
  if (!cachedApp) {
    cachedApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  if (cachedAuth) return cachedAuth;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  cachedAuth = getAuth(firebaseApp);
  return cachedAuth;
}

export function getFirebaseDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  cachedDb = getFirestore(firebaseApp);
  return cachedDb;
}

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (
    typeof window === 'undefined' ||
    !isFirebaseConfigured ||
    analyticsInitialized
  ) {
    return null;
  }
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp || !firebaseConfig.measurementId) return null;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    analyticsInitialized = true;
    return getAnalytics(firebaseApp);
  } catch {
    return null;
  }
}

export const app = getFirebaseApp();
export const auth = getFirebaseAuth();
export const db = getFirebaseDb();
