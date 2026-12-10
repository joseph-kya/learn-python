import "./style.css";
import { findMeta, getCachedUnit, loadExercise, loadUnit, ordered, prefetchUnit, unitMetas, type Located } from "./content.ts";
import { h, svg } from "./dom.ts";
import { icons } from "./icons.ts";
import { runner, type RunnerState } from "./py/runner.ts";
import { applySettings, progress } from "./store.ts";
import { homePage } from "./ui/home.ts";

applySettings();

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
      void getExerciseMod();
      for (const u of unitMetas) prefetchUnit(u.id);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 1000 });
    else setTimeout(warm, 50);
  }
});

const main = h("main", { id: "main" });
document.body.append(
  h("a", { class: "skip", href: "#main", onclick: (e: Event) => { e.preventDefault(); main.querySelector<HTMLElement>("h1")?.focus(); } }, "Skip to content"),
  h(
    "header",
    { class: "topbar" },
    h(
      "div",
      { class: "topbar-inner" },
      h("a", { class: "wordmark", href: "#/" }, svg(icons.logo), "Python reps"),
      status,
      h("a", { class: "icon-btn", href: "#/settings", "aria-label": "Settings", title: "Settings" }, svg(icons.gear)),
    ),
  ),
  main,
);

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

function mountPage(path: string, page: HTMLElement) {
  document.body.dataset.page = path === "/" || !/^\/(u|e|settings)/.test(path) ? "home" : path.split("/")[1];
  if (progress().settings.homeGradient) document.body.dataset.mesh = "";
  else delete document.body.dataset.mesh;
  main.replaceChildren(page);
  window.scrollTo(0, 0);
  const title = page.querySelector("h1")?.textContent;
  document.title = title && path !== "/" ? `${title} – Python reps` : "Python reps";
  // Move focus to the page heading for screen readers, but not on first load.
  if (routed) page.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  routed = true;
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

function route() {
  const seq = ++routeSeq;
  for (const fn of cleanups) fn();
  cleanups = [];
  const path = location.hash.replace(/^#/, "") || "/";
  let m: RegExpMatchArray | null;

  if ((m = path.match(/^\/u\/([\w-]+)$/))) {
    const uid = m[1];
    const cached = getCachedUnit(uid);
    if (unitMod && cached) {
      mountPage(path, unitMod.unitPage(cached, cleanups, prefetchRoute));
      return;
    }
    void Promise.all([getUnitMod(), loadUnit(uid)]).then(([mod, unit]) => {
      if (seq !== routeSeq) return;
      mountPage(path, mod.unitPage(unit, cleanups, prefetchRoute));
    });
    return;
  }

  if ((m = path.match(/^\/e\/([\w-]+)$/))) {
    const eid = m[1];
    const cached = cachedExercise(eid);
    if (exerciseMod && cached) {
      mountPage(path, exerciseMod.exercisePage(cached, cleanups));
      return;
    }
    void Promise.all([getExerciseMod(), loadExercise(eid)]).then(([mod, at]) => {
      if (seq !== routeSeq) return;
      mountPage(path, mod.exercisePage(at, cleanups));
    });
    return;
  }

  if (path === "/settings") {
    if (settingsMod) {
      mountPage(path, settingsMod.settingsPage());
      return;
    }
    void getSettingsMod().then((mod) => {
      if (seq !== routeSeq) return;
      mountPage(path, mod.settingsPage());
    });
    return;
  }

  mountPage(path, homePage(cleanups, prefetchRoute));
}

window.addEventListener("hashchange", route);
route();
