import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const isConfigured = Boolean(config.apiKey && config.projectId);
const app = isConfigured ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
export const firebaseConfigured = isConfigured;

export const YOUTUBE_SCOPE = "https://www.googleapis.com/auth/youtube.upload";

export async function ensureAnonymousSession() {
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser;
  try {
    const cred = await signInAnonymously(auth);
    return cred.user;
  } catch (e) {
    console.warn("[firebase] anon sign-in failed", e.code);
    return null;
  }
}

export async function connectYouTube() {
  if (!auth) throw new Error("firebase-not-configured");
  const provider = new GoogleAuthProvider();
  provider.addScope(YOUTUBE_SCOPE);
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) throw new Error("no-access-token");
  return { accessToken: credential.accessToken, user: result.user };
}
