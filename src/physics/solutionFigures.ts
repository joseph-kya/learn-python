// Visual worked solutions: one figure per key problem, drawn from the twin's own numbers and helper functions,
// so every length, angle, area and label agrees with the worked steps. Returns undefined for other twins.
import { LabelPlacer, angleArc, arrow, circle, deg2vec, dimArrow, dot, hatch, line, niceTicks, plot, rect, svgFig, sym, text } from "./svg.ts";
import { bankedCurve, collisionScene, impulsePlot, inclineBlock, num, pendulumRig, projectileTrajectory, vectorSum, workAreaPlot } from "./renders.ts";
import type { SceneVector } from "./renders.ts";
import type { P } from "./types.ts";
import { cliffFig } from "./sets/giancoli1.ts";
import { atwoodFig } from "./sets/giancoli2.ts";
import { vforceFig } from "./sets/giancoli3.ts";
import { impFig } from "./sets/giancoli4.ts";
import { skiB, skiVA } from "./sets/set01c.ts";
import { cone, curve, mow, plate } from "./sets/set02b.ts";
import { tarzan, vf } from "./sets/set04a.ts";
import { J13, coll14, mu12, parcel, pulse, wreck } from "./sets/set04b.ts";

const g = 9.81;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const dp = (v: number) => (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(3))));

/** Scale force magnitudes so the largest is `max` px (all arrows on one scale). */
const scaler = (mags: number[], max = 80) => {
  const top = Math.max(...mags.map(Math.abs));
  return (F: number) => (max * Math.abs(F)) / top;
};

/** A row of forces from one point, all on one scale, with components where given. */
function forceStar(o: {
  w?: number;
  h?: number;
  ground?: boolean;
  forces: { deg: number; mag: number; label: string; cls?: string; comps?: [string, string] }[];
  /** A line of text under the drawing. */
  caption?: string;
  title: string;
  max?: number;
}): string {
  const W = o.w ?? 300;
  const mags = o.forces.map((f) => Math.abs(f.mag));
  // one scale for all forces; the longest grows (up to 120 px) so the shortest stays a readable arrow
  const L = scaler(mags, Math.min(120, Math.max(o.max ?? 80, (10 * Math.max(...mags)) / Math.min(...mags))));
  const ext = (sel: (uy: number) => number) => Math.max(0, ...o.forces.map((f) => sel(deg2vec(f.deg)[1]) * L(f.mag)));
  const cx = W / 2;
  const cy = 36 + ext((uy) => -uy);
  const H = Math.max(o.h ?? 0, cy + ext((uy) => uy) + 36) + (o.caption ? 18 : 0);
  const placer = new LabelPlacer(W, H);
  let s = "";
  if (o.ground) s += hatch(cx - 110, cy + 10, cx + 110, cy + 10, -1);
  s += rect(cx - 12, cy - 10, 24, 20);
  placer.addBox({ x0: cx - 13, y0: cy - 11, x1: cx + 13, y1: cy + 11 });
  if (o.ground) placer.addSegment(cx - 110, cy + 10, cx + 110, cy + 10);
  const later: [number, number, number, number, string, string][] = [];
  for (const f of o.forces) {
    const [ux, uy] = deg2vec(f.deg);
    const len = L(f.mag);
    const x2 = cx + ux * len;
    const y2 = cy + uy * len;
    if (f.comps) {
      // dashed components along x and y from the same point
      if (Math.abs(ux * len) >= 8) {
        s += arrow(cx, cy, x2, cy, "fig-axis", true);
        later.push([x2, cy, Math.sign(ux), 0, f.comps[0], "fig-small"]);
        placer.addSegment(cx, cy, x2, cy);
      }
      if (Math.abs(uy * len) >= 8) {
        s += arrow(cx, cy, cx, y2, "fig-axis", true);
        later.push([cx, y2, 0, Math.sign(uy), f.comps[1], "fig-small"]);
        placer.addSegment(cx, cy, cx, y2);
      }
      s += line(x2, y2, x2, cy, "fig-grid", true) + line(x2, y2, cx, y2, "fig-grid", true);
    }
    s += arrow(cx, cy, x2, y2, f.cls ?? "fig-accent");
    placer.addSegment(cx, cy, x2, y2);
    later.unshift([x2, y2, ux, uy, f.label, "fig-label"]);
  }
  s += dot(cx, cy, 2.4);
  for (const [x, y, ux, uy, lab, cls] of later) s += placer.near(x, y, ux, uy, lab, cls, 10);
  if (o.caption) s += text(W / 2, H - 7, o.caption, "middle", "fig-small");
  return svgFig(W, H, s, o.title);
}

function piecewise(pts: [number, number][]): { from: number; to: number; f: (x: number) => number }[] {
  return pts.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = pts[i];
    return { from: x0, to: x1, f: (x: number) => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) };
  });
}

const builders: Record<string, (p: P) => string> = {
  // ---------------------------------------------------------------- Sheet 1: kinematics
  // s–t → v–t: the displacement is the area under v(t), and it equals the final position s₂.
  "g01-t02": (p) => cliffFig(p, true),
  "g02-t02": (p) => atwoodFig(p, true),
  "g03-t02": (p) => vforceFig(p, true),
  "g04-t06": (p) => impFig(p, true),
  "p01-t03": (p) => {
    const a = 2 * p.k;
    return plot({
      xMax: p.t2 * 1.05,
      yMax: p.v * 1.3,
      h: 190,
      xLabel: "t (s)",
      yLabel: "v (m/s)",
      xTicks: [p.t1, p.t2],
      yTicks: [p.v],
      fmt: (x) => num(x),
      pieces: [{ from: 0, to: p.t1, f: (t) => a * t }, { from: p.t1, to: p.t2, f: () => p.v }],
      shade: [{ from: 0, to: p.t2, label: `area = Δs = ${num(p.v * (p.t2 - p.t1 / 2))} m` }],
      callouts: [{ x: p.t1, label: `slope a = ${num(a)} m/s²` }],
      title: `Velocity against time; the shaded area ½·${num(p.t1)}·${num(p.v)} + ${num(p.t2 - p.t1)}·${num(p.v)} = ${num(p.s2)} m is the distance covered`,
    });
  },
  "p01-t04": (p) =>
    plot({
      xMax: p.T * 1.06,
      yMax: g * p.T * 1.2,
      h: 190,
      xLabel: "t (s)",
      yLabel: "v (m/s)",
      xTicks: Array.from({ length: p.T }, (_, i) => i + 1),
      yTicks: [g * p.T],
      fmt: (x) => num(x),
      pieces: [{ from: 0, to: p.T, f: (t) => g * t }],
      shade: [{ from: 0, to: p.T, label: `d = ½ g T² = ${num((g * p.T * p.T) / 2)} m` }],
      title: `Speed against time in free fall; the area under the line is the distance fallen, ${num((g * p.T * p.T) / 2)} m`,
    }),
  // Vertical throw from a cliff: y(t) with the apex and the landing at y = −H.
  "p01-t05": (p) => {
    const tl = (p.v0 + Math.sqrt(p.v0 * p.v0 + 2 * g * p.H)) / g;
    const ta = p.v0 / g;
    const ya = (p.v0 * p.v0) / (2 * g);
    return plot({
      xMax: tl * 1.08,
      yMin: -p.H * 1.1,
      yMax: ya * 1.35 + 4,
      h: 210,
      xLabel: "t (s)",
      yLabel: "y (m)",
      xTicks: niceTicks(tl, 4),
      yTicks: [ya, -p.H],
      fmt: (x) => num(x),
      pieces: [{ from: 0, to: tl, f: (t) => p.v0 * t - 0.5 * g * t * t }],
      callouts: [
        { x: ta, label: `top: t = ${num(ta)} s, y = ${num(ya)} m`, guides: true },
        { x: tl, y: -p.H, label: `lands: t = ${num(tl)} s`, guides: true },
      ],
      title: `Height against time for the throw: up to ${num(ya)} m after ${num(ta)} s, then down to −${p.H} m at ${num(tl)} s`,
    });
  },
  "p01-t16": (p) => {
    const a = deg(p.al);
    return projectileTrajectory({
      v0: p.v0,
      angle: a,
      apex: true,
      range: true,
      components: true,
      vAt: { t: p.t1, label: `v(${dp(p.t1)} s)` },
      angleLabel: `${num(a)}°`,
      title: `Trajectory to scale with v₀ split into components, the apex, the range and the velocity at ${dp(p.t1)} s`,
    });
  },
  "p01-t17": (p) =>
    projectileTrajectory({
      v0: p.v0,
      angle: p.a,
      apex: true,
      range: `x_F = v₀² sin 2α / g = ${num((p.v0 * p.v0 * Math.sin(rad(2 * p.a))) / g)} m`,
      components: true,
      angleLabel: `α = ${p.a}°`,
      title: `Trajectory to scale for ${p.v0} m/s at ${p.a}°, with the apex and the throwing distance`,
    }),
  // Ski jump: the exact path from A to B and the velocity at B (same px per m/s as v_A).
  "p01-t19": (p) => {
    const [xB, yB] = skiB(p);
    const vA = skiVA(p);
    const th = rad(p.th);
    const tf = xB / (vA * Math.cos(th));
    const vB = Math.hypot(vA * Math.cos(th), vA * Math.sin(th) - g * tf);
    return projectileTrajectory({
      v0: vA,
      angle: p.th,
      yLand: yB,
      apex: true,
      vLabel: `${sym("v", "A")} = ${num(vA)} m/s`,
      vAt: { t: tf, label: `${sym("v", "B")} = ${num(vB)} m/s` },
      angleLabel: `${p.th}°`,
      title: `The skier's exact path from A to B; B is ${num(xB)} m across and ${num(-yB)} m below A`,
    });
  },

  // ---------------------------------------------------------------- Sheet 2: forces
  // Case c): F₃ resolved; only its horizontal part competes with F₂, its vertical part presses into the ice.
  "p02-t01": (p) => {
    const N = p.m * g + p.F3 * Math.sin(rad(p.th));
    const net = p.F3 * Math.cos(rad(p.th)) - p.F2;
    return forceStar({
      ground: true,
      h: 240,
      forces: [
        { deg: -90, mag: p.m * g, label: `mg = ${num(p.m * g)} N`, cls: "fig-orange" },
        { deg: 90, mag: N, label: `N = ${num(N)} N` },
        { deg: 180, mag: p.F2, label: `F₂ = ${dp(p.F2)} N` },
        { deg: -p.th, mag: p.F3, label: `F₃ = ${dp(p.F3)} N`, comps: [`F₃ cos θ = ${num(p.F3 * Math.cos(rad(p.th)))} N`, `F₃ sin θ = ${num(p.F3 * Math.sin(rad(p.th)))} N`] },
      ],
      caption: `net x-force: F₃ cos θ − F₂ = ${num(net)} N`,
      title: `Forces on the disc in case c), one scale: N balances mg plus F₃'s downward part; the net force along x is ${num(net)} N`,
    });
  },
  // Car charm: the string's tension resolved; T cos θ carries the weight, T sin θ gives the deceleration.
  "p02-t07": (p) => {
    const a = p.v / p.t;
    const th = deg(Math.atan(a / g));
    const T = Math.hypot(g, a);
    const W = 300;
    const H = 240;
    const k = 70 / g; // px per (N/kg): forces per unit mass on one scale
    const bx = 170;
    const by = 150;
    const Ls = 120;
    const [ux, uy] = deg2vec(90 + th);
    const mx = bx + ux * Ls;
    const my = by + uy * Ls;
    const placer = new LabelPlacer(W, H);
    let s = hatch(mx - 40, my, mx + 40, my, -1) + line(bx, by, mx, my, "fig-ink") + line(mx, my, mx, by + 30, "fig-grid", true);
    s += angleArc(mx, my, 34, -90, -90 + th) + text(mx + 6, my + 52, `θ = ${num(th)}°`, "start", "fig-small");
    placer.addBox({ x0: mx + 6, y0: my + 40, x1: mx + 80, y1: my + 54 });
    placer.addSegment(bx, by, mx, my);
    s += circle(bx, by, 7, "fig-fill fig-accent");
    const tl = T * k;
    s += arrow(bx, by, bx + ux * tl, by + uy * tl, "fig-accent");
    s += arrow(bx, by, bx + ux * tl, by, "fig-axis", true) + arrow(bx, by, bx, by + uy * tl, "fig-axis", true);
    s += line(bx + ux * tl, by + uy * tl, bx + ux * tl, by, "fig-grid", true);
    s += arrow(bx, by, bx, by + g * k, "fig-orange");
    for (const [a1, b1, a2, b2] of [[bx, by, bx + ux * tl, by], [bx, by, bx, by + uy * tl], [bx, by, bx, by + g * k]]) placer.addSegment(a1, b1, a2, b2);
    s += placer.near(bx + ux * tl, by, -1, 0, `T sin θ = ma = m·${num(a)} m/s²`, "fig-small", 8);
    s += placer.near(bx, by + uy * tl, 0.3, -1, "T cos θ = mg", "fig-small", 8);
    s += placer.near(bx, by + g * k, 0, 1, "mg", "fig-label", 10);
    s += arrow(W - 70, H - 14, W - 14, H - 14, "fig-green") + text(W - 42, H - 20, "travel", "middle", "fig-small");
    s += arrow(70, H - 14, 20, H - 14, "fig-orange") + text(46, H - 20, `a = ${num(a)} m/s²`, "middle", "fig-small");
    return svgFig(W, H, s, `The charm's string makes θ = ${num(th)}° with the vertical: tan θ = a/g with a = ${num(a)} m/s²; tension and weight drawn on one scale`);
  },
  "p02-t09": (p) => {
    const r = mow(p);
    return forceStar({
      ground: true,
      h: 250,
      forces: [
        { deg: -90, mag: p.m * g, label: `mg = ${num(p.m * g)} N`, cls: "fig-orange" },
        { deg: 90, mag: r.N, label: `N = mg + F sin θ = ${num(r.N)} N` },
        { deg: 180, mag: r.fr, label: `f = F cos θ = ${num(r.fr)} N` },
        { deg: -p.th, mag: p.F, label: `F = ${dp(p.F)} N`, comps: [`F cos θ = ${num(r.fr)} N`, `F sin θ = ${num(p.F * r.s)} N`] },
      ],
      title: `Forces on the mower at constant speed, one scale: the handle force split into ${num(r.fr)} N forward and ${num(p.F * r.s)} N down`,
    });
  },
  // Block A on the incline: the weight resolved along and perpendicular to the slope.
  "p02-t10": (p) => {
    const r = plate(p);
    const Wt = p.mA * g;
    const L = scaler([Wt, r.T], 84);
    const v: SceneVector[] = [
      { dir: "weight", len: L(Wt), label: `${sym("m", "A")}g = ${num(Wt)} N`, cls: "fig-orange" },
      { dir: "down", len: L(Wt * r.s), label: `${sym("m", "A")}g sin θ = ${num(Wt * r.s)} N`, cls: "fig-orange", dash: true },
      { dir: "into", len: L(Wt * r.c), label: `${sym("m", "A")}g cos θ = ${num(Wt * r.c)} N`, cls: "fig-orange", dash: true },
      { dir: "normal", len: L(Wt * r.c), label: `N = ${num(Wt * r.c)} N` },
      { dir: "up", len: L(r.T), label: `T = ${num(r.T)} N` },
    ];
    return inclineBlock({ theta: p.th, length: 6, block: { at: 3.4, size: 0.8, label: "A" }, vectors: v, labels: { theta: `θ = ${p.th}°` }, w: 330, maxH: 260, title: `Block A on the ${p.th}° slope: m_A g = ${num(Wt)} N splits into ${num(Wt * r.s)} N along and ${num(Wt * r.c)} N into the slope` });
  },
  "p02-t11": (p) => {
    const Wt = p.m * g;
    const s = Math.sin(rad(p.th));
    const c = Math.cos(rad(p.th));
    const v: SceneVector[] = [
      { dir: "weight", len: 80, label: `mg = ${num(Wt)} N`, cls: "fig-orange" },
      { dir: "down", len: 80 * s, label: `mg sin θ = ${num(Wt * s)} N`, cls: "fig-orange", dash: true },
      { dir: "into", len: 80 * c, label: `mg cos θ = ${num(Wt * c)} N`, cls: "fig-orange", dash: true },
      { dir: "normal", len: 80 * c, label: `N = ${num(Wt * c)} N` },
      { dir: "up", len: 80 * s, label: `fₛ = mg sin θ` },
    ];
    return inclineBlock({ theta: p.th, length: 6, block: { at: 3.2, size: 0.8 }, vectors: v, labels: { theta: `θ = ${p.th}°` }, w: 330, maxH: 250, title: `Braked robot on the ${p.th}° slope: static friction must match mg sin θ while N = mg cos θ, so μₛ ≥ tan θ = ${num(s / c)}` });
  },
  "p02-t13": (p) => {
    const c = curve(p);
    const Wt = p.m * g;
    const L = scaler([Wt, c.need], 86);
    return bankedCurve({
      theta: 0,
      normal: { len: L(Wt), label: `N = ${num(Wt)} N` },
      weight: { len: L(Wt), label: `mg` },
      friction: { len: L(c.need), label: `fₛ = mv²/r = ${num(c.need)} N` },
      radius: `centre, r = ${p.r} m`,
      title: `Flat curve: static friction of ${num(c.need)} N points to the centre and is the whole centripetal force`,
    });
  },
  // Conic pendulum: F cos θ = mg and F sin θ = m v²/r, with r = l sin θ.
  "p02-t14": (p) => {
    const th = rad(p.th);
    const c = cone(p);
    const W = 310;
    const H = 250;
    const px = 110;
    const py = 22;
    const Lr = 150;
    const bx = px + Lr * Math.sin(th);
    const by = py + Lr * Math.cos(th);
    const k = 62 / (p.m * g);
    const F = c.F * k;
    const placer = new LabelPlacer(W, H);
    let s = hatch(px - 50, py, px + 50, py, -1) + line(px, py, px, by + 10, "fig-grid", true) + line(px, py, bx, by, "fig-ink");
    placer.addSegment(px, py, bx, by);
    placer.addSegment(px, py, px, by + 10);
    s += angleArc(px, py, 34, -90, -90 + p.th) + text(px + 6, py + 52, `θ = ${p.th}°`, "start", "fig-small");
    placer.addBox({ x0: px + 4, y0: py + 40, x1: px + 66, y1: py + 54 });
    s += dimArrow(px, by + 26, bx, by + 26, "", 0) + text((px + bx) / 2, by + 41, `r = l sin θ = ${num(p.l * Math.sin(th))} m`, "middle", "fig-small");
    placer.addBox({ x0: px, y0: by + 18, x1: bx + 60, y1: by + 44 });
    s += circle(bx, by, 7, "fig-fill fig-accent");
    const ux = -Math.sin(th);
    const uy = -Math.cos(th);
    s += arrow(bx, by, bx + ux * F, by + uy * F, "fig-accent");
    s += arrow(bx, by, bx + ux * F, by, "fig-axis", true) + arrow(bx, by, bx, by + uy * F, "fig-axis", true);
    s += line(bx + ux * F, by + uy * F, bx + ux * F, by, "fig-grid", true) + line(bx + ux * F, by + uy * F, bx, by + uy * F, "fig-grid", true);
    s += arrow(bx, by, bx, by + 62, "fig-orange");
    for (const [a1, b1, a2, b2] of [[bx, by, bx + ux * F, by + uy * F], [bx, by, bx + ux * F, by], [bx, by, bx, by + uy * F], [bx, by, bx, by + 62]]) placer.addSegment(a1, b1, a2, b2);
    s += placer.near(bx + ux * F, by, -0.2, 1, `F sin θ = mv²/r`, "fig-small", 12);
    s += placer.near(bx, by + uy * F, 1, 0, `F cos θ = mg`, "fig-small", 8);
    s += placer.near(bx, by + 62, 1, 0.3, `mg = ${num(p.m * g)} N`, "fig-small", 8);
    s += placer.near(bx + ux * F, by + uy * F, -0.6, -0.6, `F = ${num(c.F)} N`, "fig-label", 8);
    return svgFig(W, H, s, `Conic pendulum at θ = ${p.th}°: the rope force ${num(c.F)} N splits into ${num(p.m * g)} N up and ${num(c.F * Math.sin(th))} N towards the centre`);
  },

  // ---------------------------------------------------------------- Sheet 4: work, energy, momentum
  "p04-t01": (p) => {
    const Wt = p.m * g;
    const s = Math.sin(rad(p.th));
    const c = Math.cos(rad(p.th));
    const v: SceneVector[] = [
      { dir: "weight", len: 82, label: `mg = ${num(Wt)} N`, cls: "fig-orange" },
      { dir: "down", len: 82 * s, label: `mg sin θ`, cls: "fig-orange", dash: true },
      { dir: "normal", len: 82 * c, label: `N = ${num(Wt * c)} N` },
      { dir: "up", len: 82 * s, label: `F = mg sin θ = ${num(Wt * s)} N` },
    ];
    return inclineBlock({ theta: p.th, length: p.s, block: { at: p.s * 0.6, size: p.s * 0.16 }, vectors: v, labels: { theta: `${p.th}°`, length: `s = ${dp(p.s)} m`, height: `h = ${num(p.s * s)} m` }, w: 330, maxH: 270, title: `Piano on the ${p.th}° incline: the push balances mg sin θ = ${num(Wt * s)} N, so W_P = −${num(Wt * s * p.s)} J and W_G = +${num(Wt * s * p.s)} J` });
  },
  // Work = signed area under F(x): positive part above the axis, negative part below.
  "p04-t02": (p) => {
    const v = vf(p);
    const pts: [number, number][] = [[0, 0], [p.x1, p.F1], [v.x2, p.F1], [v.x4, -p.F2], [v.x5, -p.F2], [v.X, 0]];
    const pos = v.Wa;
    const neg = v.Wa - v.Wb;
    return workAreaPlot({
      w: 330,
      h: 220,
      xMax: v.X * 1.08,
      yMin: -p.F2 * 1.35,
      yMax: p.F1 * 1.35,
      xTicks: niceTicks(v.X, 5),
      yTicks: [p.F1, -p.F2],
      fmt: (x) => num(x),
      pieces: piecewise(pts),
      from: 0,
      to: v.X,
      areaLabel: "",
      callouts: [{ x: v.x3, y: 0, label: `F = 0 at x = ${num(v.x3)} m` }],
      notes: [
        { x: v.x3 / 2, y: p.F1 * 0.45, label: `+${num(pos)} J`, anchor: "middle" },
        { x: (v.x3 + v.X) / 2, y: -p.F2 * 0.5, label: `−${num(neg)} J`, anchor: "middle" },
      ],
      title: `Work as area under F(x): ${num(pos)} J up to x = ${num(v.x3)} m, then −${num(neg)} J, ${num(v.Wb)} J in total`,
    });
  },
  "p04-t07": (p) => {
    const t = tarzan(p);
    const c = Math.cos(rad(t.th));
    return pendulumRig({
      L: p.L,
      theta: t.th,
      drop: true,
      labels: { theta: `θ = ${num(t.th)}°`, L: `L = ${dp(p.L)} m` },
      vBottom: `${dp(p.v)} m/s`,
      tension: { len: 70 * c, label: `T = mg cos θ = ${num(t.Tr)} N` },
      title: `Release point: ½v² = gL(1 − cos θ) gives θ = ${num(t.th)}° and a rise of ${num(p.L * (1 - c))} m; there T = mg cos θ = ${num(t.Tr)} N`,
    });
  },
  "p04-t12": (p) => {
    const s = Math.sin(rad(p.th));
    const c = Math.cos(rad(p.th));
    const mu = mu12(p);
    const v: SceneVector[] = [
      { dir: "weight", len: 78, label: "mg", cls: "fig-orange" },
      { dir: "down", len: 78 * s, label: "mg sin θ", cls: "fig-orange", dash: true },
      { dir: "into", len: 78 * c, label: "mg cos θ", cls: "fig-orange", dash: true },
      { dir: "normal", len: 78 * c, label: "N = mg cos θ" },
    ];
    if (78 * mu * c >= 9) v.push({ dir: "down", len: 78 * mu * c, label: `f = μ mg cos θ` });
    return inclineBlock({ theta: p.th, length: p.s, block: { at: p.s * 0.5, size: p.s * 0.1 }, vectors: v, labels: { theta: `${p.th}°`, length: `s = ${p.s} m`, height: `h = ${num(p.s * s)} m` }, w: 330, maxH: 250, title: `Gliding ${p.s} m up the ${p.th}° slope: ½v² = g s sin θ + μ g s cos θ, so μ = ${num(mu)}` });
  },
  "p04-t13": (p) => {
    const fMax = Math.ceil((p.Fm + 30) / 50) * 50;
    return impulsePlot({
      w: 320,
      h: 200,
      xMax: 0.12,
      yMax: fMax,
      xTicks: [0.02, 0.04, 0.06, 0.08, 0.1],
      yTicks: niceTicks(fMax, 3),
      fmt: (x) => dp(x),
      pieces: [{ from: 0, to: 0.12, f: (t) => pulse(p, t) }],
      from: p.t0,
      to: p.t0 + p.T,
      areaLabel: `J ≈ ${num(J13(p))} N·s`,
      callouts: [{ x: p.t0 + p.T / 2, label: `peak ${dp(p.Fm)} N` }],
      title: `Impulse as the area under F(t): about half of ${dp(p.Fm)} N × ${dp(p.T)} s, J ≈ ${num(J13(p))} N·s`,
    });
  },
  "p04-t14": (p) => {
    const c = coll14(p);
    return collisionScene({
      before: [{ label: `${dp(p.m1)} kg`, v: [p.v, 0] }, { label: `${dp(p.m2)} kg`, v: [0, 0] }],
      after: [{ label: `${dp(p.m1)} kg`, v: [c.v1, 0], vLabel: `${num(Math.abs(c.v1))} m/s` }, { label: `${dp(p.m2)} kg`, v: [c.v2, 0] }],
      title: `Before and after the spring has pushed the blocks apart (elastic): ${num(c.v1)} m/s and ${num(c.v2)} m/s, arrows on one speed scale`,
    });
  },
  // Momentum polygon: the three chunks' momenta close to zero.
  "p04-t17": (p) =>
    vectorSum({
      vectors: [
        { v: [p.a * p.pv, 0], label: `${p.a}m · ${p.pv}v` },
        { v: [0, p.b * p.qv], label: `${p.b}m · ${p.qv}v` },
        { v: [-p.a * p.pv, -p.b * p.qv], label: `${p.c}m · v₃`, cls: "fig-orange" },
      ],
      title: `The momenta of the three chunks add tip to tail to zero, so the third chunk moves at (−${num((p.a * p.pv) / p.c)}, −${num((p.b * p.qv) / p.c)}) v`,
    }),
  "p04-t20": (p) => {
    const r = parcel(p);
    return collisionScene({
      before: [{ label: `m = ${dp(p.m)} kg`, v: [r.v, 0] }, { label: `M = ${dp(p.M)} kg`, v: [0, 0] }],
      after: [{ label: `m = ${dp(p.m)} kg`, v: [r.v1, 0], vLabel: `${num(Math.abs(r.v1))} m/s` }, { label: `M = ${dp(p.M)} kg`, v: [r.v2, 0] }],
      title: `Elastic collision at the foot of the slide: m arrives at ${num(r.v)} m/s, rebounds at ${num(Math.abs(r.v1))} m/s, M leaves at ${num(r.v2)} m/s`,
    });
  },
  "p04-t21": (p) => {
    const r = wreck(p);
    const P0: [number, number] = [p.mc * p.v1, p.mv * p.v2];
    const k = 1 / 1000;
    const before = vectorSum({
      vectors: [{ v: [P0[0] * k, 0], label: `car ${num(P0[0] * k)}` }, { v: [0, P0[1] * k], label: `van ${num(P0[1] * k)}` }],
      sum: { label: `total ${num(Math.hypot(...P0) * k)}` },
      w: 300,
      maxH: 170,
      title: `Before: car and van momenta (in 1000 kg·m/s) add to the total`,
    });
    const after = vectorSum({
      vectors: [{ v: [r.half * p.v1r * k, 0], label: `rear ${num(r.half * p.v1r * k)}` }, { v: [r.mw * r.vx * k, r.mw * r.vy * k], label: `wreck ${num(r.mw * r.speed * k)}` }],
      sum: { label: `total ${num(Math.hypot(...P0) * k)}` },
      w: 300,
      maxH: 170,
      title: `After: rear half plus wreck give the same total; the wreck moves at ${num(r.speed)} m/s, ${num(r.dir)}° north of east`,
    });
    return before + after;
  },
};

/** Visual worked solution for a twin, or undefined when it has none. */
export function solutionFigureFor(twinId: string, p: P): string | undefined {
  return builders[twinId]?.(p);
}

/** The twins that have a visual worked solution. */
export const SOLUTION_FIGURE_IDS = Object.keys(builders);
