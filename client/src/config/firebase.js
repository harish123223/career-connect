// src/config/firebase.js
// Firebase client SDK initialisation
// All values come from your Firebase project's "Web App" config

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialise Firebase app (safe to call multiple times — Firebase deduplicates)
import {googleEnabled} from './network';
const app = googleEnabled ? initializeApp(firebaseConfig) : null;

// Auth instance
export const auth = app ? getAuth(app) : null;

// Google provider with extra scopes
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Trigger Google sign-in popup and return the Firebase ID token.
 * This token is sent to our Express backend, which verifies it with
 * firebase-admin and issues our own JWT.
 */
export const signInWithGoogle = async () => {
  const result = await signInWithPopup(auth, googleProvider);
  const idToken = await result.user.getIdToken();
  return { idToken, user: result.user };
};

/**
 * Sign out from Firebase (client-side only).
 * Our JWT is also cleared in AuthContext.
 */
export const firebaseSignOut = async () => {
  if (auth) await signOut(auth);
};

export default app;
