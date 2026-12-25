// GPU-composited spring motion primitives and Liquid Glass interaction choreography.
// Imported by course.ts, dialog.ts, and mathPad.ts so Liquid Glass styles and
// motion observers always load once per app session with zero typing interference.
import "./liquid-glass.css";

/** Spring and ease-out curves shared between CSS tokens and WAAPI calls. */
export const MOTION_EASE = {
  out: "cubic-bezier(0.23, 1, 0.32, 1)",
  inOut: "cubic-bezier(0.77, 0, 0.175, 1)",
  drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
  spring: "cubic-bezier(0.22, 1, 0.36, 1)",
  springThumb: "cubic-bezier(0.34, 1.24, 0.64, 1)",
  springPop: "cubic-bezier(0.34, 1.45, 0.64, 1)",
} as const;

/** Durations (ms) — product UI stays crisp and interruptible. */
export const MOTION_DURATION = {
  press: 90,
  release: 240,
  micro: 160,
  enter: 220,
  sheet: 260,
  thumb: 320,
  check: 320,
  shake: 320,
  progress: 340,
} as const;

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function prefersReducedTransparency(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-transparency: reduce)").matches;
}

/** True while the user is interacting with a text/code input so motion stays completely out of the way. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(".cm-editor, input, textarea, select, [contenteditable]"));
}

// ---------------------------------------------------------------- cross-route course switch state

interface PendingCourseSwitch {
  from: string;
  at: number;
}
let pendingCourseSwitch: PendingCourseSwitch | null = null;

/** Record the outgoing course before switching so the newly mounted course pill slides from it. */
export function recordCourseSwitch(fromCourse: string): void {
  pendingCourseSwitch = { from: fromCourse, at: performance.now() };
}

/** Consume the outgoing course if this mount happened immediately after a switch. */
export function consumeCourseSwitch(currentCourse: string): string | null {
  const prev = pendingCourseSwitch;
  pendingCourseSwitch = null;
  if (!prev || prev.from === currentCourse) return null;
  if (performance.now() - prev.at > 600) return null;
  return prev.from;
}

// ---------------------------------------------------------------- sliding Liquid Glass segmented thumb

interface ThumbState {
  thumb: HTMLSpanElement;
  lastX: number;
  lastW: number;
  hasPos: boolean;
  anim: Animation | null;
}

const thumbRegistry = new WeakMap<HTMLElement, ThumbState>();

export interface SegmentedThumbOptions {
  /** Optional value of `data-course` / button index to FLIP from on initial mount. */
  initialFromValue?: string | null;
}

/**
 * Attach a GPU-composited sliding Liquid Glass thumb to any `.segmented` control.
 * Animates strictly via `transform: translate3d(...) scaleX(...)` (zero layout shift)
 * and cancels any in-flight animation cleanly on rapid clicks.
 */
export function attachSegmentedThumb(container: HTMLElement, opts: SegmentedThumbOptions = {}): void {
  if (thumbRegistry.has(container)) return;
  const thumb = document.createElement("span");
  thumb.className = "segmented-thumb";
  thumb.setAttribute("aria-hidden", "true");
  container.prepend(thumb);
  container.classList.add("has-thumb");

  const state: ThumbState = { thumb, lastX: 0, lastW: 0, hasPos: false, anim: null };
  thumbRegistry.set(container, state);

  const measureButton = (btn: HTMLElement) => ({
    x: btn.offsetLeft,
    w: btn.offsetWidth,
  });

  const place = (animate: boolean, explicitFromBtn?: HTMLElement | null) => {
    const active = container.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!active) {
      thumb.classList.remove("is-visible");
      state.hasPos = false;
      return;
    }

    const { x: toX, w: toW } = measureButton(active);
    if (toW <= 0) return;

    const from = explicitFromBtn ? measureButton(explicitFromBtn) : state.hasPos ? { x: state.lastX, w: state.lastW } : null;

    state.anim?.cancel();
    state.anim = null;

    thumb.style.width = `${toW}px`;
    thumb.style.transform = `translate3d(${toX}px, 0, 0)`;
    thumb.classList.add("is-visible");

    const moved = from && (Math.abs(from.x - toX) > 0.5 || Math.abs(from.w - toW) > 0.5);
    if (animate && moved && !prefersReducedMotion() && typeof thumb.animate === "function") {
      const scaleX = from.w > 0 ? from.w / toW : 1;
      state.anim = thumb.animate(
        [
          { transform: `translate3d(${from.x}px, 0, 0) scaleX(${scaleX})` },
          { transform: `translate3d(${toX}px, 0, 0) scaleX(1)` },
        ],
        {
          duration: MOTION_DURATION.thumb,
          easing: MOTION_EASE.springThumb,
        },
      );
      state.anim.onfinish = () => {
        state.anim = null;
      };
    }

    state.lastX = toX;
    state.lastW = toW;
    state.hasPos = true;
  };

  // Position once the container is attached to layout (microtask runs before paint after mountPage).
  let mountRetries = 0;
  const initialPlace = () => {
    if (!container.isConnected) {
      if (mountRetries++ < 5) requestAnimationFrame(initialPlace);
      return;
    }
    const fromBtn = opts.initialFromValue
      ? container.querySelector<HTMLElement>(`button[data-value="${CSS.escape(opts.initialFromValue)}"]`)
      : null;
    place(Boolean(fromBtn), fromBtn);
  };
  queueMicrotask(initialPlace);

  // React to aria-pressed changes inside the segmented control (e.g. settings, physics self-mark).
  const attrObserver = new MutationObserver(() => place(true));
  attrObserver.observe(container, {
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-pressed"],
  });

  // Keep pixel-aligned on viewport or font-size resize without animating.
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => {
      if (container.isConnected) place(false);
      else {
        ro.disconnect();
        attrObserver.disconnect();
      }
    });
    ro.observe(container);
  }
}

// ---------------------------------------------------------------- feedback & progress animations

const activeFeedbackAnims = new WeakMap<Element, Animation>();

function runInterruptible(el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions): Animation | null {
  if (typeof el.animate !== "function") return null;
  activeFeedbackAnims.get(el)?.cancel();
  const anim = el.animate(keyframes, options);
  activeFeedbackAnims.set(el, anim);
  anim.onfinish = () => {
    if (activeFeedbackAnims.get(el) === anim) activeFeedbackAnims.delete(el);
  };
  return anim;
}

/** Satisfying spring pop on a correct-answer checkmark and subtle confirmation rise. */
export function animatePassCheck(el: HTMLElement): void {
  if (prefersReducedMotion()) {
    runInterruptible(el, [{ opacity: 0.4 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
    return;
  }
  runInterruptible(
    el,
    [
      { opacity: 0, transform: "translate3d(0, 6px, 0)" },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ],
    { duration: MOTION_DURATION.enter, easing: MOTION_EASE.out },
  );
  const icon = el.querySelector("svg");
  if (icon) {
    runInterruptible(
      icon,
      [
        { opacity: 0, transform: "scale(0.65)" },
        { opacity: 1, transform: "scale(1.12)", offset: 0.65 },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: MOTION_DURATION.check, easing: MOTION_EASE.springPop },
    );
  }
}

/** Gentle, non-punishing horizontal slip for a wrong-answer check (never triggered while typing). */
export function animateWrongSlip(el: HTMLElement): void {
  if (prefersReducedMotion()) {
    runInterruptible(el, [{ opacity: 0.45 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
    return;
  }
  runInterruptible(
    el,
    [
      { opacity: 0.72, transform: "translate3d(0, 0, 0)" },
      { opacity: 1, transform: "translate3d(-4px, 0, 0)", offset: 0.2 },
      { transform: "translate3d(3.5px, 0, 0)", offset: 0.45 },
      { transform: "translate3d(-2px, 0, 0)", offset: 0.7 },
      { transform: "translate3d(1px, 0, 0)", offset: 0.88 },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ],
    { duration: MOTION_DURATION.shake, easing: MOTION_EASE.out },
  );
}

/** Smoothly transition a progress fill element using GPU scaleX (zero layout reflow). */
export function animateProgressFill(el: HTMLElement, ratio: number): void {
  const clamped = Math.max(0, Math.min(1, ratio));
  el.style.transformOrigin = "left center";
  el.style.transform = `scaleX(${clamped})`;
}

/** Subtle tick animation when a numeric counter updates (e.g. code size, solved tally). */
export function animateCountUpdate(el: HTMLElement): void {
  if (prefersReducedMotion()) {
    runInterruptible(el, [{ opacity: 0.55 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    return;
  }
  runInterruptible(
    el,
    [
      { opacity: 0.6, transform: "scale(0.94)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    { duration: MOTION_DURATION.micro, easing: MOTION_EASE.out },
  );
}

/** Smooth drawer / sheet entrance for Constants & SI sheets or floating panels. */
export function animateDrawerIn(el: HTMLElement): void {
  if (prefersReducedMotion()) {
    runInterruptible(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
    return;
  }
  runInterruptible(
    el,
    [
      { opacity: 0, transform: "translate3d(0, 20px, 0)" },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ],
    { duration: MOTION_DURATION.sheet, easing: MOTION_EASE.drawer },
  );
}

// ---------------------------------------------------------------- automatic ambient observer

let initialized = false;

/**
 * Boot ambient motion enhancement once per document:
 * - Enhances all `.segmented` controls with the sliding Liquid Glass thumb.
 * - Triggers pass/fail micro-animations on Physics part results (only on Check, never while typing).
 * - Animates numeric counter updates (e.g. `.size-out`) cleanly.
 */
export function initMotion(): void {
  if (initialized || typeof document === "undefined") return;
  initialized = true;

  const enhanceAllSegmented = (root: ParentNode) => {
    for (const seg of root.querySelectorAll<HTMLElement>(".segmented:not(.has-thumb)")) {
      attachSegmentedThumb(seg);
    }
  };

  if (document.body) enhanceAllSegmented(document.body);

  let lastInputAt = 0;
  document.addEventListener(
    "input",
    (e) => {
      if (!isTypingTarget(e.target)) return;
      lastInputAt = performance.now();
      // Cancel any in-flight check micro-animation near the focused input so typing stays 100% still.
      if (e.target instanceof Element) {
        const part = e.target.closest(".tw-part");
        if (part) {
          for (const el of part.querySelectorAll(".tw-field, .tw-vector, .tw-result")) {
            activeFeedbackAnims.get(el)?.cancel();
          }
        }
      }
    },
    true,
  );

  const observer = new MutationObserver((mutations) => {
    const typingRecently = performance.now() - lastInputAt < 120;
    for (const m of mutations) {
      if (m.type === "childList") {
        for (const node of m.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.matches(".segmented:not(.has-thumb)")) attachSegmentedThumb(node);
          else enhanceAllSegmented(node);
        }

        // Physics part result updated on Check (never while typing).
        if (!typingRecently && m.target instanceof HTMLElement) {
          if (m.target.classList.contains("tw-result") && m.target.childNodes.length > 0) {
            const part = m.target.closest<HTMLElement>(".tw-part");
            const state = part?.dataset.state;
            if (state === "pass") {
              animatePassCheck(m.target);
            } else if (state === "fail") {
              animateWrongSlip(m.target);
              const field = part?.querySelector<HTMLElement>(":scope > .tw-field, :scope > .tw-vector");
              if (field) animateWrongSlip(field);
            }
          } else if (m.target.classList.contains("tw-summary") && m.target.childNodes.length > 0) {
            if (m.target.classList.contains("is-pass")) animatePassCheck(m.target);
            else if (m.target.classList.contains("is-fail")) animateWrongSlip(m.target);
          } else if (m.target.classList.contains("size-out")) {
            animateCountUpdate(m.target);
          }
        }
      }
    }
  });

  const startObserving = () => {
    if (!document.body) return;
    enhanceAllSegmented(document.body);
    observer.observe(document.body, { childList: true, subtree: true });
  };

  if (document.body) startObserving();
  else document.addEventListener("DOMContentLoaded", startObserving, { once: true });
}

// Auto-initialize when imported so all routes get Liquid Glass & motion with zero main.ts edits.
initMotion();
