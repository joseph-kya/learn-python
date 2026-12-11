import { arrow, dot, line, rect, svgFig, sym, text } from "./svg.ts";
import type { P, SelfPart } from "./types.ts";

// Angles are counterclockwise from +x. Parallel arrows are offset across the body.
type Force = [id: string, symbol: string, description: string, degrees: number | ((p: P) => number), offset?: number, length?: number];
export const weight: Force = ["W", "mg", "Weight", -90];
export const normal: Force = ["N", "N", "Normal force from the surface", 90];

export function diagram(label: string, body: string, forces: Force[], incline?: (p: P) => number): SelfPart {
  return {
    kind: "self",
    label,
    forceIds: forces.map(([id]) => id),
    reveal(p) {
      const cx = 140;
      const cy = 104;
      const slope = incline?.(p) ?? 0;
      let drawing = slope ? line(47, cy + 93 * Math.tan(slope * Math.PI / 180), 233, cy - 93 * Math.tan(slope * Math.PI / 180), "fig-grid", true) : "";
      drawing += rect(cx - 18, cy - 18, 36, 36, "fig-box", { deg: -slope, cx, cy });
      for (const [id, symbol, , angle, offset = 0, length = 72] of forces) {
        const a = (typeof angle === "number" ? angle : angle(p)) * Math.PI / 180;
        const dx = Math.cos(a);
        const dy = -Math.sin(a);
        const x = cx - offset * dy;
        const y = cy + offset * dx;
        const color = id.startsWith("W") ? "fig-orange" : "fig-accent";
        drawing += arrow(x, y, x + length * dx, y + length * dy, color);
        const [base, sub] = symbol.split("_");
        drawing += text(x + (length + 17) * dx - offset * dy * 0.6, y + (length + 17) * dy + offset * dx * 0.6 + 4, sub ? sym(base, sub) : symbol, "middle", "fig-label");
      }
      drawing += dot(cx, cy, 2.5);
      const alt = forces.map(([, symbol, description]) => symbol.replace("_", " ") + " " + description).join(". ");
      const legend = forces.map(([, symbol, description]) => `<li><b>${symbol.replace(/_(.)$/, "<sub>$1</sub>")}</b> ${description}</li>`).join("");
      return svgFig(280, 208, drawing, `Forces on ${body}. ${alt}.`) +
        `<ul class="tw-force-key">${legend}</ul><p class="tw-note">Compare forces and directions. Arrow lengths are schematic.</p>`;
    },
  };
}
