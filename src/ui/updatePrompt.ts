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
        destroy();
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

  let raf = 0;
  let cleanupViewport: (() => void) | undefined;
  const vv = typeof window !== "undefined" ? window.visualViewport : undefined;
  if (vv) {
    const place = () => {
      raf = 0;
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      if (kb > 0) {
        el.style.setProperty("--kb", `${kb}px`);
        el.dataset.kb = "";
      } else if ("kb" in el.dataset) {
        el.style.removeProperty("--kb");
        delete el.dataset.kb;
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    place();
    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
    cleanupViewport = () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener("resize", schedule);
      vv.removeEventListener("scroll", schedule);
    };
  }

  let destroyed = false;
  const setReloading = () => {
    reloadBtn.disabled = true;
    reloadBtn.textContent = "Reloading…";
  };

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    cleanupViewport?.();
    el.remove();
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
