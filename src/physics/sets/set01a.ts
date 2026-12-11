// Set 01 (kinematics), twins of problems 1–9. Wording and notation follow the sheet; only the numbers change.
import type { Twin } from "../types.ts";
import { arrow, dot, line, path, plot, svgFig, sym, text } from "../svg.ts";
import { ans, ansExpr, f, g, n, st, tx, u } from "./kit.ts";

const L5 = "5 Uniformly Accelerated Motion and Free Fall";
const L4 = "4 Kinematics – Position, Velocity and Acceleration";

export const t01: Twin = {
  id: "p01-t01",
  sheet: 1,
  num: "1",
  title: "UALM - 1D linear motion",
  skill: "constant acceleration, symbolic",
  lecture: L5,
  params: { v0: { min: 8, max: 30, step: 0.5 }, a0: { min: 1.5, max: 6, step: 0.5 } },
  prompt: () => tx`Consider a 1D reference frame. A car starts from the origin with initial positive velocity $v_0$ and it is subject to a negative acceleration $-a_0$.`,
  parts: [
    { kind: "expr", label: "a) Compute the maximum distance reached.", lhs: "x_max =", unit: "m", symbols: { v0: { unit: "m/s", range: [2, 30] }, a0: { unit: "m/s^2", range: [0.5, 6] } }, answer: () => "v0^2/(2*a0)" },
    { kind: "expr", label: tx`b) Compute the time $t_1$ at which the car stops.`, lhs: "t1 =", unit: "s", symbols: { v0: { unit: "m/s", range: [2, 30] }, a0: { unit: "m/s^2", range: [0.5, 6] } }, answer: () => "v0/a0" },
    {
      kind: "expr",
      label: tx`c) Compute the time $t_2$ at which the car passes back through the origin.`,
      lhs: "t2 =",
      unit: "s",
      symbols: { v0: { unit: "m/s", range: [2, 30] }, a0: { unit: "m/s^2", range: [0.5, 6] } },
      answer: () => "2*v0/a0",
      slips: () => [["v0/a0", "That's when it stops (t₁); it still has to come back to the origin."]],
    },
    { kind: "expr", label: tx`d) Compute the car's velocity at $t = t_2$.`, lhs: "v(t2) =", unit: "m/s", axis: "positive = the direction of v₀", symbols: { v0: { unit: "m/s", range: [2, 30] }, a0: { unit: "m/s^2", range: [0.5, 6] } }, answer: () => "-v0" },
    {
      kind: "number",
      label: (p) => tx`e) With $v_0$ = ${f(p.v0, 1)} m/s and $a_0$ = ${f(p.a0, 1)} m/s², how far from the origin does the car get?`,
      unit: "m",
      answer: (p) => (p.v0 * p.v0) / (2 * p.a0),
    },
  ],
  hints: [
    () => tx`Constant acceleration (UALM). The laws $x = x_0 + v_0 t + \frac{1}{2} a t^2$ and $v = v_0 + a t$ hold, here with $x_0 = 0$ and $a = -a_0$.`,
    () => tx`The car is farthest away at the moment it stops ($v = 0$). It is back at the origin when $x = 0$ again, with $t > 0$.`,
    () => tx`Set up, unsolved: $0 = v_0 - a_0 t_1$; $x_{max} = v_0 t_1 - \frac{1}{2} a_0 t_1^2$; $0 = v_0 t_2 - \frac{1}{2} a_0 t_2^2$; $v(t_2) = v_0 - a_0 t_2$.`,
  ],
  steps: (p) => [
    st(tx`Axis along the motion, origin at the start: $x(t) = v_0 t - \frac{1}{2} a_0 t^2$, $v(t) = v_0 - a_0 t$.`),
    ansExpr(tx`b) Stops when $v = 0$: $v_0 - a_0 t_1 = 0$, so $t_1 = \frac{v_0}{a_0}$.`, 1, "v0/a0"),
    ansExpr(tx`a) $x_{max} = x(t_1) = \frac{v_0^2}{a_0} - \frac{1}{2} a_0 \frac{v_0^2}{a_0^2} = \frac{v_0^2}{2 a_0}$.`, 0, "v0^2/a0 - (1/2)*a0*v0^2/a0^2"),
    ansExpr(tx`c) $x(t_2) = 0$: $t_2 (v_0 - \frac{1}{2} a_0 t_2) = 0$. The root $t = 0$ is the start, so $t_2 = \frac{2 v_0}{a_0} = 2 t_1$.`, 2, "2*v0/a0"),
    ansExpr(tx`d) $v(t_2) = v_0 - a_0 \frac{2 v_0}{a_0} = -v_0$: the same speed, now moving back.`, 3, "v0 - a0*2*v0/a0"),
    ans(tx`e) $x_{max} = \frac{${f(p.v0, 1)}^2}{2*${f(p.a0, 1)}}$ m = ${u((p.v0 * p.v0) / 2 / p.a0, "m")}.`, 4, (p.v0 * p.v0) / 2 / p.a0),
  ],
  ranges: { 4: [5, 300] },
};

export const t02: Twin = {
  id: "p01-t02",
  sheet: 1,
  num: "2",
  title: "Linear Motion",
  skill: "two bodies on a line, meeting",
  lecture: L5,
  params: { vc: { min: 80, max: 120, step: 5 }, L: { min: 400, max: 1000, step: 50 }, vt: { min: 35, max: 50, step: 0.5 } },
  sheetValues: { vc: 130, L: 1100, vt: 55.5 },
  valid: (p) => p.vt - p.vc / 3.6 >= 6,
  prompt: (p) => tx`A car driving with ${f(p.vc)} km/h is passed by a ${f(p.L)} m long train moving on rails in the same direction parallel to the street.`,
  parts: [
    {
      kind: "number",
      label: (p) => tx`a) How long does it take for the train to completely pass the car if it is moving with ${f(p.vt, 1)} m/s?`,
      unit: "s",
      answer: (p) => p.L / (p.vt - p.vc / 3.6),
      slips: (p) => [
        [p.L / (p.vt + p.vc / 3.6), "The train gains on the car only by the difference of the speeds, not their sum."],
        [p.L / p.vt, "That ignores that the car moves too: use the speed of the train relative to the car."],
        [p.L / (p.vt - p.vc), "Convert the car's km/h to m/s (÷3.6) before subtracting."],
      ],
    },
    {
      kind: "number",
      label: "b) What distance did the train move until then?",
      unit: "m",
      answer: (p) => (p.vt * p.L) / (p.vt - p.vc / 3.6),
      slips: (p) => [
        [p.L, "That's the train's length. The car moves too, so the train travels further than that."],
        [((p.vc / 3.6) * p.L) / (p.vt - p.vc / 3.6), "That's the distance the car moved in that time."],
      ],
    },
  ],
  hints: [
    () => tx`Relative motion on a line: seen from the car, the train moves with $v_t - v_c$.`,
    () => tx`"Completely passed" means the train's end has gone its whole length $L$ past the car, measured relative to the car. Convert km/h to m/s first.`,
    () => tx`Set up, unsolved: $L = (v_t - v_c) * t$, then $s_t = v_t * t$.`,
  ],
  steps: (p) => {
    const vc = p.vc / 3.6;
    const vrel = p.vt - vc;
    const t = p.L / vrel;
    return [
      st(tx`Car: $v_c$ = ${f(p.vc)} km/h ÷ 3.6 = ${u(vc, "m/s", 4)}. Relative speed of the train: $v_t - v_c$ = ${u(vrel, "m/s", 4)}.`),
      ans(tx`a) The train must gain its length on the car: $t = \frac{L}{v_t - v_c} = \frac{${f(p.L)}}{${n(vrel, 4)}}$ s = ${u(t, "s")}.`, 0, t),
      ans(tx`b) $s_t = v_t t$ = ${f(p.vt, 1)} m/s × ${n(t, 4)} s = ${u(p.vt * t, "m", 4)}.`, 1, p.vt * t),
    ];
  },
  ranges: { 0: [10, 200], 1: [400, 10000] },
};

const graphFig = (p: Record<string, number>) => {
  const W = 330;
  const H = 190;
  const left = 40;
  const bottom = 28;
  const X = (t: number) => left + ((W - left - 20) * t) / p.t2;
  const Y = (s: number) => H - bottom - ((H - bottom - 20) * s) / (p.s2 * 1.08);
  let d = `M${X(0)} ${Y(0)}`;
  for (let i = 1; i <= 30; i++) {
    const t = (p.t1 * i) / 30;
    d += ` L${X(t).toFixed(1)} ${Y(p.k * t * t).toFixed(1)}`;
  }
  d += ` L${X(p.t2).toFixed(1)} ${Y(p.s2).toFixed(1)}`;
  const body =
    arrow(left, Y(0), W - 4, Y(0), "fig-axis") +
    arrow(left, H - bottom + 6, left, 6, "fig-axis") +
    text(left + 6, 14, "s (m)", "start", "fig-small") +
    text(W - 6, Y(0) - 6, "t (s)", "end", "fig-small") +
    path(d, "fig-curve") +
    line(X(p.t1), Y(0), X(p.t1), Y(p.c), "fig-grid", true) +
    line(X(p.t2), Y(0), X(p.t2), Y(p.s2), "fig-grid", true) +
    line(left, Y(p.c), X(p.t1), Y(p.c), "fig-grid", true) +
    line(left, Y(p.s2), X(p.t2), Y(p.s2), "fig-grid", true) +
    text(X(p.t1), Y(0) + 16, f(p.t1), "middle", "fig-small") +
    text(X(p.t2), Y(0) + 16, f(p.t2), "middle", "fig-small") +
    text(left - 6, Y(p.c) + 4, n(p.c, 3), "end", "fig-small") +
    text(left - 6, Y(p.s2) + 4, n(p.s2, 3), "end", "fig-small") +
    dot(X(p.t1), Y(p.c), 3, "fig-fill fig-accent") +
    text(Math.max(114, X(p.t1) - 6), Y(p.c) - 14, `s = ${n(p.k, 2)}t²`, "end", "fig-label") +
    text(X((p.t1 + p.t2) / 2) - 8, Y(p.v * ((p.t1 + p.t2) / 2) - p.c) - 10, `s = ${n(p.v, 3)}t − ${n(p.c, 3)}`, "end", "fig-label");
  return svgFig(W, H, body, "s–t graph: a parabola, then a straight line");
};

export const t03: Twin = {
  id: "p01-t03",
  sheet: 1,
  num: "3",
  title: "s-t graph",
  skill: "s–t graph to v–t and a–t",
  lecture: L4,
  params: { k: { min: 0.2, max: 0.5, step: 0.05 }, t1: { min: 6, max: 14, step: 2 }, dt: { min: 12, max: 24, step: 4 } },
  sheetValues: { k: 0.3, t1: 10, t2: 30, v: 6, c: 30 },
  derived: (p) => ({ v: Number((2 * p.k * p.t1).toFixed(6)), c: Number((p.k * p.t1 * p.t1).toFixed(6)), t2: p.t1 + p.dt, s2: Number((2 * p.k * p.t1 * (p.t1 + p.dt) - p.k * p.t1 * p.t1).toFixed(6)) }),
  prompt: (p) =>
    tx`A bicycle moves along a straight road such that its position is described by the graph shown in Figure. Construct the v–t and a–t graphs for $0 <= t <= ${f(p.t2)}$ s. (s represents the path, as it moves along a straight line, it can be assumed as moving along x coordinate).`,
  figure: graphFig,
  parts: [
    { kind: "expr", label: (p) => tx`a) The velocity $v(t)$ for $0 <= t < ${f(p.t1)}$ s (SI units, t in s).`, lhs: "v(t) =", unit: "", symbols: { t: { unit: "", range: [0.5, 10] } }, answer: (p) => `${Number((2 * p.k).toFixed(6))}*t`, slips: (p) => [[`${p.k}*t`, "Differentiate t² to 2t."]] },
    { kind: "number", label: (p) => tx`b) The acceleration for $0 <= t < ${f(p.t1)}$ s.`, unit: "m/s^2", answer: (p) => 2 * p.k, slips: (p) => [[p.k, "Differentiate twice: s = kt² gives v = 2kt and a = 2k."]] },
    { kind: "number", label: (p) => tx`c) The velocity for ${f(p.t1)} s $< t <= ${f(p.t2)}$ s.`, unit: "m/s", answer: (p) => p.v, slips: (p) => [[p.s2 / p.t2, "That's the average velocity over the whole trip; the slope of the straight piece is what's asked."]] },
    { kind: "number", label: (p) => tx`d) The acceleration for ${f(p.t1)} s $< t <= ${f(p.t2)}$ s.`, unit: "m/s^2", bareUnit: "m/s^2", abs: 0.001, answer: () => 0 },
    {
      kind: "self",
      label: (p) => tx`e) Sketch the v–t and a–t graphs for $0 <= t <= ${f(p.t2)}$ s on paper, then compare with the model.`,
      reveal: (p) =>
        plot({ xMax: p.t2 * 1.05, yMax: p.v * 1.25, xLabel: "t (s)", yLabel: "v (m/s)", xTicks: [p.t1, p.t2], yTicks: [p.v], fmt: (x) => n(x, 3), pieces: [{ from: 0, to: p.t1, f: (t) => 2 * p.k * t }, { from: p.t1, to: p.t2, f: () => p.v }], title: "v–t graph: a ramp, then constant" }) +
        plot({ xMax: p.t2 * 1.05, yMax: 2 * p.k * 1.5, xLabel: "t (s)", yLabel: "a (m/s²)", xTicks: [p.t1, p.t2], yTicks: [2 * p.k], fmt: (x) => n(x, 3), pieces: [{ from: 0, to: p.t1, f: () => 2 * p.k }, { from: p.t1, to: p.t2, f: () => 0 }], title: "a–t graph: a step down to zero" }),
    },
  ],
  hints: [
    () => tx`Velocity is the slope of the s–t graph; acceleration is the slope of the v–t graph.`,
    (p) => tx`Treat the two pieces separately: the parabola $s = ${n(p.k, 2)}t^2$ up to ${f(p.t1)} s, then the straight line. At the joint, position and velocity agree.`,
    () => tx`Set up, unsolved: $v = \frac{ds}{dt}$ and $a = \frac{dv}{dt}$ for each piece.`,
  ],
  steps: (p) => [
    ansExpr(tx`a) $0 <= t < ${f(p.t1)}$ s: $v = \frac{d}{dt}(${n(p.k, 2)} t^2) = ${n(2 * p.k, 3)} t$.`, 0, `${Number((2 * p.k).toFixed(6))}*t`),
    ans(tx`b) $a = \frac{dv}{dt}$ = ${u(2 * p.k, "m/s^2")}, constant: a horizontal line in the a–t graph.`, 1, 2 * p.k),
    ans(tx`c) After ${f(p.t1)} s: $s = ${n(p.v, 3)} t - ${n(p.c, 3)}$, so $v$ = ${u(p.v, "m/s")}, constant. Check: at $t$ = ${f(p.t1)} s the first piece also gives $v = ${n(2 * p.k, 3)} * ${f(p.t1)}$ = ${u(2 * p.k * p.t1, "m/s")}.`, 2, 2 * p.k * p.t1),
    ans(tx`d) Constant velocity: $a = 0$. The a–t graph steps from ${u(2 * p.k, "m/s^2")} down to 0 at $t$ = ${f(p.t1)} s.`, 3, 0),
    st(tx`e) v–t: a straight ramp from 0 to ${u(p.v, "m/s")}, then flat. a–t: ${u(2 * p.k, "m/s^2")} up to ${f(p.t1)} s, then 0.`),
  ],
  ranges: { 1: [0.1, 2], 2: [1, 20] },
};

export const t04: Twin = {
  id: "p01-t04",
  sheet: 1,
  num: "4",
  title: "Free Fall",
  skill: "free-fall graphs",
  lecture: L5,
  usesG: true,
  params: { T: { pick: [3, 4, 6, 7, 8, 9] } },
  sheetValues: { T: 5 },
  prompt: (p) => tx`An object starts from rest and falls under the influence of gravity. Draw graphs of its speed and the distance it has fallen, as a function of time from $t = 0$ s to $t = ${f(p.T)}$ s.
Ignore air resistance.`,
  parts: [
    { kind: "number", label: (p) => tx`a) Its speed at $t = ${f(p.T)}$ s (the end of your speed graph).`, unit: "m/s", signless: true, answer: (p) => g * p.T, slips: (p) => [[(g * p.T * p.T) / 2, "That's the distance fallen (in m), not the speed."]] },
    { kind: "number", label: (p) => tx`b) The distance it has fallen at $t = ${f(p.T)}$ s (the end of your distance graph).`, unit: "m", signless: true, answer: (p) => (g * p.T * p.T) / 2 },
    {
      kind: "self",
      label: (p) => tx`c) Draw both graphs from 0 to ${f(p.T)} s on paper, then compare with the model.`,
      reveal: (p) =>
        plot({ xMax: p.T * 1.06, yMax: g * p.T * 1.15, xLabel: "t (s)", yLabel: "v (m/s)", xTicks: Array.from({ length: p.T }, (_, i) => i + 1), yTicks: [g * p.T], fmt: (x) => n(x, 3), pieces: [{ from: 0, to: p.T, f: (t) => g * t }], title: "speed grows linearly" }) +
        plot({ xMax: p.T * 1.06, yMax: (g * p.T * p.T) / 2 * 1.15, xLabel: "t (s)", yLabel: "d (m)", xTicks: Array.from({ length: p.T }, (_, i) => i + 1), yTicks: [(g * p.T * p.T) / 2], fmt: (x) => n(x, 3), pieces: [{ from: 0, to: p.T, f: (t) => (g * t * t) / 2 }], title: "distance grows quadratically" }),
    },
  ],
  hints: [
    () => tx`Free fall from rest is UALM with $a = g$ (axis pointing down).`,
    () => tx`Speed: $v = g t$, a straight line through the origin. Distance: $d = \frac{1}{2} g t^2$, a parabola.`,
    (p) => tx`Set up, unsolved: evaluate $v = g t$ and $d = \frac{1}{2} g t^2$ at $t$ = 1, 2, …, ${f(p.T)} s and plot the points.`,
  ],
  steps: (p) => [
    st(tx`Axis down, origin at the start, $v_0 = 0$, $a = g$ = 9.81 m/s².`),
    ans(tx`a) $v = g t$: at ${f(p.T)} s, $v$ = 9.81 m/s² × ${f(p.T)} s = ${u(g * p.T, "m/s")}. The speed graph is a straight line up to this value.`, 0, g * p.T),
    ans(tx`b) $d = \frac{1}{2} g t^2$ = ½ × 9.81 m/s² × (${f(p.T)} s)² = ${u((g * p.T * p.T) / 2, "m")}. The distance graph is a parabola: twice the time, four times the distance.`, 1, 0.5 * g * p.T ** 2),
  ],
  ranges: { 0: [15, 90], 1: [15, 420] },
};

const cliffFig = (p: Record<string, number>) => {
  const W = 300;
  const H = 230;
  const top = 70;
  const edge = 150;
  const base = 205;
  const body =
    path(`M10 ${top} L${edge} ${top} L${edge} ${base} L${W - 10} ${base}`, "fig-ground") +
    // person at the edge
    dot(edge - 16, top - 30, 5, "fig-fill-ink") +
    line(edge - 16, top - 25, edge - 16, top - 10, "fig-ink") +
    line(edge - 16, top - 10, edge - 22, top, "fig-ink") +
    line(edge - 16, top - 10, edge - 10, top, "fig-ink") +
    line(edge - 16, top - 20, edge + 4, top - 32, "fig-ink") +
    // The trajectory stays at a fixed horizontal coordinate.
    line(edge + 4, top - 63, edge + 4, base - 4, "fig-grid", true) +
    arrow(edge + 4, top - 32, edge + 4, top - 63, "fig-accent") +
    text(edge - 15, top - 54, sym("v", "0"), "end", "fig-label") +
    arrow(edge - 60, top - 32, edge - 60, 14, "fig-axis") +
    text(edge - 68, 23, sym("y"), "end", "fig-label") +
    text(edge - 67, top - 29, "0", "end", "fig-small") +
    // The model neglects arm length, so H is the entire drop from release.
    line(edge + 4, top - 32, edge + 24, top - 32, "fig-grid", true) +
    arrow(edge + 18, top - 32, edge + 18, base, "fig-axis") +
    arrow(edge + 18, base, edge + 18, top - 32, "fig-axis") +
    text(edge + 26, (top - 32 + base) / 2 + 4, `${f(p.H)} m`, "start", "fig-label");
  return svgFig(W, H, body, `A person on a ${f(p.H)} m cliff throws a ball upward; y points up from the hand.`);
};

export const t05: Twin = {
  id: "p01-t05",
  sheet: 1,
  num: "5",
  title: "Vertical Motion",
  skill: "vertical throw from a cliff",
  lecture: L5,
  usesG: true,
  params: { v0: { min: 10, max: 25, step: 0.5 }, H: { min: 30, max: 80, step: 5 } },
  sheetValues: { v0: 15, H: 50 },
  prompt: (p) => tx`A ball is thrown upwards with an initial velocity of ${f(p.v0, 1)} m/s at a cliff that is ${f(p.H)} m high (see Fig.). Neglect the arm length of the person.`,
  figure: cliffFig,
  parts: [
    {
      kind: "number",
      label: "a) Compute the maximal height with respect to the depicted coordinate system.",
      axis: "y up, origin at the throw",
      unit: "m",
      answer: (p) => (p.v0 * p.v0) / (2 * g),
      slips: (p) => [[(p.v0 * p.v0) / (2 * g) + p.H, "That's measured from the bottom of the cliff; the origin is at the throw."]],
    },
    {
      kind: "number",
      label: "b) Compute the time that the ball is in the air.",
      unit: "s",
      answer: (p) => (p.v0 + Math.sqrt(p.v0 * p.v0 + 2 * g * p.H)) / g,
      slips: (p) => [
        [(2 * p.v0) / g, "That's when it passes the throw height again; it still has to fall the height of the cliff."],
        [Math.sqrt((2 * p.H) / g), "That's a drop from rest; this ball goes up first."],
        [(Math.sqrt(p.v0 * p.v0 + 2 * g * p.H) - p.v0) / g, "That's the time for a ball thrown downwards. Here y lands at −H with v₀ upwards: take the positive root of the right equation."],
      ],
    },
    {
      kind: "number",
      label: "c) What is the total distance the ball moved until reaching the bottom of the cliff?",
      unit: "m",
      answer: (p) => (p.v0 * p.v0) / g + p.H,
      slips: (p) => [
        [p.H, "That's the size of the displacement. The distance also counts the way up and back down."],
        [(p.v0 * p.v0) / (2 * g) + p.H, "Count the way up and the way back down to the edge."],
      ],
    },
  ],
  hints: [
    () => tx`Vertical throw = UALM with $a = -g$ on an axis pointing up. At the highest point $v = 0$.`,
    (p) => tx`Origin at the throw, so the bottom of the cliff is at $y = -${f(p.H)}$ m. Distance counts every metre (up, back down, then the cliff); displacement does not.`,
    (p) => tx`Set up, unsolved: $0 = v_0^2 - 2 g y_{max}$; $-${f(p.H)} = v_0 t - \frac{1}{2} g t^2$; $s = 2 y_{max} + ${f(p.H)}$ m.`,
  ],
  steps: (p) => {
    const ymax = (p.v0 * p.v0) / (2 * g);
    const disc = p.v0 * p.v0 + 2 * g * p.H;
    const t = (p.v0 + Math.sqrt(disc)) / g;
    return [
      st(tx`Set-up: $y_0 = 0$, $v_0$ = ${f(p.v0, 1)} m/s up, $a = -g$.`),
      ans(tx`a) Time-free law at the top ($v = 0$): $y_{max} = \frac{v_0^2}{2g} = \frac{${f(p.v0, 1)}^2}{19.62}$ m = ${u(ymax, "m", 4)}.`, 0, ymax),
      ans(tx`b) Landing at $y = -${f(p.H)}$: $4.905 t^2 - ${f(p.v0, 1)} t - ${f(p.H)} = 0$, so $t = \frac{${f(p.v0, 1)} + \sqrt{${n(disc, 5)}}}{9.81}$ s = ${u(t, "s")} (the other root is negative).`, 1, t),
      ans(tx`c) Up ${u(ymax, "m", 4)}, down the same to the edge, then ${f(p.H)} m: $s = 2 * ${n(ymax, 4)} + ${f(p.H)}$ m = ${u(2 * ymax + p.H, "m", 4)}.`, 2, 2 * ymax + p.H),
    ];
  },
  ranges: { 0: [4, 35], 1: [2, 10], 2: [35, 150] },
};

export const t06: Twin = {
  id: "p01-t06",
  sheet: 1,
  num: "6",
  title: "Safety net",
  skill: "stopping deceleration",
  lecture: L5,
  usesG: true,
  params: { h: { min: 12, max: 25, step: 0.5 }, d: { min: 0.6, max: 1.6, step: 0.1 } },
  sheetValues: { h: 18, d: 1 },
  prompt: (p) =>
    tx`Escaping a fire, a person jumps out a window ${f(p.h, 1)} m above a firefighter's safety net. The survivor stretches the net ${f(p.d, 1)} m before coming to rest. What was the average acceleration experienced by the survivor when she was slowed to rest by the net? Explain mathematically.`,
  parts: [
    {
      kind: "number",
      label: "a) The size of the average acceleration in the net.",
      unit: "m/s^2",
      signless: true,
      answer: (p) => (g * p.h) / p.d,
      slips: (p) => [[Math.sqrt(2 * g * p.h) / 2, "That's her average speed in the net (m/s), not an acceleration."]],
    },
    { kind: "choice", label: "b) Which way does that acceleration point?", options: () => ["Upwards", "Downwards"], answer: () => 0 },
  ],
  hints: [
    () => tx`Two phases with constant acceleration and no times given: use the time-free law $v^2 = v_0^2 + 2 a \Delta x$ twice.`,
    () => tx`Phase 1: free fall from rest over the height of the window. Phase 2: from that speed to rest over the stretch of the net.`,
    (p) => tx`Set up, unsolved: $v_1^2 = 2 g * ${f(p.h, 1)}$ m; $0 = v_1^2 + 2 a * ${f(p.d, 1)}$ m (axis down).`,
  ],
  steps: (p) => {
    const v1 = Math.sqrt(2 * g * p.h);
    const a = (v1 * v1) / (2 * p.d);
    return [
      st(tx`Axis down. Fall: $v_1 = \sqrt{2 g h} = \sqrt{2 * 9.81 * ${f(p.h, 1)}}$ m/s = ${u(v1, "m/s", 4)}.`),
      ans(tx`a) Stop: $0 = v_1^2 + 2 a \Delta x$, so $a = -\frac{v_1^2}{2 \Delta x} = -\frac{${n(v1, 4)}^2}{2 * ${f(p.d, 1)}}$ m/s² = −${u(a, "m/s^2")}: size ${u(a, "m/s^2")} (about ${n(a / g, 2)} g).`, 0, a),
      ans(tx`b) Negative on a downward axis: the acceleration points upwards.`, 1, 0),
    ];
  },
  ranges: { 0: [70, 500] },
};

export const t07: Twin = {
  id: "p01-t07",
  sheet: 1,
  num: "7",
  title: "Free Falling Camera Robot",
  skill: "drop timing (UALM)",
  lecture: L5,
  usesG: true,
  params: { tau: { min: 200, max: 450, step: 10 }, D: { min: 1.5, max: 4, step: 0.1 } },
  sheetValues: { tau: 300, D: 2.2 },
  valid: (p) => (p.D - 0.5 * g * (p.tau / 1000) ** 2) / (p.tau / 1000) > 1,
  prompt: (p) =>
    tx`The Freefall Camera (FFC) was presented at IROS 2017 in Vancouver by Troncoso and Branson from the University of Nottingham. This camera robot is an attempt to autonomously film skydivers in free fall. Suppose you drop the robot from the plane and after a while you start recording. The camera attached to the robot takes ${f(p.tau)} ms to film a vertical area of ${f(p.D, 1)} m. At what height above the point when we started recording was the plane?`,
  parts: [
    {
      kind: "number",
      label: "a) The height of the plane above the point where recording started.",
      unit: "m",
      answer: (p) => {
        const t = p.tau / 1000;
        const v1 = (p.D - 0.5 * g * t * t) / t;
        return (v1 * v1) / (2 * g);
      },
      slips: (p) => [[(p.D / (p.tau / 1000)) ** 2 / (2 * g), "That treats the speed during filming as constant; the robot keeps speeding up while it films."]],
    },
  ],
  hints: [
    () => tx`Free fall from rest is UALM with $a = g$. Two phases: the drop before filming, then the filmed stretch.`,
    () => tx`From the filmed stretch (distance and time known) you get the speed $v_1$ when filming starts. Then: how far must it fall from rest to reach $v_1$?`,
    (p) => tx`Set up, unsolved (axis down): ${f(p.D, 1)} m $= v_1 * ${f(p.tau / 1000, 3)}$ s $+ \frac{1}{2} g (${f(p.tau / 1000, 3)}$ s$)^2$; $v_1^2 = 2 g h$.`,
  ],
  steps: (p) => {
    const t = p.tau / 1000;
    const drop = 0.5 * g * t * t;
    const v1 = (p.D - drop) / t;
    return [
      st(tx`Axis down. During filming: $\Delta x = v_1 t + \frac{1}{2} g t^2$ with $t$ = ${f(t, 3)} s. Gravity alone gives ½ × 9.81 × ${f(t, 3)}² m = ${u(drop, "m", 4)}.`),
      st(tx`So $v_1 = \frac{${f(p.D, 1)} - ${n(drop, 4)}}{${f(t, 3)}}$ m/s = ${u(v1, "m/s", 4)}.`),
      ans(tx`Before filming, from rest: $h = \frac{v_1^2}{2g} = \frac{${n(v1, 4)}^2}{19.62}$ m = ${u((v1 * v1) / (2 * g), "m")}.`, 0, (v1 * v1) / (2 * g)),
    ];
  },
  ranges: { 0: [0.05, 80] },
};

export const t08: Twin = {
  id: "p01-t08",
  sheet: 1,
  num: "8",
  title: "UALM - Free Fall",
  skill: "free-fall table; can it be felt",
  lecture: L5,
  usesG: true,
  params: { H: { min: 50, max: 75, step: 1 } },
  sheetValues: { H: 48 },
  prompt: (p) =>
    tx`On a summer day, a stunt performer, Dave, repeated a stunt that had gone badly for others before him: he went over a waterfall in a special drum. It is a ${f(p.H)} m free fall onto churning waters and sharp rocks below. To make sure he wasn't going to follow his predecessors, the mechanic did extensive calculations to determine velocities and accelerations in order to customise his drum. We will not be doing as extensive calculations, e.g. we will ignore the air drag, however, we can answer some of his questions:`,
  parts: [
    { kind: "number", label: "a) How long is Dave falling?", unit: "s", answer: (p) => Math.sqrt((2 * p.H) / g), slips: (p) => [[(2 * p.H) / g, "Take the square root: ½gt² = H gives t = √(2H/g)."]] },
    {
      kind: "vector",
      label: "b) Dave could count the seconds of his fall, but his drum didn't have a window, so he never knew where he was. Determine his position to every full second he is in free fall?",
      axis: "y up, origin at the top of the falls",
      fields: [1, 2, 3].map((s) => ({ label: `y(${s} s)`, unit: "m", answer: () => -0.5 * g * s * s })),
    },
    { kind: "number", label: "c) How fast was Dave when he hit the water?", unit: "m/s", signless: true, answer: (p) => Math.sqrt(2 * g * p.H) },
    {
      kind: "vector",
      label: "d) How fast was Dave at every full second?",
      fields: [1, 2, 3].map((s) => ({ label: `v(${s} s)`, unit: "m/s", signless: true, answer: () => g * s })),
    },
    {
      kind: "choice",
      label: "e) Would he be able to feel that he was falling faster and faster?",
      options: () => [
        "Yes: his speed grows by 9.81 m/s every second, so the feeling grows too.",
        "No: the body feels forces (accelerations), not speed; in free fall the acceleration stays g and nothing pushes on him.",
        "Only in the last second, when he is fastest.",
      ],
      answer: () => 1,
    },
  ],
  hints: [
    () => tx`Free fall from rest: UALM with $a = -g$ on an axis pointing up (or $+g$ pointing down).`,
    () => tx`Position $y = -\frac{1}{2} g t^2$, velocity $v = -g t$ from the top. The fall ends at $y = -H$. What the body senses comes with forces, i.e. with acceleration.`,
    (p) => tx`Set up, unsolved: $-${f(p.H)} = -\frac{1}{2} g t^2$; $y(t)$ and $v(t)$ at $t$ = 1, 2, 3 s; $v^2 = 2 g * ${f(p.H)}$ m.`,
  ],
  steps: (p) => {
    const t = Math.sqrt((2 * p.H) / g);
    return [
      ans(tx`a) $\frac{1}{2} g t^2 = ${f(p.H)}$ m, so $t = \sqrt{\frac{2 * ${f(p.H)}}{9.81}}$ s = ${u(t, "s")}: he falls for three full seconds and a bit.`, 0, t),
      ans(tx`b) $y = -\frac{1}{2} g t^2$: at 1, 2, 3 s, $y$ = −${n(0.5 * g, 3)}, −${n(2 * g, 3)}, −${n(4.5 * g, 3)} m (growing like 1 : 4 : 9).`, 1, -0.5 * g, 0),
      ans(tx`c) $v = \sqrt{2 g H} = \sqrt{2 * 9.81 * ${f(p.H)}}$ m/s = ${u(Math.sqrt(2 * g * p.H), "m/s")} (check: $g t$ = ${u(g * t, "m/s")}).`, 2, g * t),
      ans(tx`d) $v = g t$: ${n(g, 3)}, ${n(2 * g, 3)}, ${n(3 * g, 3)} m/s.`, 3, g, 0),
      ans(tx`e) No. A body senses the forces that support or push it, which come with acceleration, not with speed. In free fall nothing supports him and the acceleration stays $g$: at 3 s he feels exactly as at 1 s.`, 4, 1),
    ];
  },
  ranges: { 0: [3, 4], 2: [30, 40] },
};

export const t09: Twin = {
  id: "p01-t09",
  sheet: 1,
  num: "9",
  title: "Time Law - Linear Trajectory",
  skill: "derivatives of a time law",
  lecture: L4,
  params: { x0: { min: 2, max: 8, step: 0.5 }, v: { min: 2, max: 9, step: 0.5 }, td: { min: 1.5, max: 4, step: 0.5 } },
  sheetValues: { x0: 3, v: 6, td: 2 },
  valid: (p) => p.x0 !== p.v,
  prompt: (p) => tx`Automated Guided Vehicles (AGV) are used in warehouses to bring objects (e.g. boxes/pallets) from one place to another. Suppose an AGV is programmed to perform a linear trajectory, described by the following law:

$$x(t) = ${f(p.x0, 1)}[[m]] - ${f(p.v, 1)}[[m/s]] t$$

The docking station of the AGV is at $x = 0$ m. Find, with respect to the location of the docking station:`,
  parts: [
    { kind: "number", label: "a) the AGV's velocity.", unit: "m/s", answer: (p) => -p.v },
    { kind: "number", label: "b) the AGV's acceleration.", unit: "m/s^2", bareUnit: "m/s^2", abs: 0.001, answer: () => 0 },
    { kind: "number", label: tx`c) its position at time $t = 0$ s.`, unit: "m", answer: (p) => p.x0 },
    { kind: "number", label: (p) => tx`d) its position at time $t = ${f(p.td, 1)}$ s.`, unit: "m", answer: (p) => p.x0 - p.v * p.td, slips: (p) => [[p.x0 + p.v * p.td, "The law has a minus sign: x = x₀ − v t."]] },
    { kind: "number", label: "e) the time needed for it to pass back through the docking station.", unit: "s", answer: (p) => p.x0 / p.v, slips: (p) => [[p.v / p.x0, "Upside down: solve x(t) = 0 for t."]] },
  ],
  hints: [
    () => tx`Velocity and acceleration are the first and second time derivatives of $x(t)$.`,
    () => tx`The law is linear in $t$: the slope is the velocity, and a constant velocity means no acceleration. The docking station is where $x = 0$.`,
    (p) => tx`Set up, unsolved: $v = \frac{dx}{dt}$, $a = \frac{dv}{dt}$, $x(0)$, $x(${f(p.td, 1)})$, and $${f(p.x0, 1)} - ${f(p.v, 1)} t = 0$.`,
  ],
  steps: (p) => [
    ans(tx`a) $v = \frac{dx}{dt}$ = −${u(p.v, "m/s")} (it moves towards negative x).`, 0, -p.v),
    ans(tx`b) $a = \frac{dv}{dt} = 0$: the velocity is constant.`, 1, 0),
    ans(tx`c) $x(0)$ = ${u(p.x0, "m")}.`, 2, p.x0),
    ans(tx`d) $x(${f(p.td, 1)}) = ${f(p.x0, 1)} - ${f(p.v, 1)} * ${f(p.td, 1)}$ m = ${u(p.x0 - p.v * p.td, "m")} (past the docking station).`, 3, p.x0 - p.v * p.td),
    ans(tx`e) $x = 0$: $t = \frac{${f(p.x0, 1)}}{${f(p.v, 1)}}$ s = ${u(p.x0 / p.v, "s")}.`, 4, p.x0 / p.v),
  ],
  ranges: { 4: [0.2, 4] },
};

export const set01a: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08, t09];
