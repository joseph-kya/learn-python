import { h } from "../dom.ts";

export interface UpdatePromptOptions {
  onReload: () => void;
  onDismiss?: () => void;
}

export interface UpdatePromptHandle {
  el: HTMLElement;
  setReloading: () => void;
  destroy: () => void;
}

/** Build the Apple Liquid Glass update-available pill. Never steals focus from typing. */
export function createUpdatePrompt(options: UpdatePromptOptions): UpdatePromptHandle {
  const reloadBtn = h(
    "button",
    {
      class: "update-prompt-reload",
      type: "button",
      onclick: () => {
        setReloading();
        options.onReload();
      },
    },
    "Reload",
  ) as HTMLButtonElement;

  const dismissBtn = h(
    "button",
    {
      class: "update-prompt-dismiss",
      type: "button",
      "aria-label": "Dismiss update notification",
      title: "Dismiss",
      onclick: () => {
        dismissAnimated();
        options.onDismiss?.();
      },
    },
    "×",
  ) as HTMLButtonElement;

  const el = h(
    "div",
    {
      class: "update-prompt",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
    },
    h("span", { class: "update-prompt-label" }, "New version ready"),
    h("span", { class: "update-prompt-actions" }, reloadBtn, dismissBtn),
  );

  let destroyed = false;
  let leaveTimer = 0;
  const setReloading = () => {
    reloadBtn.disabled = true;
    reloadBtn.textContent = "Reloading…";
  };

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    if (leaveTimer) window.clearTimeout(leaveTimer);
    el.remove();
  };

  const dismissAnimated = () => {
    if (destroyed) return;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !el.isConnected) {
      destroy();
      return;
    }
    el.classList.add("is-leaving");
    leaveTimer = window.setTimeout(destroy, 160);
  };

  return { el, setReloading, destroy };
}

let activePrompt: UpdatePromptHandle | null = null;

/** Show (or refresh) the singleton floating update pill in document.body. */
export function showUpdatePrompt(options: UpdatePromptOptions): UpdatePromptHandle {
  hideUpdatePrompt();
  const handle = createUpdatePrompt({
    onReload: options.onReload,
    onDismiss: () => {
      if (activePrompt === handle) activePrompt = null;
      options.onDismiss?.();
    },
  });
  activePrompt = handle;
  document.body.append(handle.el);
  return handle;
}

export function hideUpdatePrompt() {
  if (!activePrompt) return;
  const current = activePrompt;
  activePrompt = null;
  current.destroy();
}
