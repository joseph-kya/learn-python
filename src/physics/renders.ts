// Parameterised physics scenes. Every builder takes real physical quantities (m, s, m/s, N, degrees),
// draws them through makeTransform with one scale for both axes, and returns a complete SVG string.
// Angles, slopes, trajectories and vector directions are exact; labels go through LabelPlacer so they
// neither overlap each other nor leave the viewBox.
import {
  LabelPlacer,
  angleArc,
  arrow,
  biArrow,
  blockOn,
  circle,
  deg2vec,
  dimArrow,
  dot,
  hatch,
  line,
  makeTransform,
  path,
  plot,
  poly,
  pulleyWheel,
  rect,
  spring,
  svgFig,
  sym,
  text,
  textWidth,
  vectorWithComponents,
} from "./svg.ts";
import type { PlotSpec } from "./svg.ts";

const r1 = (x: number) => Math.round(x * 10) / 10;
const D2R = Math.PI / 180;
/** Format a number for a figure label with sensible significant figures. */
export function num(x: number, sig = 3): string {
  if (!Number.isFinite(x)) return "?";
  if (x === 0) return "0";
  const d = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(x))));
  return x.toFixed(Math.min(d, 6)).replace(/^-0(\.0+)?$/, "0").replace("-", "−");
}

export interface SceneVector {
  /** "up"/"down" the slope, "normal" (out of the surface), "into", "weight" (straight down), or a math angle in degrees. */
  dir: "up" | "down" | "normal" | "into" | "weight" | number;
  /** Length in px. */
  len: number;
  label: string;
  cls?: string;
  dash?: boolean;
  /** Label class (default fig-label; dashed component vectors default to fig-small). */
  labelCls?: string;
}

// ---------------------------------------------------------------- incline

export interface InclineOpts {
  /** Ramp angle in degrees. */
  theta: number;
  /** Length of the ramp along the slope (m). */
  length: number;
  /** +1: the slope rises to the right; −1: it rises to the left. */
  rise?: 1 | -1;
  /** The block: its distance from the bottom of the ramp along the slope and its size (m). */
  block?: { at: number; size: number; label?: string };
  /** Vectors drawn from the block's centre. */
  vectors?: SceneVector[];
  /** A pulley at the top of the ramp with a hanging mass. */
  pulley?: { label?: string; drop?: number };
  labels?: { theta?: string; length?: string; height?: string };
  /** A flat run beyond the foot of the ramp (m), e.g. for a collision partner. */
  flat?: { length: number; body?: { at: number; size: number; label?: string } };
  w?: number;
  maxH?: number;
  title: string;
}

export function inclineBlock(o: InclineOpts): string {
  const d = o.rise ?? 1;
  const th = o.theta * D2R;
  const run = o.length * Math.cos(th);
  const rise = o.length * Math.sin(th);
  const flat = o.flat?.length ?? 0;
  const size = o.block?.size ?? o.length * 0.1;
  // unit vectors in the world: up the slope, and the outward normal of the surface
  const u: [number, number] = [d * Math.cos(th), Math.sin(th)];
  const nrm: [number, number] = [-d * Math.sin(th), Math.cos(th)];
  const topW: [number, number] = d > 0 ? [run, rise] : [0, rise];
  // Pulley: the rope leaves the block's centre parallel to the slope and meets the wheel tangentially on top,
  // so the wheel's centre sits one radius below that line; the hanging rope leaves the far side vertically.
  const pr = size * 0.4;
  const gap = (pr + 0.1 * size * Math.sin(th)) / Math.max(Math.cos(th), 0.2) + size * 0.15;
  const pc: [number, number] = [topW[0] + u[0] * gap + nrm[0] * (size / 2 - pr), topW[1] + u[1] * gap + nrm[1] * (size / 2 - pr)];
  const drop = o.pulley ? (o.pulley.drop ?? Math.max(size * 0.5, Math.min(o.length * 0.4, pc[1] - 1.4 * size))) : 0;
  const hangX = pc[0] + d * pr;
  const xsW = [0, run, d > 0 ? -flat : run + flat];
  const ysW = [0, rise + size * 1.25];
  if (o.pulley) {
    xsW.push(pc[0] + d * (pr + size * 0.6), pc[0] - d * pr);
    ysW.push(pc[1] + pr * 1.2, pc[1] - drop - size);
  }
  const margin = o.length * 0.04;
  const world = { xMin: Math.min(...xsW) - margin, xMax: Math.max(...xsW) + margin, yMin: Math.min(...ysW), yMax: Math.max(...ysW) };
  // slopeDeg: the surface direction whose left normal points out of the surface; upDeg: up the slope
  const slopeDeg = d > 0 ? o.theta : -o.theta;
  const upDeg = d > 0 ? o.theta : 180 - o.theta;
  const vecDeg = (v: SceneVector) => (typeof v.dir === "number" ? v.dir : v.dir === "up" ? upDeg : v.dir === "down" ? upDeg + 180 : v.dir === "normal" ? slopeDeg + 90 : v.dir === "into" ? slopeDeg - 90 : -90);
  const centreW: [number, number] | undefined = o.block
    ? [(d > 0 ? o.block.at * Math.cos(th) : run - o.block.at * Math.cos(th)) + (nrm[0] * size) / 2, o.block.at * Math.sin(th) + (nrm[1] * size) / 2]
    : undefined;
  // Vectors have fixed pixel lengths: widen the padding until every one of them (and room for its label) fits.
  const hDim = o.labels?.height ? 34 : 0;
  const pad = { l: 40 + (d < 0 ? hDim : 0), r: 44 + (d > 0 ? hDim : 0), t: 22, b: 24 };
  let T = makeTransform(world, { w: o.w ?? 320, maxH: o.maxH ?? 230, pad });
  for (let pass = 0; pass < 4 && centreW && o.vectors?.length; pass++) {
    const [cx0, cy0] = T.pt(...centreW);
    const over = { l: 0, r: 0, t: 0, b: 0 };
    for (const v of o.vectors) {
      const [ux, uy] = deg2vec(vecDeg(v));
      const x2 = cx0 + ux * v.len;
      const y2 = cy0 + uy * v.len;
      over.l = Math.max(over.l, 26 - x2);
      over.r = Math.max(over.r, x2 - (T.w - 26));
      over.t = Math.max(over.t, 22 - y2);
      over.b = Math.max(over.b, y2 - (T.h - 22));
    }
    if (over.l <= 0.5 && over.r <= 0.5 && over.t <= 0.5 && over.b <= 0.5) break;
    pad.l += Math.max(0, over.l) + 2;
    pad.r += Math.max(0, over.r) + 2;
    pad.t += Math.max(0, over.t) + 2;
    pad.b += Math.max(0, over.b) + 2;
    T = makeTransform(world, { w: o.w ?? 320, maxH: (o.maxH ?? 230) + pass * 20, pad });
  }
  const foot: [number, number] = d > 0 ? [0, 0] : [run, 0];
  const top: [number, number] = d > 0 ? [run, rise] : [0, rise];
  const P = (x: number, y: number) => T.pt(x, y);
  const placer = new LabelPlacer(T.w, T.h);
  let s = "";
  const corner: [number, number] = d > 0 ? [run, 0] : [0, 0];
  s += poly([P(...foot), P(...top), P(...corner)], "fig-support");
  s += line(...P(...foot), ...P(...top), "fig-ground");
  const groundL = world.xMin;
  const groundR = world.xMax;
  s += hatch(...P(groundL, 0), ...P(groundR, 0), -1);
  placer.addSegment(...P(...foot), ...P(...top));
  placer.addSegment(...P(groundL, 0), ...P(groundR, 0));
  // angle arc at the foot
  const [fx, fy] = P(...foot);
  const arcR = Math.min(34, T.len(o.length) * 0.3);
  s += d > 0 ? angleArc(fx, fy, arcR, 0, o.theta) : angleArc(fx, fy, arcR, 180 - o.theta, 180);
  const thLabel = o.labels?.theta ?? `${r1(o.theta)}°`;
  const mid = d > 0 ? o.theta / 2 : 180 - o.theta / 2;
  const [mx, my] = deg2vec(mid);
  s += placer.place(thLabel, "fig-small", d > 0 ? "start" : "end", [[fx + mx * (arcR + 6) + d * 2, fy + my * (arcR + 6) + 4], [fx + d * (arcR + 8), fy - 5]]);
  if (o.labels?.height) {
    const [cx, cy] = P(...corner);
    const [, ty] = P(...top);
    const dx = d > 0 ? 14 : -14;
    s += dimArrow(cx, cy, cx, ty, "", d > 0 ? -14 : 14);
    placer.addSegment(cx + dx, cy, cx + dx, ty);
    const ym = (cy + ty) / 2 + 4;
    // beside the dimension line outside the ramp, or inside the ramp next to its back face
    s += placer.place(o.labels.height, "fig-small", d > 0 ? "start" : "end", [[cx + dx + d * 6, ym], [cx - d * 6, ym, d > 0 ? "end" : "start"], [cx - d * 6, ty + 16, d > 0 ? "end" : "start"]]);
  }
  let lengthDim: [number, number, number, number] | undefined;
  if (o.labels?.length) {
    const [ax, ay] = P(...foot);
    const [bx, by] = P(...top);
    s += dimArrow(ax, ay, bx, by, "", d > 0 ? 16 : -16);
    lengthDim = [ax, ay, bx, by];
  }
  // block
  let bc: [number, number] = [0, 0];
  let blockLabel: [number, number, [number, number][]] | undefined;
  if (o.block) {
    const at = o.block.at;
    const base = d > 0 ? [at * Math.cos(th), at * Math.sin(th)] : [run - at * Math.cos(th), at * Math.sin(th)];
    const [bx, by] = P(base[0], base[1]);
    const b = blockOn(bx, by, slopeDeg, T.len(o.block.size), T.len(o.block.size));
    s += b.svg;
    bc = [b.cx, b.cy];
    placer.addBox({ x0: Math.min(...b.corners.map((c) => c[0])), y0: Math.min(...b.corners.map((c) => c[1])), x1: Math.max(...b.corners.map((c) => c[0])), y1: Math.max(...b.corners.map((c) => c[1])) });
    blockLabel = o.block.label ? [b.cx, b.cy, b.corners] : undefined;
    if (T.len(o.block.size) < 22) placer.addBox({ x0: b.cx - 1, y0: b.cy - 1, x1: b.cx + 1, y1: b.cy + 1 });
  }
  // pulley at the top with a hanging block
  if (o.pulley && o.block) {
    const [pcx, pcy] = P(...pc);
    const rp = T.len(pr);
    const [tx, ty] = P(pc[0] + nrm[0] * pr, pc[1] + nrm[1] * pr);
    s += pulleyWheel(pcx, pcy, rp, P(...topW));
    s += line(bc[0], bc[1], tx, ty, "fig-ink");
    const hx = T.X(hangX);
    const hy = T.Y(pc[1] - drop);
    s += line(hx, pcy, hx, hy, "fig-ink");
    const hs = T.len(size);
    s += rect(hx - hs / 2, hy, hs, hs);
    if (o.pulley.label) s += text(hx, hy + hs / 2 + 4, o.pulley.label, "middle", "fig-label");
    placer.addBox({ x0: hx - hs / 2, y0: pcy - rp, x1: hx + hs / 2, y1: hy + hs });
    placer.addSegment(bc[0], bc[1], tx, ty);
  }
  if (o.flat?.body) {
    const fb = o.flat.body;
    const x = d > 0 ? -fb.at : run + fb.at;
    const [bx, by] = P(x, 0);
    const sz = T.len(fb.size);
    s += rect(bx - sz / 2, by - sz, sz, sz);
    placer.addBox({ x0: bx - sz / 2, y0: by - sz, x1: bx + sz / 2, y1: by });
    if (fb.label) s += sz >= 22 ? text(bx, by - sz / 2 + 4, fb.label, "middle", "fig-label") : placer.place(fb.label, "fig-label", "middle", [[bx, by - sz - 6]]);
  }
  for (const v of o.vectors ?? []) {
    const [ux, uy] = deg2vec(vecDeg(v));
    const x2 = bc[0] + ux * v.len;
    const y2 = bc[1] + uy * v.len;
    s += arrow(bc[0], bc[1], x2, y2, v.cls ?? "fig-accent", v.dash);
    placer.addSegment(bc[0], bc[1], x2, y2);
    s += placer.near(x2, y2, ux, uy, v.label, v.labelCls ?? (v.dash ? "fig-small" : "fig-label"), 11);
  }
  if (lengthDim && o.labels?.length) {
    // label beside the dimension line, where the block and the vectors leave room
    const [ax, ay, bx, by] = lengthDim;
    const L = Math.hypot(bx - ax, by - ay);
    const nx = (d > 0 ? 1 : -1) * (by - ay) / L;
    const ny = (d > 0 ? 1 : -1) * -(bx - ax) / L;
    const c: [number, number, "start" | "middle" | "end"][] = [];
    for (const off of [28, 42, -16]) for (const t of [0.5, 0.3, 0.7, 0.2, 0.8]) c.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off + 4, nx * off > 8 ? "start" : nx * off < -8 ? "end" : "middle"]);
    s += placer.place(o.labels.length, "fig-small", "middle", c);
  }
  if (blockLabel && o.block?.label) {
    // inside the block when nothing starts there, else just outside its upper face
    const [cx, cy] = blockLabel;
    if (!o.vectors?.length && T.len(o.block.size) >= 22) s += text(cx, cy + 4, o.block.label, "middle", "fig-label");
    else {
      const [nx, ny] = deg2vec(slopeDeg + 90);
      const off = T.len(o.block.size) / 2 + 10;
      s += placer.place(o.block.label, "fig-label", "middle", [[cx + nx * off, cy + ny * off + 4], [cx + nx * off + 14, cy + ny * off + 4], [cx + nx * off - 14, cy + ny * off + 4]]);
    }
  }
  return svgFig(T.w, T.h, s, o.title);
}

// ---------------------------------------------------------------- projectile

export interface ProjectileOpts {
  v0: number;
  /** Launch angle above the horizontal (degrees). */
  angle: number;
  y0?: number;
  g?: number;
  /** Height at which the flight ends (default 0, the launch level when y0 = 0). */
  yLand?: number;
  /** Show the apex with its coordinates. */
  apex?: boolean | "symbolic";
  /** Show the range on the x axis: true for its value, or a label such as "x_F" for a symbol only. */
  range?: boolean | string;
  /** Draw v0's horizontal and vertical components at the launch point. */
  components?: boolean;
  /** Extra velocity vector on the path at time t (same px per m/s as v0). */
  vAt?: { t: number; label: string };
  /** Label the launch velocity (default v₀ = … m/s). */
  vLabel?: string;
  angleLabel?: string;
  /** Hide the numbers on the axes (prompt figures: no answers). */
  bareAxes?: boolean;
  w?: number;
  maxH?: number;
  title: string;
}

/** Exact parabola y(x) = y0 + x tanθ − g x² / (2 v0² cos²θ), drawn as an exact quadratic Bézier in true aspect. */
export function projectileTrajectory(o: ProjectileOpts): string {
  const g = o.g ?? 9.81;
  const th = o.angle * D2R;
  const y0 = o.y0 ?? 0;
  const yl = o.yLand ?? 0;
  const vx = o.v0 * Math.cos(th);
  const vy = o.v0 * Math.sin(th);
  // flight time to y = yLand (the later root)
  const tf = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - yl))) / g;
  const xe = vx * tf;
  const ta = vy / g;
  const xa = vx * ta;
  const ya = y0 + (vy * vy) / (2 * g);
  const yAt = (x: number) => y0 + x * Math.tan(th) - (g * x * x) / (2 * o.v0 * o.v0 * Math.cos(th) ** 2);
  const world = { xMin: 0, xMax: xe, yMin: Math.min(0, y0, yl), yMax: Math.max(ya, y0) };
  let padB = 30 + (o.components ? 14 : 0) + (o.range ? 16 : 0);
  let padR = 30;
  if (o.vAt) {
    // the velocity arrow has a fixed px scale: leave room for it where it ends
    const t = o.vAt.t;
    const vpx0 = 62 / o.v0;
    const fx = (vx * t) / Math.max(xe, 1e-9);
    const yv = vy - g * t;
    if (fx > 0.6) padR = Math.max(padR, vx * vpx0 * (fx - 0.6) / 0.4 + 26);
    if (yv < 0) padB = Math.max(padB, -yv * vpx0 * 0.9 + 38);
  }
  const T = makeTransform(world, { w: o.w ?? 320, maxH: o.maxH ?? 220, minH: 130, pad: { l: o.components ? 104 : 44, r: padR, t: o.apex ? 52 : 34, b: padB } });
  const placer = new LabelPlacer(T.w, T.h);
  let s = "";
  const [ox, oy] = T.pt(0, 0);
  // axes
  s += arrow(T.X(0), T.Y(0), T.w - 6, T.Y(0), "fig-axis") + arrow(T.X(0), T.h - 6, T.X(0), 6, "fig-axis");
  s += text(T.w - 6, T.Y(0) - 6 > 14 ? T.Y(0) - 6 : T.Y(0) + 14, "x (m)", "end", "fig-small") + text(T.X(0) + 6, 13, "y (m)", "start", "fig-small");
  placer.addBox({ x0: T.w - 50, y0: T.Y(0) - 18, x1: T.w, y1: T.Y(0) + 2 });
  placer.addBox({ x0: T.X(0), y0: 2, x1: T.X(0) + 46, y1: 16 });
  placer.addSegment(T.X(0), T.Y(0), T.w, T.Y(0));
  placer.addSegment(T.X(0), 0, T.X(0), T.h);
  if (!o.bareAxes) s += text(ox - 6, oy + 14, "0", "end", "fig-small");
  // the path: exact quadratic Bézier (control point on the launch tangent at half the horizontal span)
  const [sx, sy] = T.pt(0, y0);
  const [ex, ey] = T.pt(xe, yAt(xe));
  const [cx, cy] = T.pt(xe / 2, y0 + (xe / 2) * Math.tan(th));
  s += path(`M${r1(sx)} ${r1(sy)} Q${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`, "fig-curve", true);
  for (let i = 1; i < 8; i++) {
    const x = (xe * i) / 8;
    placer.addSegment(T.X((xe * (i - 1)) / 8), T.Y(yAt((xe * (i - 1)) / 8)), T.X(x), T.Y(yAt(x)));
  }
  placer.addSegment(T.X((xe * 7) / 8), T.Y(yAt((xe * 7) / 8)), ex, ey);
  // launch velocity (fixed drawing length; direction exact) and its components
  const vpx = 62 / o.v0; // px per m/s
  const lx = vx * vpx;
  const ly = -vy * vpx;
  const vlab = o.vLabel ?? `${sym("v", "0")} = ${num(o.v0)} m/s`;
  s += arrow(sx, sy, sx + lx, sy + ly, "fig-green");
  placer.addSegment(sx, sy, sx + lx, sy + ly);
  let after = "";
  if (o.apex) {
    const [ax, ay] = T.pt(xa, ya);
    s += dot(ax, ay, 3.2, "fig-fill fig-accent") + line(ax, ay, ax, T.Y(Math.min(0, yl)), "fig-grid", true);
    placer.addSegment(ax, ay, ax, T.Y(Math.min(0, yl)));
    const lab = o.apex === "symbolic" ? "apex" : `apex (${num(xa)} m, ${num(ya)} m)`;
    after += placer.place(lab, "fig-small", "middle", [[ax, ay - 9], [ax, ay - 20], [ax + 8, ay - 9, "start"], [ax - 8, ay - 9, "end"], [ax + 8, ay + 16, "start"], [ax - 8, ay + 16, "end"]]);
  }
  if (o.components) {
    after += arrow(sx, sy, sx + lx, sy, "fig-axis", true) + arrow(sx, sy, sx, sy + ly, "fig-axis", true);
    after += line(sx + lx, sy, sx + lx, sy + ly, "fig-grid", true) + line(sx, sy + ly, sx + lx, sy + ly, "fig-grid", true);
    after += placer.place(`${sym("v", "0x")} = ${num(vx)} m/s`, "fig-small", "start", [[sx + 2, sy + 14]]);
    after += placer.place(`${sym("v", "0y")} = ${num(vy)} m/s`, "fig-small", "end", [[sx - 8, sy + ly / 2 + 4], [sx - 8, sy + ly + 10]]);
  }
  s += angleArc(sx, sy, 24, 0, o.angle);
  const [amx, amy] = deg2vec(o.angle / 2);
  after += placer.place(o.angleLabel ?? `${r1(o.angle)}°`, "fig-small", "start", [[sx + amx * 30 + 2, sy + amy * 30 + 4], [sx + 30, sy - 4], [sx + amx * 42 + 2, sy + amy * 42 + 4], [sx + 30, sy + 14], [sx + 44, sy - 4]]);
  after += placer.near(sx + lx, sy + ly, Math.cos(th), -Math.sin(th), vlab, "fig-label", 8);
  if (o.range) {
    const lab = typeof o.range === "string" ? o.range : `R = ${num(xe)} m`;
    const yb = T.Y(Math.min(0, yl)) + (o.components ? 26 : 12);
    s += biArrow(T.X(0), yb, ex, yb);
    const xm = (T.X(0) + ex) / 2;
    after += placer.place(lab, "fig-small", "middle", [[xm, yb + 13], [xm + (ex - xm) / 2, yb + 13], [xm - (ex - xm) / 2, yb + 13], [xm, yb - 5]]);
  }
  s += after;
  if (o.vAt) {
    const t = o.vAt.t;
    const px = vx * t;
    const py = y0 + vy * t - 0.5 * g * t * t;
    const vyt = vy - g * t;
    const [qx, qy] = T.pt(px, py);
    s += dot(qx, qy, 3);
    s += vectorWithComponents(qx, qy, vx * vpx, -vyt * vpx, "", undefined, "fig-accent");
    placer.addSegment(qx, qy, qx + vx * vpx, qy - vyt * vpx);
    const sp = Math.hypot(vx, vyt);
    s += placer.near(qx + vx * vpx, qy - vyt * vpx, vx / sp, -vyt / sp, o.vAt.label, "fig-label", 8);
  }
  return svgFig(T.w, T.h, s, o.title);
}

// ---------------------------------------------------------------- pendulum

export interface PendulumOpts {
  /** String length (m). */
  L: number;
  /** Angle from the vertical (degrees). */
  theta: number;
  /** Show the height drop Δh = L(1 − cos θ). */
  drop?: boolean | string;
  labels?: { L?: string; theta?: string };
  bob?: string;
  /** Speed arrow at the lowest point. */
  vBottom?: string;
  /** Tension arrow at the bob, along the string (px). */
  tension?: { len: number; label: string };
  w?: number;
  title: string;
}

export function pendulumRig(o: PendulumOpts): string {
  const th = o.theta * D2R;
  const L = o.L;
  const bx = L * Math.sin(th);
  const by = -L * Math.cos(th);
  const world = { xMin: -0.42 * L, xMax: bx + (o.drop ? 0.75 : 0.45) * L, yMin: -L * 1.08, yMax: 0.06 * L };
  const T = makeTransform(world, { w: o.w ?? 300, maxH: 230, pad: { l: 18, r: 18, t: 18, b: 18 } });
  const placer = new LabelPlacer(T.w, T.h);
  const [px, py] = T.pt(0, 0);
  const [qx, qy] = T.pt(bx, by);
  const [lx, ly] = T.pt(0, -L);
  let s = hatch(px - 40, py, px + 40, py, -1);
  s += line(px, py, lx, ly, "fig-grid", true);
  s += line(px, py, qx, qy, "fig-ink");
  placer.addSegment(px, py, qx, qy);
  placer.addSegment(px, py, lx, ly);
  placer.addBox({ x0: px - 40, y0: py - 8, x1: px + 40, y1: py + 2 });
  s += circle(lx, ly, 7, "fig-tri");
  s += circle(qx, qy, 9, "fig-fill fig-accent");
  placer.addBox({ x0: qx - 10, y0: qy - 10, x1: qx + 10, y1: qy + 10 });
  placer.addBox({ x0: lx - 8, y0: ly - 8, x1: lx + 8, y1: ly + 8 });
  const ar = Math.min(40, T.len(L) * 0.28);
  s += angleArc(px, py, ar, -90, -90 + o.theta);
  const [mx, my] = deg2vec(-90 + o.theta / 2);
  s += placer.place(o.labels?.theta ?? `θ = ${r1(o.theta)}°`, "fig-small", "start", [[px + mx * (ar + 6) + 2, py + my * (ar + 6) + 6], [px + mx * (ar + 18), py + my * (ar + 18) + 6]]);
  const ul = [Math.sin(th), Math.cos(th)];
  const lc: [number, number, "start" | "middle" | "end"][] = [];
  for (const t of [0.5, 0.65, 0.35, 0.8]) {
    const [x, y] = [px + (qx - px) * t, py + (qy - py) * t];
    lc.push([x + ul[1] * 9, y - ul[0] * 9 + 4, "start"], [x - ul[1] * 9, y + ul[0] * 9 + 4, "end"]);
  }
  s += placer.place(o.labels?.L ?? `L = ${num(L)} m`, "fig-small", "start", lc);
  if (o.drop) {
    s += line(qx, qy, qx + 34, qy, "fig-grid", true) + line(lx, ly, qx + 34, ly, "fig-grid", true);
    s += biArrow(qx + 26, qy, qx + 26, ly);
    const lab = typeof o.drop === "string" ? o.drop : `Δh = L(1 − cos θ) = ${num(L * (1 - Math.cos(th)))} m`;
    placer.addSegment(qx, qy, qx + 34, qy);
    placer.addSegment(lx, ly, qx + 34, ly);
    placer.addSegment(qx + 26, qy, qx + 26, ly);
    s += placer.place(lab, "fig-small", "start", [[qx + 32, (qy + ly) / 2 + 4, "start"], [qx + 20, ly - 6, "end"], [qx + 20, ly + 15, "end"], [qx + 20, qy - 12, "end"]]);
  }
  if (o.bob) s += placer.place(o.bob, "fig-label", "start", [[qx + 13, qy - 8], [qx + 13, qy + 16], [qx - 14, qy - 12]]);
  if (o.vBottom) {
    // at the lowest point the velocity is horizontal, towards the side the swing rises to
    s += arrow(lx + 8, ly, lx + 52, ly, "fig-green");
    placer.addSegment(lx, ly, lx + 52, ly);
    s += placer.place(o.vBottom, "fig-label", "middle", [[lx + 30, ly + 18], [lx + 30, ly - 9]]);
  }
  if (o.tension) {
    const ux = (px - qx) / Math.hypot(px - qx, py - qy);
    const uy = (py - qy) / Math.hypot(px - qx, py - qy);
    const tx2 = qx + ux * o.tension.len;
    const ty2 = qy + uy * o.tension.len;
    s += arrow(qx, qy, tx2, ty2, "fig-accent");
    placer.addSegment(qx, qy, tx2, ty2);
    s += placer.near(tx2, ty2, -uy, ux, o.tension.label, "fig-label", 10);
  }
  return svgFig(T.w, T.h, s, o.title);
}

// ---------------------------------------------------------------- pulleys

export interface PulleyOpts {
  kind: "atwood" | "table";
  m1: string;
  m2: string;
  /** Relative masses: block sides scale with the cube root, like real blocks of one material. */
  mass1?: number;
  mass2?: number;
  /** Acceleration arrows (labels), drawn beside the blocks in the direction of motion. */
  accel?: [string, string];
  w?: number;
  title: string;
}

export function pulleyRig(o: PulleyOpts): string {
  const W = o.w ?? 280;
  const H = 210;
  const m1 = o.mass1 ?? 1;
  const m2 = o.mass2 ?? 1;
  const ref = Math.max(m1, m2);
  const side = (m: number) => 34 * Math.cbrt(m / ref);
  const s1 = Math.max(18, side(m1));
  const s2 = Math.max(18, side(m2));
  let s = "";
  if (o.kind === "table") {
    const tableY = 86;
    const edge = W - 70;
    const r = 11;
    const pcx = edge + 12;
    const pcy = tableY - 6; // wheel sits off the corner on a short strut
    s += hatch(14, tableY, edge, tableY) + line(edge, tableY, edge, H - 6, "fig-ground");
    s += pulleyWheel(pcx, pcy, r, [edge, tableY]);
    const bx = 60;
    s += rect(bx, tableY - s1, s1 * 1.5, s1);
    s += text(bx + s1 * 0.75, tableY - s1 / 2 + 5, o.m1, "middle", "fig-label");
    // rope from the block's middle height, horizontal, onto the top of the wheel
    const ropeY = pcy - r;
    s += line(bx + s1 * 1.5, ropeY, pcx, ropeY, "fig-ink");
    const hx = pcx + r;
    const hy = H - 40 - s2;
    s += line(hx, pcy, hx, hy, "fig-ink");
    s += rect(hx - s2 / 2, hy, s2, s2) + text(hx, hy + s2 / 2 + 5, o.m2, "middle", "fig-label");
    if (o.accel) {
      s += arrow(bx, tableY - s1 - 12, bx + 40, tableY - s1 - 12, "fig-green") + text(bx + 20, tableY - s1 - 18, o.accel[0], "middle", "fig-label");
      s += arrow(hx + s2 / 2 + 12, hy + 4, hx + s2 / 2 + 12, hy + 40, "fig-green") + text(hx + s2 / 2 + 18, hy + 26, o.accel[1], "start", "fig-label");
    }
  } else {
    const cx = W / 2;
    const cy = 44;
    const r = 22;
    s += hatch(cx - 50, 12, cx + 50, 12, -1);
    s += pulleyWheel(cx, cy, r, [cx, 12]);
    const y1 = 120;
    const y2 = 150;
    s += line(cx - r, cy, cx - r, y1, "fig-ink") + line(cx + r, cy, cx + r, y2, "fig-ink");
    s += rect(cx - r - s1 / 2, y1, s1, s1) + text(cx - r, y1 + s1 / 2 + 5, o.m1, "middle", "fig-label");
    s += rect(cx + r - s2 / 2, y2, s2, s2) + text(cx + r, y2 + s2 / 2 + 5, o.m2, "middle", "fig-label");
    if (o.accel) {
      const up1 = m2 > m1;
      const ax1 = cx - r - s1 / 2 - 14;
      const ax2 = cx + r + s2 / 2 + 14;
      s += arrow(ax1, y1 + (up1 ? 34 : 0), ax1, y1 + (up1 ? 0 : 34), "fig-green") + text(ax1 - 6, y1 + 22, o.accel[0], "end", "fig-label");
      s += arrow(ax2, y2 + (up1 ? 0 : 34), ax2, y2 + (up1 ? 34 : 0), "fig-green") + text(ax2 + 6, y2 + 22, o.accel[1], "start", "fig-label");
    }
  }
  return svgFig(W, H, s, o.title);
}

// ---------------------------------------------------------------- spring track

export interface SpringTrackOpts {
  /** Natural length of the spring (m). */
  natural: number;
  /** Compression (positive) or extension (negative), m. */
  x: number;
  /** Block size (m). */
  block: number;
  /** Rough patch on the floor: from/to measured from the wall (m). */
  friction?: { from: number; to: number; label: string };
  /** Floor beyond the block (m). */
  run?: number;
  labels?: { x?: string; block?: string; v?: string };
  w?: number;
  title: string;
}

export function springTrack(o: SpringTrackOpts): string {
  const end = Math.max(o.natural + o.block * 1.5, o.friction?.to ?? 0) + (o.run ?? o.natural * 0.6);
  const world = { xMin: -o.natural * 0.08, xMax: end, yMin: -o.block * 0.9, yMax: o.block * 2.1 };
  const T = makeTransform(world, { w: o.w ?? 320, maxH: 170, pad: { l: 14, r: 14, t: 18, b: 22 } });
  let s = "";
  s += hatch(...T.pt(0, 0), ...T.pt(0, o.block * 1.8), 1);
  s += hatch(...T.pt(0, 0), ...T.pt(end, 0), -1);
  if (o.friction) {
    const [ax] = T.pt(o.friction.from, 0);
    const [bx] = T.pt(o.friction.to, 0);
    s += rect(ax, T.Y(0) - 3, bx - ax, 6, "fig-strip") + text((ax + bx) / 2, T.Y(0) + 18, o.friction.label, "middle", "fig-small");
  }
  const face = o.natural - o.x;
  const sy = T.Y(o.block / 2);
  s += spring(T.X(0), sy, T.X(face), sy, 7, Math.min(7, T.len(o.block) * 0.25));
  const sz = T.len(o.block);
  s += rect(T.X(face), T.Y(o.block), sz, sz);
  if (o.labels?.block) s += text(T.X(face) + sz / 2, T.Y(o.block / 2) + 4, o.labels.block, "middle", "fig-label");
  // natural length mark and the deformation
  if (Math.abs(o.x) > 1e-9) {
    s += line(T.X(o.natural), T.Y(-0.1 * o.block), T.X(o.natural), T.Y(o.block * 1.55), "fig-grid", true);
    s += dimArrow(T.X(face), T.Y(o.block * 1.35), T.X(o.natural), T.Y(o.block * 1.35), o.labels?.x ?? `x = ${num(Math.abs(o.x))} m`, 0);
  }
  if (o.labels?.v) {
    const x0 = T.X(face) + sz + 8;
    s += arrow(x0, T.Y(o.block * 0.5), x0 + 40, T.Y(o.block * 0.5), "fig-green") + text(x0 + 20, T.Y(o.block * 0.5) - 7, o.labels.v, "middle", "fig-label");
  }
  return svgFig(T.w, T.h, s, o.title);
}

// ---------------------------------------------------------------- banked curve

export interface BankedOpts {
  /** Banking angle in degrees (0 = flat road). */
  theta: number;
  /** Forces on the car (px lengths), drawn from its centre. */
  normal?: { len: number; label: string };
  weight?: { len: number; label: string };
  friction?: { len: number; label: string; up?: boolean };
  /** Label for the radius arrow pointing to the centre of the circle. */
  radius?: string;
  w?: number;
  title: string;
}

/** Cross-section of a road banked at θ: the centre of the circle is to the left, the car on the slope. */
export function bankedCurve(o: BankedOpts): string {
  const W = o.w ?? 300;
  const th = o.theta * D2R;
  const H = Math.max(224, 160 - 11 + (o.weight?.len ?? 0) + 26);
  const placer = new LabelPlacer(W, H);
  const gx = 92;
  const gy = 160;
  const L = 180;
  // road surface rises away from the centre (to the right)
  const ex = gx + L * Math.cos(th);
  const ey = gy - L * Math.sin(th);
  let s = poly([[gx, gy], [ex, ey], [ex, gy]], "fig-support") + line(gx, gy, ex, ey, "fig-ground") + line(18, gy, W - 10, gy, "fig-grid", true);
  placer.addSegment(gx, gy, ex, ey);
  placer.addSegment(18, gy, W - 10, gy);
  if (o.theta > 0) {
    s += angleArc(gx, gy, 30, 0, o.theta);
    s += placer.place(`${r1(o.theta)}°`, "fig-small", "start", [[gx + 36, gy - 4]]);
  }
  const at = 104;
  const bx = gx + at * Math.cos(th);
  const by = gy - at * Math.sin(th);
  const car = blockOn(bx, by, o.theta, 46, 22);
  s += car.svg;
  placer.addBox({ x0: Math.min(...car.corners.map((c) => c[0])), y0: Math.min(...car.corners.map((c) => c[1])), x1: Math.max(...car.corners.map((c) => c[0])), y1: Math.max(...car.corners.map((c) => c[1])) });
  // the centre of the circle lies far to the left at the car's height
  // the centre of the circle lies far to the left (horizontal), drawn below the road so it never hides a force
  const cyc = gy + 32;
  s += line(car.cx, by + 6, car.cx, cyc, "fig-grid", true);
  s += arrow(car.cx, cyc, 14, cyc, "fig-axis");
  placer.addSegment(14, cyc, car.cx, cyc);
  s += placer.place(o.radius ?? "to the centre", "fig-small", "start", [[16, cyc - 6], [16, cyc + 14]]);
  const vec = (deg: number, len: number, lab: string, cls: string) => {
    const [ux, uy] = deg2vec(deg);
    const x2 = car.cx + ux * len;
    const y2 = car.cy + uy * len;
    placer.addSegment(car.cx, car.cy, x2, y2);
    return arrow(car.cx, car.cy, x2, y2, cls) + placer.near(x2, y2, ux, uy, lab, "fig-label", 10);
  };
  if (o.normal) s += vec(90 + o.theta, o.normal.len, o.normal.label, "fig-accent");
  if (o.weight) s += vec(-90, o.weight.len, o.weight.label, "fig-orange");
  if (o.friction) s += vec(o.friction.up ? o.theta : 180 + o.theta, o.friction.len, o.friction.label, "fig-accent");
  s += dot(car.cx, car.cy, 2.2);
  return svgFig(W, H, s, o.title);
}

// ---------------------------------------------------------------- collisions

export interface Body {
  label: string;
  /** Velocity (m/s), x to the right, y up. */
  v: [number, number];
  vLabel?: string;
  /** Relative size of the body (default 1). */
  size?: number;
}

export interface CollisionOpts {
  before: Body[];
  after: Body[];
  /** "line": bodies side by side on a track; "point": all at one point, arrows radiate (2D). */
  layout?: "line" | "point";
  w?: number;
  title: string;
}

/** Before/after panels with velocity arrows on one common scale, so arrow lengths compare speeds exactly. */
export function collisionScene(o: CollisionOpts): string {
  const W = o.w ?? 320;
  const layout = o.layout ?? "line";
  const maxV = Math.max(...[...o.before, ...o.after].map((b) => Math.hypot(...b.v)), 1e-9);
  const maxLen = layout === "line" ? 56 : 70;
  const k = maxLen / maxV; // px per m/s
  const panelH = layout === "line" ? 86 : 168;
  const H = panelH * 2 + 8;
  let s = "";
  const panel = (bodies: Body[], y0: number, title: string) => {
    const placer = new LabelPlacer(W, H);
    let p = text(8, y0 + 14, title, "start", "fig-small");
    placer.addBox({ x0: 6, y0: y0 + 2, x1: 70, y1: y0 + 18 });
    if (layout === "line") {
      const gy = y0 + panelH - 14;
      p += hatch(8, gy, W - 8, gy, -1);
      const n = bodies.length;
      bodies.forEach((b, i) => {
        const sz = Math.max(40, textWidth(b.label, "fig-small") + 10) * (b.size ?? 1);
        const hh = 26 * (b.size ?? 1);
        const cx = n === 2 ? W * (i === 0 ? 0.3 : 0.66) : (W * (i + 0.5)) / n;
        p += rect(cx - sz / 2, gy - hh, sz, hh) + text(cx, gy - hh / 2 + 4, b.label, "middle", "fig-small");
        placer.addBox({ x0: cx - sz / 2, y0: gy - hh, x1: cx + sz / 2, y1: gy });
        const v = b.v[0];
        const ay = gy - hh / 2;
        if (Math.abs(v * k) >= 6) {
          const x1 = v > 0 ? cx + sz / 2 + 2 : cx - sz / 2 - 2;
          p += arrow(x1, ay, x1 + v * k, ay, "fig-green");
          placer.addSegment(x1, ay, x1 + v * k, ay);
          p += placer.place(b.vLabel ?? `${num(Math.abs(v))} m/s`, "fig-small", "middle", [[x1 + (v * k) / 2, ay - 18], [x1 + (v * k) / 2 + Math.sign(v) * 20, ay - 18], [x1 + v * k + Math.sign(v) * 4, ay + 4, v > 0 ? "start" : "end"]]);
        } else p += placer.place(b.vLabel ?? "at rest", "fig-small", "middle", [[cx, gy - hh - 8]]);
      });
    } else {
      const cx = W / 2;
      const cy = y0 + panelH / 2 + 6;
      p += circle(cx, cy, 6, "fig-tri");
      placer.addBox({ x0: cx - 7, y0: cy - 7, x1: cx + 7, y1: cy + 7 });
      for (const b of bodies) {
        const sp = Math.hypot(...b.v);
        if (sp * k < 6) {
          p += placer.place(`${b.label}: ${b.vLabel ?? "at rest"}`, "fig-small", "middle", [[cx, cy + 22], [cx, cy - 14]]);
          continue;
        }
        const ux = b.v[0] / sp;
        const uy = -b.v[1] / sp;
        const x2 = cx + ux * sp * k;
        const y2 = cy + uy * sp * k;
        p += arrow(cx + ux * 7, cy + uy * 7, x2, y2, "fig-green");
        placer.addSegment(cx, cy, x2, y2);
        p += placer.near(x2, y2, ux, uy, `${b.label}${b.vLabel ? ": " + b.vLabel : ""}`, "fig-small", 8);
      }
    }
    return p;
  };
  s += panel(o.before, 0, "Before");
  s += line(8, panelH + 4, W - 8, panelH + 4, "fig-grid", true);
  s += panel(o.after, panelH + 8, "After");
  return svgFig(W, H, s, o.title);
}

// ---------------------------------------------------------------- vector sums (momentum, relative velocity)

export interface SumVector {
  v: [number, number];
  label: string;
  cls?: string;
}

/**
 * Tip-to-tail sum of vectors (x right, y up) with the resultant from the first tail to the last tip.
 * One scale for both axes, so the polygon closes exactly and angles are true.
 */
export function vectorSum(o: { vectors: SumVector[]; sum?: { label: string; cls?: string }; w?: number; maxH?: number; angleAt?: { deg: number; label: string }; title: string }): string {
  const pts: [number, number][] = [[0, 0]];
  for (const v of o.vectors) {
    const [x, y] = pts[pts.length - 1];
    pts.push([x + v.v[0], y + v.v[1]]);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-9);
  const world = { xMin: Math.min(...xs) - span * 0.02, xMax: Math.max(...xs) + span * 0.02, yMin: Math.min(...ys) - span * 0.02, yMax: Math.max(...ys) + span * 0.02 };
  const T = makeTransform(world, { w: o.w ?? 320, maxH: o.maxH ?? 230, minH: 110, pad: { l: 70, r: 70, t: 26, b: 26 } });
  const placer = new LabelPlacer(T.w, T.h);
  let s = "";
  const segs: [number, number, number, number, string, string][] = [];
  o.vectors.forEach((v, i) => {
    const [ax, ay] = T.pt(...pts[i]);
    const [bx, by] = T.pt(...pts[i + 1]);
    segs.push([ax, ay, bx, by, v.label, v.cls ?? "fig-accent"]);
  });
  if (o.sum) {
    const [ax, ay] = T.pt(...pts[0]);
    const [bx, by] = T.pt(...pts[pts.length - 1]);
    segs.push([ax, ay, bx, by, o.sum.label, o.sum.cls ?? "fig-orange"]);
  }
  for (const [ax, ay, bx, by] of segs) placer.addSegment(ax, ay, bx, by);
  for (const [ax, ay, bx, by, , cls] of segs) if (Math.hypot(bx - ax, by - ay) >= 4) s += arrow(ax, ay, bx, by, cls);
  if (o.angleAt) {
    const [ax, ay] = T.pt(0, 0);
    s += line(ax, ay, ax + 40, ay, "fig-grid", true);
    s += angleArc(ax, ay, 24, 0, o.angleAt.deg);
    const [mx, my] = deg2vec(o.angleAt.deg / 2);
    s += placer.place(o.angleAt.label, "fig-small", mx >= 0 ? "start" : "end", [[ax + mx * 32, ay + my * 32 + 4], [ax + 44, ay + 4]]);
  }
  for (const [ax, ay, bx, by, lab] of segs) {
    const L = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / L;
    const ny = (bx - ax) / L;
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const anchorFor = (sx: number): "start" | "middle" | "end" => (sx > 0.35 ? "start" : sx < -0.35 ? "end" : "middle");
    const c: [number, number, "start" | "middle" | "end"][] = [];
    for (const d of [10, 20, 32]) for (const sd of [1, -1]) c.push([mx + nx * d * sd, my + ny * d * sd + 4 + (ny * sd > 0.5 ? 4 : 0), anchorFor(nx * sd)]);
    s += placer.place(lab, "fig-small", "middle", c);
  }
  return svgFig(T.w, T.h, s, o.title);
}

// ---------------------------------------------------------------- area plots

type AreaOpts = Omit<PlotSpec, "shade" | "xLabel" | "yLabel"> & { from: number; to: number; areaLabel: string; xLabel?: string; yLabel?: string };

/** F(x) with the work W = ∫F dx shaded (positive and negative parts tinted apart). */
export function workAreaPlot(o: AreaOpts): string {
  return plot({ ...o, xLabel: o.xLabel ?? "x (m)", yLabel: o.yLabel ?? "F (N)", shade: [{ from: o.from, to: o.to, label: o.areaLabel }] });
}

/** F(t) with the impulse J = ∫F dt shaded. */
export function impulsePlot(o: AreaOpts): string {
  return plot({ ...o, xLabel: o.xLabel ?? "t (s)", yLabel: o.yLabel ?? "F (N)", shade: [{ from: o.from, to: o.to, label: o.areaLabel }] });
}
