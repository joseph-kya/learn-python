// Exam-style question parts: select (one / all that apply), gaps (text or dropdown), console output.
import { marked } from "marked";
import { h } from "../dom.ts";
import type { Exercise } from "../types.ts";

export interface AnswerInput {
  el: HTMLElement;
  get(): string;
  set(v: string): void;
  focus(): void;
}

type Answers = Record<string, string | number[]>;

const inline = (s: string) => marked.parseInline(s, { async: false }) as string;
const letter = (i: number) => `(${String.fromCharCode(97 + i)})`;

export function quizForm(ex: Exercise, saved: string, onChange: () => void): AnswerInput {
  const parts = ex.parts ?? [];
  let answers: Answers = {};
  try {
    answers = saved ? JSON.parse(saved) : {};
  } catch {
    answers = {};
  }
  const form = h("form", { class: "quiz", onsubmit: (e: Event) => e.preventDefault() });
  const refresh: (() => void)[] = [];

  parts.forEach((p, i) => {
    const key = String(i);
    const id = `q${i}`;
    if ("choice" in p) {
      const multi = !!p.multi;
      const boxes = p.options.map((opt, k) => {
        const input = h("input", { type: multi ? "checkbox" : "radio", name: id, value: String(k), id: `${id}-${k}` }) as HTMLInputElement;
        input.addEventListener("change", () => {
          answers[key] = boxes.filter((b) => b.checked).map((b) => Number(b.value));
          onChange();
        });
        return input;
      });
      refresh.push(() => {
        const sel = (answers[key] as number[] | undefined) ?? [];
        boxes.forEach((b, k) => (b.checked = sel.includes(k)));
      });
      form.append(
        h(
          "fieldset",
          { class: "part" },
          h("legend", null, h("span", { class: "part-letter" }, letter(i)), " ", h("span", { html: inline(p.choice) }), multi ? h("small", null, " Select all that apply.") : null),
          h("div", { class: "options" }, boxes.map((b, k) => h("label", { class: "option", for: b.id }, b, h("span", { html: inline(p.options[k]) })))),
        ),
      );
    } else if ("blank" in p) {
      let field: HTMLInputElement | HTMLSelectElement;
      if (p.options) {
        field = h("select", { id }, h("option", { value: "" }, "Choose…"), p.options.map((o) => h("option", { value: o }, o))) as HTMLSelectElement;
      } else {
        field = h("input", { id, type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false" }) as HTMLInputElement;
      }
      field.addEventListener("input", () => {
        answers[key] = field.value;
        onChange();
      });
      refresh.push(() => (field.value = (answers[key] as string | undefined) ?? ""));
      form.append(h("div", { class: "part" }, h("label", { for: id }, h("span", { class: "part-letter" }, letter(i)), " ", h("span", { html: inline(p.blank) })), field));
    } else {
      const ta = h("textarea", { id, rows: "2", spellcheck: "false", autocapitalize: "off", class: "mono" }) as HTMLTextAreaElement;
      ta.addEventListener("input", () => {
        answers[key] = ta.value;
        onChange();
      });
      refresh.push(() => (ta.value = (answers[key] as string | undefined) ?? ""));
      form.append(
        h("div", { class: "part" }, h("label", { for: id }, h("span", { class: "part-letter" }, letter(i)), " Output of ", h("code", null, p.output)), ta),
      );
    }
  });
  refresh.forEach((f) => f());

  return {
    el: form,
    get: () => JSON.stringify(answers),
    set(v: string) {
      try {
        answers = v ? JSON.parse(v) : {};
      } catch {
        answers = {};
      }
      refresh.forEach((f) => f());
      onChange();
    },
    focus: () => form.querySelector<HTMLElement>("input, select, textarea")?.focus(),
  };
}

/** The right answers, readable. */
export function quizSolution(ex: Exercise, right: Answers): HTMLElement {
  return h(
    "ol",
    { class: "quiz-solution" },
    (ex.parts ?? []).map((p, i) => {
      const a = right[String(i)];
      let text: string;
      if ("choice" in p) text = (a as number[]).map((k) => p.options[k]).join("; ");
      else text = String(a ?? "");
      return h("li", null, h("span", { class: "part-letter" }, letter(i)), " ", "choice" in p ? h("span", { html: inline(text) }) : h("code", { class: "pre" }, text));
    }),
  );
}
