/**
 * Firebase entry point. Only ever loaded with a dynamic import when the user clicks Sign in
 * or already has an active session hint, so a signed-out visitor never downloads Firebase.
 */
import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type Auth,
} from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore, type Firestore } from "firebase/firestore/lite";
import { friendlyAuthError, isPopupRetryable } from "./authRecovery.ts";
import type { FirebaseSetup } from "./config.ts";
import type { CloudAdapter } from "./engine.ts";
import { firestoreAdapter } from "./firestoreAdapter.ts";

export interface AccountUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
}

export interface FirebaseClient {
  onUser(cb: (user: AccountUser | null) => void): () => void;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
  cloud: CloudAdapter;
}

export class SignInError extends Error {
  readonly retryable: boolean;

  constructor(message: string, retryable: boolean) {
    super(message);
    this.name = "SignInError";
    this.retryable = retryable;
  }
}

let instance: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;

export function createFirebaseClient(setup: FirebaseSetup): FirebaseClient {
  if (!instance) {
    const app = initializeApp(setup.config, "learn-python");
    const auth = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
    // Firestore Lite (REST, no local cache): localStorage is already our offline source of truth.
    const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
    if (setup.emulator) {
      connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    instance = { app, auth, db };
  }
  const { auth, db } = instance;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  return {
    onUser: (cb) =>
      onAuthStateChanged(auth, (u) =>
        cb(
          u
            ? {
                uid: u.uid,
                name: u.displayName || u.email || "Signed in",
                email: u.email || "",
                photoURL: u.photoURL,
              }
            : null,
        ),
      ),
    async signIn() {
      // Popup only (never redirect — redirect loops on iPhone Safari).
      try {
        await signInWithPopup(auth, provider);
      } catch (e) {
        throw new SignInError(friendlyAuthError(e), isPopupRetryable(e));
      }
    },
    signOut: () => fbSignOut(auth),
    cloud: firestoreAdapter(db),
  };
}
