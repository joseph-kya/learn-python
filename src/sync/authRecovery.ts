/** Small storage-safe auth error & session hint helpers shared by client and controller. */
export const ACCOUNT_HINT_KEY = "learn-python:account-hint:v1";

const POPUP_BLOCKED = new Set(["auth/popup-blocked"]);
const POPUP_CLOSED = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/user-cancelled",
]);

export function authErrorCode(e: unknown): string {
  return typeof (e as { code?: unknown } | null)?.code === "string"
    ? (e as { code: string }).code
    : "";
}

export function isPopupRetryable(e: unknown): boolean {
  const code = authErrorCode(e);
  return POPUP_BLOCKED.has(code) || POPUP_CLOSED.has(code);
}

export function friendlyAuthError(e: unknown): string {
  const code = authErrorCode(e);
  if (POPUP_BLOCKED.has(code)) {
    return "Popup was blocked by the browser. Allow popups and try again.";
  }
  if (POPUP_CLOSED.has(code)) {
    return "Sign-in popup was closed. Try again when ready.";
  }
  if (code === "auth/network-request-failed") {
    return "No connection. Try again when you’re online.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This address isn’t authorized for sign-in.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Try again in a moment.";
  }
  return "Sign-in failed. Please try again.";
}

export function readAccountHint(): boolean {
  try {
    return localStorage.getItem(ACCOUNT_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeAccountHint(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(ACCOUNT_HINT_KEY, "1");
    else localStorage.removeItem(ACCOUNT_HINT_KEY);
  } catch {
    /* storage blocked */
  }
}
