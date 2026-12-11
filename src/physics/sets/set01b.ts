// Set 01 (kinematics), twins of problems 10–17.
import type { NumberField, P, Twin } from "../types.ts";
import { arrow, line, path, svgFig, sym, text } from "../svg.ts";
import { ans, ansExpr, deg, distinct, f, g, hyp, n, rad, st, tx, u } from "./kit.ts";

const L4 = "4 Kinematics – Position, Velocity and Acceleration";
const L5 = "5 Uniformly Accelerated Motion and Free Fall";
const L6 = "6 Projectile Motion";
const r4 = (x: number) => Number(x.toFixed(6));

export const t10: Twin = {
  id: "p01-t10",
  sheet: 1,
  num: "10",
  title: "Time Law - Linear Trajectory - non-constant acceleration",
  skill: "non-constant acceleration",
  lecture: L4,
  params: { A: { min: 4, max: 12, step: 0.2 }, B: { min: 5, max: 15, step: 0.2 }, C: { min: 1.2, max: 3.5, step: 0.1 }, T: { min: 2, max: 5, step: 0.5 } },
  sheetValues: { A: 7.8, B: 9.2, C: 2.1, T: 3.5 },
  valid: (p) => Math.abs(p.B - 3 * p.C * p.T * p.T) > 2,
  prompt: (p) => tx`An object is moving strictly in a line, described by the following law (given in SI units):

$$x(t) = ${f(p.A, 1)} [[m]] + ${f(p.B, 1)} t - ${f(p.C, 1)} t^3$$`,
  parts: [
    {
      kind: "number",
      label: (p) => tx`a) What is the speed of the object at $t = ${f(p.T, 1)}$ s?`,
      unit: "m/s",
      signless: true,
      answer: (p) => p.B - 3 * p.C * p.T * p.T,
      slips: (p) => [[p.B - p.C * p.T * p.T, "The derivative of t³ is 3t², not t²."]],
    },
    {
      kind: "choice",
      label: "b) Is the velocity constant, or will it continuously change?",
      options: (p) => [
        "Constant: the law only has a constant, a linear and a cubic term.",
        tx`It changes continuously: $a = \frac{dv}{dt} = -${n(6 * p.C, 3)} t$ is not zero for $t > 0$.`,
        "Constant once the object is moving, because the acceleration is constant.",
      ],
      answer: () => 1,
    },
  ],
  hints: [
    () => tx`Velocity is $\frac{dx}{dt}$, acceleration $\frac{dv}{dt}$; with a $t^3$ term the UALM formulas don't apply.`,
    () => tx`Differentiate term by term: a constant gives 0, $B t$ gives $B$, $C t^3$ gives $3 C t^2$. Speed is the size of the velocity.`,
    (p) => tx`Set up, unsolved: $v(t) = ${f(p.B, 1)} - 3 * ${f(p.C, 1)} t^2$ at $t = ${f(p.T, 1)}$ s; then $a(t) = \frac{dv}{dt}$.`,
  ],
  steps: (p) => {
    const v = p.B - 3 * p.C * p.T * p.T;
    return [
      st(tx`$v(t) = \frac{dx}{dt} = ${f(p.B, 1)} - ${n(3 * p.C, 3)} t^2$ (m/s).`),
      ans(tx`a) $v(${f(p.T, 1)}) = ${f(p.B, 1)} - ${n(3 * p.C, 3)} * ${f(p.T, 1)}^2$ m/s = ${u(v, "m/s")}; the speed is ${u(Math.abs(v), "m/s")}.`, 0, v),
      ans(tx`b) $a(t) = \frac{dv}{dt} = -${n(6 * p.C, 3)} t$, which grows with time: the velocity changes all the time, and ever faster.`, 1, 1),
    ];
  },
  ranges: { 0: [2, 300] },
};

const vecFields = (label: string, unit: string, xy: (p: P) => [number, number]): NumberField[] => [
  { label: `${label}x`, unit, answer: (p) => xy(p)[0] },
  { label: `${label}y`, unit, answer: (p) => xy(p)[1] },
  { label: `|${label}|`, unit, answer: (p) => hyp(...xy(p)) },
  {
    label: "θ",
    unit: "deg",
    angle: true,
    abs: 0.6,
    answer: (p) => deg(Math.atan2(xy(p)[1], xy(p)[0])),
    slips: (p) => [[deg(Math.atan2(xy(p)[1], xy(p)[0])) + 180, "That's the opposite direction: arctan alone can't tell; look at the signs of the components."]],
  },
];

const hareR = (p: P): [number, number] => [p.a + p.b * p.T - p.c * p.T * p.T, p.d - p.e * p.T + p.ff * p.T * p.T];
const hareV = (p: P): [number, number] => [p.b - 2 * p.c * p.T, -p.e + 2 * p.ff * p.T];
const hareA = (p: P): [number, number] => [-2 * p.c, 2 * p.ff];

export const t11: Twin = {
  id: "p01-t11",
  sheet: 1,
  num: "11",
  title: "Fleeing hare",
  skill: "2D position law to velocity and acceleration vectors",
  lecture: L4,
  params: {
    a: { min: 20, max: 36, step: 1 },
    b: { min: 5, max: 9, step: 0.1 },
    c: { min: 0.2, max: 0.4, step: 0.01 },
    d: { min: 20, max: 40, step: 1 },
    e: { min: 7, max: 11, step: 0.1 },
    ff: { min: 0.15, max: 0.3, step: 0.01 },
    T: { min: 10, max: 18, step: 1 },
  },
  sheetValues: { a: 28, b: 7.2, c: 0.31, d: 30, e: 9.1, ff: 0.22, T: 15 },
  valid: (p) => hyp(...hareR(p)) > 5 && Math.abs(hareR(p)[0]) > 2 && Math.abs(hareR(p)[1]) > 2 && hyp(...hareV(p)) > 0.8 && Math.abs(hareV(p)[0]) > 0.3 && Math.abs(hareV(p)[1]) > 0.3,
  prompt: (p) => tx`Some robotics students have painted a coordinate system onto a parking lot to help with an experiment with a self-driving robot. After the successful experiment, the partying disturbs a hare, now sprinting over a parking lot. Therefore, the students can determine the hare's position as a function of time (given in SI units):

$$x(t) = ${f(p.a)} + ${f(p.b, 1)} t - ${f(p.c, 2)} t^2$$

$$y(t) = ${f(p.d)} - ${f(p.e, 1)} t + ${f(p.ff, 2)} t^2$$`,
  parts: [
    { kind: "vector", label: (p) => tx`a) What is the position of the hare at $t = ${f(p.T)}$ s, $\vec{x}$ given as a vector, given with unit vectors, and given as magnitude and direction?`, axis: "θ from the +x axis, counter-clockwise", fields: vecFields("r", "m", hareR) },
    { kind: "vector", label: (p) => tx`b) What is the hare's velocity $\vec{v}$ at $t = ${f(p.T)}$ s as a vector, written with unit vectors? What is its magnitude and direction?`, axis: "θ from the +x axis, counter-clockwise", fields: vecFields("v", "m/s", hareV) },
    { kind: "vector", label: tx`c) At the same time, what is the hare's acceleration $\vec{a}$ as a vector, written with unit vectors, and its magnitude and direction?`, axis: "θ from the +x axis, counter-clockwise", fields: vecFields("a", "m/s^2", hareA) },
  ],
  hints: [
    () => tx`Treat $x$ and $y$ separately: $v_x = \frac{dx}{dt}$, $v_y = \frac{dy}{dt}$, and the same again for $a$.`,
    () => tx`Magnitude by Pythagoras. Direction: $\tan\theta = \frac{y}{x}$, but check the quadrant from the signs of the components (arctan only covers −90° to 90°).`,
    (p) => tx`Set up, unsolved: $v_x = ${f(p.b, 1)} - ${n(2 * p.c, 3)} t$, $v_y = -${f(p.e, 1)} + ${n(2 * p.ff, 3)} t$, $a_x = -${n(2 * p.c, 3)}$, $a_y = ${n(2 * p.ff, 3)}$; evaluate at $t = ${f(p.T)}$ s.`,
  ],
  steps: (p) => {
    const [x, y] = hareR(p);
    const [vx, vy] = hareV(p);
    const [ax, ay] = hareA(p);
    const th = (a: number, b: number) => deg(Math.atan2(b, a));
    return [
      ans(tx`a) $x(${f(p.T)})$ = ${u(x, "m", 4)}, $y(${f(p.T)})$ = ${u(y, "m", 4)}: $\vec{r} = (${n(x, 4)} \hat{i} + ${n(y, 4)} \hat{j})$ m, $|\vec{r}|$ = ${u(hyp(x, y), "m")}, $\theta$ = ${n(th(x, y), 3)}°.`, 0, x, 0),
      ans(tx`b) $\vec{v} = (${n(vx, 3)} \hat{i} + ${n(vy, 3)} \hat{j})$ m/s, $|\vec{v}|$ = ${u(hyp(vx, vy), "m/s")}, $\theta$ = ${n(th(vx, vy), 3)}°.`, 1, vx, 0),
      ans(tx`c) $\vec{a} = (${n(ax, 3)} \hat{i} + ${n(ay, 3)} \hat{j})$ m/s², constant; $|\vec{a}|$ = ${u(hyp(ax, ay), "m/s^2")}, $\theta$ = ${n(th(ax, ay), 3)}°.`, 2, ax, 0),
    ];
  },
};

export const t12: Twin = {
  id: "p01-t12",
  sheet: 1,
  num: "12",
  title: "Air resistance",
  skill: "a(v): separate and integrate",
  lecture: L4,
  usesG: true,
  params: { k: { pick: [0.64, 1.5, 2, 2.5, 4, 6.25] }, T: { min: 2, max: 8, step: 0.5 } },
  sheetValues: { k: 1, T: 5 },
  prompt: (p) =>
    tx`If the effects of atmospheric resistance are accounted for, a freely falling body has an acceleration defined by the equation $a = 9.81[1 - v^2 (${f(p.k, 2)} * 10^{-4})]$ m/s², where $v$ is in m/s and the positive direction is downward. If the body is released from rest at a very high altitude, determine (a) the velocity when $t = ${f(p.T, 1)}$ s and (b) the body's terminal or maximum attainable velocity (as $t -> \infty$).`,
  parts: [
    {
      kind: "number",
      label: (p) => tx`a) The velocity when $t = ${f(p.T, 1)}$ s.`,
      axis: "positive = downward",
      unit: "m/s",
      answer: (p) => {
        const vt = 1 / Math.sqrt(p.k * 1e-4);
        return vt * Math.tanh((g * p.T) / vt);
      },
      slips: (p) => {
        const vt = 1 / Math.sqrt(p.k * 1e-4);
        return distinct(vt * Math.tanh((g * p.T) / vt), [[g * p.T, "That's free fall without air resistance; here the acceleration shrinks as v grows."]]);
      },
    },
    { kind: "number", label: "b) The terminal (maximum attainable) velocity.", axis: "positive = downward", unit: "m/s", answer: (p) => 1 / Math.sqrt(p.k * 1e-4), slips: (p) => [[1 / (p.k * 1e-4), "Take the square root: a = 0 when v² = 1/k."]] },
  ],
  hints: [
    () => tx`The acceleration depends on $v$, not on $t$: go back to $a = \frac{dv}{dt}$, separate $v$ and $t$, and integrate.`,
    () => tx`Terminal velocity: the body stops speeding up when $a = 0$. With $v_m$ the terminal velocity, $a = g(1 - \frac{v^2}{v_m^2})$.`,
    (p) => tx`Set up, unsolved: $\int_0^v \frac{dv}{1 - ${f(p.k, 2)} * 10^{-4} v^2} = \int_0^{${f(p.T, 1)}} 9.81 dt$; use $\int \frac{dv}{1 - v^2/v_m^2} = v_m \mathrm{artanh}(v/v_m)$.`,
  ],
  steps: (p) => {
    const vt = 1 / Math.sqrt(p.k * 1e-4);
    const v = vt * Math.tanh((g * p.T) / vt);
    return [
      ans(tx`b) $a = 0$ when $1 - ${f(p.k, 2)} * 10^{-4} v^2 = 0$: $v_m = \frac{1}{\sqrt{${f(p.k, 2)} * 10^{-4}}}$ = ${u(vt, "m/s")}.`, 1, vt),
      st(tx`Separate: $\frac{dv}{1 - v^2/v_m^2} = g dt$. Integrate from rest: $v_m \mathrm{artanh}\frac{v}{v_m} = g t$, so $v(t) = v_m \tanh\frac{g t}{v_m}$.`),
      ans(tx`a) $v(${f(p.T, 1)}) = ${n(vt, 4)} * \tanh\frac{9.81 * ${f(p.T, 1)}}{${n(vt, 4)}}$ m/s = ${u(v, "m/s")} (free fall alone would give ${u(g * p.T, "m/s")}).`, 0, v),
    ];
  },
  ranges: { 0: [15, 125], 1: [40, 125] },
};

export const t13: Twin = {
  id: "p01-t13",
  sheet: 1,
  num: "13",
  title: "Relative Motion 1",
  skill: "relative motion in 1D: gap and overtaking",
  lecture: L5,
  params: { A: { min: 2, max: 6, step: 0.5 }, B: { min: 3, max: 8, step: 0.5 }, C: { min: 0, max: 1.5, step: 0.5 }, D: { min: 1, max: 3, step: 0.5 } },
  sheetValues: { A: 3, B: 5, C: 0.5, D: 2 },
  valid: (p) => p.A - p.C >= 1,
  prompt: (p) => tx`The motion laws of two points $P_1$ and $P_2$ moving along the direction $x$ are, respectively:

$$x_1(t) = ${f(p.A, 1)} + ${f(p.B, 1)} t$$

$$x_2(t) = ${f(p.C, 1)} + ${f(p.D, 1)} t^2$$

Determine the physical quantities describing the relative motion of $P_2$ with respect to $P_1$ and compute the relative motion law. Then, describe the motion. (SI units.)`,
  parts: [
    {
      kind: "expr",
      label: tx`a) The relative motion law $x_{2/1}(t)$.`,
      lhs: "x21(t) =",
      unit: "",
      symbols: { t: { unit: "", range: [0, 5] } },
      answer: (p) => `${r4(p.C - p.A)} - ${p.B}*t + ${p.D}*t^2`,
      slips: (p) => [[`${r4(p.A - p.C)} + ${p.B}*t - ${p.D}*t^2`, "That's P₁ seen from P₂: subtract the other way round, x₂ − x₁."]],
    },
    { kind: "expr", label: tx`b) The relative velocity $v_{2/1}(t)$.`, lhs: "v21(t) =", unit: "", symbols: { t: { unit: "", range: [0, 5] } }, answer: (p) => `${2 * p.D}*t - ${p.B}` },
    { kind: "number", label: tx`c) The relative acceleration $a_{2/1}$.`, unit: "m/s^2", answer: (p) => 2 * p.D },
    {
      kind: "number",
      label: tx`d) When does $P_2$ overtake $P_1$?`,
      unit: "s",
      answer: (p) => (p.B + Math.sqrt(p.B * p.B + 4 * p.D * (p.A - p.C))) / (2 * p.D),
      slips: (p) => [[p.B / (2 * p.D), "That's when the gap is largest (relative velocity zero), not when P₂ passes."]],
    },
    {
      kind: "choice",
      label: tx`e) Describe the motion of $P_2$ as seen from $P_1$.`,
      options: () => [
        "P₂ starts behind, first falls further behind, then catches up and overtakes P₁.",
        "P₂ starts ahead and stays ahead.",
        "P₂ starts behind and falls further behind for ever.",
        "The distance between them stays constant.",
      ],
      answer: () => 0,
    },
  ],
  hints: [
    () => tx`"Relative to $P_1$" means subtract: $x_{2/1} = x_2 - x_1$; the same for velocities and accelerations.`,
    () => tx`The gap is largest when the relative velocity is zero; $P_2$ passes $P_1$ when the relative position is zero again (with $t > 0$).`,
    (p) => tx`Set up, unsolved: $x_{2/1} = (${f(p.C, 1)} + ${f(p.D, 1)} t^2) - (${f(p.A, 1)} + ${f(p.B, 1)} t)$; $v_{2/1} = \frac{dx_{2/1}}{dt}$; $x_{2/1}(t) = 0$.`,
  ],
  steps: (p) => {
    const c0 = p.C - p.A;
    const disc = p.B * p.B + 4 * p.D * (p.A - p.C);
    const t = (p.B + Math.sqrt(disc)) / (2 * p.D);
    const tg = p.B / (2 * p.D);
    return [
      ansExpr(tx`a) $x_{2/1} = x_2 - x_1 = ${n(c0, 3)} - ${f(p.B, 1)} t + ${f(p.D, 1)} t^2$ (m). Seen from $P_1$, $P_2$ starts ${n(-c0, 3)} m behind.`, 0, `${r4(p.C)} + ${p.D}*t^2 - (${p.A} + ${p.B}*t)`),
      ansExpr(tx`b) $v_{2/1} = \frac{dx_{2/1}}{dt} = -${f(p.B, 1)} + ${n(2 * p.D, 3)} t$ (m/s): negative at first, so $P_2$ falls further behind.`, 1, `-${p.B} + ${2 * p.D}*t`),
      ans(tx`c) $a_{2/1}$ = ${u(2 * p.D, "m/s^2")}, constant: UALM relative to $P_1$.`, 2, 2 * p.D),
      st(tx`Largest gap at $v_{2/1} = 0$: $t$ = ${u(tg, "s")}, gap ${u(-(c0 - p.B * tg + p.D * tg * tg), "m")}.`),
      ans(tx`d) $x_{2/1} = 0$: $${f(p.D, 1)} t^2 - ${f(p.B, 1)} t - ${n(-c0, 3)} = 0$, so $t = \frac{${f(p.B, 1)} + \sqrt{${n(disc, 4)}}}{${n(2 * p.D, 3)}}$ s = ${u(t, "s")}.`, 3, t),
      ans(tx`e) $P_2$ starts behind, drops back until ${u(tg, "s")}, then catches up and overtakes at ${u(t, "s")}.`, 4, 0),
    ];
  },
  ranges: { 3: [0.5, 15] },
};

export const t14: Twin = {
  id: "p01-t14",
  sheet: 1,
  num: "14",
  title: "Relative motion 2",
  skill: "relative velocity (rain seen from a car)",
  lecture: L5,
  params: { th: { min: 20, max: 60, step: 5 }, v: { min: 40, max: 110, step: 5 } },
  sheetValues: { th: 30, v: 60 },
  valid: (p) => p.th !== 45,
  prompt: (p) =>
    tx`A passenger in an automobile observes that raindrops make an angle of ${f(p.th)}° with the horizontal as the auto travels forward with a speed of ${f(p.v)} km/h. Compute the terminal (constant) velocity $\vec{v}_r$ of the rain if it is assumed to fall vertically.`,
  parts: [
    {
      kind: "vector",
      label: tx`a) The rain's velocity $\vec{v}_r$ (components).`,
      axis: "x forward, y up",
      fields: [
        { label: "vx", unit: "km/h", answer: () => 0 },
        {
          label: "vy",
          unit: "km/h",
          answer: (p) => -p.v * Math.tan(rad(p.th)),
          slips: (p) => [
            [-p.v / Math.tan(rad(p.th)), "You used the angle with the vertical: θ is measured from the horizontal, so tan θ = v_r / v_car."],
            [-p.v * Math.sin(rad(p.th)), "Use tan θ: the car's and the rain's velocities are the two legs of a right triangle."],
            [-p.v * Math.cos(rad(p.th)), "Use tan θ: the car's and the rain's velocities are the two legs of a right triangle."],
          ],
        },
      ],
    },
  ],
  hints: [
    () => tx`Velocity seen from the car = rain's velocity − car's velocity: $\vec{v}_{r/c} = \vec{v}_r - \vec{v}_c$.`,
    () => tx`The rain falls straight down; seen from the car it also moves backwards at the car's speed. The slant you see is the direction of $\vec{v}_{r/c}$.`,
    (p) => tx`Set up, unsolved: $\vec{v}_c = (${f(p.v)}, 0)$ km/h, $\vec{v}_r = (0, -v_r)$, $\tan ${f(p.th)}° = \frac{v_r}{${f(p.v)} [[km/h]]}$.`,
  ],
  steps: (p) => {
    const vr = p.v * Math.tan(rad(p.th));
    return [
      st(tx`$x$ forward, $y$ up: $\vec{v}_c = (${f(p.v)}, 0)$ km/h, $\vec{v}_r = (0, -v_r)$. Seen from the car: $\vec{v}_{r/c} = (-${f(p.v)}, -v_r)$.`),
      ans(tx`The drops make ${f(p.th)}° with the horizontal: $\tan ${f(p.th)}° = \frac{v_r}{${f(p.v)}}$, so $v_r$ = ${u(vr, "km/h")} and $\vec{v}_r = -${n(vr, 3)} \hat{j}$ km/h.`, 0, -vr, 1),
    ];
  },
};

const windFig = (p: P) => {
  const W = 320;
  const H = 188;
  const s = 220 / (hyp(...windGround(p)) + 10);
  const ox = 30;
  const oy = 76;
  const wy = p.vw * Math.cos(rad(p.phi));
  const wx = p.vw * Math.sin(rad(p.phi));
  const px = Math.sqrt(p.vpw ** 2 - wy ** 2);
  const body =
    arrow(ox, oy, ox + px * s, oy + wy * s, "fig-accent") +
    arrow(ox + px * s, oy + wy * s, ox + (px + wx) * s, oy, "fig-green") +
    arrow(ox, oy, ox + (px + wx) * s, oy, "fig-orange") +
    text(ox + (px * s) / 2, oy + (wy * s) / 2 + 33, `${sym("v", "pw")} = ${f(p.vpw)} km/h`, "middle", "fig-label") +
    text(ox + (px + wx / 2) * s + 6, oy + (wy * s) / 2 + 6, sym("v", "w"), "start", "fig-label") +
    text(ox + ((px + wx) * s) / 2, oy - 10, `${sym("v", "pg")} (due east)`, "middle", "fig-label") +
    path(`M${ox + 27} ${oy} A27 27 0 0 1 ${ox + 27 * px / p.vpw} ${oy + 27 * wy / p.vpw}`, "fig-axis-line") +
    line(ox + 27, oy + 27 * wy / (2 * p.vpw), ox + 10, oy + 20, "fig-axis-line") +
    text(ox + 7, oy + 32, "θ", "middle", "fig-label") +
    arrow(W - 30, 60, W - 30, 22, "fig-axis") +
    text(W - 30, 16, "N", "middle", "fig-small");
  return svgFig(W, H, body, "Tip to tail: the plane's air velocity points south of east, the wind adds north and east, the sum points due east.");
};
const windGround = (p: P): [number, number] => {
  const wy = p.vw * Math.cos(rad(p.phi));
  return [Math.sqrt(p.vpw ** 2 - wy ** 2) + p.vw * Math.sin(rad(p.phi)), 0];
};

export const t15: Twin = {
  id: "p01-t15",
  sheet: 1,
  num: "15",
  title: "Plane accounting for wind - Relative motion",
  skill: "velocity addition with wind",
  lecture: L5,
  params: { vpw: { min: 180, max: 260, step: 5 }, vw: { min: 40, max: 80, step: 5 }, phi: { min: 10, max: 40, step: 5 } },
  sheetValues: { vpw: 215, vw: 65, phi: 20 },
  prompt: (p) =>
    tx`A plane is flying east under strong south-westerly wind. To compensate for this wind, the plane has to angle itself slightly to the south ("into the wind"). The plane is flying with a speed of $v_{pw}$ = ${f(p.vpw)} km/h, while the wind itself is blowing with a speed of $v_w$ = ${f(p.vw, 1)} km/h in the direction of ${f(p.phi)}° east of north. Draw a vector depiction of the situation. What is the speed of the plane relative to ground $v_{pg}$ and its angle θ with east (how far the nose points south of east)? What is the difference between speed and velocity? ($\vec{v}_{pg} = \vec{v}_{pw} + \vec{v}_w$)`,
  parts: [
    { kind: "self", label: "a) Draw a vector depiction of the situation on paper, then compare with the model.", reveal: (p) => windFig(p) },
    {
      kind: "number",
      label: tx`b) The speed of the plane relative to ground $v_{pg}$.`,
      unit: "km/h",
      answer: (p) => windGround(p)[0],
      slips: (p) =>
        distinct(windGround(p)[0], [
          [p.vpw + p.vw, "Add the velocities as vectors, component by component, not their sizes."],
          [Math.sqrt(p.vpw ** 2 - (p.vw * Math.sin(rad(p.phi))) ** 2) + p.vw * Math.cos(rad(p.phi)), "sin and cos swapped: the wind's north part is v_w cos φ when φ is measured from north."],
        ]),
    },
    {
      kind: "number",
      label: "c) The angle θ of the plane's nose south of east.",
      unit: "deg",
      answer: (p) => deg(Math.asin((p.vw * Math.cos(rad(p.phi))) / p.vpw)),
      slips: (p) => [[90 - deg(Math.asin((p.vw * Math.cos(rad(p.phi))) / p.vpw)), "That's measured from south; θ is measured from east."]],
    },
    {
      kind: "choice",
      label: "d) What is the difference between speed and velocity?",
      options: () => ["Speed is the size of the velocity; velocity also has a direction.", "They are the same thing in different units.", "Velocity is the average of the speed over the trip."],
      answer: () => 0,
    },
  ],
  hints: [
    () => tx`Velocities add as vectors: $\vec{v}_{pg} = \vec{v}_{pw} + \vec{v}_w$. Work in components ($x$ east, $y$ north).`,
    () => tx`"Flying east" means the ground velocity has no north part: the plane's own south part must cancel the wind's north part. Its east part then follows from its airspeed by Pythagoras.`,
    (p) => tx`Set up, unsolved: $\vec{v}_w = ${f(p.vw, 1)}(\sin ${f(p.phi)}°, \cos ${f(p.phi)}°)$; $v_{pw,y} = -v_{w,y}$; $v_{pw,x}^2 + v_{pw,y}^2 = ${f(p.vpw)}^2$; $v_{pg} = v_{pw,x} + v_{w,x}$.`,
  ],
  steps: (p) => {
    const wx = p.vw * Math.sin(rad(p.phi));
    const wy = p.vw * Math.cos(rad(p.phi));
    const px = Math.sqrt(p.vpw ** 2 - wy ** 2);
    return [
      st(tx`$x$ east, $y$ north: $\vec{v}_w = ${f(p.vw, 1)}(\sin ${f(p.phi)}°, \cos ${f(p.phi)}°) = (${n(wx, 4)}, ${n(wy, 4)})$ km/h.`),
      st(tx`Due east: $v_{pw,y} = -${n(wy, 4)}$ km/h; $v_{pw,x} = \sqrt{${f(p.vpw)}^2 - ${n(wy, 4)}^2}$ = ${u(px, "km/h", 4)}.`),
      ans(tx`b) $v_{pg} = ${n(px, 4)} + ${n(wx, 4)}$ km/h = ${u(px + wx, "km/h")}, due east.`, 1, px + wx),
      ans(tx`c) $\sin\theta = \frac{${n(wy, 4)}}{${f(p.vpw)}}$, so $\theta$ = ${n(deg(Math.asin(wy / p.vpw)), 3)}° south of east.`, 2, deg(Math.asin(wy / p.vpw))),
      ans(tx`d) Speed is a number (${u(px + wx, "km/h")}); velocity is speed with direction (${u(px + wx, "km/h")} towards east).`, 3, 0),
    ];
  },
  ranges: { 1: [150, 320], 2: [3, 30] },
};

export const t16: Twin = {
  id: "p01-t16",
  sheet: 1,
  num: "16",
  title: "Projectile motion 1",
  skill: "projectile over level ground",
  lecture: L6,
  usesG: true,
  params: { v0: { min: 30, max: 60, step: 0.1 }, al: { min: 0.5, max: 1, step: 0.002 }, t1: { min: 1, max: 3, step: 0.5 } },
  sheetValues: { v0: 51.2, al: 0.776, t1: 1.5 },
  valid: (p) => Math.abs(p.al - Math.PI / 4) > 0.03,
  prompt: (p) => tx`A ball is kicked with an initial velocity of ${f(p.v0, 1)} m/s at an angle of ${f(p.al, 3)} rad over a horizontal soccer field.`,
  parts: [
    {
      kind: "number",
      label: "a) Compute the maximal height that the ball will reach.",
      unit: "m",
      answer: (p) => (p.v0 * Math.sin(p.al)) ** 2 / (2 * g),
      slips: (p) => [
        [(p.v0 * Math.sin(rad(p.al))) ** 2 / (2 * g), "Your calculator was in DEG mode: the angle is in rad."],
        [(p.v0 * Math.cos(p.al)) ** 2 / (2 * g), "sin and cos swapped: the vertical part is v₀ sin α."],
      ],
    },
    {
      kind: "number",
      label: "b) Compute the time that the ball is in the air.",
      unit: "s",
      answer: (p) => (2 * p.v0 * Math.sin(p.al)) / g,
      slips: (p) => [
        [(2 * p.v0 * Math.sin(rad(p.al))) / g, "Your calculator was in DEG mode: the angle is in rad."],
        [(2 * p.v0 * Math.cos(p.al)) / g, "sin and cos swapped: the vertical part is v₀ sin α."],
      ],
    },
    {
      kind: "number",
      label: "c) What is the distance that the ball flew in horizontal direction?",
      unit: "m",
      answer: (p) => (p.v0 * p.v0 * Math.sin(2 * p.al)) / g,
      slips: (p) => [[(p.v0 * p.v0 * Math.sin(rad(2 * p.al))) / g, "Your calculator was in DEG mode: the angle is in rad."]],
    },
    {
      kind: "vector",
      label: (p) => tx`d) What is the velocity of the ball ${f(p.t1, 1)} s after the kick? And what is the angle ϕ of the velocity vector?`,
      axis: "ϕ above the horizontal",
      fields: [
        { label: "|v|", unit: "m/s", answer: (p) => hyp(p.v0 * Math.cos(p.al), p.v0 * Math.sin(p.al) - g * p.t1) },
        { label: "ϕ", unit: "rad", angle: true, answer: (p) => Math.atan2(p.v0 * Math.sin(p.al) - g * p.t1, p.v0 * Math.cos(p.al)) },
      ],
    },
  ],
  hints: [
    () => tx`Split the launch velocity: horizontal $v_0 \cos\alpha$ (never changes) and vertical $v_0 \sin\alpha$ (a vertical throw with $a = -g$). Calculator in RAD.`,
    () => tx`Top: vertical velocity zero. Landing: height zero again. Range = horizontal speed × flight time. Later velocity: combine both components again.`,
    (p) => tx`Set up, unsolved: $0 = (v_0 \sin\alpha)^2 - 2 g h$; $0 = v_0 \sin\alpha * t - \frac{1}{2} g t^2$; $x = v_0 \cos\alpha * t$; $v_y(${f(p.t1, 1)}) = v_0 \sin\alpha - g * ${f(p.t1, 1)}$.`,
  ],
  steps: (p) => {
    const vx = p.v0 * Math.cos(p.al);
    const vy = p.v0 * Math.sin(p.al);
    const tf = (2 * vy) / g;
    const vy1 = vy - g * p.t1;
    return [
      st(tx`$v_{0x} = ${f(p.v0, 1)} \cos ${f(p.al, 3)}$ = ${u(vx, "m/s", 4)}, $v_{0y} = ${f(p.v0, 1)} \sin ${f(p.al, 3)}$ = ${u(vy, "m/s", 4)}.`),
      ans(tx`a) $h = \frac{v_{0y}^2}{2g}$ = ${u((vy * vy) / (2 * g), "m")}.`, 0, (vy * vy) / (2 * g)),
      ans(tx`b) $t_F = \frac{2 v_{0y}}{g}$ = ${u(tf, "s")}.`, 1, tf),
      ans(tx`c) $R = v_{0x} t_F$ = ${n(vx, 4)} m/s × ${n(tf, 4)} s = ${u(vx * tf, "m")}.`, 2, vx * tf),
      ans(tx`d) $v_y = ${n(vy, 4)} - 9.81 * ${f(p.t1, 1)}$ = ${u(vy1, "m/s", 4)}; $v = \sqrt{${n(vx, 4)}^2 + ${n(vy1, 4)}^2}$ = ${u(hyp(vx, vy1), "m/s")}, $\phi = \arctan\frac{v_y}{v_x}$ = ${u(Math.atan2(vy1, vx), "rad")}.`, 3, hyp(vx, vy1), 0),
    ];
  },
  ranges: { 0: [5, 180], 1: [2, 12], 2: [60, 380] },
};

const projFig = (p: Record<string, number>) => {
  const angle = rad(p.a);
  const span = Math.min(244, 400 / Math.tan(angle));
  const ox = 42;
  const oy = 178;
  const vx = Math.cos(angle);
  const vy = Math.sin(angle);
  const body =
    arrow(ox, oy, 302, oy, "fig-axis") +
    arrow(ox, oy + 9, ox, 9, "fig-axis") +
    text(302, 197, "x (m)", "end", "fig-small") +
    text(ox + 5, 14, "y (m)", "start", "fig-small") +
    text(ox - 6, oy + 15, "0", "end", "fig-small") +
    path(`M${ox} ${oy} Q${ox + span / 2} ${oy - span * Math.tan(angle) / 2} ${ox + span} ${oy}`, "fig-curve", true) +
    arrow(ox, oy, ox + 58 * vx, oy - 58 * vy, "fig-green") +
    text(ox + 58 * vx, oy - 58 * vy - 8, sym("v", "0"), "middle", "fig-label") +
    path(`M${ox + 28} ${oy} A28 28 0 0 0 ${ox + 28 * vx} ${oy - 28 * vy}`, "fig-axis-line") +
    text(ox + 32, oy + 17, `α = ${f(p.a)}°`, "start", "fig-small");
  return svgFig(320, 204, body, `A projectile launched at ${f(p.v0, 1)} m/s and ${f(p.a)}° from the origin`);
};

export const t17: Twin = {
  id: "p01-t17",
  sheet: 1,
  num: "17",
  title: "Projectile motion 2",
  skill: "projectile, general formulas",
  lecture: L6,
  usesG: true,
  params: { v0: { min: 10, max: 30, step: 0.5 }, a: { min: 20, max: 70, step: 5 } },
  valid: (p) => p.a !== 45,
  prompt: () =>
    tx`Compute the trajectory equation for the projectile motion and the expression for the motion direction. Calculate the throwing distance on the horizontal axis and find the best throwing angle α to reach the maximum distance.`,
  figure: projFig,
  parts: [
    {
      kind: "expr",
      label: tx`a) The trajectory equation $y(x)$.`,
      lhs: "y(x) =",
      unit: "m",
      symbols: { x: { unit: "m", range: [0, 20] }, v0: { unit: "m/s", range: [5, 30] }, alpha: { unit: "rad", range: [0.2, 1.3] }, g: { unit: "m/s^2", range: [9, 10.5] } },
      answer: () => "x*tan(alpha) - g*x^2/(2*v0^2*cos(alpha)^2)",
      slips: () => [["x*tan(alpha) - g*x^2/(v0^2*cos(alpha)^2)", "Missing the ½ from ½gt²."]],
    },
    {
      kind: "expr",
      label: tx`b) The motion direction $\theta(t)$ (angle of the velocity above the horizontal).`,
      lhs: "θ(t) =",
      unit: "rad",
      symbols: { t: { unit: "s", range: [0, 1] }, v0: { unit: "m/s", range: [5, 30] }, alpha: { unit: "rad", range: [0.2, 1.3] }, g: { unit: "m/s^2", range: [9, 10.5] } },
      answer: () => "atan((v0*sin(alpha) - g*t)/(v0*cos(alpha)))",
    },
    {
      kind: "expr",
      label: tx`c) The throwing distance $x_F$ on the horizontal axis.`,
      lhs: "x_F =",
      unit: "m",
      symbols: { v0: { unit: "m/s", range: [5, 30] }, alpha: { unit: "rad", range: [0.2, 1.3] }, g: { unit: "m/s^2", range: [9, 10.5] } },
      answer: () => "v0^2*sin(2*alpha)/g",
    },
    { kind: "number", label: "d) The best throwing angle α for the maximum distance.", unit: "deg", answer: () => 45 },
    { kind: "number", label: (p) => tx`e) The throwing distance for $v_0$ = ${f(p.v0, 1)} m/s and α = ${f(p.a)}°.`, unit: "m", answer: (p) => (p.v0 * p.v0 * Math.sin(rad(2 * p.a))) / g },
  ],
  hints: [
    () => tx`Horizontal: constant velocity $v_0 \cos\alpha$. Vertical: a throw with $v_0 \sin\alpha$ and $a = -g$.`,
    () => tx`Path: solve $x(t)$ for $t$ and put it into $y(t)$. Direction: $\tan\theta = \frac{v_y}{v_x}$. Range: the time when $y = 0$ again, times the horizontal speed. Best angle: where $\sin 2\alpha$ is largest.`,
    () => tx`Set up, unsolved: $x = v_0 \cos\alpha * t$, $y = v_0 \sin\alpha * t - \frac{1}{2} g t^2$, $v_y = v_0 \sin\alpha - g t$, $y(t_F) = 0$.`,
  ],
  steps: (p) => [
    st(tx`$\vec{r}(t) = v_0 \cos\alpha * t \hat{i} + (v_0 \sin\alpha * t - \frac{1}{2} g t^2) \hat{j}$.`),
    ansExpr(tx`a) $t = \frac{x}{v_0 \cos\alpha}$ in $y$: $y = x \tan\alpha - \frac{g x^2}{2 v_0^2 \cos^2\alpha}$, a downward parabola.`, 0, "v0*sin(alpha)*(x/(v0*cos(alpha))) - (1/2)*g*(x/(v0*cos(alpha)))^2"),
    ansExpr(tx`b) $\tan\theta = \frac{v_y}{v_x}$: $\theta(t) = \arctan\frac{v_0 \sin\alpha - g t}{v_0 \cos\alpha}$.`, 1, "atan((v0*sin(alpha) - g*t)/(v0*cos(alpha)))"),
    ansExpr(tx`c) $y = 0$ at $t_F = \frac{2 v_0 \sin\alpha}{g}$, so $x_F = v_0 \cos\alpha * t_F = \frac{v_0^2 \sin 2\alpha}{g}$.`, 2, "v0*cos(alpha)*2*v0*sin(alpha)/g"),
    ans(tx`d) $\sin 2\alpha$ is largest (= 1) at $2\alpha = 90°$: $\alpha = 45°$.`, 3, 45),
    ans(tx`e) $x_F = \frac{${f(p.v0, 1)}^2 \sin ${f(2 * p.a)}°}{9.81}$ m = ${u((p.v0 * p.v0 * Math.sin(rad(2 * p.a))) / g, "m")}.`, 4, (p.v0 * p.v0 * Math.sin(rad(2 * p.a))) / g),
  ],
  ranges: { 4: [5, 95] },
};

export const set01b: Twin[] = [t10, t11, t12, t13, t14, t15, t16, t17];
