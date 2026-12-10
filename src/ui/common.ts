import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import * as store from "../store.ts";

export type Status = "todo" | "tried" | "solved";

export function statusOf(id: string): Status {
  const p = store.get(id);
  return p.solved ? "solved" : p.attempts > 0 || p.code !== undefined ? "tried" : "todo";
}

const STATUS_TEXT: Record<Status, string> = { todo: "Not started", tried: "Tried", solved: "Solved" };

export function statusIcon(id: string): HTMLElement {
  const s = statusOf(id);
  return h("span", { class: "status", title: STATUS_TEXT[s] }, svg(icons[s]), h("span", { class: "visually-hidden" }, STATUS_TEXT[s] + ". "));
}

export function difficulty(d: number): HTMLElement {
  return h(
    "span",
    { class: "diff-dots", title: `Difficulty ${d} of 3`, role: "img", "aria-label": `Difficulty ${d} of 3` },
    [1, 2, 3].map((i) => h("i", { class: i <= d ? "on" : "" })),
  );
}

export function strip(exs: { id: string }[]): HTMLElement {
  return h("span", { class: "strip", "aria-hidden": "true" }, exs.map((e) => h("i", { dataset: { s: statusOf(e.id) } })));
}

export function solvedCount(unit: { exercises: { id: string }[] }): number {
  let n = 0;
  for (const e of unit.exercises) if (store.get(e.id).solved) n++;
  return n;
}
