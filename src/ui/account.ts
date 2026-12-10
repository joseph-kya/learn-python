import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import type { AccountController, AccountSnapshot } from "../sync/account.ts";
import type { SyncStatus } from "../sync/engine.ts";

const GOOGLE_G = `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.5z"/><path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.3-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.8v2.7A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.2 13.6a6 6 0 0 1 0-3.8V7.1H2.8a10 10 0 0 0 0 9.2l3.4-2.7z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.9.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.8 7.1l3.4 2.7C7 7.7 9.3 5.9 12 5.9z"/></svg>`;

export function syncStatusInfo(status: SyncStatus, verbose = false, now = Date.now()): { label: string; tone: SyncStatus["kind"] } {
  switch (status.kind) {
    case "syncing":
      return { label: "Syncing…", tone: "syncing" };
    case "offline":
      return { label: "Offline · will sync", tone: "offline" };
    case "error":
      return { label: "Couldn’t sync", tone: "error" };
    case "synced": {
      if (!verbose) return { label: "Synced", tone: "synced" };
      const min = Math.floor((now - status.at) / 60_000);
      if (min < 1) return { label: "Synced just now", tone: "synced" };
      if (min < 60) return { label: `Synced ${min} min ago`, tone: "synced" };
      return {
        label: `Synced ${new Date(status.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
        tone: "synced",
      };
    }
    default:
      return { label: "Not synced yet", tone: "idle" };
  }
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function avatar(name: string, photoURL: string | null): HTMLElement {
  const wrap = h("span", { class: "account-avatar", "aria-hidden": "true" }, initialsOf(name));
  if (photoURL) {
    const img = h("img", {
      class: "account-avatar-img",
      src: photoURL,
      alt: "",
      referrerpolicy: "no-referrer",
    }) as HTMLImageElement;
    img.addEventListener("error", () => {
      wrap.textContent = initialsOf(name);
    });
    wrap.replaceChildren(img);
  }
  return wrap;
}

function statusBadge(status: SyncStatus, verbose = false): HTMLElement {
  const info = syncStatusInfo(status, verbose);
  return h("span", { class: "sync-state", dataset: { tone: info.tone }, role: "status" }, info.label);
}

/** Small Apple-like popover anchored to the topbar gear button. */
export function settingsPopover(
  account: AccountController,
  onClose: () => void,
): { el: HTMLElement; destroy: () => void } {
  const body = h("div", { class: "popover-account" });

  function render(snap: AccountSnapshot) {
    if (snap.phase === "signedIn" && snap.user) {
      const { user, status } = snap;
      const errDetail =
        status.kind === "error"
          ? h(
              "div",
              { class: "popover-err-row" },
              h("span", { class: "account-err", role: "alert" }, status.message),
              h(
                "button",
                { class: "text-btn", type: "button", onclick: () => void account.syncNow() },
                "Retry",
              ),
            )
          : null;
      const nodes: HTMLElement[] = [
        h(
          "div",
          { class: "account-row" },
          avatar(user.name, user.photoURL),
          h(
            "div",
            { class: "account-meta" },
            h("span", { class: "account-name" }, user.name),
            statusBadge(status, false),
          ),
        ),
      ];
      if (errDetail) nodes.push(errDetail);
      nodes.push(
        h(
          "div",
          { class: "popover-actions" },
          h(
            "button",
            {
              class: "btn small quiet",
              type: "button",
              disabled: status.kind === "syncing",
              onclick: () => void account.syncNow(),
            },
            "Sync now",
          ),
          h(
            "button",
            {
              class: "btn small quiet",
              type: "button",
              onclick: () => void account.signOut(),
            },
            "Sign out",
          ),
        ),
      );
      body.replaceChildren(...nodes);
      return;
    }

    const busy = snap.phase === "loading" || snap.phase === "signingIn";
    const btnLabel =
      snap.phase === "loading"
        ? "Loading…"
        : snap.phase === "signingIn"
          ? "Signing in…"
          : snap.error
            ? "Try again with Google"
            : "Sign in with Google";

    body.replaceChildren(
      h(
        "button",
        {
          class: "btn account-signin",
          type: "button",
          disabled: busy,
          onclick: () => void account.signIn(),
        },
        svg(GOOGLE_G),
        btnLabel,
      ),
      snap.error
        ? h("p", { class: "account-err", role: "alert" }, snap.error)
        : h("p", { class: "popover-note" }, "Sync progress across devices."),
    );
  }

  render(account.getSnapshot());
  const unsub = account.subscribe(() => render(account.getSnapshot()));

  const el = h(
    "div",
    { class: "settings-popover", role: "dialog", "aria-label": "Account and settings" },
    body,
    h("hr", { class: "popover-sep" }),
    h(
      "a",
      {
        class: "popover-link",
        href: "#/settings",
        onclick: () => onClose(),
      },
      h("span", null, "All settings"),
      svg(icons.chevron),
    ),
  );

  return { el, destroy: unsub };
}

/** Matching Account section for the full #/settings page. Hidden when Firebase config is missing. */
export function accountSettingsSection(
  account: AccountController,
  cleanups: (() => void)[],
): HTMLElement | null {
  if (!account.available) return null;

  const card = h("div", { class: "set-card" });
  const note = h("p", { class: "notice", role: "status" });

  function render(snap: AccountSnapshot) {
    if (snap.phase === "signedIn" && snap.user) {
      const { user, status } = snap;
      card.replaceChildren(
        h(
          "div",
          { class: "set-row" },
          h(
            "div",
            { class: "account-row" },
            avatar(user.name, user.photoURL),
            h(
              "div",
              { class: "set-text" },
              h("span", { class: "set-title" }, user.name),
              user.email ? h("span", { class: "set-note" }, user.email) : null,
            ),
          ),
          h(
            "button",
            { class: "btn quiet", type: "button", onclick: () => void account.signOut() },
            "Sign out",
          ),
        ),
        h(
          "div",
          { class: "set-row" },
          h(
            "div",
            { class: "set-text" },
            h("span", { class: "set-title" }, "Sync"),
            status.kind === "error"
              ? h("span", { class: "set-note account-err", role: "alert" }, status.message)
              : h("span", { class: "set-note" }, statusBadge(status, true)),
          ),
          h(
            "button",
            {
              class: "btn",
              type: "button",
              disabled: status.kind === "syncing",
              onclick: () => void account.syncNow(),
            },
            status.kind === "error" ? "Retry" : "Sync now",
          ),
        ),
      );
      note.textContent = "Exercises, code drafts and settings sync automatically across devices.";
      note.classList.remove("account-err");
      return;
    }

    const busy = snap.phase === "loading" || snap.phase === "signingIn";
    const label =
      snap.phase === "loading"
        ? "Loading…"
        : snap.phase === "signingIn"
          ? "Signing in…"
          : snap.error
            ? "Try again"
            : "Sign in with Google";

    card.replaceChildren(
      h(
        "div",
        { class: "set-row" },
        h(
          "div",
          { class: "set-text" },
          h("span", { class: "set-title" }, "Google sync"),
          h("span", { class: "set-note" }, "Back up progress and continue on other devices."),
        ),
        h(
          "button",
          {
            class: "btn account-signin-inline",
            type: "button",
            disabled: busy,
            onclick: () => void account.signIn(),
          },
          svg(GOOGLE_G),
          label,
        ),
      ),
    );
    note.textContent = snap.error || "Optional. Python reps works fully offline without an account.";
    note.classList.toggle("account-err", Boolean(snap.error));
  }

  render(account.getSnapshot());
  cleanups.push(account.subscribe(() => render(account.getSnapshot())));

  return h(
    "section",
    { class: "set-group", "aria-labelledby": "acct-h" },
    h("h2", { id: "acct-h" }, "Account"),
    card,
    note,
  );
}
