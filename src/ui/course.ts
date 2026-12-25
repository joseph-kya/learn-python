// The course switch on Home: Python or Physics, remembered in this browser.
import { h } from "../dom.ts";
import { setCourse, type Course } from "../physics/progress.ts";
import { attachSegmentedThumb, consumeCourseSwitch, recordCourseSwitch } from "./motion.ts";

export function courseSwitch(current: Course): HTMLElement {
  const previous = consumeCourseSwitch(current);
  const pick = (c: Course) => {
    if (c === current) return;
    recordCourseSwitch(current);
    setCourse(c);
    if (location.hash === "" || location.hash === "#" || location.hash === "#/") window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = "#/";
  };
  const btn = (c: Course, text: string) =>
    h(
      "button",
      {
        type: "button",
        "data-value": c,
        "aria-pressed": String(c === current),
        onclick: () => pick(c),
      },
      text,
    );
  const el = h(
    "div",
    {
      class: "segmented course-switch",
      "data-glass": "pill",
      role: "group",
      "aria-label": "Course",
    },
    btn("python", "Python"),
    btn("physics", "Physics"),
  );
  attachSegmentedThumb(el, { initialFromValue: previous });
  return el;
}
