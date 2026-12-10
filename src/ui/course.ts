// The course switch on Home: Python or Physics, remembered in this browser.
import { h } from "../dom.ts";
import { setCourse, type Course } from "../physics/progress.ts";

export function courseSwitch(current: Course): HTMLElement {
  const pick = (c: Course) => {
    if (c === current) return;
    setCourse(c);
    if (location.hash === "" || location.hash === "#" || location.hash === "#/") window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = "#/";
  };
  const btn = (c: Course, text: string) => h("button", { type: "button", "aria-pressed": String(c === current), onclick: () => pick(c) }, text);
  return h("div", { class: "segmented course-switch", role: "group", "aria-label": "Course" }, btn("python", "Python"), btn("physics", "Physics"));
}
