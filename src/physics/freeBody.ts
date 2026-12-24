import { LabelPlacer, angleArc, arrow, deg2vec, dot, line, rect, svgFig, sym } from "./svg.ts";
import type { P, SelfPart } from "./types.ts";

// Angles are counterclockwise from +x. Parallel arrows are offset across the body.
type Force = [id: string, symbol: string, description: string, degrees: number | ((p: P) => number), offset?: number, length?: number];
export const weight: Force = ["W", "mg", "Weight", -90];
export const normal: Force = ["N", "N", "Normal force from the surface", 90];

export interface DiagramOptions {
  /** Force magnitudes by id (any one unit). When the largest is at most 3.3× the smallest, arrows are drawn to scale. */
  magnitudes?: (p: P) => Record<string, number>;
  /** On an incline, show the weight's components along and perpendicular to the slope as dashed projections. */
  components?: boolean;
}

const W = 280;
const H = 214;
const CX = 140;
const CY = 106;
const HALF = 18; // half the block size

const r1 = (x: number) => Math.round(x * 10) / 10;

/**
 * A dashed component arrow. Its head is a filled path, not a polygon: in these diagrams every polygon is the
 * head of a real force, and components are not extra forces.
 */
function componentArrow(x1: number, y1: number, x2: number, y2: number, cls: string): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const L = Math.min(8, Math.hypot(x2 - x1, y2 - y1) * 0.45);
  const W = L * 0.45;
  const bx = x2 - L * Math.cos(a);
  const by = y2 - L * Math.sin(a);
  const d = `M${r1(x2)} ${r1(y2)} L${r1(bx + W * Math.sin(a))} ${r1(by - W * Math.cos(a))} L${r1(bx - W * Math.sin(a))} ${r1(by + W * Math.cos(a))} Z`;
  return `<g class="${cls}">${line(x1, y1, bx, by, "fig-stroke", true)}<path d="${d}" class="fig-fill" style="stroke:none"/></g>`;
}

function label(symbol: string): string {
  const [base, sub] = symbol.split("_");
  return sub ? sym(base, sub) : symbol;
}

/** Arrow lengths: drawn to scale when the magnitudes allow it, otherwise the given schematic lengths. */
function lengths(forces: Force[], p: P, opts?: DiagramOptions): { len: number[]; toScale: boolean } {
  const given = forces.map(([, , , , , length = 72]) => length);
  const mags = opts?.magnitudes?.(p);
  if (!mags) return { len: given, toScale: false };
  const m = forces.map(([id]) => Math.abs(mags[id] ?? NaN));
  if (m.some((x) => !Number.isFinite(x) || x <= 0)) return { len: given, toScale: false };
  const max = Math.max(...m);
  const min = Math.min(...m);
  if (max / min > 3.3) return { len: given, toScale: false };
  return { len: m.map((x) => (78 * x) / max), toScale: true };
}

export function diagram(label_: string, body: string, forces: Force[], incline?: (p: P) => number, opts?: DiagramOptions): SelfPart {
  return {
    kind: "self",
    label: label_,
    forceIds: forces.map(([id]) => id),
    reveal(p) {
      const slope = incline?.(p) ?? 0;
      const placer = new LabelPlacer(W, H);
      let drawing = "";
      if (slope) {
        // The surface runs under the block: through the middle of its lower face, exactly at the slope angle.
        const [ux, uy] = deg2vec(slope);
        const [nx, ny] = deg2vec(slope + 90);
        const bx = CX - nx * HALF;
        const by = CY - ny * HALF;
        const reach = 96;
        const x0 = bx - ux * reach;
        const y0 = by - uy * reach;
        const x1 = bx + ux * reach;
        const y1 = by + uy * reach;
        drawing += `<path d="M${r1(x0)} ${r1(y0)} L${r1(x1)} ${r1(y1)} L${r1(x1)} ${r1(y0)} Z" class="fig-support" style="stroke:none"/>`;
        drawing += line(x0, y0, x1, y1, "fig-ground") + line(x0, y0, x1 + 4, y0, "fig-grid", true);
        drawing += angleArc(x0, y0, 30, 0, slope, `θ = ${Math.round(slope * 10) / 10}°`);
        placer.addBox({ x0: x0 + 30, y0: y0 - 26, x1: x0 + 98, y1: y0 + 4 });
      }
      drawing += rect(CX - HALF, CY - HALF, 2 * HALF, 2 * HALF, "fig-box", slope ? { deg: -slope, cx: CX, cy: CY } : undefined);
      placer.addBox({ x0: CX - HALF - 2, y0: CY - HALF - 2, x1: CX + HALF + 2, y1: CY + HALF + 2 });
      const { len, toScale } = lengths(forces, p, opts);
      const tips: { x: number; y: number; dx: number; dy: number; s: string }[] = [];
      let arrows = "";
      forces.forEach(([id, symbol, , angle, offset = 0], i) => {
        const a = typeof angle === "number" ? angle : angle(p);
        const [dx, dy] = deg2vec(a);
        const x = CX - offset * dy;
        const y = CY + offset * dx;
        const L = len[i];
        const color = id.startsWith("W") ? "fig-orange" : "fig-accent";
        arrows += arrow(x, y, x + L * dx, y + L * dy, color);
        placer.addSegment(x, y, x + L * dx, y + L * dy);
        tips.push({ x: x + L * dx, y: y + L * dy, dx, dy, s: label(symbol) });
      });
      let comps = "";
      const wi = forces.findIndex(([id, , , angle]) => id.startsWith("W") && angle === -90);
      if (opts?.components && slope && wi >= 0) {
        // mg = mg sinθ (down the slope) + mg cosθ (into the slope): the dashed arrows add up to the weight exactly.
        const Lw = len[wi];
        const th = (slope * Math.PI) / 180;
        const [ax, ay] = deg2vec(slope + 180);
        const [bx, by] = deg2vec(slope - 90);
        const along = Lw * Math.sin(th);
        const perp = Lw * Math.cos(th);
        const ex = CX + ax * along;
        const ey = CY + ay * along;
        const fx = CX + bx * perp;
        const fy = CY + by * perp;
        comps += componentArrow(CX, CY, ex, ey, "fig-orange") + componentArrow(CX, CY, fx, fy, "fig-orange");
        comps += line(ex, ey, CX, CY + Lw, "fig-grid", true) + line(fx, fy, CX, CY + Lw, "fig-grid", true);
        placer.addSegment(CX, CY, ex, ey);
        placer.addSegment(CX, CY, fx, fy);
        const ws = forces[wi][1];
        tips.push({ x: ex, y: ey, dx: ax, dy: ay, s: `${ws} sin θ` });
        tips.push({ x: fx, y: fy, dx: bx, dy: by, s: `${ws} cos θ` });
      }
      let labels = "";
      tips.forEach((t, i) => {
        labels += placer.near(t.x, t.y, t.dx, t.dy, t.s, i >= forces.length ? "fig-small" : "fig-label", 12);
      });
      drawing += comps + arrows + dot(CX, CY, 2.5) + labels;
      const alt = forces.map(([, symbol, description]) => symbol.replace("_", " ") + " " + description).join(". ");
      const legend = forces.map(([, symbol, description]) => `<li><b>${symbol.replace(/_(.)$/, "<sub>$1</sub>")}</b> ${description}</li>`).join("");
      const note = (toScale ? "Arrow lengths are proportional to the force magnitudes." : "Compare forces and directions. Arrow lengths are schematic.") +
        (comps ? " Dashed: the weight split along and perpendicular to the slope; the two parts replace mg, they are not extra forces." : "");
      return svgFig(W, H, drawing, `Forces on ${body}. ${alt}.`) +
        `<ul class="tw-force-key">${legend}</ul><p class="tw-note">${note}</p>`;
    },
  };
}

/** Convenience for figures outside a self part: the same drawing as diagram().reveal, without legend. */
export function forceSketch(p: P, forces: Force[], incline?: (p: P) => number, opts?: DiagramOptions): string {
  const html = diagram("", "the body", forces, incline, opts).reveal(p);
  return html.slice(0, html.indexOf("</svg>") + 6);
}
