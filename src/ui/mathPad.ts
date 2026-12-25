import { h } from "../dom.ts";
import { FUNCS, prettyName } from "../physics/expr.ts";
import type { Part } from "../physics/types.ts";
import "./motion.ts";

const layouts = {
  "123": ["7", "8", "9", "(", ")", "⌫", "4", "5", "6", "×", "÷", "x²", "1", "2", "3", "+", "−", "xʸ", ".", "0", "×10ⁿ", "π", "√", "␣"],
  "ƒ(x)": ["sin", "cos", "tan", "(", ")", "⌫", "asin", "acos", "atan", "×", "÷", "x²", "ln", "log", "exp", "+", "−", "xʸ", "abs", "√", "π", "²", "³", "␣"],
  Units: ["m", "s", "kg", "N", "J", "⌫", "m/s", "m/s²", "km/h", "rad", "°", "%", "km", "cm", "mm", "g", "min", "h", "rev", "rpm", "day", "·", "/", "␣"],
};
type Layout = keyof typeof layouts;
const labels: Record<string, string> = {
  "⌫": "Backspace", "␣": "Space", "xʸ": "Power", "x²": "Square", "×10ⁿ": "Times ten to the power",
  "√": "Square root", "←": "Move left", "→": "Move right",
};

function edit(input: HTMLInputElement, key: string) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const selection = input.value.slice(start, end);
  if (key === "←" || key === "→") {
    const pos = key === "←" ? Math.max(0, start - Number(!selection)) : end + Number(!selection);
    input.setSelectionRange(pos, pos);
    return;
  }
  const insert: Record<string, string> = { "␣": " ", "xʸ": "^", "x²": "²", "×10ⁿ": "×10^" };
  if (key === "⌫") {
    input.setRangeText("", Math.max(0, start - Number(!selection)), end, "end");
  } else if (key === "√" || FUNCS.has(key)) {
    input.setRangeText(key + "(" + selection + ")", start, end, "end");
    if (!selection) input.setSelectionRange(start + key.length + 1, start + key.length + 1);
  } else {
    input.setRangeText(insert[key] ?? key, start, end, "end");
  }
  // Use the same preview, grading state and persistence path as physical typing.
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export function mathPad(page: HTMLElement) {
  const toggle = h("button", { type: "button", class: "btn pad-toggle", "aria-controls": "math-pad", "aria-expanded": "false", title: "Math keyboard" }, "Math");
  const tabs = h("div", { class: "pad-tabs" });
  const symbols = h("div", { class: "pad-symbols" });
  const grid = h("div", { class: "pad-grid" });
  const panel = h("section", { id: "math-pad", "data-glass": "sheet", hidden: true, "aria-label": "Math keyboard" });
  const fields = new Map<HTMLInputElement, Part>();
  let active: HTMLInputElement | undefined;
  let measure: CanvasRenderingContext2D | null = null;
  const keySets = new Map<Layout, HTMLButtonElement[]>();

  function button(label: string, onclick: () => void) {
    return h("button", { type: "button", "aria-label": labels[label], title: labels[label], onclick }, label);
  }
  function keyButton(key: string) {
    return button(prettyName(key), () => {
      if (!active) return;
      active.focus({ preventScroll: true });
      edit(active, key === "alpha" || key === "theta" ? prettyName(key) : key);
      // setRangeText can leave the caret offscreen in a narrow field.
      if (active.scrollWidth > active.clientWidth) {
        measure ??= document.createElement("canvas").getContext("2d");
        if (!measure) return;
        const style = getComputedStyle(active);
        measure.font = style.font;
        const x = measure.measureText(active.value.slice(0, active.selectionEnd!)).width;
        const width = active.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        if (x < active.scrollLeft || x > active.scrollLeft + width) active.scrollLeft = x - width / 2;
      }
    });
  }
  function layout(mode: Layout) {
    for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(tab.textContent === mode));
    if (!keySets.has(mode)) keySets.set(mode, layouts[mode].map(keyButton));
    const keys = keySets.get(mode)!;
    if (grid.firstChild !== keys[0]) grid.replaceChildren(...keys);
  }
  function showField(input: HTMLInputElement) {
    active = input;
    if (panel.hidden) return;
    const part = fields.get(input)!;
    const names = part.kind === "expr" ? Object.keys(part.symbols) : [];
    symbols.replaceChildren(...names.map(keyButton));
    tabs.lastElementChild!.toggleAttribute("hidden", part.kind === "expr" || part.kind === "vector");
    layout(part.kind === "unit" ? "Units" : "123");
    position();
  }
  function position() {
    if (panel.hidden || !active) return;
    const padRect = panel.getBoundingClientRect();
    // Account for floating bottom gap on desktop Liquid Glass sheet as well as pad height.
    const occupied = Math.max(panel.offsetHeight, Math.ceil(window.innerHeight - padRect.top));
    page.style.setProperty("--pad-height", occupied + "px");
    const box = active.getBoundingClientRect();
    const bottom = padRect.top - 68;
    const top = matchMedia("(min-width: 900px)").matches ? 140 : 70;
    if (box.bottom > bottom || box.top < top) window.scrollBy(0, box.top - Math.max(top, (bottom - box.height + top) / 2));
  }
  function close(restoreFocus = true) {
    if (panel.hidden) return;
    active?.blur();
    for (const input of fields.keys()) input.removeAttribute("inputmode");
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    page.style.removeProperty("--pad-height");
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }
  toggle.onclick = () => {
    if (!panel.hidden) return close();
    const inputs = [...fields.keys()];
    const target = active ?? inputs.find(input => !input.value) ?? inputs[0];
    target.blur();
    for (const input of inputs) input.inputMode = "none";
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    target.focus({ preventScroll: true });
  };
  for (const name of Object.keys(layouts) as Layout[]) tabs.append(button(name, () => layout(name)));
  const next = button("Next", () => {
    const inputs = [...fields.keys()];
    inputs[(inputs.indexOf(active!) + 1) % inputs.length].focus({ preventScroll: true });
  });
  const header = h("div", { class: "pad-header" }, tabs, keyButton("←"), keyButton("→"), next, button("Done", () => close()));
  panel.append(header, symbols, grid);
  panel.addEventListener("mousedown", event => event.preventDefault());
  page.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden && !page.querySelector("dialog[open]")) close();
  });
  const observer = new ResizeObserver(position);
  observer.observe(panel);
  page.append(panel);
  return {
    toggle, close,
    reset() {
      close();
      active = undefined;
      fields.clear();
    },
    register(input: HTMLInputElement, part: Part) {
      fields.set(input, part);
      next.hidden = fields.size < 2;
      input.addEventListener("focus", () => showField(input));
    },
    destroy: () => observer.disconnect(),
  };
}
