// Set 04 (work, energy and momentum), twins of problems 1–11. Wording and notation follow the sheet; only the numbers change.
import type { P, Twin } from "../types.ts";
import { arrow, dot, circle, dimArrow, hatch, labelSafe, line, makeTransform, path, poly, rect, spring, svgFig, sym, text } from "../svg.ts";
import { pendulumRig } from "../renders.ts";
import { ans, ansExpr, deg, distinct, f, g, n, rad, st, tx, u, written } from "./kit.ts";

const L10 = "10 Torque, Gravitation, Work and Energy";
const L11 = "11 Gravitational Field, Work, Kinetic and Potential Energy";
const L12 = "12 Energy Conservation in Practice, Momentum and Collisions";

// ---------------------------------------------------------------- 1 The Piano Mover

export const t01: Twin = {
  id: "p04-t01",
  sheet: 4,
  num: "1",
  title: "The Piano Mover",
  skill: "work of constant forces, incline",
  lecture: L10,
  usesG: true,
  params: { m: { min: 200, max: 500, step: 10 }, s: { min: 2.5, max: 8, step: 0.1 }, th: { pick: [20, 22, 25, 28, 32, 35, 38] } },
  sheetValues: { m: 380, s: 4.6, th: 30 },
  prompt: (p) => tx`A ${f(p.m)} kg piano slides ${f(p.s, 1)} m down a ${f(p.th)}° incline and is kept from accelerating by a man who is pushing back on it parallel to the incline. Ignore friction.`,
  parts: [
    { kind: "number", label: "(a) Determine the force exerted by the man.", unit: "N", signless: true, answer: (p) => p.m * g * Math.sin(rad(p.th)), slips: (p) => distinct(p.m * g * Math.sin(rad(p.th)), [[p.m * g * Math.cos(rad(p.th)), "That’s the component into the incline; along it the piano is pulled by m g sin θ."]]) },
    {
      kind: "number",
      label: "(b) Determine the work done on the piano by the man.",
      unit: "J",
      answer: (p) => -p.m * g * Math.sin(rad(p.th)) * p.s,
      slips: (p) => distinct(-p.m * g * Math.sin(rad(p.th)) * p.s, [[-p.m * g * Math.cos(rad(p.th)) * p.s, "The man pushes with m g sin θ along the incline, not m g cos θ."]]),
    },
    {
      kind: "number",
      label: "(c) Determine the work done on the piano by the force of gravity.",
      unit: "J",
      answer: (p) => p.m * g * Math.sin(rad(p.th)) * p.s,
      slips: (p) => [[p.m * g * p.s, "Only the component of gravity along the path does work: m g s sin θ (the height drop is s sin θ)."]],
    },
    { kind: "number", label: "(d) Determine the net work done on the piano.", unit: "J", bareUnit: "J", abs: 0.5, answer: () => 0 },
  ],
  hints: [
    () => tx`No acceleration: the forces along the incline balance (Newton’s first law). Work of a constant force: $W = F s \cos\varphi$, with $\varphi$ the angle between force and displacement.`,
    () => tx`Along the incline: gravity’s component $m g \sin\theta$ pulls down the slope, the man pushes up the slope with the same size. The normal force is perpendicular to the motion and does no work.`,
    () => tx`Set up, unsolved: $F_P = m g \sin\theta$; $W_P = F_P s \cos 180°$; $W_G = m g \sin\theta * s$; $W_{net} = W_P + W_G + W_N$.`,
  ],
  steps: (p) => {
    const F = p.m * g * Math.sin(rad(p.th));
    return [
      ans(tx`(a) $F_P = m g \sin\theta$ = ${f(p.m)} × 9.81 × sin ${f(p.th)}° N = ${u(F, "N", 4)}.`, 0, F),
      ans(tx`(b) The push points up the incline, the motion down: $W_P = -F_P s$ = −${n(F, 4)} N × ${f(p.s, 1)} m = −${u(F * p.s, "J", 4)}.`, 1, -F * p.s),
      ans(tx`(c) $W_G = m g \sin\theta * s$ = +${u(F * p.s, "J", 4)} (= $m g h$ with the drop $h = s \sin\theta$).`, 2, F * p.s),
      ans(tx`(d) $W_{net} = W_P + W_G + W_N$ = 0 ($W_N$ = 0): no change in kinetic energy, as it must be at constant speed.`, 3, 0),
    ];
  },
  ranges: { 0: [600, 3200], 1: [1500, 25000], 2: [1500, 25000] },
};

// ---------------------------------------------------------------- 2 Work by a Variable Force

// F(x): 0 → F1 at x1, flat to x2, straight down through 0 at x3 to −F2 at x4, flat to x5, back up to 0 at X
export const vf = (p: P) => {
  const x2 = p.x1 + p.w1;
  const x3 = x2 + p.r1;
  const r2 = (p.r1 * p.F2) / p.F1;
  const x4 = x3 + r2;
  const x5 = x4 + p.w2;
  const X = x5 + p.r3;
  const Wa = 0.5 * p.x1 * p.F1 + p.w1 * p.F1 + 0.5 * p.r1 * p.F1;
  const Wneg = 0.5 * r2 * p.F2 + p.w2 * p.F2 + 0.5 * p.r3 * p.F2;
  return { x2, x3, r2, x4, x5, X, Wa, Wb: Wa - Wneg };
};
const forceGraph = (p: P) => {
  const v = vf(p);
  const W = 340;
  const H = 230;
  const left = 46;
  const right = 30;
  const xMax = Math.ceil(v.X + 1);
  const yTop = Math.ceil((p.F1 + 50) / 100) * 100;
  const yBot = -Math.ceil((p.F2 + 50) / 100) * 100;
  const X = (x: number) => left + ((W - left - right) * x) / xMax;
  const Y = (y: number) => 14 + ((H - 28) * (yTop - y)) / (yTop - yBot);
  // Split precisely at the zero crossing so each signed area has its own tint.
  let body = poly([[left, Y(0)], [X(p.x1), Y(p.F1)], [X(v.x2), Y(p.F1)], [X(v.x3), Y(0)]], "fig-area") +
    poly([[X(v.x3), Y(0)], [X(v.x4), Y(-p.F2)], [X(v.x5), Y(-p.F2)], [X(v.X), Y(0)]], "fig-area fig-negative");
  let grid = "";
  let ticks = "";
  for (let y = yBot; y <= yTop; y += 100) {
    if (y) grid += `M${left} ${Y(y)}H${X(xMax)}`;
    ticks += `M${left - 3} ${Y(y)}h6`;
    body += text(left - 6, Y(y) + 4, y === 0 ? "0" : n(y, 3), "end", "fig-small");
  }
  for (let x = 1; x <= xMax; x++) {
    grid += `M${X(x)} ${Y(yBot)}V${Y(yTop)}`;
    ticks += `M${X(x)} ${Y(0) - 3}v6`;
    if (x % 5 === 0) body += text(X(x), H + 1, String(x), "middle", "fig-small");
  }
  body += path(grid, "fig-grid", true) + path(ticks, "fig-axis-line");
  body += arrow(left, Y(0), W - 6, Y(0), "fig-axis") + arrow(left, H - 4, left, 4, "fig-axis");
  body += text(W - 6, Y(0) - 7, "x (m)", "end", "fig-small") + text(left + 6, 12, "Fₓ (N)", "start", "fig-small");
  const pts: [number, number][] = [[0, 0], [p.x1, p.F1], [v.x2, p.F1], [v.x4, -p.F2], [v.x5, -p.F2], [v.X, 0]];
  body += path(pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(" "), "fig-curve");
  for (const [x, y] of pts) body += dot(X(x), Y(y), 2.8, "fig-fill fig-accent");
  const vertices = pts.map(([x, y]) => `<span>(${n(x, 3)}, ${y})</span>`).join(", ");
  return svgFig(W, H + 8, body, "Force against position, with straight lines between the marked points.") +
    `<p class="tw-note fig-coords"><strong>Points (m, N)</strong> ${vertices}</p>`;
};

export const t02: Twin = {
  id: "p04-t02",
  sheet: 4,
  num: "2",
  title: "Work by a Variable Force",
  skill: "work = area under F(x)",
  lecture: L10,
  params: {
    F1: { min: 200, max: 600, step: 100 },
    x1: { min: 2, max: 4, step: 1 },
    w1: { min: 2, max: 4, step: 1 },
    r1: { min: 2, max: 4, step: 0.5 },
    F2: { min: 100, max: 300, step: 50 },
    w2: { min: 1, max: 2, step: 0.5 },
    r3: { min: 1, max: 2, step: 0.5 },
  },
  sheetValues: { F1: 400, x1: 3 },
  valid: (p) => {
    const r2 = (p.r1 * p.F2) / p.F1;
    return Math.abs(r2 * 2 - Math.round(r2 * 2)) < 1e-9 && r2 >= 0.5 && Number.isInteger(vf(p).x3 * 2) && Math.abs(vf(p).Wb) > 200;
  },
  prompt: (p) => tx`The force on a particle, acting along the $x$ axis, varies as shown in the figure below. Determine the work done by this force to move the particle along the $x$ axis: (a) from $x$ = 0.0 to $x$ = ${f(vf(p).x3, 1)} m; (b) from $x$ = 0.0 to $x$ = ${f(vf(p).X, 1)} m.`,
  figure: forceGraph,
  parts: [
    { kind: "number", label: (p) => tx`(a) The work from $x$ = 0.0 to $x$ = ${f(vf(p).x3, 1)} m.`, unit: "J", tol: 0.02, answer: (p) => vf(p).Wa },
    {
      kind: "number",
      label: (p) => tx`(b) The work from $x$ = 0.0 to $x$ = ${f(vf(p).X, 1)} m.`,
      unit: "J",
      tol: 0.02,
      answer: (p) => vf(p).Wb,
      slips: (p) => distinct(vf(p).Wb, [[vf(p).Wa + (vf(p).Wa - vf(p).Wb), "Area below the x axis counts negative: the force points against the motion there."]]),
    },
  ],
  hints: [
    () => tx`The work of a force along $x$ is $W = \int F_x \, dx$: the signed area under the $F_x$–$x$ graph.`,
    () => tx`Cut the area into triangles and rectangles at the corners of the graph. Parts below the $x$ axis count negative.`,
    () => tx`Set up, unsolved: (a) triangle + rectangle + triangle above the axis; (b) the same minus the triangle, rectangle and triangle below the axis.`,
  ],
  steps: (p) => {
    const v = vf(p);
    return [
      st(tx`Corners: (0, 0), (${f(p.x1)}, ${f(p.F1)}), (${f(v.x2)}, ${f(p.F1)}), (${f(v.x3, 1)}, 0), (${f(v.x4, 1)}, −${f(p.F2)}), (${f(v.x5, 1)}, −${f(p.F2)}), (${f(v.X, 1)}, 0).`),
      ans(tx`(a) $W = \frac{1}{2} * ${f(p.x1)} * ${f(p.F1)} + ${f(p.w1)} * ${f(p.F1)} + \frac{1}{2} * ${f(p.r1, 1)} * ${f(p.F1)}$ J = ${u(v.Wa, "J", 4)}.`, 0, v.Wa),
      ans(tx`(b) Below the axis: $\frac{1}{2} * ${f(v.r2, 1)} * ${f(p.F2)} + ${f(p.w2, 1)} * ${f(p.F2)} + \frac{1}{2} * ${f(p.r3, 1)} * ${f(p.F2)}$ J = ${u(v.Wa - v.Wb, "J", 4)}; $W$ = ${n(v.Wa, 4)} − ${n(v.Wa - v.Wb, 4)} J = ${u(v.Wb, "J", 4)}.`, 1, v.Wb),
    ];
  },
  ranges: { 0: [600, 6000], 1: [200, 6000] },
};

// ---------------------------------------------------------------- 3 The Roller Coaster

const coasterFig = (p: P) => {
  const W = 330;
  const H = 200;
  const base = 175;
  const k = 120 / p.h1;
  const Y = (h: number) => base - h * k;
  const d = `M35 ${base} C 55 ${base} 55 ${Y(p.h1)} 80 ${Y(p.h1)} C 110 ${Y(p.h1)} 115 ${base} 135 ${base} C 155 ${base} 160 ${Y(p.h3)} 185 ${Y(p.h3)} C 210 ${Y(p.h3)} 215 ${Y(p.h4)} 245 ${Y(p.h4)} L ${W - 20} ${Y(p.h4)}`;
  const body =
    line(10, base, W - 10, base, "fig-ground") +
    path(d, "fig-curve") +
    text(80, Y(p.h1) - 8, "1", "middle", "fig-label") +
    text(135, base - 6, "2", "middle", "fig-label") +
    text(185, Y(p.h3) - 8, "3", "middle", "fig-label") +
    text(255, Y(p.h4) - 8, "4", "middle", "fig-label") +
    line(39, Y(p.h1), 70, Y(p.h1), "fig-grid", true) +
    arrow(39, base, 39, Y(p.h1) + 1, "fig-axis") +
    text(34, (base + Y(p.h1)) / 2, `${f(p.h1)} m`, "end", "fig-small") +
    line(195, Y(p.h3), W - 40, Y(p.h3), "fig-grid", true) +
    arrow(W - 40, base, W - 40, Y(p.h3) + 1, "fig-axis") +
    text(W - 36, Y(p.h3) + 1, `${f(p.h3)} m`, "start", "fig-small") +
    arrow(W - 60, base, W - 60, Y(p.h4) + 1, "fig-axis") +
    text(W - 64, (base + Y(p.h4)) / 2 + 4, `${f(p.h4)} m`, "end", "fig-small");
  return svgFig(W, H, body, `Roller-coaster track: point 1 at ${f(p.h1)} m, point 2 at the bottom, point 3 at ${f(p.h3)} m, point 4 at ${f(p.h4)} m.`);
};

export const t03: Twin = {
  id: "p04-t03",
  sheet: 4,
  num: "3",
  title: "The Roller Coaster",
  skill: "energy conservation, track",
  lecture: L11,
  usesG: true,
  params: { h1: { min: 24, max: 45, step: 1 }, h3: { min: 14, max: 40, step: 1 }, h4: { min: 6, max: 30, step: 1 } },
  sheetValues: { h1: 32, h3: 26, h4: 14 },
  valid: (p) => p.h3 <= p.h1 - 3 && p.h4 <= p.h3 - 4,
  prompt: (p) => tx`A roller-coaster car shown in the figure below is pulled up to point 1 where it is released from rest. Assuming no friction, calculate the speed at points 2, 3, and 4.`,
  figure: coasterFig,
  parts: [
    {
      kind: "vector",
      label: "The speeds at points 2, 3 and 4.",
      fields: [
        { label: "v₂", unit: "m/s", signless: true, answer: (p) => Math.sqrt(2 * g * p.h1) },
        { label: "v₃", unit: "m/s", signless: true, answer: (p) => Math.sqrt(2 * g * (p.h1 - p.h3)), slips: (p) => distinct(Math.sqrt(2 * g * (p.h1 - p.h3)), [[Math.sqrt(2 * g * p.h3), "Use the drop from point 1, h₁ − h₃, not the height of point 3."]]) },
        { label: "v₄", unit: "m/s", signless: true, answer: (p) => Math.sqrt(2 * g * (p.h1 - p.h4)), slips: (p) => distinct(Math.sqrt(2 * g * (p.h1 - p.h4)), [[Math.sqrt(2 * g * p.h4), "Use the drop from point 1, h₁ − h₄, not the height of point 4."]]) },
      ],
    },
  ],
  hints: [
    () => tx`No friction: mechanical energy is conserved, $\frac{1}{2} m v^2 + m g h$ = const. The mass cancels.`,
    () => tx`Start from rest at point 1. The speed at any point depends only on how far below point 1 it is.`,
    (p) => tx`Set up, unsolved: $m g * ${f(p.h1)} = \frac{1}{2} m v_i^2 + m g h_i$ with $h_2 = 0$, $h_3 = ${f(p.h3)}$ m, $h_4 = ${f(p.h4)}$ m.`,
  ],
  steps: (p) => [
    ans(tx`$v_2 = \sqrt{2 g h_1} = \sqrt{2 * 9.81 * ${f(p.h1)}}$ m/s = ${u(Math.sqrt(2 * g * p.h1), "m/s")}.`, 0, Math.sqrt(2 * g * p.h1), 0),
    ans(tx`$v_3 = \sqrt{2 g (h_1 - h_3)} = \sqrt{2 * 9.81 * ${f(p.h1 - p.h3)}}$ m/s = ${u(Math.sqrt(2 * g * (p.h1 - p.h3)), "m/s")}.`, 0, Math.sqrt(2 * g * (p.h1 - p.h3)), 1),
    ans(tx`$v_4 = \sqrt{2 g (h_1 - h_4)} = \sqrt{2 * 9.81 * ${f(p.h1 - p.h4)}}$ m/s = ${u(Math.sqrt(2 * g * (p.h1 - p.h4)), "m/s")}.`, 0, Math.sqrt(2 * g * (p.h1 - p.h4)), 2),
  ],
  ranges: { 0: [20, 30] },
};

// ---------------------------------------------------------------- 4 Dropping a Mass on a Spring

const springPairFig = () => {
  const body =
    hatch(60, 190, 130, 190) +
    spring(95, 190, 95, 120, 7, 7) +
    rect(80, 96, 30, 24) +
    text(115, 112, "at rest", "start", "fig-small") +
    line(60, 80, 210, 80, "fig-grid", true) +
    line(60, 120, 80, 120, "fig-axis-line", true) +
    arrow(70, 80, 70, 120, "fig-axis") +
    text(64, 104, sym("d"), "end", "fig-label") +
    text(95, 206, "(a)", "middle", "fig-small") +
    hatch(150, 190, 220, 190) +
    spring(185, 190, 185, 80, 7, 7) +
    rect(170, 56, 30, 24) +
    text(205, 72, "at rest", "start", "fig-small") +
    text(195, 140, "uncompressed", "start", "fig-small") +
    text(185, 206, "(b)", "middle", "fig-small");
  return svgFig(300, 215, body, "(a) A mass resting on a spring compresses it by d. (b) The mass is released from rest touching the uncompressed spring.");
};

export const t04: Twin = {
  id: "p04-t04",
  sheet: 4,
  num: "4",
  title: "Dropping a Mass on a Spring",
  skill: "mass dropped on spring",
  lecture: L11,
  usesG: true,
  params: { m: { min: 0.5, max: 5, step: 0.1 }, k: { min: 100, max: 900, step: 20 }, c: { min: 0, max: 2, step: 1 } },
  prompt: () => tx`When a mass $m$ sits at rest on a spring, the spring is compressed by a distance $d$ from its undeformed length (see figure, part a). Suppose instead that the mass is released from rest when it barely touches the undeformed spring (see figure, part b). Find the distance $D$ that the spring is compressed before it is able to stop the mass. Does $D = d$? If not, why not?`,
  figure: springPairFig,
  parts: [
    { kind: "expr", label: "The distance D in terms of d.", lhs: "D =", unit: "m", symbols: { d: { unit: "m", range: [0.01, 0.5] } }, answer: () => "2*d", slips: () => [["d", "That’s where the mass could rest, but it arrives there with speed and overshoots."]] },
    written("Does D = d? If not, why not?", () => tx`No: at $d$ the forces balance, but the falling mass still has kinetic energy there, so it overshoots until all of it is stored in the spring.`),
    {
      kind: "vector",
      label: (p) => tx`With $m$ = ${f(p.m, 1)} kg and $k$ = ${f(p.k)} N/m, evaluate $d$ and $D$.`,
      fields: [
        { label: "d", unit: "m", answer: (p) => (p.m * g) / p.k },
        { label: "D", unit: "m", answer: (p) => (2 * p.m * g) / p.k },
      ],
    },
  ],
  hints: [
    () => tx`At rest (a): the forces balance. Released (b): no forces balance yet, so use energy conservation between release and the lowest point, where the mass is momentarily at rest.`,
    () => tx`(a) $k d = m g$. (b) From release to the lowest point the mass drops $D$: gravitational energy $m g D$ turns into spring energy $\frac{1}{2} k D^2$; the kinetic energy is zero at both ends.`,
    () => tx`Set up, unsolved: $k d = m g$; $m g D = \frac{1}{2} k D^2$.`,
  ],
  steps: (p) => [
    st(tx`(a) $k d = m g$, so $d = \frac{m g}{k}$.`),
    ansExpr(tx`(b) $m g D = \frac{1}{2} k D^2$ gives $D = \frac{2 m g}{k} = 2 d$ (the root $D = 0$ is the start).`, 0, "2*d"),
    st(tx`$D = 2d \ne d$: at $d$ the net force is zero, but the mass moves fast there and overshoots; it turns round at $2d$ and would oscillate about $d$.`),
    ans(tx`$d = \frac{${f(p.m, 1)} * 9.81}{${f(p.k)}}$ m = ${u((p.m * g) / p.k, "m")}.`, 2, (p.m * g) / p.k, 0),
    ans(tx`$D = 2d$ = ${u((2 * p.m * g) / p.k, "m")}.`, 2, (2 * p.m * g) / p.k, 1),
  ],
};

// ---------------------------------------------------------------- 5 Sliding Block and Spring

const trackFig = (p: P) => {
  // To scale: quadrant of radius r (centre one radius above B), the rough span BC of length L, then the spring.
  const Ls = Math.max(0.3 * (p.r + p.L), 4 * p.x); // the spring's natural length is not given; drawn generously
  const wall = p.r + p.L + Ls;
  const T = makeTransform({ xMin: -0.05 * p.r, xMax: wall + 0.04 * wall, yMin: 0, yMax: p.r }, { w: 310, maxH: 190, pad: { l: 22, r: 22, t: 26, b: 34 } });
  const [ax, ay] = T.pt(0, p.r);
  const [bx, by] = T.pt(p.r, 0);
  const [cx] = T.pt(p.r + p.L, 0);
  const [dx] = T.pt(wall, 0);
  const R = T.len(p.r);
  const [ox, oy] = T.pt(p.r, p.r);
  const bsz = Math.min(14, R * 0.3);
  const body =
    path(`M${ax.toFixed(1)} ${ay.toFixed(1)} A${R.toFixed(1)} ${R.toFixed(1)} 0 0 0 ${bx.toFixed(1)} ${by.toFixed(1)} L${dx.toFixed(1)} ${by.toFixed(1)}`, "fig-curve") +
    rect(bx, by - 2.5, cx - bx, 5, "fig-strip") +
    rect(ax - bsz / 2, ay - bsz, bsz, bsz) +
    text(ax - bsz / 2 - 4, ay - 2, "A", "end", "fig-label") +
    line(ox, oy, ox - R * Math.cos(Math.PI / 4), oy + R * Math.sin(Math.PI / 4), "fig-grid", true) +
    dot(ox, oy, 2, "fig-fill-ink") +
    text(ox + 6, oy + 4, `r = ${f(p.r, 1)} m`, "start", "fig-small") +
    text(bx, by + 16, "B", "middle", "fig-label") +
    text(cx, by + 16, "C", "middle", "fig-label") +
    text((bx + cx) / 2, by - 8, `μₖ = ${f(p.mu, 2)}`, "middle", "fig-small") +
    dimArrow(bx, by + 24, cx, by + 24, "", 0) +
    text((bx + cx) / 2, by + 30, `${f(p.L, 1)} m`, "middle", "fig-small") +
    spring(cx, by - 9, dx, by - 9, 6, 5) +
    line(dx, by - 34, dx, by + 2, "fig-ground") +
    text(dx + 6, by - 14, "D", "start", "fig-label");
  return svgFig(T.w, T.h, body, `Track to scale: a quarter circle of radius ${f(p.r, 1)} m from A down to B, a rough stretch of ${f(p.L, 1)} m from B to C, then a spring in front of a wall at D.`);
};

const block5 = (p: P) => {
  const vB = Math.sqrt(2 * g * p.r);
  const Q = p.mu * p.m * g * p.L;
  const vC = Math.sqrt(vB * vB - 2 * p.mu * g * p.L);
  return { vB, Q, vC, k: (p.m * vC * vC) / (p.x * p.x) };
};

export const t05: Twin = {
  id: "p04-t05",
  sheet: 4,
  num: "5",
  title: "Sliding Block and Spring",
  skill: "spring + friction energy",
  lecture: L12,
  usesG: true,
  params: { r: { min: 1, max: 3, step: 0.1 }, L: { min: 2, max: 5, step: 0.5 }, mu: { min: 0.1, max: 0.35, step: 0.05 }, m: { min: 0.5, max: 2, step: 0.1 }, x: { min: 0.1, max: 0.3, step: 0.02 } },
  sheetValues: { r: 2, L: 3, mu: 0.25, m: 1, x: 0.2 },
  valid: (p) => p.mu * p.L < 0.75 * p.r,
  prompt: (p) => tx`Consider the track shown in the figure below. The section AB is one quadrant of a circle of radius ${f(p.r, 1)} m and is frictionless. B to C is a horizontal span ${f(p.L, 1)} m long with a coefficient of kinetic friction $\mu_k$ = ${f(p.mu, 2)}. The section CD under the spring is frictionless. A block of mass ${f(p.m, 1)} kg is released from rest at A. After sliding on the track, it compresses the spring by ${f(p.x, 2)} m. Determine:`,
  figure: trackFig,
  parts: [
    { kind: "number", label: "(a) the velocity of the block at point B;", unit: "m/s", signless: true, answer: (p) => block5(p).vB },
    { kind: "number", label: "(b) the thermal energy produced as the block slides from B to C;", unit: "J", signless: true, answer: (p) => block5(p).Q, slips: (p) => [[p.mu * p.m * p.L, "Friction is μ_k F_N with F_N = m g: multiply by g."]] },
    { kind: "number", label: "(c) the velocity of the block at point C;", unit: "m/s", signless: true, answer: (p) => block5(p).vC, slips: (p) => [[Math.sqrt(block5(p).vB ** 2 + 2 * p.mu * g * p.L), "Friction takes energy away: subtract the thermal energy."]] },
    { kind: "number", label: "(d) the stiffness constant k for the spring.", unit: "N/m", answer: (p) => block5(p).k, slips: (p) => [[block5(p).k / 2, "Spring energy is ½ k x²: ½ m v² = ½ k x², so k = m v²/x²."]] },
  ],
  hints: [
    () => tx`Energy, piece by piece. Frictionless parts conserve mechanical energy; on BC friction turns $\mu_k m g L$ into thermal energy.`,
    () => tx`A→B: $m g r$ becomes kinetic energy. B→C: kinetic energy drops by the thermal energy. C→D: the remaining kinetic energy is stored in the spring at maximum compression.`,
    () => tx`Set up, unsolved: $m g r = \frac{1}{2} m v_B^2$; $Q = \mu_k m g L$; $\frac{1}{2} m v_C^2 = \frac{1}{2} m v_B^2 - Q$; $\frac{1}{2} m v_C^2 = \frac{1}{2} k x^2$.`,
  ],
  steps: (p) => {
    const b = block5(p);
    return [
      ans(tx`(a) $v_B = \sqrt{2 g r} = \sqrt{2 * 9.81 * ${f(p.r, 1)}}$ m/s = ${u(b.vB, "m/s")}.`, 0, b.vB),
      ans(tx`(b) $Q = \mu_k m g L$ = ${f(p.mu, 2)} × ${f(p.m, 1)} × 9.81 × ${f(p.L, 1)} J = ${u(b.Q, "J")}.`, 1, b.Q),
      ans(tx`(c) $v_C = \sqrt{v_B^2 - 2 \mu_k g L} = \sqrt{${n(b.vB ** 2, 4)} - ${n(2 * p.mu * g * p.L, 4)}}$ m/s = ${u(b.vC, "m/s")}.`, 2, b.vC),
      ans(tx`(d) $k = \frac{m v_C^2}{x^2} = \frac{${f(p.m, 1)} * ${n(b.vC ** 2, 4)}}{${f(p.x, 2)}^2}$ N/m = ${u(b.k, "N/m")}.`, 3, b.k),
    ];
  },
  ranges: { 0: [4, 8], 1: [0.5, 40], 2: [1.5, 8], 3: [10, 10000] },
};

// ---------------------------------------------------------------- 6 The Loop-the-Loop

const loopFig = () => {
  const body =
    path("M30 30 L 150 150 L 280 150", "fig-curve") +
    path("M200 150 A35 35 0 0 1 200 80 A35 35 0 0 1 200 150", "fig-curve") +
    line(20, 150, 290, 150, "fig-grid", true) +
    arrow(20, 150, 20, 31, "fig-axis") +
    arrow(20, 31, 20, 150, "fig-axis") +
    text(14, 95, sym("h"), "end", "fig-label") +
    rect(30, 18, 14, 12, "fig-box", { deg: 45, cx: 30, cy: 30 }) +
    line(200, 115, 228, 94, "fig-grid", true) +
    text(218, 120, sym("r"), "middle", "fig-label");
  return svgFig(300, 165, body, "A ramp of height h leads into a vertical loop of radius r, then onto a flat section.");
};

export const t06: Twin = {
  id: "p04-t06",
  sheet: 4,
  num: "6",
  title: "The Loop-the-Loop",
  skill: "loop: energy + radial Newton",
  lecture: L12,
  params: { k: { pick: [1.2, 1.4, 1.5, 1.6, 1.8, 2.4, 2.5, 3] } },
  sheetValues: { k: 2 },
  prompt: (p) => tx`The small mass $m$ sliding without friction along the looped track shown in the figure below is to remain on the track at all times, even at the very top of the loop of radius $r$. (a) In terms of the given quantities, determine the minimum release height $h$. (b) If the actual release height is ${n(p.k, 2)}$h$, calculate the normal force exerted by the track at the bottom of the loop, then (c) by the track at the top of the loop, and (d) by the track after the block exits the loop onto the flat section.`,
  figure: loopFig,
  parts: [
    { kind: "expr", label: "(a) The minimum release height h.", lhs: "h =", unit: "m", symbols: { r: { unit: "m", range: [0.2, 5] } }, answer: () => "5*r/2", slips: () => [["2*r", "At the top the mass must still move with v² ≥ g r; 2r would leave it at rest up there."]] },
    {
      kind: "expr",
      label: (p) => tx`(b) The normal force at the bottom of the loop (release height ${n(p.k, 2)}$h$).`,
      lhs: "F_N =",
      unit: "N",
      symbols: { m: { unit: "kg", range: [0.1, 5] }, g: { unit: "m/s^2", range: [9, 10] }, r: { unit: "m", range: [0.2, 5] } },
      answer: (p) => `${Number((1 + 5 * p.k).toFixed(6))}*m*g`,
      slips: (p) => [[`${Number((5 * p.k).toFixed(6))}*m*g`, "That’s only the centripetal part m v²/r; at the bottom the track also carries the weight: F_N = m g + m v²/r."]],
    },
    {
      kind: "expr",
      label: "(c) The normal force at the top of the loop.",
      lhs: "F_N =",
      unit: "N",
      symbols: { m: { unit: "kg", range: [0.1, 5] }, g: { unit: "m/s^2", range: [9, 10] }, r: { unit: "m", range: [0.2, 5] } },
      answer: (p) => `${Number((5 * p.k - 5).toFixed(6))}*m*g`,
      slips: (p) => [[`${Number((5 * p.k - 3).toFixed(6))}*m*g`, "At the top, weight and normal force both point down (to the centre): F_N = m v²/r − m g."]],
    },
    { kind: "expr", label: "(d) The normal force after the block exits the loop onto the flat section.", lhs: "F_N =", unit: "N", symbols: { m: { unit: "kg", range: [0.1, 5] }, g: { unit: "m/s^2", range: [9, 10] }, r: { unit: "m", range: [0.2, 5] } }, answer: () => "m*g" },
  ],
  hints: [
    () => tx`Energy conservation gives the speed at each point; Newton’s second law along the radius gives the normal force: net inward force $= \frac{m v^2}{r}$.`,
    () => tx`At the top, gravity alone may provide the inward force: the limit is $F_N = 0$, i.e. $v_{top}^2 = g r$. At the bottom, $F_N$ points up (inwards) and gravity down. Heights: bottom 0, top $2r$.`,
    () => tx`Set up, unsolved: $m g h = m g 2r + \frac{1}{2} m v_{top}^2$ with $v_{top}^2 = g r$; bottom: $F_N - m g = \frac{m v^2}{r}$; top: $F_N + m g = \frac{m v^2}{r}$; flat: $F_N = m g$.`,
  ],
  steps: (p) => {
    const H = 2.5 * p.k;
    return [
      ansExpr(tx`(a) $m g h = 2 m g r + \frac{1}{2} m g r$, so $h = \frac{5}{2} r$.`, 0, "2*r + r/2"),
      st(tx`(b) Released at ${n(p.k, 2)}h = ${n(H, 3)}r: bottom $v^2 = 2 g * ${n(H, 3)} r = ${n(2 * H, 3)} g r$; top $v^2 = 2 g (${n(H, 3)} - 2) r = ${n(2 * H - 4, 3)} g r$.`),
      ansExpr(tx`(b) Bottom: $F_N = m g + \frac{m v^2}{r} = (1 + ${n(2 * H, 3)}) m g$ = ${n(1 + 5 * p.k, 3)} $m g$.`, 1, `m*g + ${Number((2 * H).toFixed(6))}*m*g`),
      ansExpr(tx`(c) Top: $F_N = \frac{m v^2}{r} - m g = (${n(2 * H - 4, 3)} - 1) m g$ = ${n(5 * p.k - 5, 3)} $m g$.`, 2, `${Number((2 * H - 4).toFixed(6))}*m*g - m*g`),
      ansExpr(tx`(d) Flat: no curvature, so $F_N = m g$.`, 3, "m*g"),
    ];
  },
};

// ---------------------------------------------------------------- 7 The Tarzan Swing

export const tarzan = (p: P) => {
  const c = 1 - (p.v * p.v) / (2 * g * p.L);
  return { th: deg(Math.acos(c)), Tr: p.m * g * c, Tmax: p.m * g + (p.m * p.v * p.v) / p.L };
};

export const t07: Twin = {
  id: "p04-t07",
  sheet: 4,
  num: "7",
  title: "The Tarzan Swing",
  skill: "swing: energy + tension",
  lecture: L12,
  usesG: true,
  params: { m: { min: 45, max: 90, step: 1 }, v: { min: 3, max: 8, step: 0.5 }, L: { min: 6, max: 15, step: 0.5 } },
  sheetValues: { m: 56, v: 6, L: 10 },
  valid: (p) => (p.v * p.v) / (2 * g * p.L) < 0.8,
  prompt: (p) => tx`A ${f(p.m)} kg student runs at ${f(p.v, 1)} m/s, grabs a hanging ${f(p.L, 1)} m-long rope, and swings out over a lake (see figure). He releases the rope when his velocity is zero.`,
  // The rope is drawn at the true release angle for these numbers (θ is left as a symbol).
  figure: (p) => pendulumRig({ L: p.L, theta: tarzan(p).th, labels: { L: `${f(p.L, 1)} m`, theta: "θ" }, vBottom: `${f(p.v, 1)} m/s`, title: `A student swings on a ${f(p.L, 1)} m rope from the lowest point out to the release angle θ.` }),
  parts: [
    { kind: "number", label: "(a) What is the angle θ when he releases the rope?", unit: "deg", answer: (p) => tarzan(p).th },
    { kind: "number", label: "(b) What is the tension in the rope just before he releases it?", unit: "N", answer: (p) => tarzan(p).Tr, slips: (p) => [[p.m * g, "At the turning point the rope only balances the weight’s component along it: m g cos θ."]] },
    { kind: "number", label: "(c) What is the maximum tension in the rope during the swing?", unit: "N", answer: (p) => tarzan(p).Tmax, slips: (p) => [[(p.m * p.v * p.v) / p.L, "At the lowest point the rope also carries the weight: T = m g + m v²/L."], [p.m * g, "He moves on a circle at the bottom: T must also supply m v²/L."]] },
  ],
  hints: [
    () => tx`Energy conservation from the lowest point (where he grabs the rope) to the turning point, then Newton’s second law along the rope: net inward force $= \frac{m v^2}{L}$.`,
    () => tx`Rising to angle $\theta$ lifts him by $L (1 - \cos\theta)$. Along the rope: $T - m g \cos\theta = \frac{m v^2}{L}$. The tension is largest at the bottom, where $v$ is largest and $\cos\theta = 1$.`,
    () => tx`Set up, unsolved: $\frac{1}{2} m v^2 = m g L (1 - \cos\theta)$; $T_{rel} = m g \cos\theta$; $T_{max} - m g = \frac{m v^2}{L}$.`,
  ],
  steps: (p) => {
    const t = tarzan(p);
    return [
      ans(tx`(a) $\cos\theta = 1 - \frac{v^2}{2 g L} = 1 - \frac{${f(p.v, 1)}^2}{2 * 9.81 * ${f(p.L, 1)}}$ = ${n(Math.cos(rad(t.th)), 4)}, so $\theta$ = ${u(t.th, "deg")}.`, 0, t.th),
      ans(tx`(b) At rest at the turning point: $T = m g \cos\theta$ = ${u(t.Tr, "N")}.`, 1, t.Tr),
      ans(tx`(c) Lowest point: $T = m g + \frac{m v^2}{L}$ = ${n(p.m * g, 4)} N + ${n((p.m * p.v * p.v) / p.L, 4)} N = ${u(t.Tmax, "N")}.`, 2, t.Tmax),
    ];
  },
  ranges: { 0: [14, 80], 1: [100, 900], 2: [450, 2000] },
};

// ---------------------------------------------------------------- 8 Drone dropping a rescue kit

export const t08: Twin = {
  id: "p04-t08",
  sheet: 4,
  num: "8",
  title: "Drone dropping a rescue kit",
  skill: "work by each force, lifting",
  lecture: L11,
  usesG: true,
  params: { m: { min: 1, max: 4, step: 0.1 }, D: { min: 6, max: 20, step: 0.5 }, d: { min: 1, max: 2, step: 0.1 } },
  sheetValues: { m: 2, D: 10, d: 1.5 },
  prompt: (p) => tx`A rescuing drone drops a small SOS kit ($m$ = ${f(p.m, 2)} kg) to the location where a medical operator, who stands on the ground at $D$ = ${f(p.D, 1)} m below, receives it. The operator’s outstretched hands are at distance $d$ = ${f(p.d, 2)} m above the ground.`,
  parts: [
    { kind: "number", label: tx`a) How much work $W_g$ does the gravitational force do on the SOS kit as it drops to the operator’s hands?`, unit: "J", answer: (p) => p.m * g * (p.D - p.d), slips: (p) => [[p.m * g * p.D, "It is caught at the hands, d above the ground: the drop is D − d."]] },
    { kind: "number", label: tx`b) What is the change $\Delta E_{pot}$ in the gravitational potential energy of the SOS kit in relation to the ground during the drop?`, unit: "J", answer: (p) => -p.m * g * (p.D - p.d) },
    { kind: "number", label: tx`c) If the gravitational potential energy $E_{pot}$ is taken to be zero at ground level, what is the initial $E_{pot}$ (when the SOS kit is released)?`, unit: "J", answer: (p) => p.m * g * p.D },
    { kind: "number", label: tx`d) In relation to the ground, what is the potential energy $E_{pot,caught}$ when the SOS kit is caught?`, unit: "J", answer: (p) => p.m * g * p.d },
  ],
  hints: [
    () => tx`Work of gravity near the ground: $W_g = m g \Delta h$ for a drop $\Delta h$. Potential energy: $E_{pot} = m g h$ above the chosen zero, and $\Delta E_{pot} = -W_g$.`,
    () => tx`The kit falls from $D$ above the ground to the hands at $d$: a drop of $D - d$. Gravity does positive work, so the potential energy decreases.`,
    (p) => tx`Set up, unsolved: $W_g = m g (${f(p.D, 1)} - ${f(p.d, 2)})$ m; $\Delta E_{pot} = -W_g$; $E_{pot,0} = m g * ${f(p.D, 1)}$ m; $E_{pot,caught} = m g * ${f(p.d, 2)}$ m.`,
  ],
  steps: (p) => {
    const W = p.m * g * (p.D - p.d);
    return [
      ans(tx`a) $W_g = m g (D - d)$ = ${f(p.m, 2)} × 9.81 × ${f(p.D - p.d, 2)} J = ${u(W, "J")}.`, 0, W),
      ans(tx`b) $\Delta E_{pot} = -W_g$ = −${u(W, "J")}.`, 1, -W),
      ans(tx`c) $E_{pot} = m g D$ = ${u(p.m * g * p.D, "J")}.`, 2, p.m * g * p.D),
      ans(tx`d) $E_{pot,caught} = m g d$ = ${u(p.m * g * p.d, "J")} (check: ${n(p.m * g * p.D, 4)} − ${n(W, 4)} J).`, 3, p.m * g * p.d),
    ];
  },
  ranges: { 0: [40, 800], 2: [50, 800], 3: [9, 80] },
};

// ---------------------------------------------------------------- 9 Downhill vehicle

export const t09: Twin = {
  id: "p04-t09",
  sheet: 4,
  num: "9",
  title: "Downhill vehicle",
  skill: "energy with friction, slope",
  lecture: L12,
  usesG: true,
  params: { m: { min: 60, max: 120, step: 1 }, v: { min: 20, max: 45, step: 1 }, a: { min: 1, max: 3.5, step: 0.1 } },
  sheetValues: { m: 85, v: 37, a: 2 },
  prompt: (p) => tx`An outdoor vehicle (mass $m$ = ${f(p.m)} kg) descends a hill and emerges onto a horizontal straight road with initial speed $v$ = ${f(p.v)} m/s. The friction force slows it down to a stop at a constant rate of ${f(p.a, 1)} m/s².`,
  parts: [
    { kind: "number", label: tx`Assuming no friction during the downhill part, at what height $h$ did the vehicle start from?`, unit: "m", answer: (p) => (p.v * p.v) / (2 * g) },
    { kind: "number", label: tx`What horizontal distance $d$ did the vehicle travel while slowing?`, unit: "m", answer: (p) => (p.v * p.v) / (2 * p.a) },
    { kind: "number", label: tx`How much Work does the decelerating friction force $W_f$ do on the vehicle?`, unit: "J", answer: (p) => -0.5 * p.m * p.v * p.v },
  ],
  hints: [
    () => tx`Downhill without friction: energy conservation. On the road: constant deceleration (UALM), and the work–energy theorem $W_{net} = \Delta E_{kin}$.`,
    () => tx`It starts from rest at the top, so $m g h$ becomes $\frac{1}{2} m v^2$. On the flat, only friction does work, and it takes all the kinetic energy.`,
    () => tx`Set up, unsolved: $m g h = \frac{1}{2} m v^2$; $0 = v^2 - 2 a d$; $W_f = 0 - \frac{1}{2} m v^2$.`,
  ],
  steps: (p) => [
    ans(tx`$h = \frac{v^2}{2 g} = \frac{${f(p.v)}^2}{19.62}$ m = ${u((p.v * p.v) / (2 * g), "m")}.`, 0, (p.v * p.v) / (2 * g)),
    ans(tx`$d = \frac{v^2}{2 a} = \frac{${f(p.v)}^2}{2 * ${f(p.a, 1)}}$ m = ${u((p.v * p.v) / (2 * p.a), "m")}.`, 1, (p.v * p.v) / (2 * p.a)),
    ans(tx`$W_f = \Delta E_{kin} = -\frac{1}{2} m v^2$ = −${u(0.5 * p.m * p.v * p.v, "J")} (check: $-m a d$ gives the same).`, 2, -0.5 * p.m * p.v * p.v),
  ],
  ranges: { 0: [20, 105], 1: [55, 1100], 2: [12000, 130000] },
};

// ---------------------------------------------------------------- 10 Archery Robot

const bow = (p: P) => {
  const l = p.l / 100;
  const v0 = p.v0 / 3.6;
  const k = p.F / l;
  const E = 0.5 * k * l * l;
  return { l, v0, k, E, h: (v0 * v0) / (2 * g), m: (2 * E) / (v0 * v0) };
};

export const t10: Twin = {
  id: "p04-t10",
  sheet: 4,
  num: "10",
  title: "Archery Robot",
  skill: "spring constant, launch",
  lecture: L11,
  usesG: true,
  params: { l: { min: 50, max: 90, step: 5 }, F: { min: 200, max: 400, step: 10 }, v0: { min: 120, max: 240, step: 10 } },
  sheetValues: { l: 75, F: 300, v0: 180 },
  prompt: (p) => tx`South Korea is undoubtedly the best nation in Olympic archery being the top nation in all Olympic games since 1988. The South Korean archery team relies heavily on tech, to only select the best gear for their athletes. In particular, engineers from Hyundai Motor Group developed an archery robot to benchmark arrows. Assume that a longbow on the robot is drawn over a distance of $l$ = ${f(p.l)} cm and needs force of $F_1$ = ${f(p.F)} N to do so.`,
  parts: [
    { kind: "number", label: "a) Assume that the draw weight is proportional to the draw distance. Compute the spring constant k.", unit: "N/m", answer: (p) => bow(p).k, slips: (p) => [[p.F / p.l, "Convert the draw distance to metres first."]] },
    { kind: "number", label: "b) How much potential energy is stored in the bow?", unit: "J", answer: (p) => bow(p).E, slips: (p) => [[p.F * bow(p).l, "The force grows from 0 to F₁ while drawing: E = ½ F₁ l (= ½ k l²), not F₁ l."]] },
    {
      kind: "number",
      label: (p) => tx`c) A bow is placed on the robot and an arrow is shot vertically upwards with an initial velocity of $v_0$ = ${f(p.v0)} km/h. Which height will be reached if air resistance is neglected? (Compute using energies.)`,
      unit: "m",
      answer: (p) => bow(p).h,
    },
    { kind: "number", label: "d) How much is the mass of the arrow, if all the stored energy in the bow was transferred to the arrow when it was shot?", unit: "kg", answer: (p) => bow(p).m, slips: (p) => [[bow(p).E / (bow(p).v0 ** 2), "Kinetic energy is ½ m v²: m = 2E/v²."]] },
  ],
  hints: [
    () => tx`The bow acts like a spring (Hooke’s law), so it stores $\frac{1}{2} k l^2$. The flight is energy conservation: kinetic energy becomes potential energy.`,
    () => tx`$F_1 = k l$ at full draw. Convert cm to m and km/h to m/s first. All stored energy becomes the arrow’s kinetic energy.`,
    () => tx`Set up, unsolved: $F_1 = k l$; $E = \frac{1}{2} k l^2$; $\frac{1}{2} m v_0^2 = m g h$; $E = \frac{1}{2} m v_0^2$.`,
  ],
  steps: (p) => {
    const b = bow(p);
    return [
      ans(tx`a) $k = \frac{F_1}{l} = \frac{${f(p.F)}}{${f(b.l, 2)}}$ N/m = ${u(b.k, "N/m")}.`, 0, b.k),
      ans(tx`b) $E = \frac{1}{2} k l^2 = \frac{1}{2} * ${f(p.F)} * ${f(b.l, 2)}$ J = ${u(b.E, "J")}.`, 1, b.E),
      ans(tx`c) $v_0$ = ${f(p.v0)} ÷ 3.6 m/s = ${u(b.v0, "m/s", 4)}; $h = \frac{v_0^2}{2 g}$ = ${u(b.h, "m")}.`, 2, b.h),
      ans(tx`d) $m = \frac{2 E}{v_0^2} = \frac{2 * ${n(b.E, 4)}}{${n(b.v0, 4)}^2}$ kg = ${u(b.m, "kg")} = ${u(b.m * 1000, "g")}.`, 3, b.m),
    ];
  },
  ranges: { 0: [200, 800], 1: [50, 200], 2: [50, 250], 3: [0.02, 0.4] },
};

// ---------------------------------------------------------------- 11 All energies!

const springsFig = () => {
  const body =
    hatch(40, 190, 280, 190) +
    line(50, 90, 270, 90, "fig-grid", true) +
    line(50, 120, 270, 120, "fig-grid", true) +
    spring(90, 190, 90, 120, 8, 7) +
    line(78, 120, 102, 120, "fig-ink") +
    circle(90, 110, 9) +
    spring(160, 190, 160, 90, 8, 7) +
    line(148, 90, 172, 90, "fig-ink") +
    circle(160, 80, 9) +
    arrow(160, 67, 160, 36, "fig-green") +
    text(169, 54, sym("v", "2"), "start", "fig-label") +
    arrow(56, 90, 56, 120, "fig-axis") +
    arrow(56, 120, 56, 90, "fig-axis") +
    text(48, 109, sym("x"), "end", "fig-label") +
    spring(230, 190, 230, 90, 8, 7) +
    line(218, 90, 242, 90, "fig-ink") +
    circle(230, 22, 9) +
    text(246, 26, "v = 0", "start", "fig-small") +
    labelSafe(246, 94, "x = 0, y = 0", "start", "fig-small", { w: 320, h: 215 }) +
    text(90, 206, "1", "middle", "fig-label") +
    text(160, 206, "2", "middle", "fig-label") +
    text(230, 206, "3", "middle", "fig-label");
  return svgFig(320, 215, body, "1: ball on the compressed spring; 2: the ball leaves the spring at its natural length (x = 0, y = 0); 3: the ball at its highest point.") +
    '<p class="tw-note">1. Compressed &nbsp;·&nbsp; 2. Lift-off &nbsp;·&nbsp; 3. Highest point<br>Heights are schematic. The spring has its natural length at lift-off.</p>';
};

export const t11: Twin = {
  id: "p04-t11",
  sheet: 4,
  num: "11",
  title: "All energies!",
  skill: "spring + gravity launch",
  lecture: L12,
  usesG: true,
  params: { k: { min: 600, max: 1200, step: 25 }, x: { min: 0.1, max: 0.25, step: 0.01 }, m: { min: 0.2, max: 0.6, step: 0.02 } },
  sheetValues: { k: 875, x: 0.16, m: 0.38 },
  valid: (p) => (p.k * p.x * p.x) / p.m > 4 * g * p.x,
  prompt: (p) => tx`A vertical spring (ignore its mass), having spring constant $k$ = ${f(p.k)} N/m, is attached to a table and is compressed down by ${f(p.x, 3)} m (see Figure). Read carefully the caption and use the indices 1, 2, and 3 in the figure to indicate the various steps.`,
  figure: springsFig,
  parts: [
    {
      kind: "number",
      label: (p) => tx`1. What upward speed can it give to a ${f(p.m, 3)} kg ball when released?`,
      unit: "m/s",
      signless: true,
      answer: (p) => Math.sqrt((p.k * p.x * p.x) / p.m - 2 * g * p.x),
      slips: (p) => distinct(Math.sqrt((p.k * p.x * p.x) / p.m - 2 * g * p.x), [[Math.sqrt((p.k * p.x * p.x) / p.m), "While the spring expands, the ball also rises by x: subtract m g x from the spring energy."]]),
    },
    {
      kind: "number",
      label: "2. How high above its original position (spring compressed, position 1) will the ball fly?",
      unit: "m",
      answer: (p) => (p.k * p.x * p.x) / (2 * p.m * g),
      slips: (p) => distinct((p.k * p.x * p.x) / (2 * p.m * g), [[(p.k * p.x * p.x) / (2 * p.m * g) - p.x, "That’s measured from position 2; the question asks from position 1, x lower."]]),
    },
  ],
  hints: [
    () => tx`Mechanical energy is conserved: spring energy $\frac{1}{2} k x^2$, gravitational energy $m g y$ and kinetic energy $\frac{1}{2} m v^2$ trade places.`,
    () => tx`Take $y = 0$ at the natural length (position 2), so position 1 is at $y = -x$. The ball leaves the spring at position 2 with the speed asked in 1; at position 3 it is at rest.`,
    () => tx`Set up, unsolved: 1→2: $\frac{1}{2} k x^2 + m g (-x) = \frac{1}{2} m v_2^2$; 1→3: $\frac{1}{2} k x^2 = m g h$ with $h$ measured from position 1.`,
  ],
  steps: (p) => {
    const E = 0.5 * p.k * p.x * p.x;
    const v = Math.sqrt((2 * E - 2 * p.m * g * p.x) / p.m);
    return [
      st(tx`Spring energy at 1: $\frac{1}{2} k x^2 = \frac{1}{2} * ${f(p.k)} * ${f(p.x, 3)}^2$ J = ${u(E, "J", 4)}.`),
      ans(tx`1. At 2 the ball has risen $x$: $\frac{1}{2} m v^2 = ${n(E, 4)} - ${f(p.m, 3)} * 9.81 * ${f(p.x, 3)}$ J, so $v$ = ${u(v, "m/s")}.`, 0, v),
      ans(tx`2. At 3 everything is gravitational energy: $h = \frac{k x^2}{2 m g}$ = ${u((p.k * p.x * p.x) / (2 * p.m * g), "m")} above position 1.`, 1, (p.k * p.x * p.x) / (2 * p.m * g)),
    ];
  },
  ranges: { 0: [1, 20], 1: [0.3, 20] },
};

export const set04a: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08, t09, t10, t11];
