import "./style.css";
import { h, svg } from "./dom.ts";
import { icons } from "./icons.ts";
import { runner, type RunnerState } from "./py/runner.ts";
import { progress } from "./store.ts";
import { exercisePage } from "./ui/exercise.ts";
import { homePage } from "./ui/home.ts";
import { applySettings, settingsPage } from "./ui/settings.ts";
import { unitPage } from "./ui/unit.ts";

applySettings();

const STATE_TEXT: Record<RunnerState, string> = {
  loading: "Loading Python",
  ready: "Python ready",
  busy: "Running",
  error: "Python failed to load",
};
const status = h("span", { class: "py-status", role: "status", "aria-live": "polite" });
runner.onState((s) => {
  status.dataset.state = s;
  status.textContent = STATE_TEXT[s];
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

let cleanups: (() => void)[] = [];

function route() {
  for (const fn of cleanups) fn();
  cleanups = [];
  const path = location.hash.replace(/^#/, "") || "/";
  let page: HTMLElement;
  let m: RegExpMatchArray | null;
  if ((m = path.match(/^\/u\/([\w-]+)$/))) page = unitPage(m[1], cleanups);
  else if ((m = path.match(/^\/e\/([\w-]+)$/))) page = exercisePage(m[1], cleanups);
  else if (path === "/settings") page = settingsPage();
  else page = homePage(cleanups);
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
let routed = false;

window.addEventListener("hashchange", route);
route();
