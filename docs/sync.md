# Cross-device progress sync (optional)

Google sign-in and Firestore sync are optional. Without Firebase environment variables configured, the sign-in UI is hidden, Firebase is never loaded, and progress stays in `localStorage` with JSON export/import.

## How it works

- **Local-first.** `localStorage` (`learn-python:progress:v1`) remains the source of truth.
- **Lazy SDK.** The modular Firebase SDK (`firebase/app`, `firebase/auth`, `firebase/firestore/lite`) is dynamically imported only when a learner clicks **Sign in with Google** or already has an active signed-in session hint on this browser.
- **Auth.** Uses `GoogleAuthProvider` with `signInWithPopup` (never `signInWithRedirect`, which loops on iPhone Safari). Blocked or closed popups display a clear retry prompt.
- **Firestore layout.**
  - `users/{uid}/progress/{exerciseId}` — `solved`, `attempts`, `hintsUsed`, optional `code` draft (up to 64 KiB), `solutionSeen`, `gaveUp`, `solvedAt`, `updatedAt`, and server timestamp `srv`.
  - `users/{uid}/meta/settings` — `theme`, `fontSize`, `homeGradient`, optional `last`, `updatedAt`, and `srv`.
- **Merge & writes.** Per-record last-write-wins on `updatedAt` with deterministic tie-breaking. On sign-in, local records are merged with cloud records and any local-only or newer records are uploaded in batches (up to 500 writes). Typing is debounced (never per keystroke); sync runs on sign-in, on window `focus` / `visibilitychange`, and after **Check**.
- **Security rules.** `firestore.rules` restricts reads and writes to `request.auth.uid == uid` and validates field names, types, and sizes.

## Firebase Console setup

1. Create a Firebase project (or reuse an existing one) in the [Firebase Console](https://console.firebase.google.com/).
2. **Authentication → Sign-in method:** enable **Google**.
3. **Authentication → Settings → Authorized domains:** add your production domain (e.g. `<user>.github.io`). `localhost` and `127.0.0.1` are authorized by default for local dev.
4. **Firestore Database:** create a database in production mode, then deploy `firestore.rules`:
   ```sh
   npx firebase deploy --only firestore:rules
   ```
5. **Project settings → Your apps → Web app:** register a web app and copy the six web config values.

## Environment variables

Copy `.env.example` to `.env.local` (both `.env` and `.env.local` are git-ignored) and fill in the Firebase web config:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

These values are public web-app identifiers (they are embedded in the client bundle); user data is protected by `firestore.rules` and Firebase Auth authorized domains. For CI/GitHub Pages deploys, supply the same six `VITE_FIREBASE_*` values as repository variables.

## Local emulator testing

Run merge unit tests:

```sh
npm test
```

Run end-to-end Auth + Firestore emulator tests (tests two-device LWW sync and `firestore.rules` without touching any real Firebase project; requires Java 21):

```sh
npm run test:emulator
```

To run the dev server against local emulators (`127.0.0.1:9099` and `127.0.0.1:8080`), set `VITE_FIREBASE_EMULATOR=1` in `.env.local` and start the emulators with `npx firebase emulators:start --only auth,firestore --project demo-learn-python`.
