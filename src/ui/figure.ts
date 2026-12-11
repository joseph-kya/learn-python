import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";

const expand = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/></svg>';

/** Keep the original SVG accessible. Only make a larger copy while the viewer is open. */
export function figure(html: string, model = false) {
  const box = h("div", { class: model ? "fig tw-model" : "fig", html });
  for (const drawing of box.querySelectorAll<SVGSVGElement>("svg.fig-svg")) {
    const label = drawing.getAttribute("aria-label") ?? "Diagram";
    const frame = h("div", { class: "fig-frame" });
    const button = h("button", {
      type: "button", class: "fig-expand", "aria-haspopup": "dialog",
      "aria-label": `Enlarge diagram: ${label}`, onclick: () => openFigure(frame, drawing, label),
    }, svg(expand), "Enlarge");
    drawing.replaceWith(frame);
    frame.append(drawing, button);
  }
  return box;
}

function openFigure(frame: HTMLElement, drawing: SVGSVGElement, label: string) {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  const viewport = h("div", { class: "fig-viewport", tabindex: "0", "aria-label": "Scrollable diagram", role: "region" }, copy);
  const dialog = h("dialog", { class: "fig-viewer", "aria-label": label });
  const zoom = h("button", { type: "button", class: "btn", "aria-pressed": "false" }, "2×");
  const done = h("button", { type: "button", class: "btn", autofocus: true, "aria-label": "Close diagram", onclick: () => dialog.close() }, svg(icons.cross));
  zoom.onclick = () => {
    const enlarged = viewport.classList.toggle("is-zoomed");
    zoom.setAttribute("aria-pressed", String(enlarged));
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
    viewport.focus({ preventScroll: true });
  };
  dialog.append(h("div", { class: "fig-controls" }, h("span", null, "Diagram"), zoom, done), viewport);
  const caption = frame.nextElementSibling;
  if (caption?.matches(".tw-note")) dialog.append(caption.cloneNode(true));
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  frame.append(dialog);
  dialog.showModal();
}
