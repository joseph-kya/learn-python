// Hardware keyboard shortcuts for iPadOS + macOS, plus subtle keycap hints and Apple-device layouts.
import "./layout-apple.css";
import { h } from "../dom.ts";

export const isApple =
  typeof navigator !== "undefined" &&
  (/Mac|iPhone|iPad|iPod/.test(navigator.platform) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

export const MOD = isApple ? "⌘" : "Ctrl";
export const ALT = isApple ? "⌥" : "Alt";

/** Subtle keycap hint visible only on pointer/desktop/hardware-keyboard devices. */
export function kbdHint(keys: string): HTMLElement {
  return h("kbd", { class: "kbd-hint", "aria-hidden": "true" }, keys);
}

/** True when keyboard focus is inside an input, textarea, select, contenteditable, or CodeMirror editor. */
export function isEditingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable=''], [contenteditable='true'], [contenteditable='plaintext-only'], .cm-editor",
    ),
  );
}

/** Close the topmost open native <dialog> (confirm modals, enlarged figures, sheet dialogs). */
export function dismissOpenDialog(): boolean {
  const dialogs = document.querySelectorAll<HTMLDialogElement>("dialog[open]");
  if (dialogs.length === 0) return false;
  dialogs[dialogs.length - 1].close();
  return true;
}

/** Close any open non-dialog drawer or sheet (e.g. Constants & SI drawer). */
export function dismissOpenDrawer(): boolean {
  const drawer = document.querySelector<HTMLElement>(
    "[data-drawer][data-open]:not([hidden]), .constants-drawer.is-open, .constants-sheet.is-open, #constants-drawer:not([hidden]), #constants-sheet:not([hidden]), [role='dialog']:not(dialog):not([hidden]):not(.settings-popover)",
  );
  if (!drawer) return false;
  const closeBtn = drawer.querySelector<HTMLElement>(
    "[data-close], [data-drawer-close], button[aria-label*='Close' i], .drawer-close",
  );
  if (closeBtn) {
    closeBtn.click();
  } else {
    drawer.hidden = true;
    drawer.removeAttribute("data-open");
    drawer.classList.remove("is-open", "open");
  }
  return true;
}

export interface ProblemShortcutOptions {
  /** Primary action (Cmd/Ctrl+Enter): check exercise / physics twin (or go to next when solved). */
  onCheck: () => void;
  /** Secondary action (Cmd/Ctrl+Shift+Enter, or R outside editor): run Python code. */
  onRun?: () => void;
  /** Reveal next hint (H only when focus is outside editable targets). */
  onHint?: () => void;
  /** Navigate to previous problem (Alt+[, Cmd+[, Cmd+Shift+[, or P outside editor). */
  onPrev?: () => void;
  /** Navigate to next problem (Alt+], Cmd+], Cmd+Shift+], or N outside editor). */
  onNext?: () => void;
  /** Return focus to the code editor or first answer input (E outside editor). */
  onFocusEditor?: () => void;
  /** View-specific Escape handler (e.g. math pad or local sheet); return true if something closed. */
  onEscape?: () => boolean | void;
  /** Skip Cmd/Ctrl+Enter when focus is in CodeMirror because the editor's own keymap handles it. */
  editorHandlesModEnter?: boolean;
}

export function bindProblemShortcuts(opts: ProblemShortcutOptions): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target;
    const editing = isEditingTarget(target);

    // Esc: close topmost modal/enlarged figure first, then view-specific drawers (e.g. math pad), then any open sheet/drawer.
    if (e.key === "Escape") {
      if (dismissOpenDialog()) {
        e.preventDefault();
        return;
      }
      if (opts.onEscape?.() === true) {
        e.preventDefault();
        return;
      }
      if (dismissOpenDrawer()) {
        e.preventDefault();
        return;
      }
      return;
    }

    // Do not fire workspace shortcuts while a modal dialog is open.
    if (document.querySelector("dialog[open]")) return;

    // Cmd/Ctrl+Enter (Check) and Cmd/Ctrl+Shift+Enter (Run).
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key === "Enter") {
      if (opts.editorHandlesModEnter && target instanceof HTMLElement && target.closest(".cm-editor")) {
        return;
      }
      e.preventDefault();
      if (e.shiftKey && opts.onRun) opts.onRun();
      else opts.onCheck();
      return;
    }

    // Previous / Next problem: Cmd+[ / Cmd+] (with or without Shift) and Alt+[ / Alt+].
    const isLeftBracket = e.code === "BracketLeft" || e.key === "[";
    const isRightBracket = e.code === "BracketRight" || e.key === "]";
    if (isLeftBracket || isRightBracket) {
      const isCmdNav = e.metaKey && !e.ctrlKey && !e.altKey;
      // Preserve literal bracket entry via Option/AltGr on European keyboards inside editors and inputs.
      const isTypingLiteralBracket = editing && (e.key === "[" || e.key === "]");
      const isAltNav = e.altKey && !e.metaKey && !e.ctrlKey && !isTypingLiteralBracket;
      if (isCmdNav || isAltNav) {
        if (isLeftBracket && opts.onPrev) {
          e.preventDefault();
          opts.onPrev();
          return;
        }
        if (isRightBracket && opts.onNext) {
          e.preventDefault();
          opts.onNext();
          return;
        }
      }
    }

    // Single-key shortcuts: only when focus is NOT in an input, textarea, contenteditable, or CodeMirror editor.
    if (editing || e.metaKey || e.ctrlKey || e.altKey) return;

    const key = e.key.toLowerCase();
    if (key === "h" && opts.onHint) {
      e.preventDefault();
      opts.onHint();
    } else if (key === "n" && opts.onNext) {
      e.preventDefault();
      opts.onNext();
    } else if (key === "p" && opts.onPrev) {
      e.preventDefault();
      opts.onPrev();
    } else if (key === "r" && opts.onRun) {
      e.preventDefault();
      opts.onRun();
    } else if (key === "e" && opts.onFocusEditor) {
      e.preventDefault();
      opts.onFocusEditor();
    }
  };

  document.addEventListener("keydown", onKeyDown);
  return () => document.removeEventListener("keydown", onKeyDown);
}
