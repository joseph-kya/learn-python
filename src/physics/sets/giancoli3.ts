// Giancoli Practice G3: work, energy and power (Giancoli, Physics for Scientists & Engineers, Ch. 7–8).
// Original problems in the book's style, written for this course: every number is seeded, every answer computed.
import type { P, Twin } from "../types.ts";
import { arrow, circle, dot, hatch, line, path, rect, spring, svgFig, sym, text } from "../svg.ts";
import { ans, deg, distinct, f, g, n, rad, tx, u } from "./kit.ts";
import { corners, graph } from "./giancoli1.ts";
import { inclineFig } from "./giancoli2.ts";

export const CH7 = "Giancoli Ch. 7 · Work and energy";
export const CH8 = "Giancoli Ch. 8 · Conservation of energy";

const r1 = (x: number) => x.toFixed(1);

// ---------------------------------------------------------------- 1 Spring launcher, rough patch, ramp

const launch = (p: P) => {
  const E0 = 0.5 * p.k * p.x ** 2;
  const Wf = p.muk * p.m * g * p.L;
  const E1 = E0 - Wf;
  const h = E1 / (p.m * g);
  return { E0, Wf, E1, v0: p.x * Math.sqrt(p.k / p.m), v1: Math.sqrt((2 * E1) / p.m), h, s: h / Math.sin(rad(p.th)) };
};

const launchFig = (p: P) => {
  const y = 150;
  const a = rad(p.th);
  const rx = 228;
  const body =
    line(12, 40, 12, y, "fig-ground") +
    hatch(12, 40, 12, y, -1) +
    spring(12, y - 14, 58, y - 14, 6, 6) +
    rect(58, y - 28, 28, 28, "fig-box") +
    line(12, y, rx, y, "fig-ground") +
    rect(116, y, 76, 6, "fig-strip") +
    text(154, y + 22, `rough, ${f(p.L, 1)} m`, "middle", "fig-small") +
    line(rx, y, rx + 90, y - 90 * Math.tan(a), "fig-ground") +
    path(`M${r1(rx + 34)} ${y} A34 34 0 0 0 ${r1(rx + 34 * Math.cos(a))} ${r1(y - 34 * Math.sin(a))}`, "fig-axis-line") +
    text(rx + 40, y - 6, `${f(p.th)}°`, "start", "fig-small") +
    text(72, y - 36, sym("m"), "middle", "fig-label") +
    text(35, y - 28, sym("k"), "middle", "fig-label");
  return svgFig(330, 180, body, `A spring launches a block along a horizontal track with a ${f(p.L, 1)} m rough patch, followed by a frictionless ramp at ${f(p.th)}°.`);
};

export const t01: Twin = {
  id: "g03-t01",
  sheet: 103,
  num: "1",
  title: "Spring Launcher and Ramp",
  skill: "spring energy, friction loss, height gained",
  lecture: CH8,
  usesG: true,
  params: {
    k: { min: 200, max: 900, step: 50 },
    x: { min: 0.08, max: 0.25, step: 0.01 },
    m: { min: 0.2, max: 1.5, step: 0.1 },
    L: { min: 0.5, max: 2.5, step: 0.1 },
    muk: { min: 0.1, max: 0.4, step: 0.02 },
    th: { min: 20, max: 40, step: 5 },
  },
  valid: (p) => {
    const r = launch(p);
    return r.E1 >= 0.25 * r.E0 && r.h >= 0.05 && r.h <= 3;
  },
  prompt: (p) =>
    tx`A ${f(p.m, 1)} kg block is pushed against a horizontal spring ($k$ = ${f(p.k)} N/m), compressing it by ${f(p.x * 100)} cm, and released from rest. The track is frictionless except for a ${f(p.L, 1)} m rough patch ($\mu_k$ = ${f(p.muk, 2)}) beyond the spring; after the patch the block climbs a frictionless ramp inclined at ${f(p.th)}°.`,
  figure: launchFig,
  parts: [
    { kind: "number", label: "(a) The block’s speed as it leaves the spring.", unit: "m/s", answer: (p) => launch(p).v0, slips: (p) => distinct(launch(p).v0, [[p.x * Math.sqrt(p.k / (2 * p.m)), "½ k x² = ½ m v²: the halves cancel, v = x √(k/m)."]]) },
    { kind: "number", label: "(b) Its speed at the end of the rough patch.", unit: "m/s", answer: (p) => launch(p).v1 },
    {
      kind: "number",
      label: "(c) The greatest height it reaches on the ramp, above the track.",
      unit: "m",
      answer: (p) => launch(p).h,
      slips: (p) => distinct(launch(p).h, [[launch(p).E0 / (p.m * g), "The rough patch turns μ_k m g L of the spring energy into thermal energy first."]]),
    },
    {
      kind: "number",
      label: "(d) How far along the ramp does it slide before stopping momentarily?",
      unit: "m",
      answer: (p) => launch(p).s,
      slips: (p) => distinct(launch(p).s, [[launch(p).h * Math.sin(rad(p.th)), "The height is h = s sin θ, so s = h / sin θ (longer than h)."]]),
    },
  ],
  hints: [
    () => tx`Energy bookkeeping: spring energy → kinetic energy; the rough patch removes $\mu_k m g L$ as thermal energy; the frictionless ramp turns the rest into gravitational potential energy.`,
    () => tx`On the level patch $N = m g$, so the friction force is $\mu_k m g$ over the distance $L$. At the highest point on the ramp the block is momentarily at rest.`,
    () => tx`Set up, unsolved: $\frac{1}{2} k x^2 = \frac{1}{2} m v_0^2$; $\frac{1}{2} m v_1^2 = \frac{1}{2} k x^2 - \mu_k m g L$; $m g h = \frac{1}{2} m v_1^2$; $s = h / \sin\theta$.`,
  ],
  steps: (p) => {
    const r = launch(p);
    return [
      ans(tx`(a) $\frac{1}{2} k x^2$ = ${u(r.E0, "J", 4)} = $\frac{1}{2} m v_0^2$, $v_0 = x \sqrt{k/m}$ = ${u(r.v0, "m/s")}.`, 0, r.v0),
      ans(tx`(b) Friction loss $\mu_k m g L$ = ${u(r.Wf, "J", 4)}; $\frac{1}{2} m v_1^2$ = ${u(r.E1, "J", 4)}, $v_1$ = ${u(r.v1, "m/s")}.`, 1, r.v1),
      ans(tx`(c) $h = \frac{1}{2} m v_1^2 / (m g)$ = ${n(r.E1, 4)} / (${f(p.m, 1)} × 9.81) m = ${u(r.h, "m")}.`, 2, r.h),
      ans(tx`(d) $s = h / \sin\theta$ = ${n(r.h, 4)} / sin ${f(p.th)}° m = ${u(r.s, "m")}.`, 3, r.s),
    ];
  },
  ranges: { 0: [0.5, 16], 1: [0.5, 12], 2: [0.05, 3], 3: [0.07, 9] },
};

// ---------------------------------------------------------------- 2 Work by a variable force

const Fx = (p: P, x: number) => (p.kind === 0 ? p.a + p.b * x : p.c * x * x);
const vwork = (p: P) => {
  const W = p.kind === 0 ? p.a * (p.x2 - p.x1) + (p.b * (p.x2 ** 2 - p.x1 ** 2)) / 2 : (p.c * (p.x2 ** 3 - p.x1 ** 3)) / 3;
  return { W, v2: Math.sqrt(p.v1 ** 2 + (2 * W) / p.m), Fav: W / (p.x2 - p.x1) };
};
const law = (p: P) => (p.kind === 0 ? tx`$F(x) = ${f(p.a)} + ${f(p.b, 1)} x$` : tx`$F(x) = ${f(p.c, 1)} x^2$`);
const lawUnits = (p: P) => (p.kind === 0 ? "(F in N, x in m)" : "(F in N, x in m)");

const vforceFig = (p: P) => {
  const xMax = p.x2 + 0.5;
  const top = Fx(p, xMax);
  const step = top > 60 ? 20 : top > 30 ? 10 : 5;
  const yMax = Math.ceil(top / step) * step;
  const yTicks: number[] = [];
  for (let y = 0; y <= yMax; y += step) yTicks.push(y);
  const xTicks: number[] = [];
  for (let x = 0; x <= xMax; x += 1) xTicks.push(x);
  const curve: [number, number][] = [];
  const area: [number, number][] = [[p.x1, 0]];
  for (let i = 0; i <= 40; i++) {
    const x = (xMax * i) / 40;
    curve.push([x, Fx(p, x)]);
  }
  for (let i = 0; i <= 30; i++) {
    const x = p.x1 + ((p.x2 - p.x1) * i) / 30;
    area.push([x, Fx(p, x)]);
  }
  area.push([p.x2, 0]);
  return graph({
    w: 320,
    h: 200,
    x: [0, Math.ceil(xMax) + 0.3],
    y: [0, yMax],
    xTicks,
    yTicks,
    xLabel: "x (m)",
    yLabel: "F (N)",
    areas: [{ pts: area, cls: "fig-area" }],
    lines: [{ pts: curve }],
    title: `The force ${p.kind === 0 ? "grows linearly" : "grows with the square of x"}; the shaded area between x = ${f(p.x1, 1)} m and ${f(p.x2, 1)} m is the work.`,
  });
};

export const t02: Twin = {
  id: "g03-t02",
  sheet: 103,
  num: "2",
  title: "Work by a Variable Force",
  skill: "work integral and the work–energy theorem",
  lecture: CH7,
  params: {
    kind: { pick: [0, 1] },
    a: { min: 2, max: 10, step: 1 },
    b: { min: 2, max: 8, step: 0.5 },
    c: { min: 1, max: 4, step: 0.5 },
    x1: { min: 0, max: 1, step: 0.5 },
    x2: { min: 2, max: 4, step: 0.5 },
    m: { min: 0.5, max: 3, step: 0.5 },
    v1: { min: 0, max: 3, step: 0.5 },
  },
  valid: (p) => p.x2 - p.x1 >= 1,
  prompt: (p) =>
    tx`A ${f(p.m, 1)} kg object moves along the $x$ axis on a frictionless surface. The only horizontal force on it acts along $+x$ and varies with position as ${law(p)} ${lawUnits(p)}. At $x$ = ${f(p.x1, 1)} m the object moves in the $+x$ direction at ${u(p.v1, "m/s")}.`,
  figure: vforceFig,
  parts: [
    {
      kind: "number",
      label: (p) => tx`(a) The work done by the force from $x$ = ${f(p.x1, 1)} m to $x$ = ${f(p.x2, 1)} m.`,
      unit: "J",
      answer: (p) => vwork(p).W,
      slips: (p) =>
        distinct(vwork(p).W, [
          [Fx(p, p.x2) * (p.x2 - p.x1), "F changes along the way, so W ≠ F(x₂) Δx. Integrate: W = ∫ F dx."],
          [((Fx(p, p.x1) + Fx(p, p.x2)) / 2) * (p.x2 - p.x1), "The average of the end values works only for a straight-line force. For F ∝ x², integrate."],
        ]),
    },
    {
      kind: "number",
      label: (p) => tx`(b) The object’s speed at $x$ = ${f(p.x2, 1)} m.`,
      unit: "m/s",
      answer: (p) => vwork(p).v2,
      slips: (p) => distinct(vwork(p).v2, [[Math.sqrt((2 * vwork(p).W) / p.m), "The object already has kinetic energy at x₁: W = ½ m v₂² − ½ m v₁²."]]),
    },
    { kind: "number", label: "(c) The average force over that interval (the constant force that would do the same work).", unit: "N", answer: (p) => vwork(p).Fav },
  ],
  hints: [
    () => tx`For a force that depends on position, $W = \int_{x_1}^{x_2} F(x) \, dx$: the area under the $F$–$x$ graph. The work–energy theorem then gives the change in kinetic energy.`,
    () => tx`Only this force does work (no friction; weight and normal force are perpendicular to the motion), so it is the net work.`,
    () => tx`Set up, unsolved: $W = \int_{x_1}^{x_2} F(x) \, dx$; $W = \frac{1}{2} m v_2^2 - \frac{1}{2} m v_1^2$; $\bar{F} = W / (x_2 - x_1)$.`,
  ],
  steps: (p) => {
    const r = vwork(p);
    const integral =
      p.kind === 0
        ? tx`$W = [${f(p.a)} x + ${n(p.b / 2, 3)} x^2]$ from ${f(p.x1, 1)} to ${f(p.x2, 1)}`
        : tx`$W = [${n(p.c / 3, 4)} x^3]$ from ${f(p.x1, 1)} to ${f(p.x2, 1)}`;
    return [
      ans(tx`(a) ${integral} = ${u(r.W, "J", 4)}.`, 0, r.W),
      ans(tx`(b) $v_2 = \sqrt{v_1^2 + 2 W / m}$ = √(${n(p.v1 ** 2, 3)} + 2 × ${n(r.W, 4)} / ${f(p.m, 1)}) m/s = ${u(r.v2, "m/s")}.`, 1, r.v2),
      ans(tx`(c) $\bar{F} = W / (x_2 - x_1)$ = ${n(r.W, 4)} / ${f(p.x2 - p.x1, 1)} N = ${u(r.Fav, "N")}.`, 2, r.Fav),
    ];
  },
  ranges: { 0: [2, 110], 1: [1, 21], 2: [2, 45] },
};

// ---------------------------------------------------------------- 3 Hauling a cart uphill

const haul = (p: P) => {
  const th = rad(p.th);
  const F = p.m * g * (Math.sin(th) + p.muk * Math.cos(th));
  return { F, P: F * p.v, Pg: p.m * g * p.v * Math.sin(th) };
};

export const t03: Twin = {
  id: "g03-t03",
  sheet: 103,
  num: "3",
  title: "Hauling a Cart Uphill",
  skill: "power at constant speed with friction",
  lecture: CH8,
  usesG: true,
  params: { m: { min: 200, max: 800, step: 10 }, th: { min: 8, max: 25, step: 1 }, muk: { min: 0.05, max: 0.2, step: 0.01 }, v: { min: 0.8, max: 3, step: 0.1 } },
  prompt: (p) =>
    tx`A winch hauls a loaded cart of total mass ${f(p.m)} kg up a straight track inclined at ${f(p.th)}°, at a constant speed of ${u(p.v, "m/s")}. The cable is parallel to the track, and the resistance to motion is modelled as kinetic friction with $\mu_k$ = ${f(p.muk, 2)}.`,
  figure: (p) =>
    inclineFig(p.th, `${f(p.th)}°`, `A cart on a track inclined at ${f(p.th)}°, pulled up the slope by a cable parallel to the track.`, (cx, cy, ux, uy) =>
      arrow(cx + 18 * ux, cy + 18 * uy, cx + 70 * ux, cy + 70 * uy, "fig-accent") + text(cx + 76 * ux, cy + 76 * uy - 6, sym("T"), "middle", "fig-label")),
  parts: [
    {
      kind: "number",
      label: "(a) The tension in the cable.",
      unit: "N",
      answer: (p) => haul(p).F,
      slips: (p) =>
        distinct(haul(p).F, [
          [p.m * g * Math.sin(rad(p.th)), "Friction also acts on the cart, down the slope: add μ_k m g cos θ."],
          [p.m * g * (Math.sin(rad(p.th)) - p.muk * Math.cos(rad(p.th))), "Moving up the slope, friction points down the slope: it adds to m g sin θ."],
        ]),
    },
    { kind: "number", label: "(b) The power the winch delivers.", unit: "W", answer: (p) => haul(p).P },
    {
      kind: "number",
      label: "(c) At what rate does the cart’s gravitational potential energy increase?",
      unit: "W",
      answer: (p) => haul(p).Pg,
      slips: (p) => distinct(haul(p).Pg, [[haul(p).P, "Part of the winch’s power goes into thermal energy through friction; only m g v sin θ raises the cart."]]),
    },
  ],
  hints: [
    () => tx`Constant speed means zero net force along the track. Power delivered by a force along the velocity is $P = F v$.`,
    () => tx`Along the track: cable tension up the slope; $m g \sin\theta$ and friction $\mu_k m g \cos\theta$ down the slope. The height rises at the rate $v \sin\theta$.`,
    () => tx`Set up, unsolved: $T = m g \sin\theta + \mu_k m g \cos\theta$; $P = T v$; $dU/dt = m g \, v \sin\theta$.`,
  ],
  steps: (p) => {
    const r = haul(p);
    return [
      ans(tx`(a) $T = m g (\sin\theta + \mu_k \cos\theta)$ = ${f(p.m)} × 9.81 × (${n(Math.sin(rad(p.th)), 4)} + ${f(p.muk, 2)} × ${n(Math.cos(rad(p.th)), 4)}) N = ${u(r.F, "N")}.`, 0, r.F),
      ans(tx`(b) $P = T v$ = ${n(r.F, 4)} × ${n(p.v)} W = ${u(r.P, "W")} (${u(r.P / 1000, "kW")}).`, 1, r.P),
      ans(tx`(c) $dU/dt = m g v \sin\theta$ = ${u(r.Pg, "W")}; the remaining ${u(r.P - r.Pg, "W")} becomes thermal energy.`, 2, r.Pg),
    ];
  },
  ranges: { 0: [350, 5000], 1: [250, 15000], 2: [200, 10500] },
};

// ---------------------------------------------------------------- 4 Loop-the-loop

const loop = (p: P) => {
  const vtop = Math.sqrt(2 * g * (p.h - 2 * p.R));
  return { hmin: 2.5 * p.R, vtop, Ntop: p.m * (vtop ** 2 / p.R - g), Nbot: p.m * g * (1 + (2 * p.h) / p.R) };
};

const loopFig = (p: P) => {
  const base = 176;
  const k = 130 / Math.max(p.h, 2 * p.R + 1);
  const R = p.R * k;
  const cx = 230;
  const cy = base - R;
  const top = base - p.h * k;
  const body =
    hatch(10, base, 312, base, 1) +
    path(`M20 ${r1(top)} C 70 ${r1(top)} 90 ${base} 150 ${base} L ${cx} ${base}`, "fig-curve") +
    circle(cx, cy, R, "fig-curve fig-open") +
    line(cx, base, 300, base, "fig-curve") +
    dot(20, top, 4) +
    line(cx, cy, cx + R * Math.cos(rad(30)), cy - R * Math.sin(rad(30)), "fig-axis-line", true) +
    text(cx + 6, cy + 4, sym("R"), "start", "fig-label") +
    arrow(12, base - (p.h * k) / 2, 12, top + 1, "fig-axis") +
    arrow(12, base - (p.h * k) / 2, 12, base - 1, "fig-axis") +
    text(18, base - (p.h * k) / 2 + 4, sym("h"), "start", "fig-label");
  return svgFig(320, 196, body, `A frictionless track: the car starts from rest at height h and enters a vertical loop of radius ${f(p.R, 1)} m.`);
};

export const t04: Twin = {
  id: "g03-t04",
  sheet: 103,
  num: "4",
  title: "Loop-the-Loop",
  skill: "energy + circular motion at the top and bottom",
  lecture: CH8,
  usesG: true,
  params: { R: { min: 2, max: 12, step: 0.5 }, h: { min: 5, max: 50, step: 0.5 }, m: { min: 150, max: 500, step: 10 } },
  valid: (p) => p.h >= 2.6 * p.R && p.h <= 4.2 * p.R,
  prompt: (p) =>
    tx`A roller-coaster car of mass ${f(p.m)} kg rolls without friction down a track and around a vertical loop of radius $R$ = ${f(p.R, 1)} m. Treat the car as a point moving on the inside of the loop.`,
  figure: loopFig,
  parts: [
    {
      kind: "number",
      label: "(a) From what minimum height above the bottom of the loop must the car start from rest to stay on the track at the top?",
      unit: "m",
      answer: (p) => 2.5 * p.R,
      slips: (p) => [[2 * p.R, "Just reaching the height 2R is not enough: at the top it needs v² ≥ g R, so gravity alone can bend its path."]],
    },
    {
      kind: "number",
      label: (p) => tx`(b) The car actually starts from rest at $h$ = ${f(p.h, 1)} m. How fast is it moving at the top of the loop?`,
      unit: "m/s",
      answer: (p) => loop(p).vtop,
      slips: (p) => distinct(loop(p).vtop, [[Math.sqrt(2 * g * p.h), "The top of the loop is 2R above the bottom: the drop is h − 2R."]]),
    },
    {
      kind: "number",
      label: "(c) How large is the normal force from the track on the car at the top?",
      unit: "N",
      answer: (p) => loop(p).Ntop,
      slips: (p) =>
        distinct(loop(p).Ntop, [
          [(p.m * loop(p).vtop ** 2) / p.R, "At the top, gravity and the normal force both point down, towards the centre: N + m g = m v²/R."],
          [p.m * (loop(p).vtop ** 2 / p.R + g), "Both forces point to the centre at the top, so N = m v²/R − m g."],
        ]),
    },
    {
      kind: "number",
      label: "(d) How large is the normal force at the bottom of the loop?",
      unit: "N",
      answer: (p) => loop(p).Nbot,
      slips: (p) => distinct(loop(p).Nbot, [[(p.m * 2 * g * p.h) / p.R, "At the bottom the normal force must also hold up the weight: N − m g = m v²/R."]]),
    },
  ],
  hints: [
    () => tx`Energy conservation (no friction) gives the speed anywhere on the track; Newton’s second law for circular motion, $\sum F_{radial} = m v^2 / R$, then gives the normal force.`,
    () => tx`At the top both $N$ and $m g$ point down, towards the centre; the smallest allowed speed there has $N = 0$. At the bottom $N$ points up (towards the centre) and $m g$ down.`,
    () => tx`Set up, unsolved: $m g h = m g (2R) + \frac{1}{2} m v_{top}^2$; top: $N + m g = m v_{top}^2 / R$; bottom: $m g h = \frac{1}{2} m v_{b}^2$, $N - m g = m v_b^2 / R$.`,
  ],
  steps: (p) => {
    const r = loop(p);
    return [
      ans(tx`(a) Smallest speed at the top: $N = 0$, $m g = m v^2 / R$, $v^2 = g R$. Then $m g h_{min} = 2 m g R + \frac{1}{2} m g R$, $h_{min} = 2.5 R$ = ${u(r.hmin, "m")}.`, 0, r.hmin),
      ans(tx`(b) $v_{top} = \sqrt{2 g (h - 2R)}$ = √(2 × 9.81 × ${n(p.h - 2 * p.R, 4)}) m/s = ${u(r.vtop, "m/s")}.`, 1, r.vtop),
      ans(tx`(c) $N = m v_{top}^2 / R - m g$ = ${f(p.m)} × (${n(r.vtop ** 2 / p.R, 4)} − 9.81) N = ${u(r.Ntop, "N")}.`, 2, r.Ntop),
      ans(tx`(d) $v_b^2 = 2 g h$, $N = m g + m v_b^2 / R = m g (1 + 2h/R)$ = ${u(r.Nbot, "N")} (${n(r.Nbot / (p.m * g), 3)} times the weight).`, 3, r.Nbot),
    ];
  },
  ranges: { 0: [5, 30], 1: [4, 25], 2: [250, 17000], 3: [9000, 50000] },
};

// ---------------------------------------------------------------- 5 Reading a potential-energy curve

const ucurve = (p: P) => {
  const x2 = p.x1 + p.wd;
  return {
    x2,
    xL: (p.x1 * (p.U0 - p.E)) / (p.U0 - p.Um),
    xR: p.x1 + (p.wd * (p.E - p.Um)) / (p.Ux - p.Um),
    v: Math.sqrt((2 * (p.E - p.Um)) / p.m),
    xF: p.x1 + p.wd / 2,
    F: -(p.Ux - p.Um) / p.wd,
    Kesc: p.Ux - p.Um,
  };
};

const ucurveFig = (p: P) => {
  const c = ucurve(p);
  const pts: [number, number][] = [[0, p.U0], [p.x1, p.Um], [c.x2, p.Ux], [c.x2 + 2, p.Ue], [c.x2 + 3, p.Ue]];
  const xMax = Math.ceil(c.x2 + 3);
  const xTicks: number[] = [];
  for (let x = 0; x <= xMax; x++) xTicks.push(x);
  return (
    graph({
      w: 330,
      h: 210,
      x: [0, xMax + 0.4],
      y: [0, 13],
      xTicks,
      yTicks: [0, 2, 4, 6, 8, 10, 12],
      xLabel: "x (m)",
      yLabel: "U (J)",
      hlines: [{ y: p.E, label: `E = ${f(p.E, 1)} J` }],
      lines: [{ pts, dots: true }],
      title: `Potential energy against position, straight segments between the marked points; the total energy E = ${f(p.E, 1)} J is the dashed line.`,
    }) + corners("Points (m, J)", pts, (v) => n(v, 3), (v) => f(v))
  );
};

export const t05: Twin = {
  id: "g03-t05",
  sheet: 103,
  num: "5",
  title: "Reading a Potential-Energy Curve",
  skill: "turning points, speed and force from U(x)",
  lecture: CH8,
  params: {
    U0: { pick: [8, 10, 12] },
    Um: { pick: [0, 1, 2] },
    Ux: { min: 5, max: 9, step: 1 },
    Ue: { pick: [2, 3, 4] },
    x1: { pick: [1.5, 2, 2.5] },
    wd: { pick: [2.5, 3, 3.5] },
    E: { min: 2, max: 8, step: 0.5 },
    m: { min: 0.5, max: 2, step: 0.5 },
  },
  valid: (p) => p.E >= p.Um + 1.5 && p.E <= p.Ux - 1 && p.E <= p.U0 - 1,
  prompt: (p) =>
    tx`A ${f(p.m, 1)} kg particle moves along the $x$ axis under a conservative force with the potential energy $U(x)$ shown (straight segments between the marked points). Its total mechanical energy is $E$ = ${f(p.E, 1)} J, and it is somewhere between $x$ = 0 and the peak at $x$ = ${n(ucurve(p).x2, 3)} m.`,
  figure: ucurveFig,
  parts: [
    {
      kind: "number",
      label: (p) => tx`(a) The particle’s speed when it passes $x$ = ${n(p.x1, 3)} m.`,
      unit: "m/s",
      answer: (p) => ucurve(p).v,
      slips: (p) =>
        distinct(ucurve(p).v, [
          [Math.sqrt((2 * p.E) / p.m), "The kinetic energy is K = E − U(x), not E."],
          [Math.sqrt((p.E - p.Um) / p.m), "K = ½ m v², so v = √(2K/m)."],
        ]),
    },
    {
      kind: "vector",
      label: "(b) The turning points of the motion (left, then right).",
      fields: [
        { label: "x_left", unit: "m", answer: (p) => ucurve(p).xL },
        { label: "x_right", unit: "m", answer: (p) => ucurve(p).xR },
      ],
    },
    {
      kind: "number",
      label: (p) => tx`(c) The force on the particle at $x$ = ${n(ucurve(p).xF, 3)} m ($x$ component, with sign).`,
      unit: "N",
      answer: (p) => ucurve(p).F,
    },
    {
      kind: "number",
      label: (p) => tx`(d) What smallest kinetic energy at $x$ = ${n(p.x1, 3)} m would carry the particle over the peak?`,
      unit: "J",
      answer: (p) => ucurve(p).Kesc,
      slips: (p) =>
        distinct(ucurve(p).Kesc, [
          [p.Ux - p.E, "That’s how much the total energy falls short. The kinetic energy at the bottom must be U_peak − U(x₁)."],
          [p.Ux, "At the bottom the particle already has U(x₁) of potential energy: K = U_peak − U(x₁)."],
        ]),
    },
  ],
  hints: [
    () => tx`$E = K + U(x)$ is constant, and $K \geq 0$. The particle can only be where $U(x) \leq E$; it turns round where $U = E$. The force is $F_x = -dU/dx$, minus the slope.`,
    () => tx`On a straight segment, $U$ is linear in $x$: find where it reaches $E$ by proportion. To pass the peak the particle needs $E \geq U_{peak}$.`,
    () => tx`Set up, unsolved: $\frac{1}{2} m v^2 = E - U(x_1)$; on each wall of the well, $U(x) = E$; $F_x = -\Delta U / \Delta x$ on the segment; $K_{min} = U_{peak} - U(x_1)$.`,
  ],
  steps: (p) => {
    const c = ucurve(p);
    return [
      ans(tx`(a) $K = E - U$ = ${f(p.E, 1)} − ${f(p.Um)} J = ${n(p.E - p.Um, 3)} J; $v = \sqrt{2K/m}$ = ${u(c.v, "m/s")}.`, 0, c.v),
      ans(tx`(b) Left wall: $U = ${f(p.U0)} - ${n((p.U0 - p.Um) / p.x1, 4)} x$ = ${f(p.E, 1)} at $x$ = ${u(c.xL, "m")}.`, 1, c.xL, 0),
      ans(tx`Right wall: $U = ${f(p.Um)} + ${n((p.Ux - p.Um) / p.wd, 4)} (x - ${n(p.x1, 3)})$ = ${f(p.E, 1)} at $x$ = ${u(c.xR, "m")}.`, 1, c.xR, 1),
      ans(tx`(c) Slope there: (${f(p.Ux)} − ${f(p.Um)}) / ${n(p.wd, 3)} = ${n(-c.F, 4)} N; $F_x = -dU/dx$ = ${u(c.F, "N")}, pointing back towards the bottom of the well.`, 2, c.F),
      ans(tx`(d) $K_{min} = U_{peak} - U(x_1)$ = ${f(p.Ux)} − ${f(p.Um)} J = ${u(c.Kesc, "J")}.`, 3, c.Kesc),
    ];
  },
  ranges: { 0: [1, 6], 2: [0.8, 4], 3: [3, 9] },
};

// ---------------------------------------------------------------- 6 Down a rough slide

const slide = (p: P) => ({ Wc: 0.5 * p.m * p.vb ** 2 - p.m * g * p.h, d: p.vb ** 2 / (2 * p.muk * g), Wt: -p.m * g * p.h });

const slideFig = (p: P) => {
  const base = 150;
  const body =
    path(`M30 40 C 60 40 80 ${base} 150 ${base}`, "fig-ink") +
    line(150, base, 310, base, "fig-ink") +
    rect(150, base, 150, 6, "fig-strip") +
    rect(24, 26, 16, 14, "fig-box") +
    arrow(16, 95, 16, 41, "fig-axis") +
    arrow(16, 95, 16, base - 1, "fig-axis") +
    text(22, 100, `${f(p.h, 1)} m`, "start", "fig-small") +
    text(225, base + 24, `rough floor, μk = ${f(p.muk, 2)}`, "middle", "fig-small") +
    text(110, 84, "curved slide", "start", "fig-small");
  return svgFig(320, 184, body, `A block slides from rest down a curved slide ${f(p.h, 1)} m high onto a rough horizontal floor.`);
};

export const t06: Twin = {
  id: "g03-t06",
  sheet: 103,
  num: "6",
  title: "Down a Rough Slide",
  skill: "work done by non-conservative forces",
  lecture: CH8,
  usesG: true,
  params: { m: { min: 1, max: 5, step: 0.5 }, h: { min: 1, max: 4, step: 0.1 }, vb: { min: 2, max: 8, step: 0.1 }, muk: { min: 0.15, max: 0.5, step: 0.05 } },
  valid: (p) => p.vb <= 0.9 * Math.sqrt(2 * g * p.h) && p.vb >= 0.5 * Math.sqrt(2 * g * p.h),
  prompt: (p) =>
    tx`A ${f(p.m, 1)} kg block is released from rest at the top of a curved slide, ${f(p.h, 1)} m above the floor. It reaches the bottom moving horizontally at ${u(p.vb, "m/s")}, then slides across a rough horizontal floor ($\mu_k$ = ${f(p.muk, 2)}) until it stops.`,
  figure: slideFig,
  parts: [
    {
      kind: "number",
      label: "(a) The work done by friction on the block on the slide.",
      unit: "J",
      answer: (p) => slide(p).Wc,
      slips: (p) => distinct(slide(p).Wc, [[-0.5 * p.m * p.vb ** 2, "That’s the kinetic energy at the bottom. Friction’s work is the shortfall: ½ m v² − m g h."]]),
    },
    {
      kind: "number",
      label: "(b) How far does it slide across the floor?",
      unit: "m",
      answer: (p) => slide(p).d,
      slips: (p) => distinct(slide(p).d, [[p.h / p.muk, "h / μ_k assumes a frictionless slide. Start from the actual speed at the bottom."]]),
    },
    {
      kind: "number",
      label: "(c) The total work done by friction from release until the block stops.",
      unit: "J",
      answer: (p) => slide(p).Wt,
      slips: (p) => distinct(slide(p).Wt, [[-0.5 * p.m * p.vb ** 2, "That counts only the floor. Friction on the slide did work too."]]),
    },
  ],
  hints: [
    () => tx`Work–energy with non-conservative forces: $W_{nc} = \Delta K + \Delta U$. Friction’s work is negative: mechanical energy becomes thermal energy.`,
    () => tx`On the slide the normal force varies, so find friction’s work from energies, not from a force times a distance. On the level floor, $f = \mu_k m g$ is constant.`,
    () => tx`Set up, unsolved: slide: $W_f = \frac{1}{2} m v_b^2 - m g h$; floor: $-\mu_k m g d = 0 - \frac{1}{2} m v_b^2$; whole trip: $W_{f,total} = (0 - 0) + (0 - m g h)$.`,
  ],
  steps: (p) => {
    const r = slide(p);
    return [
      ans(tx`(a) $W_f = \frac{1}{2} m v_b^2 - m g h$ = ${n(0.5 * p.m * p.vb ** 2, 4)} − ${n(p.m * g * p.h, 4)} J = ${u(r.Wc, "J")}.`, 0, r.Wc),
      ans(tx`(b) $d = v_b^2 / (2 \mu_k g)$ = ${n(p.vb ** 2, 4)} / (2 × ${f(p.muk, 2)} × 9.81) m = ${u(r.d, "m")}.`, 1, r.d),
      ans(tx`(c) It starts and ends at rest, ${f(p.h, 1)} m lower: $W_{f,total} = -m g h$ = ${u(r.Wt, "J")} (check: ${n(r.Wc, 4)} − ${n(0.5 * p.m * p.vb ** 2, 4)} J).`, 2, r.Wt),
    ];
  },
  ranges: { 0: [1.5, 150], 1: [0.3, 25], 2: [9, 200] },
};

// ---------------------------------------------------------------- 7 Pendulum and peg

const peg = (p: P) => {
  const hd = p.L * (1 - Math.cos(rad(p.th0)));
  const r = p.L - p.d;
  const v = Math.sqrt(2 * g * hd);
  return { hd, r, v, T1: p.m * g + (p.m * v ** 2) / p.L, T2: p.m * g + (p.m * v ** 2) / r, phi: deg(Math.acos(1 - hd / r)) };
};

const pegFig = (p: P) => {
  const a = rad(p.th0);
  const px = 150;
  const py = 22;
  const k = 135 / p.L;
  const len = p.L * k;
  const pegY = py + p.d * k;
  const bx = px - len * Math.sin(a);
  const by = py + len * Math.cos(a);
  const body =
    hatch(100, py, 200, py, -1) +
    dot(px, py, 3) +
    line(px, py, bx, by, "fig-ink") +
    line(px, py, px, py + len, "fig-grid", true) +
    circle(bx, by, 8, "fig-fill fig-accent") +
    circle(px, py + len, 6, "fig-open") +
    dot(px, pegY, 4, "fig-fill fig-orange") +
    text(px + 8, pegY + 4, "peg", "start", "fig-small") +
    path(`M${px} ${py + 34} A34 34 0 0 1 ${r1(px - 34 * Math.sin(a))} ${r1(py + 34 * Math.cos(a))}`, "fig-axis-line") +
    text(px + 6, py + 46, `${f(p.th0)}°`, "start", "fig-small") +
    text((px + bx) / 2 - 8, (py + by) / 2, sym("L"), "end", "fig-label");
  return svgFig(300, 180, body, `A pendulum of length ${f(p.L, 1)} m released at ${f(p.th0)}° from the vertical; a peg ${f(p.d, 2)} m below the pivot catches the string at the lowest point.`);
};

export const t07: Twin = {
  id: "g03-t07",
  sheet: 103,
  num: "7",
  title: "Pendulum and Peg",
  skill: "energy conservation + tension at the lowest point",
  lecture: CH8,
  usesG: true,
  params: { L: { min: 0.8, max: 2.5, step: 0.1 }, th0: { min: 20, max: 60, step: 1 }, m: { min: 0.2, max: 2, step: 0.1 }, d: { min: 0.3, max: 1.8, step: 0.05 } },
  valid: (p) => p.d >= 0.3 * p.L && p.d <= 0.75 * p.L && peg(p).hd <= 0.9 * peg(p).r,
  prompt: (p) =>
    tx`A ${f(p.m, 1)} kg bob hangs from a light string of length $L$ = ${f(p.L, 1)} m. It is pulled aside until the string makes ${f(p.th0)}° with the vertical and released from rest. A thin peg sits ${f(p.d, 2)} m directly below the pivot, so when the bob passes the lowest point the string catches on the peg and the bob continues on a smaller circle.`,
  figure: pegFig,
  parts: [
    { kind: "number", label: "(a) The bob’s speed at the lowest point.", unit: "m/s", answer: (p) => peg(p).v, slips: (p) => distinct(peg(p).v, [[Math.sqrt(2 * g * p.L), "The bob drops L(1 − cos θ₀), not L."]]) },
    {
      kind: "number",
      label: "(b) The string tension just before the string touches the peg.",
      unit: "N",
      answer: (p) => peg(p).T1,
      slips: (p) =>
        distinct(peg(p).T1, [
          [p.m * g, "At the lowest point the bob moves on a circle: T − m g = m v²/L."],
          [p.m * g * Math.cos(rad(p.th0)), "m g cos θ₀ is the tension at the release point, where v = 0."],
        ]),
    },
    { kind: "number", label: "(c) The string tension just after it catches on the peg.", unit: "N", answer: (p) => peg(p).T2, slips: (p) => distinct(peg(p).T2, [[peg(p).T1, "After the catch the circle’s radius is L − d, so the tension jumps."]]) },
    {
      kind: "number",
      label: "(d) The largest angle the lower part of the string makes with the vertical on the far side.",
      unit: "deg",
      answer: (p) => peg(p).phi,
      slips: (p) => distinct(peg(p).phi, [[p.th0, "Energy brings the bob back to the same height, not the same angle: the radius is now L − d."]]),
    },
  ],
  hints: [
    () => tx`The string does no work (it is always perpendicular to the motion), so mechanical energy is conserved. At the lowest point the net upward force is the centripetal force.`,
    () => tx`The speed at the lowest point is the same just before and just after the catch; only the radius changes from $L$ to $r = L - d$. On the far side the bob rises back to its release height.`,
    () => tx`Set up, unsolved: $m g L (1 - \cos\theta_0) = \frac{1}{2} m v^2$; $T_1 - m g = m v^2 / L$; $T_2 - m g = m v^2 / r$; $r (1 - \cos\varphi) = L (1 - \cos\theta_0)$.`,
  ],
  steps: (p) => {
    const r = peg(p);
    return [
      ans(tx`(a) Drop $h = L (1 - \cos\theta_0)$ = ${u(r.hd, "m", 4)}; $v = \sqrt{2 g h}$ = ${u(r.v, "m/s")}.`, 0, r.v),
      ans(tx`(b) $T_1 = m g + m v^2 / L$ = ${n(p.m * g, 4)} + ${n((p.m * r.v ** 2) / p.L, 4)} N = ${u(r.T1, "N")}.`, 1, r.T1),
      ans(tx`(c) $r = L - d$ = ${n(r.r, 4)} m; $T_2 = m g + m v^2 / r$ = ${u(r.T2, "N")}.`, 2, r.T2),
      ans(tx`(d) $\cos\varphi = 1 - h / r$ = ${n(1 - r.hd / r.r, 4)}, $\varphi$ = ${u(r.phi, "deg")}.`, 3, r.phi),
    ];
  },
  ranges: { 0: [0.9, 5.5], 1: [2, 45], 2: [2, 80], 3: [20, 90] },
};

export const giancoli3: Twin[] = [t01, t02, t03, t04, t05, t06, t07];
