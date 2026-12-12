import "./style.css";
import { findMeta, getCachedUnit, loadExercise, loadUnit, ordered, prefetchUnit, unitMetas, type Located } from "./content.ts";
import { h, svg } from "./dom.ts";
import { icons } from "./icons.ts";
import { runner, type RunnerState } from "./py/runner.ts";
import { getCourse, setCourse } from "./physics/progress.ts";
import { applySettings, onRemoteSync, progress } from "./store.ts";
import { readAccountHint } from "./sync/authRecovery.ts";
import { firebaseSetup } from "./sync/config.ts";
import { homePage } from "./ui/home.ts";

applySettings();

const hasFirebase = firebaseSetup() !== null;
type AccountMod = typeof import("./sync/account.ts");
let accountModP: Promise<AccountMod> | undefined;
const getAccount = () =>
  (accountModP ??= import("./sync/account.ts").then((m) => {
    m.account.start();
    return m;
  }));
// Only load sync/Firebase on startup if this browser already has a signed-in session hint.
if (hasFirebase && readAccountHint()) void getAccount();

const STATE_TEXT: Record<RunnerState, string> = {
  loading: "Loading Python",
  ready: "Python ready",
  busy: "Running",
  error: "Python failed to load",
};
const status = h("span", { class: "py-status", role: "status", "aria-live": "polite" });
let warmed = false;
runner.onState((s) => {
  status.dataset.state = s;
  status.textContent = STATE_TEXT[s];
  if (s === "ready" && !warmed) {
    warmed = true;
    const warm = () => {
      void getUnitMod();
      void getExerciseMod().then(() => import("./editor.ts").then((m) => m.warmEditor()));
      for (const u of unitMetas) prefetchUnit(u.id);
    };
    setTimeout(warm, 150);
  }
});

type AccountUiMod = typeof import("./ui/account.ts");
let accountUiModP: Promise<AccountUiMod> | undefined;
const getAccountUiMod = () => (accountUiModP ??= import("./ui/account.ts"));

function settingsControl(): HTMLElement {
  if (!hasFirebase) {
    return h("a", { class: "icon-btn", href: "#/settings", "aria-label": "Settings", title: "Settings" }, svg(icons.gear));
  }
  const btn = h(
    "button",
    {
      class: "icon-btn",
      type: "button",
      "aria-label": "Settings",
      title: "Settings",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
    },
    svg(icons.gear),
  ) as HTMLButtonElement;
  const wrap = h("div", { class: "gear-wrap" }, btn);
  let openPopover: { el: HTMLElement; destroy: () => void } | null = null;
  let openSeq = 0;

  const close = (returnFocus = false) => {
    openSeq++;
    if (!openPopover) return;
    openPopover.destroy();
    openPopover.el.remove();
    openPopover = null;
    btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", onDocPointerDown);
    document.removeEventListener("keydown", onDocKeyDown);
    if (returnFocus) btn.focus();
  };

  const onDocPointerDown = (e: PointerEvent) => {
    if (!wrap.contains(e.target as Node)) close();
  };
  const onDocKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    }
  };

  btn.addEventListener("click", () => {
    if (openPopover) {
      close();
      return;
    }
    const seq = ++openSeq;
    void Promise.all([getAccount(), getAccountUiMod()]).then(([{ account }, ui]) => {
      if (seq !== openSeq || openPopover) return;
      const pop = ui.settingsPopover(account, () => close());
      openPopover = pop;
      wrap.append(pop.el);
      btn.setAttribute("aria-expanded", "true");
      document.addEventListener("pointerdown", onDocPointerDown);
      document.addEventListener("keydown", onDocKeyDown);
    });
  });

  window.addEventListener("hashchange", () => close());
  return wrap;
}

const main = h("main", { id: "main" });
const wordmarkText = document.createTextNode("Python reps");
document.body.append(
  h("a", { class: "skip", href: "#main", onclick: (e: Event) => { e.preventDefault(); main.querySelector<HTMLElement>("h1")?.focus(); } }, "Skip to content"),
  h(
    "header",
    { class: "topbar" },
    h(
      "div",
      { class: "topbar-inner" },
      h("a", { class: "wordmark", href: "#/" }, svg(icons.logo), wordmarkText),
      status,
      settingsControl(),
    ),
  ),
  main,
);

type PhysicsMod = typeof import("./ui/physics.ts");
let physicsMod: PhysicsMod | undefined;
let physicsModP: Promise<PhysicsMod> | undefined;
const getPhysicsMod = () => (physicsMod ? Promise.resolve(physicsMod) : (physicsModP ??= import("./ui/physics.ts").then((m) => (physicsMod = m))));

type UnitMod = typeof import("./ui/unit.ts");
type ExerciseMod = typeof import("./ui/exercise.ts");
type SettingsMod = typeof import("./ui/settings.ts");

let unitMod: UnitMod | undefined;
let unitModP: Promise<UnitMod> | undefined;
let exerciseMod: ExerciseMod | undefined;
let exerciseModP: Promise<ExerciseMod> | undefined;
let settingsMod: SettingsMod | undefined;
let settingsModP: Promise<SettingsMod> | undefined;

const getUnitMod = () => (unitMod ? Promise.resolve(unitMod) : (unitModP ??= import("./ui/unit.ts").then((m) => (unitMod = m))));
const getExerciseMod = () => (exerciseMod ? Promise.resolve(exerciseMod) : (exerciseModP ??= import("./ui/exercise.ts").then((m) => (exerciseMod = m))));
const getSettingsMod = () => (settingsMod ? Promise.resolve(settingsMod) : (settingsModP ??= import("./ui/settings.ts").then((m) => (settingsMod = m))));

function prefetchRoute(href: string) {
  const path = href.replace(/^#/, "");
  let m: RegExpMatchArray | null;
  if ((m = path.match(/^\/u\/([\w-]+)$/))) {
    prefetchUnit(m[1]);
    void getUnitMod();
  } else if ((m = path.match(/^\/e\/([\w-]+)$/))) {
    const meta = findMeta(m[1]);
    if (meta) prefetchUnit(meta.unit.id);
    void getExerciseMod();
  } else if (path === "/settings") {
    void getSettingsMod();
  }
}

let cleanups: (() => void)[] = [];
let routed = false;
let routeSeq = 0;

function mountPage(path: string, page: HTMLElement, silent = false, physicsPage?: "p-home" | "p-sheet" | "p-twin") {
  document.body.dataset.page = physicsPage === "p-home" ? "home" : physicsPage ?? (path === "/" || !/^\/(u|e|settings)/.test(path) ? "home" : path.split("/")[1]);
  const physics = physicsPage !== undefined || (path === "/settings" && getCourse() === "physics");
  document.body.dataset.course = physics ? "physics" : "python";
  wordmarkText.data = physics ? "Physics reps" : "Python reps";
  const brand = physics ? "Physics reps" : "Python reps";
  if (progress().settings.homeGradient) document.body.dataset.mesh = "";
  else delete document.body.dataset.mesh;
  main.replaceChildren(page);
  if (!silent) {
    if (routed && document.body.dataset.page !== "home" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Opacity keeps fixed mobile toolbars anchored to the viewport.
      page.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
    window.scrollTo(0, 0);
    const title = page.querySelector("h1")?.textContent;
    document.title = title && path !== "/" && physicsPage !== "p-home" ? `${title} – ${brand}` : brand;
    // Move focus to the page heading for screen readers, but not on first load.
    if (routed) page.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    routed = true;
  }
}

function cachedExercise(id: string): Located | undefined {
  const meta = findMeta(id);
  if (!meta) return undefined;
  const unit = getCachedUnit(meta.unit.id);
  if (!unit) return undefined;
  const list = ordered(unit);
  const index = list.findIndex((e) => e.id === id);
  return index >= 0 ? { unit, exercise: list[index], index, list } : undefined;
}

function route(silent = false) {
  const seq = ++routeSeq;
  for (const fn of cleanups) fn();
  cleanups = [];
  const path = location.hash.replace(/^#/, "") || "/";
  const physicsHome = path === "/p" || (path === "/" && getCourse() === "physics");
  const physicsRoute = physicsHome || path.startsWith("/p/");
  if (!physicsRoute && !(path === "/settings" && getCourse() === "physics")) runner.start();
  let m: RegExpMatchArray | null;

  if ((m = path.match(/^\/u\/([\w-]+)$/))) {
    const uid = m[1];
    const cached = getCachedUnit(uid);
    if (unitMod && cached) {
      mountPage(path, unitMod.unitPage(cached, cleanups, prefetchRoute), silent);
      return;
    }
    void Promise.all([getUnitMod(), loadUnit(uid)]).then(([mod, unit]) => {
      if (seq !== routeSeq) return;
      mountPage(path, mod.unitPage(unit, cleanups, prefetchRoute), silent);
    });
    return;
  }

  if ((m = path.match(/^\/e\/([\w-]+)$/))) {
    const eid = m[1];
    const cached = cachedExercise(eid);
    if (exerciseMod && cached) {
      mountPage(path, exerciseMod.exercisePage(cached, cleanups), silent);
      return;
    }
    void Promise.all([getExerciseMod(), loadExercise(eid)]).then(([mod, at]) => {
      if (seq !== routeSeq) return;
      mountPage(path, mod.exercisePage(at, cleanups), silent);
    });
    return;
  }

  // physics: #/p (home), #/p/sheet1, #/p/sheet1/t05; "#/" shows the physics home when Physics is the chosen course
  if (physicsRoute) {
    if (path === "/p") setCourse("physics");
    const sheetM = path.match(/^\/p\/(sheet\d+)$/);
    const twinM = path.match(/^\/p\/sheet(\d+)\/(t[\w]+)$/);
    const render = (mod: PhysicsMod) => {
      if (physicsHome) mountPage(path, mod.physicsHome(cleanups), silent, "p-home");
      else if (sheetM) mountPage(path, mod.sheetPage(mod.sheetById(sheetM[1])), silent, "p-sheet");
      else if (twinM) mountPage(path, mod.twinPage(`p${twinM[1].padStart(2, "0")}-${twinM[2]}`, cleanups), silent, "p-twin");
      else mountPage(path, mod.sheetPage(undefined), silent, "p-sheet");
    };
    if (physicsMod) render(physicsMod);
    else
      void getPhysicsMod().then((mod) => {
        if (seq === routeSeq) render(mod);
      });
    return;
  }

  if (path === "/settings") {
    if (settingsMod) {
      mountPage(path, settingsMod.settingsPage(cleanups), silent);
      return;
    }
    void getSettingsMod().then((mod) => {
      if (seq !== routeSeq) return;
      mountPage(path, mod.settingsPage(cleanups), silent);
    });
    return;
  }

  if (path !== "/") {
    mountPage(path, h("div", { class: "unit-page" },
      h("h1", { tabindex: "-1" }, "Page not found"),
      h("p", null, h("a", { class: "btn small", href: "#/" }, "Back to home")),
    ), silent);
    return;
  }

  mountPage(path, homePage(cleanups, prefetchRoute), silent);
}

onRemoteSync(() => {
  if (progress().settings.homeGradient) document.body.dataset.mesh = "";
  else delete document.body.dataset.mesh;
  if (document.body.dataset.page !== "e" && document.body.dataset.page !== "p-twin") route(true);
});

window.addEventListener("hashchange", () => route());
route();

// Installable app: the service worker keeps the app shell (and Pyodide, once used) available offline.
// Registered after load so it never competes with first paint; dev builds skip it.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
