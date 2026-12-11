// Set 01 (kinematics), twins of problems 18–25 and the two extra problems.
import type { P, Twin } from "../types.ts";
import { arrow, dot, line, path, poly, svgFig, sym, text } from "../svg.ts";
import { TRIPLES, ans, deg, f, g, hyp, n, rad, st, tx, u } from "./kit.ts";

const L4 = "4 Kinematics – Position, Velocity and Acceleration";
const L6 = "6 Projectile Motion";
const L7 = "7 Rotational Kinematics and Circular Motion";

const tri = (p: P) => TRIPLES[p.tri];

// ---------------------------------------------------------------- 18

const sprayFig = (p: P) => {
  const [a, b, c] = tri(p);
  const th = Math.atan2(a, b);
  const W = 320;
  const H = 200;
  // The horizontal coordinate advances uniformly, so the Bézier control
  // point lies halfway across and on the launch tangent.
  const dx = Math.min(115, 145 / (Math.tan(th) + 1 / Math.tan(th)));
  const dy = dx * Math.tan(th);
  const nx = 206;
  const ny = 144 - dy;
  const lx = nx - dx;
  const ly = ny + dy;
  const cx = nx - dx / 2;
  const cy = ny - dx / (2 * Math.tan(th));
  const vdx = -Math.sin(th);
  const vdy = -Math.cos(th);
  const body =
    line(lx - 26 * Math.cos(th), ly + 26 * Math.sin(th), nx + 20 * Math.cos(th), ny - 20 * Math.sin(th), "fig-ground") +
    path(`M${nx} ${ny} Q ${cx} ${cy} ${lx} ${ly}`, "fig-curve", true) +
    arrow(nx, ny, nx + vdx * 40, ny + vdy * 40, "fig-green") +
    text(nx + vdx * 40 - 4, ny + vdy * 40 - 6, `${sym("v", "B")} = ${f(p.v)} m/s`, "end", "fig-label") +
    dot(nx, ny, 3.5) +
    dot(lx, ly, 3) +
    text((nx + lx) / 2 + 10 * Math.sin(th) + 4, (ny + ly) / 2 + 12 * Math.cos(th) + 6, sym("R"), "start", "fig-label") +
    // the slope triangle legend
    poly(
      [
        [W - 110, 186],
        [W - 20, 186],
        [W - 20, 186 - (90 * a) / b],
      ],
      "fig-tri",
    ) +
    text(W - 65, 198, String(b), "middle", "fig-small") +
    text(W - 14, 186 - (45 * a) / b + 4, String(a), "start", "fig-small") +
    text(W - 70, 186 - (45 * a) / b - 6, String(c), "end", "fig-small");
  return svgFig(W, H + 6, body, `Water sprayed at ${f(p.v)} m/s perpendicular to a slope with rise ${a} over run ${b}; R is measured along the slope.`);
};

export const t18: Twin = {
  id: "p01-t18",
  sheet: 1,
  num: "18",
  title: "Projectile motion 3",
  skill: "projectile onto a slope",
  lecture: L6,
  usesG: true,
  params: { v: { min: 12, max: 30, step: 1 }, tri: { pick: [0, 1, 2, 3] } },
  sheetValues: { v: 20 },
  prompt: (p) => tx`Water is sprayed at an angle of 90° from the slope at ${f(p.v)} m/s. Determine the range $R$. The slope rises ${tri(p)[0]} for every ${tri(p)[1]} across (see figure).`,
  figure: sprayFig,
  parts: [
    {
      kind: "number",
      label: tx`a) The range $R$, measured along the slope.`,
      unit: "m",
      answer: (p) => {
        const [a, b, c] = tri(p);
        return (2 * p.v * p.v * (a / c)) / (g * (b / c) ** 2);
      },
      slips: (p) => {
        const [a, b, c] = tri(p);
        const s = a / c;
        const co = b / c;
        return [
          [(2 * p.v * p.v * s * co) / g, "That's where the water is back at the nozzle's height; it keeps going down the slope."],
          [(2 * p.v * p.v * s) / (g * co), "That's the horizontal distance; R is measured along the slope."],
          [(2 * p.v * p.v * co) / (g * s * s), "Check which side of the triangle is the rise: tan θ = rise / run."],
        ];
      },
    },
  ],
  hints: [
    () => tx`A projectile, but the ground is the slope line, not $y = 0$. Put the origin at the nozzle.`,
    (p) => tx`Slope angle: $\tan\theta = \frac{${tri(p)[0]}}{${tri(p)[1]}}$. The water leaves perpendicular to the slope, pointing up and back: $\vec{v}_0 = v(-\sin\theta, \cos\theta)$. It lands where its height equals the slope's height at that $x$.`,
    () => tx`Set up, unsolved: $x = -v \sin\theta * t$, $y = v \cos\theta * t - \frac{1}{2} g t^2$, landing condition $y = x \tan\theta$; then $R = \frac{|x|}{\cos\theta}$.`,
  ],
  steps: (p) => {
    const [a, b, c] = tri(p);
    const s = a / c;
    const co = b / c;
    const v0 = [-p.v * s, p.v * co];
    const t = (2 * (v0[1] - Math.tan(Math.atan2(a, b)) * v0[0])) / g;
    const x = v0[0] * t;
    const y = v0[1] * t - 0.5 * g * t * t;
    return [
      st(tx`$\sin\theta = \frac{${a}}{${c}}$, $\cos\theta = \frac{${b}}{${c}}$. Launch: $\vec{v}_0 = ${f(p.v)}(-${n(s, 4)}, ${n(co, 4)}) = (${n(v0[0], 4)}, ${n(v0[1], 4)})$ m/s.`),
      st(tx`Landing on the slope: $${n(v0[1], 4)} t - 4.905 t^2 = \frac{${a}}{${b}}(${n(v0[0], 4)} t)$, so $t$ = ${u(t, "s", 4)} (the root $t = 0$ is the start).`),
      ans(tx`Landing point $(${n(x, 4)}, ${n(y, 4)})$ m; along the slope $R = \sqrt{x^2 + y^2}$ = ${u(hyp(x, y), "m")}.`, 0, hyp(x, y)),
    ];
  },
  ranges: { 0: [5, 260] },
};

// ---------------------------------------------------------------- 19

const skiB = (p: P): [number, number] => {
  const [a, b, c] = tri(p);
  return [(p.L * b) / c, -p.h - (p.L * a) / c];
};
const skiVA = (p: P) => {
  const [xB, yB] = skiB(p);
  const th = rad(p.th);
  return Math.sqrt((g * xB * xB) / (2 * Math.cos(th) ** 2 * (xB * Math.tan(th) - yB)));
};

const skiFig = (p: P) => {
  const [a, b] = tri(p);
  const W = 320;
  const ax = 58;
  const ay = 66;
  const [dx, dy] = skiB(p);
  const s = 200 / dx;
  const topY = ay + p.h * s;
  const bx = ax + dx * s;
  const by = ay - dy * s;
  // Uniform horizontal speed puts the quadratic control point at half range.
  const cy = ay - dx * s * Math.tan(rad(p.th)) / 2;
  const H = Math.ceil(by + 28);
  const body =
    path(`M12 ${ay + 46 * Math.tan(rad(p.th))} L${ax} ${ay} L${ax} ${topY}`, "fig-ground") +
    line(ax, topY, Math.min(W - 4, bx + 20), by + (20 * a) / b, "fig-ground") +
    path(`M${ax} ${ay} Q ${(ax + bx) / 2} ${cy} ${bx} ${by}`, "fig-curve", true) +
    arrow(ax, ay, ax + 46 * Math.cos(rad(p.th)), ay - 46 * Math.sin(rad(p.th)), "fig-green") +
    text(ax + 50 * Math.cos(rad(p.th)) + 2, ay - 48 * Math.sin(rad(p.th)) - 12, sym("v", "A"), "start", "fig-label") +
    text(ax + 110, 21, `${sym("θ", "A")} = ${f(p.th)}°`, "middle", "fig-label") +
    line(ax, ay, ax + 55, ay, "fig-axis-line", true) +
    path(`M${ax + 35} ${ay} A35 35 0 0 0 ${ax + 35 * Math.cos(rad(p.th))} ${ay - 35 * Math.sin(rad(p.th))}`, "fig-axis-line") +
    text(ax - 8, ay - 6, "A", "end", "fig-label") +
    line(ax - 10, topY, ax, topY, "fig-axis-line", true) +
    text(ax - 10, topY + 16, `${f(p.h, 1)} m`, "end", "fig-small") +
    text((ax + bx) / 2, (topY + by) / 2 + 23, `${f(p.L)} m`, "middle", "fig-small") +
    dot(bx, by, 3.5) +
    text(bx + 10, by - 4, "B", "start", "fig-label") +
    poly(
      [
        [W - 96, 40],
        [W - 20, 40],
        [W - 20, 40 + (76 * a) / b],
      ],
      "fig-tri",
    ) +
    text(W - 58, 34, String(b), "middle", "fig-small") +
    text(W - 14, 40 + (38 * a) / b + 4, String(a), "start", "fig-small");
  return svgFig(W, H, body, `Ski jump: take-off at A at ${f(p.th)} degrees, landing at B on a slope that starts ${f(p.h, 1)} m below A and is ${f(p.L)} m long.`);
};

export const t19: Twin = {
  id: "p01-t19",
  sheet: 1,
  num: "19",
  title: "Ski Slope - Projectile motion 4",
  skill: "projectile to a given point",
  lecture: L6,
  usesG: true,
  params: { th: { min: 15, max: 35, step: 1 }, h: { min: 2, max: 8, step: 0.5 }, L: { min: 60, max: 140, step: 5 }, tri: { pick: [0, 1, 2] } },
  sheetValues: { th: 25, h: 4, L: 100 },
  prompt: (p) =>
    tx`It is observed that the skier leaves the ramp A at an angle $\theta_A$ = ${f(p.th)}° with the horizontal. If he strikes the ground at B, determine his initial speed $v_A$ and the speed at which he strikes the ground. The slope starts ${f(p.h, 1)} m below A, and B is ${f(p.L)} m down the slope, which drops ${tri(p)[0]} for every ${tri(p)[1]} across (see figure).`,
  figure: skiFig,
  parts: [
    {
      kind: "number",
      label: tx`a) His initial speed $v_A$.`,
      unit: "m/s",
      answer: skiVA,
      slips: (p) => [[Math.sqrt((g * skiB(p)[0] ** 2) / (2 * Math.sin(rad(p.th)) ** 2 * (skiB(p)[0] / Math.tan(rad(p.th)) - skiB(p)[1]))), "sin and cos swapped: the horizontal part is v_A cos θ_A."]],
    },
    {
      kind: "number",
      label: tx`b) The speed $v_B$ at which he strikes the ground.`,
      unit: "m/s",
      answer: (p) => Math.sqrt(skiVA(p) ** 2 - 2 * g * skiB(p)[1]),
      slips: (p) => [[Math.sqrt(2 * g * -skiB(p)[1]), "That's a drop from rest; he already has v_A at the take-off."]],
    },
  ],
  hints: [
    () => tx`A projectile that must hit a given point: two equations ($x$ and $y$ at B) for two unknowns ($v_A$ and the flight time).`,
    (p) => tx`Origin at A. B is ${f(p.L)} m along the slope: $x_B = ${f(p.L)} * \frac{${tri(p)[1]}}{${tri(p)[2]}}$, $y_B = -${f(p.h, 1)} - ${f(p.L)} * \frac{${tri(p)[0]}}{${tri(p)[2]}}$ (m). For $v_B$ only the drop in height matters.`,
    (p) => tx`Set up, unsolved: $x_B = v_A \cos ${f(p.th)}° * t$; $y_B = v_A \sin ${f(p.th)}° * t - \frac{1}{2} g t^2$; $v_B^2 = v_A^2 + 2 g |y_B|$.`,
  ],
  steps: (p) => {
    const [xB, yB] = skiB(p);
    const th = rad(p.th);
    const vAt = xB / Math.cos(th);
    const t = Math.sqrt((2 * (vAt * Math.sin(th) - yB)) / g);
    const vA = vAt / t;
    const vB = Math.sqrt(vA * vA - 2 * g * yB);
    return [
      st(tx`Origin at A: $B = (${n(xB, 4)}, ${n(yB, 4)})$ m.`),
      st(tx`From $x$: $v_A t = \frac{x_B}{\cos ${f(p.th)}°}$ = ${u(vAt, "m", 4)}. Into $y$: $${n(yB, 4)} = ${n(vAt, 4)} * \sin ${f(p.th)}° - 4.905 t^2$, so $t$ = ${u(t, "s", 4)}.`),
      ans(tx`a) $v_A = \frac{${n(vAt, 4)}}{${n(t, 4)}}$ m/s = ${u(vA, "m/s")}.`, 0, vA),
      ans(tx`b) $v_B = \sqrt{v_A^2 + 2 g * ${n(-yB, 4)}}$ = ${u(vB, "m/s")}.`, 1, vB),
    ];
  },
  ranges: { 0: [8, 40], 1: [20, 70] },
};

// ---------------------------------------------------------------- 20

const pilotG = (p: P) => (p.v / 3.6) ** 2 / (p.r * 1000) / g;
const fare = (x: number) => (x < 2 ? "the pilot is fine" : x < 4 ? "the pilot feels heavy" : x < 8 ? "the pilot loses colours" : "the pilot blacks out near instantaneously");
const pilotValues = (p: P) => {
  const c = pilotG(p);
  return [c, c / 10, c * 0.55, c * 0.055].sort((x, y) => x - y);
};

export const t20: Twin = {
  id: "p01-t20",
  sheet: 1,
  num: "20",
  title: "Acceleration in planes",
  skill: "centripetal acceleration in g",
  lecture: L7,
  usesG: true,
  params: { v: { min: 1200, max: 2600, step: 100 }, r: { min: 3, max: 12, step: 0.2 } },
  sheetValues: { v: 2500, r: 5.8 },
  valid: (p) => pilotG(p) > 1.2 && pilotG(p) < 14,
  prompt: (p) =>
    tx`When flying very fast, pilots must not take curves too quickly. With the head pointing toward the middle of the curve, the heightened centripetal acceleration causes the blood pressure in the brain to fall, which can impede brain functions. E.g., at a centripetal acceleration of 2g or 3g the pilot feels heavy. At 4g, they lose the ability to see colours and develop tunnel vision. If this acceleration is continued or even increased, they will first lose sight completely and then finally black out. At 8g, the pilot loses consciousness (and control of the plane) almost instantly. A pilot is flying a plane at $v$ = ${f(p.v)} km/h and is attempting to fly a curve with a radius of $r$ = ${f(p.r, 1)} km. How will they fare?`,
  parts: [
    {
      kind: "choice",
      label: "a) How will they fare?",
      options: (p) => pilotValues(p).map((x, i) => `${"abcd"[i]}) ${n(x, 2)}g, ${fare(x)}`),
      optionValues: (p) => pilotValues(p),
      answer: (p) => pilotValues(p).indexOf(pilotG(p)),
    },
  ],
  hints: [
    () => tx`On a circle the acceleration towards the centre is $a_r = \frac{v^2}{r}$.`,
    () => tx`Convert to SI first: km/h ÷ 3.6, km × 1000. Then compare with $g$ = 9.81 m/s².`,
    (p) => tx`Set up, unsolved: $a_r = \frac{(${f(p.v)}/3.6)^2}{${f(p.r * 1000)}}$ m/s², then $\frac{a_r}{g}$.`,
  ],
  steps: (p) => {
    const v = p.v / 3.6;
    const a = (v * v) / (p.r * 1000);
    const c = a / g;
    return [
      st(tx`$v = \frac{${f(p.v)}}{3.6}$ m/s = ${u(v, "m/s", 4)}, $r$ = ${f(p.r * 1000)} m.`),
      st(tx`$a_r = \frac{v^2}{r}$ = ${u(a, "m/s^2")} = ${n(c, 2)} $g$.`),
      ans(tx`So: ${n(c, 2)}g, ${fare(c)}.`, 0, pilotValues(p).indexOf(pilotG(p))),
    ];
  },
};

// ---------------------------------------------------------------- 21

const GM = 3.986e14;

export const t21: Twin = {
  id: "p01-t21",
  sheet: 1,
  num: "21",
  title: "Moon around Earth",
  skill: "centripetal acceleration of an orbit",
  lecture: L7,
  params: { R: { min: 8000, max: 42000, step: 500 } },
  derived: (p) => ({ T: Number(((2 * Math.PI * Math.sqrt((p.R * 1000) ** 3 / GM)) / 3600).toFixed(2)) }),
  prompt: (p) =>
    tx`Assume that a satellite has a perfectly circular orbit around the Earth. Knowing that the orbit radius is ${f(p.R)} km and the period $T$ is ${f(p.T, 2)} h, determine the acceleration of the satellite towards the Earth. Note: the radius of the orbit considers also the radius of the Earth itself.`,
  parts: [
    {
      kind: "number",
      label: "a) The acceleration of the satellite towards the Earth.",
      unit: "m/s^2",
      answer: (p) => (4 * Math.PI ** 2 * p.R * 1000) / (p.T * 3600) ** 2,
      slips: (p) => [
        [(p.R * 1000) / (p.T * 3600) ** 2, "Forgot (2π)²: a = ω² R with ω = 2π/T."],
        [(4 * Math.PI ** 2 * p.R) / (p.T * 3600) ** 2, "Convert the radius from km to m."],
        [(2 * Math.PI * p.R * 1000) / (p.T * 3600) ** 2, "a = v²/R with v = 2πR/T gives 4π²R/T², not 2πR/T²."],
      ],
    },
  ],
  hints: [
    () => tx`Uniform circular motion: the acceleration points to the centre, $a_r = \frac{v^2}{R} = \omega^2 R$.`,
    () => tx`One orbit takes $T$: $v = \frac{2\pi R}{T}$, or $\omega = \frac{2\pi}{T}$. Work in SI (m, s).`,
    (p) => tx`Set up, unsolved: $a_r = \frac{4 \pi^2 R}{T^2}$ with $R = ${f(p.R)} * 10^3$ m and $T = ${f(p.T, 2)} * 3600$ s.`,
  ],
  steps: (p) => {
    const R = p.R * 1000;
    const T = p.T * 3600;
    const v = (2 * Math.PI * R) / T;
    return [
      st(tx`$R$ = ${n(R, 4)} m, $T$ = ${f(p.T, 2)} × 3600 s = ${n(T, 4)} s.`),
      st(tx`$v = \frac{2\pi R}{T}$ = ${u(v, "m/s", 4)}.`),
      ans(tx`$a_r = \frac{v^2}{R}$ = ${u((v * v) / R, "m/s^2")}, pointing towards the Earth.`, 0, (v * v) / R),
    ];
  },
  ranges: { 0: [0.2, 7] },
};

// ---------------------------------------------------------------- 22

const semiFig = (p: P) => {
  const body =
    path("M40 150 A 120 120 0 0 1 280 150", "fig-curve") +
    line(40, 150, 280, 150, "fig-ink") +
    dot(40, 150, 3.5) +
    dot(280, 150, 3.5) +
    dot(160, 30, 3.5) +
    text(30, 166, "A", "end", "fig-label") +
    text(290, 166, "B", "start", "fig-label") +
    text(160, 20, "C", "middle", "fig-label") +
    arrow(40, 150, 40, 100, "fig-accent") +
    text(46, 104, sym("v", "A"), "start", "fig-label") +
    line(160, 150, 245, 65, "fig-grid", true) +
    text(212, 116, `R = ${f(p.R, 2)} m`, "start", "fig-small") +
    dot(160, 150, 2, "fig-fill-ink");
  return svgFig(320, 176, body, "Semicircle from A through C to B, then back along the diameter from B to A");
};

export const t22: Twin = {
  id: "p01-t22",
  sheet: 1,
  num: "22",
  title: "Kinematics 2",
  skill: "tangential acceleration on a path",
  lecture: L7,
  params: { R: { min: 0.3, max: 1.2, step: 0.05 }, vA: { min: 0.4, max: 1.5, step: 0.05 } },
  sheetValues: { R: 0.6, vA: 0.8 },
  prompt: (p) =>
    tx`A mass point moves in the semi-circular trajectory shown in the figure, where the radius of the semicircle is $R$ = ${f(p.R, 2)} m. Starting from position A and velocity $v_A$ = ${f(p.vA, 2)} m/s, it goes through C and reaches B with null velocity (i.e., tangential velocity decreases linearly). Then it goes back from B to A along the diameter with uniformly accelerated linear motion.
You measure that the time $t_{ACB}$ to move along the semicircle is equal to the time $t_{BA}$ to go from B to A. Determine:`,
  figure: semiFig,
  parts: [
    { kind: "number", label: "1. The tangential acceleration along the semicircle ACB.", unit: "m/s^2", answer: (p) => -(p.vA * p.vA) / (2 * Math.PI * p.R) },
    { kind: "number", label: tx`2. The time $t_{ACB}$.`, unit: "s", answer: (p) => (2 * Math.PI * p.R) / p.vA, slips: (p) => [[(Math.PI * p.R) / p.vA, "The speed drops from vA to 0, so the average speed on the arc is vA/2."]] },
    { kind: "number", label: "3. The acceleration along the diameter BA.", unit: "m/s^2", answer: (p) => (p.vA * p.vA) / (Math.PI ** 2 * p.R) },
  ],
  hints: [
    () => tx`Along the arc the speed drops at a constant rate: UALM along the path, with $s$ the arc length. On the way back: UALM from rest on a straight line.`,
    () => tx`Arc length of a semicircle: $\pi R$. With the speed dropping evenly to 0, the average speed is $\frac{v_A}{2}$. The diameter is $2R$ long and takes the same time.`,
    (p) => tx`Set up, unsolved: $\pi R = \frac{v_A}{2} t_{ACB}$; $0 = v_A + a_t t_{ACB}$; $2R = \frac{1}{2} a t_{ACB}^2$ with $R$ = ${f(p.R, 2)} m, $v_A$ = ${f(p.vA, 2)} m/s.`,
  ],
  steps: (p) => {
    const arc = Math.PI * p.R;
    const t = arc / (p.vA / 2);
    const at = -p.vA / t;
    const a = (2 * 2 * p.R) / (t * t);
    return [
      st(tx`Arc length $\pi R$ = ${u(arc, "m", 4)}; average speed on the arc $\frac{v_A}{2}$ = ${u(p.vA / 2, "m/s", 3)}.`),
      ans(tx`2. $t_{ACB} = \frac{${n(arc, 4)}}{${n(p.vA / 2, 3)}}$ s = ${u(t, "s")}.`, 1, t),
      ans(tx`1. $a_t = \frac{0 - v_A}{t_{ACB}} = \frac{-${f(p.vA, 2)}}{${n(t, 4)}}$ m/s² = ${u(at, "m/s^2")}.`, 0, at),
      ans(tx`3. From rest over $2R$ = ${u(2 * p.R, "m", 3)} in the same time: $a = \frac{2 * 2R}{t^2}$ = ${u(a, "m/s^2")}.`, 2, a),
    ];
  },
  ranges: { 1: [1, 20] },
};

// ---------------------------------------------------------------- 23

const B_ANGLES: [number, number, string][] = [
  [1, 2, "π/2"],
  [1, 1, "π"],
  [5, 4, "5π/4"],
  [4, 3, "4π/3"],
  [5, 3, "5π/3"],
  [7, 4, "7π/4"],
];
const thB = (p: P) => (B_ANGLES[p.b][0] / B_ANGLES[p.b][1]) * Math.PI;

export const t23: Twin = {
  id: "p01-t23",
  sheet: 1,
  num: "23",
  title: "Circular Kinematics",
  skill: "circular kinematics",
  lecture: L7,
  params: { R: { min: 0.3, max: 1.2, step: 0.1 }, al: { min: 1, max: 4, step: 0.5 }, b: { pick: [0, 1, 2, 3, 4, 5] } },
  sheetValues: { R: 0.5, al: 2 },
  prompt: (p) =>
    tx`A point is moving along a circular trajectory of radius $R$ = ${f(p.R, 1)} m. It starts from position A ($\theta = 0$) with null initial angular velocity. It moves until it reaches position B ($\theta = ${B_ANGLES[p.b][2]}$) with uniformly accelerated motion having angular acceleration $\alpha$ = ${f(p.al, 1)} rad/s². After position B, it slows down and stops again in A. Calculate:`,
  parts: [
    { kind: "number", label: "1. the time it took to go from A to B", unit: "s", answer: (p) => Math.sqrt((2 * thB(p)) / p.al) },
    { kind: "number", label: "2. the centripetal acceleration in B", unit: "m/s^2", answer: (p) => 2 * p.R * p.al * thB(p), slips: (p) => [[p.R * p.al, "That's the tangential acceleration Rα; the centripetal one is Rω²."]] },
    {
      kind: "number",
      label: "3. the tangential acceleration from B to A",
      unit: "m/s^2",
      answer: (p) => (-p.R * p.al * thB(p)) / (2 * Math.PI - thB(p)),
      // with θ_B = π both halves are equal and this slip would be the right answer, so it is left out
      slips: (p) => (p.b === 1 ? [] : [[-p.R * p.al, "From B back to A is the rest of the circle, 2π − θ_B, not θ_B."]]),
    },
  ],
  hints: [
    () => tx`Rotational UALM: the same three laws with $\varphi$, $\omega$, $\alpha$ in place of $x$, $v$, $a$. On the circle: $a_t = R \alpha$, $a_r = R \omega^2$.`,
    (p) => tx`A to B is an angle of ${B_ANGLES[p.b][2]} from rest. From B back to A it must cover the rest of the circle, $2\pi - \theta_B$, and stop.`,
    (p) => tx`Set up, unsolved: $\theta_B = \frac{1}{2} \alpha t^2$; $\omega_B^2 = 2 \alpha \theta_B$; $a_r = R \omega_B^2$; $0 = \omega_B^2 + 2 \alpha_2 (2\pi - \theta_B)$, $a_t = R \alpha_2$ with $R$ = ${f(p.R, 1)} m.`,
  ],
  steps: (p) => {
    const th = thB(p);
    const t = Math.sqrt((2 * th) / p.al);
    const w2 = 2 * p.al * th;
    const al2 = -w2 / (2 * (2 * Math.PI - th));
    return [
      ans(tx`1. $\theta_B = \frac{1}{2} \alpha t^2$ with $\theta_B$ = ${B_ANGLES[p.b][2]} = ${n(th, 4)} rad: $t = \sqrt{\frac{2 * ${n(th, 4)}}{${f(p.al, 1)}}}$ s = ${u(t, "s")}.`, 0, t),
      ans(tx`2. $\omega_B^2 = 2 \alpha \theta_B$ = ${n(w2, 4)} rad²/s²; $a_r = R \omega_B^2$ = ${u(p.R * w2, "m/s^2")}.`, 1, p.R * w2),
      ans(tx`3. Remaining angle $2\pi - \theta_B$ = ${n(2 * Math.PI - th, 4)} rad: $\alpha_2 = -\frac{\omega_B^2}{2(2\pi - \theta_B)}$ = ${u(al2, "rad/s^2")}; $a_t = R \alpha_2$ = ${u(p.R * al2, "m/s^2")}.`, 2, p.R * al2),
    ];
  },
  ranges: { 0: [0.5, 4], 1: [0.5, 60] },
};

// ---------------------------------------------------------------- 24

export const t24: Twin = {
  id: "p01-t24",
  sheet: 1,
  num: "24",
  title: "UACM - Uniformly Accelerated Circular Motion",
  skill: "uniformly accelerated circle",
  lecture: L7,
  params: { R: { min: 0.8, max: 3, step: 0.1 }, al: { min: 1, max: 4, step: 0.05 } },
  sheetValues: { R: 1.8, al: 2.39 },
  prompt: (p) =>
    tx`A point is moving along a circular trajectory with radius $R$ = ${f(p.R, 1)} m with angular acceleration $\alpha_1$ = ${f(p.al, 2)} rad/s². At the initial state ($t = 0$) we have $\theta = 0$ rad and $\omega = 0$ rad/s. After doing half a circle, the motion becomes uniformly decelerated and the point stops after completing the second half of the circle.`,
  parts: [
    { kind: "number", label: tx`a) Calculate the angular acceleration $\alpha_2$ during the second half …`, unit: "rad/s^2", answer: (p) => -p.al },
    { kind: "number", label: "… and the time that it takes in total to do the full circle.", unit: "s", answer: (p) => 2 * Math.sqrt((2 * Math.PI) / p.al) },
    {
      kind: "number",
      label: "b) What about the centripetal acceleration, in the same time interval, if the motion was uniform?",
      unit: "m/s^2",
      answer: (p) => p.R * ((2 * Math.PI) / (2 * Math.sqrt((2 * Math.PI) / p.al))) ** 2,
      slips: (p) => [[p.R * (2 * Math.PI * p.al), "That's Rω² at the fastest point of the accelerated motion; (b) asks for a uniform motion with the same total time."]],
    },
  ],
  hints: [
    () => tx`Rotational UALM in two phases: half a turn ($\pi$ rad) speeding up from rest, half a turn slowing down to rest.`,
    () => tx`The second half is the mirror image of the first. For (b): a uniform motion that does the full circle in the same total time has $\omega = \frac{2\pi}{t_{tot}}$.`,
    (p) => tx`Set up, unsolved: $\pi = \frac{1}{2} \alpha_1 t_1^2$; $\omega_1 = \alpha_1 t_1$; $0 = \omega_1^2 + 2 \alpha_2 \pi$; $a_{cp} = R (\frac{2\pi}{t_{tot}})^2$ with $R$ = ${f(p.R, 1)} m.`,
  ],
  steps: (p) => {
    const t1 = Math.sqrt((2 * Math.PI) / p.al);
    const w1 = p.al * t1;
    const al2 = -(w1 * w1) / (2 * Math.PI);
    const tt = t1 + -w1 / al2;
    const w = (2 * Math.PI) / tt;
    return [
      st(tx`First half: $\pi = \frac{1}{2} \alpha_1 t_1^2$, $t_1$ = ${u(t1, "s", 4)}, $\omega_1 = \alpha_1 t_1$ = ${u(w1, "rad/s", 4)}.`),
      ans(tx`a) Second half: $0 = \omega_1^2 + 2 \alpha_2 \pi$, so $\alpha_2$ = ${u(al2, "rad/s^2")} (the mirror image).`, 0, al2),
      ans(tx`It stops after $\frac{\omega_1}{|\alpha_2|}$ = ${u(-w1 / al2, "s", 4)} more: $t_{tot}$ = ${u(tt, "s")}.`, 1, tt),
      ans(tx`b) Uniform: $\omega = \frac{2\pi}{t_{tot}}$ = ${u(w, "rad/s", 4)}, $a_{cp} = R \omega^2$ = ${u(p.R * w * w, "m/s^2")}, the same all the way round.`, 2, p.R * w * w),
    ];
  },
  ranges: { 1: [2, 6], 2: [0.5, 20] },
};

// ---------------------------------------------------------------- 25

export const t25: Twin = {
  id: "p01-t25",
  sheet: 1,
  num: "25",
  title: "Angular motion",
  skill: "angular kinematics of a disc",
  lecture: L7,
  params: {
    tup: { min: 0.15, max: 0.4, step: 0.05 },
    D: { min: 100, max: 140, step: 5 },
    rin: { min: 22, max: 26, step: 0.5 },
    vs: { min: 1.15, max: 1.4, step: 0.05 },
    tau: { min: 60, max: 80, step: 1 },
  },
  sheetValues: { tup: 0.25, D: 120, rin: 25, vs: 1.2, tau: 74, w: 48 },
  derived: (p) => ({ w: Number((p.vs / (p.rin / 1000)).toFixed(1)), rout: p.D / 2 - 2 }),
  prompt: (p) =>
    tx`A compact disc is inserted to a player and rotates up to angular speed of ${f(p.w, 1)} rad/s in ${f(p.tup, 2)} s.

Note: the laser starts reading from the centre (where the radius is ${f(p.rin, 1)} mm) outwards (until the radius is ${f(p.rout, 1)} mm).`,
  parts: [
    { kind: "number", label: "(a) What is the angular acceleration of the disc, assuming the angular acceleration is uniform?", unit: "rad/s^2", answer: (p) => p.w / p.tup },
    {
      kind: "number",
      label: "(b) How many rotations does the disc make while coming up to speed?",
      unit: "rev",
      bareUnit: "rev",
      answer: (p) => (0.5 * (p.w / p.tup) * p.tup * p.tup) / (2 * Math.PI),
      slips: (p) => [[0.5 * p.w * p.tup, "That's the angle in rad; one rotation is 2π rad."]],
    },
    { kind: "number", label: (p) => tx`(c) What is the tangential acceleration of a point on the edge of a CD (diameter is ${f(p.D)} mm)?`, unit: "m/s^2", answer: (p) => (p.D / 2000) * (p.w / p.tup) },
    { kind: "number", label: (p) => tx`(d) The linear reading speed (scanning velocity) of the laser is ${f(p.vs, 2)} m/s. If the radius of the inside track of the CD is ${f(p.rin, 1)} mm, verify that ${f(p.w, 1)} rad/s is the correct angular velocity.`, unit: "rad/s", answer: (p) => p.vs / (p.rin / 1000) },
    {
      kind: "number",
      label: (p) => tx`(e) The linear scanning velocity of a CD is constant. Find the angular velocity (in revolutions per minute) of the CD when the laser is reading a track at the outer edge of the CD (radius of ${f(p.rout, 1)} mm).`,
      unit: "rpm",
      answer: (p) => ((p.vs / (p.rout / 1000)) * 60) / (2 * Math.PI),
      slips: (p) => [[p.vs / (p.rout / 1000), "That's the number in rad/s; to get rpm multiply by 60/(2π)."]],
    },
    {
      kind: "number",
      label: (p) => tx`(f) What is the angular acceleration of the disc, if it takes ${f(p.tau)} minutes to play the CD from start to finish?`,
      unit: "rad/s^2",
      answer: (p) => (p.vs / (p.rout / 1000) - p.vs / (p.rin / 1000)) / (p.tau * 60),
    },
  ],
  hints: [
    () => tx`Rotational UALM ($\omega = \omega_0 + \alpha t$, $\varphi = \frac{1}{2}\alpha t^2$) plus the links to the rim: $v = r \omega$, $a_t = r \alpha$. One rotation is $2\pi$ rad.`,
    () => tx`The scanning speed $v$ is the same everywhere, so $\omega = \frac{v}{r}$ is larger inside and smaller outside. rad/s → rpm: × $\frac{60}{2\pi}$.`,
    (p) => tx`Set up, unsolved: $\alpha = \frac{${f(p.w, 1)}}{${f(p.tup, 2)}}$; $N = \frac{\frac{1}{2}\alpha t^2}{2\pi}$; $a_t = \frac{D}{2} \alpha$; $\omega = \frac{v}{r}$ at ${f(p.rin, 1)} mm and ${f(p.rout, 1)} mm; $\alpha_f = \frac{\omega_{out} - \omega_{in}}{${f(p.tau)} [[min]]}$.`,
  ],
  steps: (p) => {
    const al = p.w / p.tup;
    const phi = 0.5 * al * p.tup * p.tup;
    const win = p.vs / (p.rin / 1000);
    const wout = p.vs / (p.rout / 1000);
    return [
      ans(tx`(a) $\alpha = \frac{\Delta\omega}{\Delta t} = \frac{${f(p.w, 1)}}{${f(p.tup, 2)}}$ = ${u(al, "rad/s^2")}.`, 0, al),
      ans(tx`(b) $\varphi = \frac{1}{2} \alpha t^2$ = ${u(phi, "rad")} = ${n(phi, 3)}/(2π) = ${n(phi / (2 * Math.PI), 3)} rotations.`, 1, phi / (2 * Math.PI)),
      ans(tx`(c) $a_t = \frac{D}{2} \alpha$ = ${f(p.D / 2000, 4)} m × ${n(al, 4)} rad/s² = ${u((p.D / 2000) * al, "m/s^2")}.`, 2, (p.D / 2000) * al),
      ans(tx`(d) $\omega = \frac{v}{r} = \frac{${f(p.vs, 2)}}{${f(p.rin / 1000, 4)}}$ rad/s = ${u(win, "rad/s")} ✓.`, 3, win),
      ans(tx`(e) $\omega = \frac{${f(p.vs, 2)}}{${f(p.rout / 1000, 4)}}$ rad/s = ${u(wout, "rad/s", 4)} = ${n(wout, 4)} × 60/(2π) rpm = ${u((wout * 60) / (2 * Math.PI), "rpm")}.`, 4, (wout * 60) / (2 * Math.PI)),
      ans(tx`(f) $\alpha = \frac{${n(wout, 4)} - ${n(win, 4)}}{${f(p.tau)} * 60}$ rad/s² = ${u((wout - win) / (p.tau * 60), "rad/s^2")} (it slows down).`, 5, (wout - win) / (p.tau * 60)),
    ];
  },
  ranges: { 0: [100, 450], 1: [0.3, 3], 2: [5, 40] },
};

// ---------------------------------------------------------------- extras

const balloonFig = (p: P) => {
  const W = 300;
  const H = 180;
  const xm = p.c * p.T * 1.25;
  const ym = (xm * xm) / p.k;
  const X = (x: number) => 30 + (240 * x) / xm;
  const Y = (y: number) => 160 - (140 * y) / ym;
  let d = "";
  for (let i = 0; i <= 30; i++) {
    const x = (xm * i) / 30;
    d += `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y((x * x) / p.k).toFixed(1)} `;
  }
  const xB = p.c * p.T;
  const body =
    arrow(30, 160, W - 6, 160, "fig-axis") +
    arrow(30, 170, 30, 8, "fig-axis") +
    text(W - 8, 152, "x (m)", "end", "fig-small") +
    text(38, 16, "y (m)", "start", "fig-small") +
    path(d, "fig-curve") +
    dot(X(xB), Y((xB * xB) / p.k), 4) +
    text(X(xB) - 8, Y((xB * xB) / p.k) - 8, "B", "end", "fig-label") +
    text(X(xm * 0.62), Y((xm * 0.62) ** 2 / p.k) - 20, `y = x²/${f(p.k)}`, "end", "fig-label") +
    text(34, 176, "A (0, 0)", "start", "fig-small");
  return svgFig(W, H + 4, body, `A balloon follows the path y = x squared over ${f(p.k)}`);
};

export const tE1: Twin = {
  id: "p01-tE1",
  sheet: 1,
  num: "E1",
  title: "Rectangular coordinates",
  skill: "path y(x) to v and a",
  lecture: L4,
  params: { c: { min: 1.5, max: 4, step: 0.5 }, k: { min: 3, max: 10, step: 1 }, T: { min: 1, max: 4, step: 0.5 } },
  sheetValues: { c: 2, k: 5, T: 2 },
  prompt: (p) =>
    tx`At any instant the horizontal position of the weather balloon is defined by $x = (${f(p.c, 1)} t)$ m, where $t$ is in seconds. If the equation of the path is $y = \frac{x^2}{${f(p.k)}}$, determine the magnitude and direction of the velocity and the acceleration when $t = ${f(p.T, 1)}$ s.`,
  figure: balloonFig,
  parts: [
    {
      kind: "vector",
      label: "a) The velocity: magnitude and direction.",
      axis: "θ from the +x axis",
      fields: [
        { label: "|v|", unit: "m/s", answer: (p) => hyp(p.c, (2 * p.c * p.c * p.T) / p.k) },
        { label: "θv", unit: "deg", angle: true, abs: 0.3, answer: (p) => deg(Math.atan2((2 * p.c * p.c * p.T) / p.k, p.c)) },
      ],
    },
    {
      kind: "vector",
      label: "b) The acceleration: magnitude and direction.",
      axis: "θ from the +x axis",
      fields: [
        { label: "|a|", unit: "m/s^2", answer: (p) => (2 * p.c * p.c) / p.k },
        { label: "θa", unit: "deg", angle: true, abs: 0.3, answer: () => 90 },
      ],
    },
  ],
  hints: [
    () => tx`Write both coordinates as functions of time, then differentiate each: $v_x = \dot{x}$, $v_y = \dot{y}$, and again for $a$.`,
    (p) => tx`$y = \frac{x^2}{${f(p.k)}}$ with $x = ${f(p.c, 1)} t$ gives $y(t)$ directly. Magnitude by Pythagoras, direction with $\tan\theta = \frac{v_y}{v_x}$.`,
    (p) => tx`Set up, unsolved: $x = ${f(p.c, 1)} t$, $y = \frac{(${f(p.c, 1)} t)^2}{${f(p.k)}}$; $\vec{v} = (\dot{x}, \dot{y})$, $\vec{a} = (\ddot{x}, \ddot{y})$ at $t = ${f(p.T, 1)}$ s.`,
  ],
  steps: (p) => {
    const vy = (2 * p.c * p.c * p.T) / p.k;
    const ay = (2 * p.c * p.c) / p.k;
    return [
      st(tx`$x = ${f(p.c, 1)} t$, $y = \frac{${n(p.c * p.c, 3)} t^2}{${f(p.k)}}$, so $\vec{v} = (${f(p.c, 1)}, ${n((2 * p.c * p.c) / p.k, 4)} t)$ and $\vec{a} = (0, ${n(ay, 4)})$.`),
      ans(tx`a) At ${f(p.T, 1)} s: $\vec{v} = (${f(p.c, 1)}, ${n(vy, 4)})$ m/s, $v$ = ${u(hyp(p.c, vy), "m/s")}, $\theta_v = \arctan\frac{${n(vy, 4)}}{${f(p.c, 1)}}$ = ${n(deg(Math.atan2(vy, p.c)), 3)}°.`, 0, hyp(p.c, vy), 0),
      ans(tx`b) $a$ = ${u(ay, "m/s^2")}, straight up: $\theta_a$ = 90°.`, 1, ay, 0),
    ];
  },
};

const e2 = (p: P) => {
  const v: [number, number] = [p.A * (1 - Math.cos(p.T)), 2 * p.B * p.T];
  const a: [number, number] = [p.A * Math.sin(p.T), 2 * p.B];
  const sp = hyp(...v);
  const at = (a[0] * v[0] + a[1] * v[1]) / sp;
  const an = Math.sqrt(Math.max(0, hyp(...a) ** 2 - at * at));
  return { v, a, sp, at, an };
};
const e2deg = (p: P) => {
  const T = rad(p.T);
  const v: [number, number] = [p.A * (1 - Math.cos(T)), 2 * p.B * p.T];
  const a: [number, number] = [p.A * Math.sin(T), 2 * p.B];
  const sp = hyp(...v);
  const at = (a[0] * v[0] + a[1] * v[1]) / sp;
  return { sp, at, an: Math.sqrt(Math.max(0, hyp(...a) ** 2 - at * at)) };
};
const DEG = "Your calculator was in DEG mode: the sine's argument is in rad.";

export const tE2: Twin = {
  id: "p01-tE2",
  sheet: 1,
  num: "E2",
  title: "n-t coordinates with radius of curvature",
  skill: "tangential and normal acceleration",
  lecture: L4,
  params: { A: { min: 2, max: 6, step: 1 }, B: { min: 1, max: 4, step: 0.5 }, C: { min: 1, max: 5, step: 1 }, T: { min: 0.5, max: 2.5, step: 0.25 } },
  sheetValues: { A: 4, B: 2, C: 3, T: 1 },
  valid: (p) => {
    const r = e2(p);
    const d = e2deg(p);
    const far = (x: number, y: number) => Math.abs(x - y) > 0.05 * Math.abs(y);
    return r.an > 0.3 && r.at > 0.3 && far(hyp(...r.a), r.at) && far(d.sp, r.sp) && far(d.at, r.at) && far(d.an, r.an);
  },
  prompt: (p) =>
    tx`The position of a particle is defined by $\vec{r} = {${f(p.A)}(t - \sin t) \hat{i} + (${f(p.B, 1)} t^2 - ${f(p.C)}) \hat{j}}$ m, where $t$ is in seconds and the argument for the sine is in radians. Determine the speed of the particle and its normal and tangential components of acceleration when $t = ${f(p.T, 2)}$ s.`,
  parts: [
    { kind: "number", label: "a) The speed of the particle.", unit: "m/s", answer: (p) => e2(p).sp, slips: (p) => [[e2deg(p).sp, DEG]] },
    { kind: "number", label: tx`b) The tangential component of acceleration $a_t$.`, unit: "m/s^2", answer: (p) => e2(p).at, slips: (p) => [[e2deg(p).at, DEG], [hyp(...e2(p).a), "That's the whole acceleration; a_t is only its part along the velocity."]] },
    { kind: "number", label: tx`c) The normal component of acceleration $a_n$.`, unit: "m/s^2", answer: (p) => e2(p).an, slips: (p) => [[e2deg(p).an, DEG]] },
  ],
  hints: [
    () => tx`Get $\vec{v}$ and $\vec{a}$ by differentiating $\vec{r}(t)$ component by component (calculator in RAD).`,
    () => tx`The tangential part of $\vec{a}$ is its projection on the direction of motion, $a_t = \frac{\vec{a} \cdot \vec{v}}{v}$. The normal part is the rest: $a_n = \sqrt{a^2 - a_t^2}$.`,
    (p) => tx`Set up, unsolved: $\vec{v} = (${f(p.A)}(1 - \cos t), ${n(2 * p.B, 3)} t)$, $\vec{a} = (${f(p.A)} \sin t, ${n(2 * p.B, 3)})$ at $t = ${f(p.T, 2)}$ s; then $a_t$ and $a_n$ as above.`,
  ],
  steps: (p) => {
    const { v, a, sp, at, an } = e2(p);
    return [
      ans(tx`a) $\vec{v} = (${n(v[0], 4)}, ${n(v[1], 4)})$ m/s, $v$ = ${u(sp, "m/s")}.`, 0, sp),
      ans(tx`b) $\vec{a} = (${n(a[0], 4)}, ${n(a[1], 4)})$ m/s², $|\vec{a}|$ = ${u(hyp(...a), "m/s^2", 4)}; $a_t = \frac{\vec{a} \cdot \vec{v}}{v} = \frac{${n(a[0] * v[0] + a[1] * v[1], 4)}}{${n(sp, 4)}}$ = ${u(at, "m/s^2")}.`, 1, at),
      ans(tx`c) $a_n = \sqrt{${n(hyp(...a), 4)}^2 - ${n(at, 4)}^2}$ = ${u(an, "m/s^2")}; radius of curvature $\rho = \frac{v^2}{a_n}$ = ${u((sp * sp) / an, "m")}.`, 2, an),
    ];
  },
};

export const set01c: Twin[] = [t18, t19, t20, t21, t22, t23, t24, t25, tE1, tE2];
