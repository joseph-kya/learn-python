// Tiny SVG builders for twin figures and the model graphs revealed by self-check parts. Pure strings, no DOM.
// Colours come from CSS (currentColor, .fig-accent, .fig-muted), so figures follow light and dark mode.
//
// Conventions
// - Screen coordinates: x to the right, y down (SVG). Physical drawings go through makeTransform, which maps
//   world units (m, s, N) to the screen with one scale for both axes, so angles and slopes stay exact.
// - Angles given in degrees are "math" angles: counterclockwise from +x with y up. deg2vec turns one into a
//   screen direction.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r1 = (x: number) => Math.round(x * 10) / 10;
const D2R = Math.PI / 180;

export function svgFig(w: number, h: number, body: string, label: string): string {
  return `<svg class="fig-svg" viewBox="0 0 ${r1(w)} ${r1(h)}" width="${r1(w)}" height="${r1(h)}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

export function line(x1: number, y1: number, x2: number, y2: number, cls = "", dash = false): string {
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${cls}"${dash ? ' stroke-dasharray="4 4"' : ""}/>`;
}

export function path(d: string, cls = "", dash = false): string {
  return `<path d="${d}" class="${cls}" fill="none"${dash ? ' stroke-dasharray="4 4"' : ""}/>`;
}

export function poly(points: [number, number][], cls = ""): string {
  return `<polygon points="${points.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ")}" class="${cls}"/>`;
}

/** Arrow head polygon with its tip at (x2, y2), pointing along angle a (screen radians). */
function head(x2: number, y2: number, a: number, L = 9, W = 4): [number, number][] {
  const bx = x2 - L * Math.cos(a);
  const by = y2 - L * Math.sin(a);
  return [
    [x2, y2],
    [bx + W * Math.sin(a), by - W * Math.cos(a)],
    [bx - W * Math.sin(a), by + W * Math.cos(a)],
  ];
}

/** An arrow from (x1,y1) to (x2,y2) with a filled head. Short arrows get a smaller head so they never invert. */
export function arrow(x1: number, y1: number, x2: number, y2: number, cls = "fig-accent", dash = false): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const L = Math.min(9, len * 0.45);
  const W = L * 4 / 9;
  const bx = x2 - L * Math.cos(a);
  const by = y2 - L * Math.sin(a);
  return `<g class="${cls}">${line(x1, y1, bx, by, "fig-stroke", dash)}${poly(head(x2, y2, a, L, W), "fig-fill")}</g>`;
}

export function text(x: number, y: number, s: string, anchor: "start" | "middle" | "end" = "start", cls = ""): string {
  return `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
}

/** Italic symbol with a subscript, for labels: sym("v","0") */
export function sym(s: string, sub = ""): string {
  return `<tspan font-style="italic">${esc(s)}</tspan>${sub ? `<tspan class="fig-sub" dy="3">${esc(sub)}</tspan><tspan dy="-3"></tspan>` : ""}`;
}

export function dot(x: number, y: number, rad = 3, cls = "fig-fill"): string {
  return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${rad}" class="${cls}"/>`;
}

// ---------------------------------------------------------------- geometry helpers

/** Unit screen vector for a math angle in degrees (counterclockwise from +x, y up). */
export function deg2vec(deg: number): [number, number] {
  return [Math.cos(deg * D2R), -Math.sin(deg * D2R)];
}

export interface World {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}
export interface Pad {
  l: number;
  r: number;
  t: number;
  b: number;
}
export interface Transform {
  /** Size of the viewBox. */
  w: number;
  h: number;
  /** Pixels per world unit (x). With an equal aspect this is also the y scale. */
  s: number;
  sy: number;
  world: World;
  X(x: number): number;
  Y(y: number): number;
  pt(x: number, y: number): [number, number];
  /** A world length in pixels (x scale). */
  len(d: number): number;
}

/**
 * Map a world rectangle (physical units) into a viewBox with guaranteed padding.
 * Equal aspect (default): one scale for both axes, so an angle θ in the world is exactly θ on screen.
 * Leave h out to size the figure to the content; maxH caps it (the drawing is then centred horizontally).
 */
export function makeTransform(world: World, view: { w: number; h?: number; maxH?: number; minH?: number; pad?: number | Partial<Pad>; aspect?: "equal" | "fill" }): Transform {
  const p: Pad = typeof view.pad === "number" || view.pad === undefined
    ? { l: view.pad ?? 16, r: view.pad ?? 16, t: view.pad ?? 16, b: view.pad ?? 16 }
    : { l: view.pad.l ?? 16, r: view.pad.r ?? 16, t: view.pad.t ?? 16, b: view.pad.b ?? 16 };
  const xs = Math.max(world.xMax - world.xMin, 1e-9);
  const ys = Math.max(world.yMax - world.yMin, 1e-9);
  const W = view.w;
  let H = view.h ?? 0;
  let sx: number;
  let sy: number;
  if (view.aspect === "fill") {
    H = H || view.maxH || 200;
    sx = (W - p.l - p.r) / xs;
    sy = (H - p.t - p.b) / ys;
  } else if (view.h) {
    sx = sy = Math.min((W - p.l - p.r) / xs, (H - p.t - p.b) / ys);
  } else {
    sx = sy = (W - p.l - p.r) / xs;
    H = p.t + p.b + sy * ys;
    if (view.maxH && H > view.maxH) {
      sx = sy = (view.maxH - p.t - p.b) / ys;
      H = view.maxH;
    }
    if (view.minH && H < view.minH) H = view.minH;
  }
  // centre the drawing in the free space
  const ox = p.l + (W - p.l - p.r - sx * xs) / 2;
  const oy = p.t + (H - p.t - p.b - sy * ys) / 2;
  const X = (x: number) => ox + (x - world.xMin) * sx;
  const Y = (y: number) => oy + (world.yMax - y) * sy;
  return { w: W, h: H, s: sx, sy, world, X, Y, pt: (x, y) => [X(x), Y(y)], len: (d) => d * sx };
}

/** Point where a rope from (px,py) touches a circle (cx,cy,r). side = +1 / −1 picks one of the two tangents. */
export function ropeTangent(px: number, py: number, cx: number, cy: number, r: number, side: 1 | -1): [number, number] {
  const d = Math.hypot(px - cx, py - cy);
  const phi = Math.atan2(py - cy, px - cx);
  const a = Math.acos(Math.min(1, r / d));
  return [cx + r * Math.cos(phi + side * a), cy + r * Math.sin(phi + side * a)];
}

// ---------------------------------------------------------------- labels that never clip

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Visible characters of a label, with subscripts weighted lighter. */
function glyphs(s: string): number {
  let n = 0;
  for (const m of s.matchAll(/<tspan class="fig-sub"[^>]*>([^<]*)<\/tspan>|<[^>]+>|&[a-z#0-9]+;|[^<&]/g)) {
    if (m[1] !== undefined) n += m[1].length * 0.7;
    else if (m[0].startsWith("<")) continue;
    else n += 1;
  }
  return n;
}

/** Estimated width of a label in px (13 px labels, 11 px for .fig-small). Generous so estimates stay safe. */
export function textWidth(s: string, cls = ""): number {
  return glyphs(s) * (cls.includes("fig-small") ? 6.3 : 7.6);
}

/** Estimated box of a label drawn with text(x, y, s, anchor, cls); y is the baseline. */
export function textBox(x: number, y: number, s: string, anchor: "start" | "middle" | "end" = "start", cls = ""): Box {
  const w = textWidth(s, cls);
  const size = cls.includes("fig-small") ? 11 : 13;
  const x0 = anchor === "start" ? x : anchor === "middle" ? x - w / 2 : x - w;
  return { x0, y0: y - size * 0.8, x1: x0 + w, y1: y + size * 0.28 + (s.includes("fig-sub") ? 3 : 0) };
}

/** Clamp a label's anchor so its estimated box stays m px inside a w × h viewBox. */
export function clampLabel(x: number, y: number, s: string, anchor: "start" | "middle" | "end", cls: string, box: { w: number; h: number }, m = 3): [number, number] {
  const b = textBox(x, y, s, anchor, cls);
  let dx = 0;
  let dy = 0;
  if (b.x0 < m) dx = m - b.x0;
  else if (b.x1 > box.w - m) dx = box.w - m - b.x1;
  if (b.y0 < m) dy = m - b.y0;
  else if (b.y1 > box.h - m) dy = box.h - m - b.y1;
  return [x + dx, y + dy];
}

/** A label whose anchor is clamped inside the viewBox margins, so it can never clip. */
export function labelSafe(x: number, y: number, s: string, anchor: "start" | "middle" | "end", cls: string, box: { w: number; h: number }, m = 3): string {
  const [cx, cy] = clampLabel(x, y, s, anchor, cls, box, m);
  return text(cx, cy, s, anchor, cls);
}

const overlap = (a: Box, b: Box, gap = 1) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 + gap && b.y0 < a.y1 + gap;

function segHitsBox(x1: number, y1: number, x2: number, y2: number, b: Box): boolean {
  // Liang–Barsky clip of the segment against the box
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const tests: [number, number][] = [[-dx, x1 - b.x0], [dx, b.x1 - x1], [-dy, y1 - b.y0], [dy, b.y1 - y1]];
  for (const [p, q] of tests) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return true;
}

/**
 * Places labels one at a time so that none overlaps an earlier label, a registered segment or the viewBox edge.
 * Each label tries its candidate offsets in order and takes the first free one (or the least crowded).
 */
export class LabelPlacer {
  boxes: Box[] = [];
  segs: [number, number, number, number][] = [];
  readonly w: number;
  readonly h: number;
  readonly m: number;
  constructor(w: number, h: number, m = 3) {
    this.w = w;
    this.h = h;
    this.m = m;
  }
  addSegment(x1: number, y1: number, x2: number, y2: number) {
    this.segs.push([x1, y1, x2, y2]);
  }
  addBox(b: Box) {
    this.boxes.push(b);
  }
  private cost(b: Box): number {
    let c = 0;
    if (b.x0 < this.m || b.y0 < this.m || b.x1 > this.w - this.m || b.y1 > this.h - this.m) c += 100;
    for (const o of this.boxes) if (overlap(b, o, 2)) c += 40;
    const pad: Box = { x0: b.x0 - 1, y0: b.y0 - 1, x1: b.x1 + 1, y1: b.y1 + 1 };
    for (const [x1, y1, x2, y2] of this.segs) if (segHitsBox(x1, y1, x2, y2, pad)) c += 3;
    return c;
  }
  /** Candidates are absolute anchor positions, optionally with their own text-anchor. Takes the first free one. */
  place(s: string, cls: string, anchor: "start" | "middle" | "end", candidates: ([number, number] | [number, number, "start" | "middle" | "end"])[]): string {
    let best: [number, number, "start" | "middle" | "end"] = [candidates[0][0], candidates[0][1], candidates[0][2] ?? anchor];
    let bestCost = Infinity;
    for (const [x, y, a = anchor] of candidates) {
      const c = this.cost(textBox(x, y, s, a, cls));
      if (c < bestCost) {
        bestCost = c;
        best = [x, y, a];
      }
      if (c === 0) break;
    }
    const [x, y] = clampLabel(best[0], best[1], s, best[2], cls, this, this.m);
    this.boxes.push(textBox(x, y, s, best[2], cls));
    return text(x, y, s, best[2], cls);
  }
  /** Label near a point in direction (ux, uy) (screen), trying rings of offsets around it. */
  near(x: number, y: number, ux: number, uy: number, s: string, cls = "fig-label", dist = 14): string {
    const anchor: "start" | "middle" | "end" = ux > 0.35 ? "start" : ux < -0.35 ? "end" : "middle";
    const base = (d: number, a: number): [number, number] => {
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const vx = ux * c - uy * sn;
      const vy = ux * sn + uy * c;
      return [x + vx * d, y + vy * d + 4 + (vy < -0.5 ? -2 : vy > 0.5 ? 6 : 0)];
    };
    const cands: [number, number][] = [];
    for (const d of [dist, dist + 10, dist + 22, dist + 36]) for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3]) cands.push(base(d, a));
    return this.place(s, cls, anchor, cands);
  }
}

// ---------------------------------------------------------------- primitives

/**
 * An angle arc centred on (cx,cy) from startDeg to endDeg (math angles, counterclockwise from +x),
 * with an optional label placed on the bisector just outside the arc.
 */
export function angleArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number, label?: string, cls = "fig-axis-line", labelGap = 10): string {
  const [ax, ay] = [cx + r * Math.cos(startDeg * D2R), cy - r * Math.sin(startDeg * D2R)];
  const [bx, by] = [cx + r * Math.cos(endDeg * D2R), cy - r * Math.sin(endDeg * D2R)];
  const sweep = endDeg > startDeg ? 0 : 1;
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  let s = path(`M${r1(ax)} ${r1(ay)} A${r1(r)} ${r1(r)} 0 ${large} ${sweep} ${r1(bx)} ${r1(by)}`, cls);
  if (label) {
    const mid = ((startDeg + endDeg) / 2) * D2R;
    const ux = Math.cos(mid);
    const uy = -Math.sin(mid);
    const anchor = ux > 0.3 ? "start" : ux < -0.3 ? "end" : "middle";
    s += text(cx + (r + labelGap) * ux, cy + (r + labelGap) * uy + 4 + (uy > 0.5 ? 3 : 0), label, anchor, "fig-small");
  }
  return s;
}

/** A line with a filled head at both ends (dimension lines). */
export function biArrow(x1: number, y1: number, x2: number, y2: number, cls = "fig-axis"): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const L = Math.min(7, len * 0.3);
  const W = L * 0.45;
  return `<g class="${cls}">${line(x1 + L * Math.cos(a), y1 + L * Math.sin(a), x2 - L * Math.cos(a), y2 - L * Math.sin(a), "fig-stroke")}${poly(head(x2, y2, a, L, W), "fig-fill")}${poly(head(x1, y1, a + Math.PI, L, W), "fig-fill")}</g>`;
}

/**
 * A dimension: extension lines from the two points, a double-headed line offset perpendicular to them by
 * `offset` px (positive = to the left of the direction 1→2 on screen), and the label at its middle.
 */
export function dimArrow(x1: number, y1: number, x2: number, y2: number, label: string, offset = 0, cls = "fig-small"): string {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (y2 - y1) / L; // left normal on screen (y down)
  const ny = -(x2 - x1) / L;
  const ax = x1 + nx * offset;
  const ay = y1 + ny * offset;
  const bx = x2 + nx * offset;
  const by = y2 + ny * offset;
  let s = "";
  if (Math.abs(offset) > 2) {
    const ext = Math.sign(offset) * 4;
    s += line(x1, y1, ax + nx * ext, ay + ny * ext, "fig-grid") + line(x2, y2, bx + nx * ext, by + ny * ext, "fig-grid");
  }
  s += biArrow(ax, ay, bx, by);
  if (!label) return s;
  const side = offset >= 0 ? 1 : -1;
  const mx = (ax + bx) / 2 + nx * side * 9;
  const my = (ay + by) / 2 + ny * side * 9;
  const anchor = Math.abs(nx) > 0.6 ? (nx * side > 0 ? "start" : "end") : "middle";
  s += text(mx, my + 4 + (ny * side > 0.6 ? 3 : 0), label, anchor, cls);
  return s;
}

/** A shaded region (work = area under F(x), impulse = area under F(t), displacement = area under v(t)). */
export function shadedArea(pts: [number, number][], cls = "fig-area"): string {
  return poly(pts, cls);
}

/**
 * A vector from (x,y) by (dx,dy) screen px, with its horizontal and vertical components drawn dashed from the tail
 * and dashed guides that close the rectangle. Components shorter than 6 px are left out (they would be a dot).
 */
export function vectorWithComponents(x: number, y: number, dx: number, dy: number, label: string, compLabels?: [string, string], cls = "fig-accent", compCls = "fig-axis"): string {
  let s = "";
  if (Math.abs(dx) >= 9) s += arrow(x, y, x + dx, y, compCls, true);
  if (Math.abs(dy) >= 9) s += arrow(x, y, x, y + dy, compCls, true);
  if (Math.abs(dx) >= 9 && Math.abs(dy) >= 9) s += line(x + dx, y, x + dx, y + dy, "fig-grid", true) + line(x, y + dy, x + dx, y + dy, "fig-grid", true);
  s += arrow(x, y, x + dx, y + dy, cls);
  const L = Math.hypot(dx, dy) || 1;
  // label beside the middle of the vector, on the side away from the component rectangle
  const side = dx * dy >= 0 ? 1 : -1;
  const nx = (-dy / L) * side;
  const ny = (dx / L) * side;
  s += text(x + dx / 2 + nx * 12, y + dy / 2 + ny * 12 + 4, label, nx > 0.3 ? "start" : nx < -0.3 ? "end" : "middle", "fig-label");
  if (compLabels) {
    if (Math.abs(dx) >= 9) s += text(x + dx / 2, y + (dy < 0 ? 15 : -6), compLabels[0], "middle", "fig-small");
    if (Math.abs(dy) >= 9) s += text(x + (dx > 0 ? -6 : 6), y + dy / 2 + 4, compLabels[1], dx > 0 ? "end" : "start", "fig-small");
  }
  return s;
}

/** A pulley: wheel, axle and (optionally) a strut to its mount point. */
export function pulleyWheel(cx: number, cy: number, r: number, mount?: [number, number]): string {
  let s = "";
  if (mount) s += line(mount[0], mount[1], cx, cy, "fig-ground");
  s += circle(cx, cy, r) + circle(cx, cy, Math.max(2, r * 0.32), "fig-tri") + dot(cx, cy, 1.8, "fig-fill-ink");
  return s;
}

// ---------------------------------------------------------------- graphs

export interface PlotSpec {
  w?: number;
  h?: number;
  xMin?: number;
  xMax: number;
  yMin?: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  xTicks: number[];
  yTicks: number[];
  fmt: (x: number) => string;
  /** Pieces drawn as polylines (a jump in an a–t graph is two pieces). */
  pieces: { from: number; to: number; f: (t: number) => number }[];
  title?: string;
  /** Shaded regions between the curve and the x axis (negative parts get the negative tint). */
  shade?: { from: number; to: number; label?: string }[];
  /** Key points on the curve (apex, peak force, zero crossing). y defaults to the curve's value at x. */
  callouts?: { x: number; y?: number; label: string; guides?: boolean }[];
  /** Grid lines at the y ticks (default true). */
  grid?: boolean;
  /** Free labels at world positions (equations, names). */
  notes?: { x: number; y: number; label: string; anchor?: "start" | "middle" | "end" }[];
}

/** About `count` round tick values in (0, max]: steps of 1, 2 or 5 × 10ⁿ. */
export function niceTicks(max: number, count = 4, min = 0): number[] {
  const span = max - min;
  const raw = span / count;
  const p10 = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p10).find((s) => span / s <= count + 0.5) ?? 10 * p10;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) if (Math.abs(v) > 1e-12) out.push(Number(v.toPrecision(10)));
  return out;
}

/** A small graph with axes, ticks and the curve; used for the v–t / a–t models and the solution overlays. */
export function plot(spec: PlotSpec): string {
  const W = spec.w ?? 320;
  const H = spec.h ?? 170;
  const xMin = spec.xMin ?? 0;
  const yMin = spec.yMin ?? 0;
  const tickW = Math.max(0, ...spec.yTicks.map((v) => textWidth(spec.fmt(v), "fig-small")));
  const left = Math.max(46, Math.ceil(tickW + 14));
  const right = 14;
  const top = 18;
  const bottom = 30;
  const X = (t: number) => left + ((W - left - right) * (t - xMin)) / (spec.xMax - xMin);
  const Y = (v: number) => top + ((H - top - bottom) * (spec.yMax - v)) / (spec.yMax - yMin);
  const y0 = Y(Math.min(Math.max(0, yMin), spec.yMax));
  const box = { w: W, h: H };
  const f = (t: number): number | undefined => {
    for (const piece of spec.pieces) if (t >= piece.from - 1e-12 && t <= piece.to + 1e-12) return piece.f(t);
    return undefined;
  };
  let body = "";
  const placer = new LabelPlacer(W, H);
  const tick = (x: number, y: number, s: string, anchor: "start" | "middle" | "end", cls: string) => {
    const [cx, cy] = clampLabel(x, y, s, anchor, cls, box);
    placer.addBox(textBox(cx, cy, s, anchor, cls));
    return text(cx, cy, s, anchor, cls);
  };
  // shaded areas first, so the axes and curve sit on top
  const shadeLabels: [number, number, string][] = [];
  for (const sh of spec.shade ?? []) {
    const n = 80;
    const samples: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const t = sh.from + ((sh.to - sh.from) * i) / n;
      samples.push([t, f(t) ?? 0]);
    }
    // split at sign changes (exact crossing by linear interpolation)
    let run: [number, number][] = [];
    let sign = 0;
    const flush = () => {
      if (run.length > 1) {
        const pts: [number, number][] = [[X(run[0][0]), y0], ...run.map(([t, v]) => [X(t), Y(v)] as [number, number]), [X(run[run.length - 1][0]), y0]];
        body += shadedArea(pts, sign < 0 ? "fig-area fig-negative" : "fig-area");
      }
    };
    for (let i = 0; i < samples.length; i++) {
      const [t, v] = samples[i];
      const sg = Math.sign(v);
      if (sign && sg && sg !== sign) {
        const [tp, vp] = samples[i - 1];
        const tc = tp + ((t - tp) * vp) / (vp - v);
        run.push([tc, 0]);
        flush();
        run = [[tc, 0]];
      }
      if (sg) sign = sg;
      run.push([t, v]);
    }
    flush();
    if (sh.label) {
      const mid = (sh.from + sh.to) / 2;
      const v = f(mid) ?? 0;
      shadeLabels.push([X(mid), Y(v / 2) + 4, sh.label]);
    }
  }
  // axes
  body += arrow(left, y0, W - 4, y0, "fig-axis");
  body += arrow(left, H - bottom + 6, left, 4, "fig-axis");
  body += tick(W - 6, y0 - 6, spec.xLabel, "end", "fig-small");
  body += tick(left + 6, 12, spec.yLabel, "start", "fig-small");
  for (const t of spec.xTicks) {
    body += line(X(t), y0 - 3, X(t), y0 + 3, "fig-axis-line");
    body += tick(X(t), Math.min(y0 + 16, H - 3), spec.fmt(t), "middle", "fig-small");
  }
  for (const v of spec.yTicks) {
    body += line(left - 3, Y(v), left + 3, Y(v), "fig-axis-line");
    body += tick(left - 6, Y(v) + 4, spec.fmt(v), "end", "fig-small");
    if (spec.grid !== false) body += line(left, Y(v), W - right, Y(v), "fig-grid", true);
  }
  placer.addSegment(left, y0, W, y0);
  placer.addSegment(left, 0, left, H);
  for (const piece of spec.pieces) {
    const pts: string[] = [];
    const n = 40;
    let prev: [number, number] | undefined;
    for (let i = 0; i <= n; i++) {
      const t = piece.from + ((piece.to - piece.from) * i) / n;
      const q: [number, number] = [X(t), Y(piece.f(t))];
      pts.push(`${i === 0 ? "M" : "L"}${r1(q[0])} ${r1(q[1])}`);
      if (prev) placer.addSegment(prev[0], prev[1], q[0], q[1]);
      prev = q;
    }
    body += path(pts.join(" "), "fig-curve");
  }
  for (const [x, y, s] of shadeLabels) body += placer.place(s, "fig-label", "middle", [[x, y], [x, y - 14], [x, y + 14], [x - 30, y], [x + 30, y]]);
  // At a jump the two one-sided limits are distinct. Neither is the derivative at the corner.
  for (let i = 1; i < spec.pieces.length; i++) {
    const prev = spec.pieces[i - 1];
    const next = spec.pieces[i];
    if (prev.to !== next.from) continue;
    const t = next.from;
    if (prev.f(t) === next.f(t)) body += dot(X(t), Y(next.f(t)), 3, "fig-fill fig-accent");
    else {
      body += circle(X(t), Y(prev.f(t)), 3.2, "fig-open");
      body += circle(X(t), Y(next.f(t)), 3.2, "fig-open");
    }
  }
  if (spec.callouts?.length) {
    for (const c of spec.callouts) {
      const v = c.y ?? f(c.x) ?? 0;
      const px = X(c.x);
      const py = Y(v);
      if (c.guides) {
        if (Math.abs(py - y0) > 3) body += line(px, y0, px, py, "fig-grid", true);
        if (Math.abs(px - left) > 3) body += line(left, py, px, py, "fig-grid", true);
      }
      body += dot(px, py, 3.2, "fig-fill fig-accent");
      const up = py > top + 22;
      body += placer.near(px, py, px > W - 90 ? -0.6 : 0.6, up ? -0.8 : 0.8, c.label, "fig-small", 10);
    }
  }
  for (const nt of spec.notes ?? []) {
    const [x, y] = [X(nt.x), Y(nt.y)];
    body += placer.place(nt.label, "fig-label", nt.anchor ?? "start", [[x, y], [x, y - 14], [x, y + 14], [x, y - 28], [x, y + 28], [x - 24, y], [x + 24, y]]);
  }
  return svgFig(W, H, body, spec.title ?? `${spec.yLabel} against ${spec.xLabel}`);
}

/** A block or plate (filled with the raised colour, ink outline). */
export function rect(x: number, y: number, w: number, h: number, cls = "fig-box", rot?: { deg: number; cx: number; cy: number }): string {
  const tr = rot ? ` transform="rotate(${r1(rot.deg)} ${r1(rot.cx)} ${r1(rot.cy)})"` : "";
  return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="2" class="${cls}"${tr}/>`;
}

/** A w × h block resting on a line through (x,y) with direction angle deg (math), its base centred there. Drawn as a polygon so its corners are exact. */
export function blockOn(x: number, y: number, deg: number, w: number, h: number, cls = "fig-box"): { svg: string; cx: number; cy: number; corners: [number, number][] } {
  const [ux, uy] = deg2vec(deg);
  const nx = uy; // outward normal (left of the direction, screen coords)
  const ny = -ux;
  const corners: [number, number][] = [
    [x - (ux * w) / 2, y - (uy * w) / 2],
    [x + (ux * w) / 2, y + (uy * w) / 2],
    [x + (ux * w) / 2 + nx * h, y + (uy * w) / 2 + ny * h],
    [x - (ux * w) / 2 + nx * h, y - (uy * w) / 2 + ny * h],
  ];
  return { svg: poly(corners, cls), cx: x + (nx * h) / 2, cy: y + (ny * h) / 2, corners };
}

export function circle(cx: number, cy: number, rad: number, cls = "fig-box"): string {
  return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rad)}" class="${cls}"/>`;
}

/** A zig-zag spring from (x1,y1) to (x2,y2). */
export function spring(x1: number, y1: number, x2: number, y2: number, coils = 7, amp = 6): string {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const lead = Math.min(8, L * 0.1);
  const pts: string[] = [`M${r1(x1)} ${r1(y1)}`, `L${r1(x1 + ux * lead)} ${r1(y1 + uy * lead)}`];
  const n = coils * 2;
  for (let i = 1; i < n; i++) {
    const s = lead + ((L - 2 * lead) * i) / n;
    const side = i % 2 ? amp : -amp;
    pts.push(`L${r1(x1 + ux * s - uy * side)} ${r1(y1 + uy * s + ux * side)}`);
  }
  pts.push(`L${r1(x2 - ux * lead)} ${r1(y2 - uy * lead)}`, `L${r1(x2)} ${r1(y2)}`);
  return path(pts.join(" "), "fig-ink fig-spring");
}

/** Hatched ground or wall along a line (short ticks on one side). */
export function hatch(x1: number, y1: number, x2: number, y2: number, side = 1, step = 9): string {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  let ticks = "";
  for (let s = step / 2; s < L; s += step) {
    const x = x1 + ux * s;
    const y = y1 + uy * s;
    const nx = -uy * side;
    const ny = ux * side;
    ticks += `M${r1(x)} ${r1(y)}L${r1(x - 5 * ux + 6 * nx)} ${r1(y - 5 * uy + 6 * ny)}`;
  }
  return line(x1, y1, x2, y2, "fig-ground") + path(ticks, "fig-hatch");
}
