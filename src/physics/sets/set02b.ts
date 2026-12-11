// Set 02 (linear dynamics), twins of problems 9–15. Wording and notation follow the sheet; only the numbers change.
import type { P, Twin } from "../types.ts";
import { arrow, circle, dot, hatch, line, path, poly, rect, svgFig, sym, text } from "../svg.ts";
import { NO_CENTRIFUGAL, NO_CENTRIPETAL, NO_MOTION_FORCE, ans, ansExpr, choice, distinct, f, force, forces, g, n, rad, st, tx, u } from "./kit.ts";

const L7 = "7 Rotational Kinematics and Circular Motion";
const L9 = "9 Free-Body Diagrams and Friction";

// ---------------------------------------------------------------- 9 Lawn Mower

const mow = (p: P) => {
  const c = Math.cos(rad(p.th));
  const s = Math.sin(rad(p.th));
  const fr = p.F * c;
  const N = p.m * g + p.F * s;
  const a = p.v / p.t;
  return { c, s, fr, N, a, F2: (fr + p.m * a) / c, mu: fr / N };
};

export const t09: Twin = {
  id: "p02-t09",
  sheet: 2,
  num: "9",
  title: "Lawn Mower",
  skill: "push at an angle, friction",
  lecture: L9,
  usesG: true,
  params: { m: { min: 10, max: 20, step: 0.5 }, F: { min: 60, max: 120, step: 2 }, th: { pick: [30, 35, 40, 50, 55] }, v: { min: 1, max: 2.5, step: 0.1 }, t: { min: 1.5, max: 4, step: 0.5 }, c: { min: 0, max: 2, step: 1 } },
  sheetValues: { m: 14, F: 88, th: 45, v: 1.5, t: 2.5 },
  prompt: (p) => tx`A person pushes a ${f(p.m, 1)} kg lawn mower at constant speed by applying a force of ${f(p.F, 1)} N along a handle inclined at ${f(p.th)}° to the horizontal. Assume that the handle force is directed downward and forward, and that the friction force remains constant throughout the exercise.`,
  parts: [
    forces("a) Draw a free-body diagram showing all forces acting on the lawn mower.", "the lawn mower", [
      force("W", "Weight F_G = mg, down"),
      force("push", "Handle force F, forwards and down"),
      force("frf", "Friction, forwards", "Friction opposes the sliding: the mower moves forwards, so friction points backwards."),
      force("N", "Normal force F_N from the ground, up"),
      force("frb", "Friction F_F, backwards", undefined, "At constant speed something must balance the forward push: which force?"),
      force("mv", "Force of motion, forwards", NO_MOTION_FORCE),
    ], ["W", "push", "N", "frb"]),
    {
      kind: "vector",
      label: "a) Resolve the applied force into horizontal and vertical components.",
      axis: "x forwards, y up",
      fields: [
        { label: "F_x", unit: "N", answer: (p) => p.F * mow(p).c, slips: (p) => [[p.F * mow(p).s, "sin and cos swapped: the angle is measured from the horizontal, so F_x = F cos θ."]] },
        { label: "F_y", unit: "N", answer: (p) => -p.F * mow(p).s, slips: (p) => [[p.F * mow(p).c, "sin and cos swapped: F_y = −F sin θ (the handle pushes down)."]] },
      ],
    },
    { kind: "number", label: "b) Calculate the magnitude of the horizontal friction force acting on the mower.", unit: "N", answer: (p) => mow(p).fr, slips: (p) => [[p.F, "Only the horizontal part of the push balances friction: F cos θ."]] },
    {
      kind: "number",
      label: "c) Calculate the normal force exerted by the ground on the mower.",
      unit: "N",
      answer: (p) => mow(p).N,
      slips: (p) => [
        [p.m * g, "The handle also pushes the mower down: add F sin θ to the weight."],
        [p.m * g - p.F * mow(p).s, "The handle pushes down, not up: F_N = mg + F sin θ."],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`d) Determine the magnitude of the force the person must apply along the same handle to accelerate from rest to ${f(p.v, 1)} m/s in ${f(p.t, 1)} s.`,
      unit: "N",
      answer: (p) => mow(p).F2,
      slips: (p) => [[mow(p).fr + p.m * mow(p).a, "That’s the horizontal component; the force along the handle is that divided by cos θ."]],
    },
    choice("e) Why must the applied force in part (d) be greater than the force in the original situation?", (p) => p.c, () => [
      [tx`At constant speed the push only balances friction; to accelerate, its horizontal part must also supply the net force $m a$.`],
      [tx`Because friction grows when the mower moves faster.`, "Friction is taken as constant here; the extra push is for the net force m·a."],
      [tx`Because a moving mower needs a force to keep moving.`, "At constant speed no net force is needed (first law); the extra is needed to change the speed."],
    ]),
    {
      kind: "number",
      label: "f) Assuming the friction is kinetic friction, calculate the coefficient of kinetic friction between the mower and the ground.",
      unit: "",
      answer: (p) => mow(p).mu,
      slips: (p) => [[mow(p).fr / (p.m * g), "The normal force is not mg here: the handle presses the mower down, F_N = mg + F sin θ."]],
    },
  ],
  hints: [
    () => tx`Newton’s second law in x and y. Constant speed: the forces balance in both directions. Kinetic friction $F_F = \mu_k F_N$.`,
    () => tx`The handle force has a forward part $F \cos\theta$ and a downward part $F \sin\theta$. The downward part adds to the weight, so it increases the normal force. For d), first get $a$ from $v = a t$.`,
    () => tx`Set up, unsolved: x: $F \cos\theta - F_F = 0$; y: $F_N - m g - F \sin\theta = 0$; d) $F' \cos\theta - F_F = m a$; f) $F_F = \mu_k F_N$.`,
  ],
  steps: (p) => {
    const r = mow(p);
    return [
      st(tx`FBD: weight down, handle force forwards-down, normal force up, friction backwards.`),
      ans(tx`a) $F_x = F \cos\theta$ = ${f(p.F, 1)} × cos ${f(p.th)}° N = ${u(p.F * r.c, "N")}; $F_y = -F \sin\theta$ = −${u(p.F * r.s, "N")}.`, 1, p.F * r.c, 0),
      ans(tx`a) $F_y$ = −${u(p.F * r.s, "N", 4)} (downwards).`, 1, -p.F * r.s, 1),
      ans(tx`b) Constant speed: $F_F = F \cos\theta$ = ${u(r.fr, "N")}.`, 2, r.fr),
      ans(tx`c) $F_N = m g + F \sin\theta$ = ${n(p.m * g, 4)} N + ${n(p.F * r.s, 4)} N = ${u(r.N, "N")}.`, 3, r.N),
      ans(tx`d) $a = \frac{${f(p.v, 1)}}{${f(p.t, 1)}}$ m/s² = ${u(r.a, "m/s^2", 4)}; $F' = \frac{F_F + m a}{\cos\theta} = \frac{${n(r.fr, 4)} + ${n(p.m * r.a, 4)}}{${n(r.c, 4)}}$ N = ${u(r.F2, "N")}.`, 4, r.F2),
      ans(tx`e) In d) the horizontal part must beat friction by $m a$ = ${u(p.m * r.a, "N")}.`, 5, p.c % 3),
      ans(tx`f) $\mu_k = \frac{F_F}{F_N} = \frac{${n(r.fr, 4)}}{${n(r.N, 4)}}$ = ${n(r.mu, 3)}.`, 6, r.mu),
    ];
  },
  ranges: { 2: [30, 110], 3: [120, 300], 4: [40, 260], 6: [0.1, 0.8] },
};

// ---------------------------------------------------------------- 10 Block on a moving inclined plate

const plate = (p: P) => {
  const s = Math.sin(rad(p.th));
  const c = Math.cos(rad(p.th));
  const a = ((p.mB - p.mA) * g * s - 2 * p.muAB * p.mA * g * c - p.muBC * (p.mA + p.mB) * g * c) / (p.mA + p.mB);
  return { s, c, a, T: p.mA * (a + g * s + p.muAB * g * c), t: Math.sqrt(p.d / a) };
};

const plateFig = (p: P) => {
  const th = rad(p.th);
  const x0 = 30;
  const y0 = 190;
  const L = 250;
  const ux = Math.cos(th);
  const uy = -Math.sin(th);
  const pt = (s: number, h: number): [number, number] => [x0 + ux * s + uy * h, y0 + uy * s - ux * h];
  const [px, py] = pt(L - 6, 15);
  const corners = (s: number, h0: number, len: number, hh: number) => {
    const a = pt(s, h0);
    const b = pt(s + len, h0);
    const c2 = pt(s + len, h0 + hh);
    const d = pt(s, h0 + hh);
    return path(`M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)} L${c2[0].toFixed(1)} ${c2[1].toFixed(1)} L${d[0].toFixed(1)} ${d[1].toFixed(1)} Z`, "fig-box");
  };
  const ropeA1 = pt(105, 24);
  const ropeB1 = pt(150, 6);
  const body =
    poly([[x0, y0], pt(L, 0), [x0 + L * ux, y0]], "fig-support") +
    path(`M${x0 + 24} ${y0} A24 24 0 0 0 ${pt(24, 0).join(" ")}`, "fig-axis-line") +
    hatch(x0 - 10, y0, x0 + L * ux + 10, y0) +
    line(x0, y0, x0 + L * ux, y0 + L * uy, "fig-ground") +
    corners(50, 0, 100, 12) +
    corners(70, 12, 35, 22) +
    text(...pt(87, 38), "A", "middle", "fig-label") +
    text(...pt(100, -17), "B", "middle", "fig-label") +
    text(...pt(200, -14), "C", "middle", "fig-label") +
    line(...pt(L - 6, 0), px, py, "fig-ground") +
    circle(px, py, 9) +
    dot(px, py, 2) +
    line(ropeA1[0], ropeA1[1], ...pt(L - 6, 24), "fig-ink") +
    line(ropeB1[0], ropeB1[1], ...pt(L - 6, 6), "fig-ink") +
    text(x0 + 30, y0 - 5, `${f(p.th)}°`, "start", "fig-small");
  return svgFig(300, 210, body, `Block A on plate B on a fixed incline C at ${f(p.th)}°, joined by a rope over a pulley at the top.`);
};

export const t10: Twin = {
  id: "p02-t10",
  sheet: 2,
  num: "10",
  title: "Block on a moving inclined plate",
  skill: "linked bodies on an incline",
  lecture: L9,
  usesG: true,
  params: {
    mA: { min: 6, max: 15, step: 1 },
    mB: { min: 30, max: 70, step: 5 },
    th: { pick: [25, 28, 32, 35, 38] },
    muAB: { min: 0.1, max: 0.3, step: 0.05 },
    muBC: { min: 0.05, max: 0.2, step: 0.05 },
    d: { min: 0.3, max: 1, step: 0.1 },
    c: { min: 0, max: 2, step: 1 },
  },
  sheetValues: { mA: 10, mB: 50, th: 30, muAB: 0.2, muBC: 0.1, d: 0.5 },
  valid: (p) => plate(p).a > 0.4,
  prompt: (p) => tx`A ${f(p.mA)} kg block $A$ rests on a ${f(p.mB)} kg plate $B$, which is positioned on a fixed incline $C$ at an angle of ${f(p.th)}° to the horizontal in Fig. 3. The block and the plate are connected by a light, inextensible rope passing over a fixed, frictionless pulley. The coefficients of kinetic friction between block $A$ and plate $B$, and between plate $B$ and incline $C$, are $\mu_{AB}$ = ${f(p.muAB, 2)} and $\mu_{BC}$ = ${f(p.muBC, 2)}, respectively. The system is released from rest.`,
  figure: plateFig,
  parts: [
    forces("a) Draw the free-body diagram of block A, indicating all acting forces, including friction and rope tension.", "block A", [
      force("W", "Weight m_A g, down"),
      force("T", "Rope tension, up the slope"),
      force("fup", "Friction from B, up the slope", "A slides up relative to B, so B’s friction on A points down the slope."),
      force("N", "Normal force from B, perpendicular to the slope"),
      force("NC", "Normal force from the incline C", "A only touches B (and the rope), not the incline."),
      force("fdown", "Friction from B, down the slope", undefined, "A slides over B: which force opposes that sliding?"),
    ], ["W", "T", "N", "fdown"]),
    forces("a) Draw the free-body diagram of plate B.", "plate B", [
      force("W", "Weight m_B g, down"),
      force("NC", "Normal force from C, out of the slope"),
      force("fCdown", "Friction from C, down the slope", "B slides down C, so C’s friction on B points up the slope."),
      force("NA", "Normal force from A, into the slope", undefined, "A rests on B: what does A do to B?"),
      force("fA", "Friction from A, up the slope", undefined, "Friction between A and B acts on both of them (Newton’s third law)."),
      force("fC", "Friction from C, up the slope"),
      force("T", "Rope tension, up the slope"),
      force("WA", "Weight of A, down", "A’s weight acts on A; B feels A only through the normal and friction forces at their contact."),
    ], ["W", "NC", "NA", "fA", "fC", "T"]),
    { kind: "number", label: "b) Determine the acceleration of block A (its size).", unit: "m/s^2", signless: true, answer: (p) => plate(p).a, slips: (p) => [[plate(p).a * 2, "A and B share one rope: they have the same size of acceleration; 2a is their relative acceleration."]] },
    { kind: "number", label: "b) Determine the acceleration of plate B (its size).", unit: "m/s^2", signless: true, answer: (p) => plate(p).a },
    choice("b) In which directions do they move?", (p) => p.c, () => [
      [tx`$A$ moves up the slope, $B$ down the slope.`],
      [tx`$A$ moves down the slope, $B$ up the slope.`, "B is the heavier one: its weight component wins and pulls A up through the rope."],
      [tx`Both move down the slope together.`, "The rope over the fixed pulley makes them move in opposite directions."],
    ]),
    { kind: "number", label: (p) => tx`c) Calculate the time required for block $A$ to slide ${f(p.d, 2)} m relative to plate $B$.`, unit: "s", answer: (p) => plate(p).t, slips: (p) => [[Math.sqrt((2 * p.d) / plate(p).a), "Relative to B, A accelerates with 2a (one goes up, the other down)."]] },
  ],
  hints: [
    () => tx`Newton’s second law for $A$ and for $B$ separately, along the slope. One rope over a fixed pulley: same size of acceleration, opposite directions, same tension.`,
    () => tx`Kinetic friction opposes the relative sliding at each contact: $F_{AB} = \mu_{AB} m_A g \cos\theta$ on both A (down the slope) and B (up the slope); $F_{BC} = \mu_{BC} (m_A + m_B) g \cos\theta$ on B (up the slope).`,
    () => tx`Set up, unsolved (A up, B down positive): $T - m_A g \sin\theta - \mu_{AB} m_A g \cos\theta = m_A a$; $m_B g \sin\theta - T - \mu_{AB} m_A g \cos\theta - \mu_{BC} (m_A + m_B) g \cos\theta = m_B a$; relative motion $d = \frac{1}{2} (2a) t^2$.`,
  ],
  steps: (p) => {
    const r = plate(p);
    return [
      st(tx`A: weight, rope tension up the slope, normal force from B, friction from B down the slope. B: weight, normal forces from C and from A, friction from A and from C (both up the slope), tension up the slope.`),
      st(tx`Add the two equations (T cancels): $(m_B - m_A) g \sin\theta - 2 \mu_{AB} m_A g \cos\theta - \mu_{BC} (m_A + m_B) g \cos\theta = (m_A + m_B) a$.`),
      ans(tx`b) $a = \frac{${n((p.mB - p.mA) * g * r.s, 4)} - ${n(2 * p.muAB * p.mA * g * r.c, 4)} - ${n(p.muBC * (p.mA + p.mB) * g * r.c, 4)}}{${f(p.mA + p.mB)}}$ m/s² = ${u(r.a, "m/s^2")}.`, 2, r.a),
      ans(tx`b) Plate B: the same size, ${u(r.a, "m/s^2")} (rope tension $T$ = ${u(r.T, "N")}).`, 3, r.a),
      ans(tx`b) Positive $a$ in our convention: $A$ goes up the slope, $B$ down.`, 4, p.c % 3),
      ans(tx`c) Relative acceleration $2a$: $${f(p.d, 2)} = \frac{1}{2} (2a) t^2$, so $t = \sqrt{\frac{${f(p.d, 2)}}{${n(r.a, 4)}}}$ s = ${u(r.t, "s")}.`, 5, r.t),
    ];
  },
  ranges: { 2: [0.4, 5], 5: [0.2, 2] },
};

// ---------------------------------------------------------------- 11 Inclined Terrain

const terrainFig = (p: P) => {
  const angle = rad(p.th);
  const x = 20;
  const y = 144;
  const run = 276;
  const top = y - run * Math.tan(angle);
  // Draw in slope coordinates. The wheel centres sit one radius above the road.
  const wheels = [110, 142, 174].map(cx =>
    circle(cx, y - 10, 10, "fig-fill-ink") + circle(cx, y - 10, 5) + dot(cx, y - 10, 2),
  ).join("");
  const body =
    poly([[x, y], [x + run, y], [x + run, top]], "fig-support") +
    line(x, y, x + run, y, "fig-axis-line") +
    line(x, y, x + run, top, "fig-ground") +
    path(`M${x + 48} ${y} A48 48 0 0 0 ${x + 48 * Math.cos(angle)} ${y - 48 * Math.sin(angle)}`, "fig-axis-line") +
    text(x + 76, y - 4, `${f(p.th)}°`, "middle", "fig-label") +
    `<g transform="rotate(${-p.th} ${x} ${y})">` +
    path("M99 130 L94 115 L107 106 H162 L184 119 V130 Z", "fig-box") +
    rect(120, 97, 30, 9) +
    line(135, 97, 135, 85, "fig-ink") +
    rect(126, 77, 21, 10) +
    dot(142, 82, 2.5, "fig-accent fig-fill") +
    path("M107 115h17 M107 120h17 M107 125h17", "fig-axis-line") +
    wheels +
    arrow(198, 118, 258, 118, "fig-green") +
    text(228, 109, sym("v"), "middle", "fig-label") +
    "</g>";
  return svgFig(320, 162, body, `A wheeled robot travels uphill, parallel to a slope inclined at ${p.th}° to the horizontal.`);
};

export const t11: Twin = {
  id: "p02-t11",
  sheet: 2,
  num: "11",
  title: "Inclined Terrain",
  skill: "incline: hold, μ_S, power",
  lecture: L9,
  usesG: true,
  params: { th: { min: 12, max: 25, step: 1 }, P: { min: 30, max: 80, step: 5 }, m: { min: 1000, max: 2500, step: 100 } },
  sheetValues: { th: 18, P: 50, m: 1500 },
  prompt: (p) => tx`A robot of mass ${f(p.m)} kg drives up a slope inclined at ${f(p.th)}° to the horizontal. Its engine can deliver ${f(p.P)} kW of power.`,
  figure: terrainFig,
  parts: [
    { kind: "number", label: "a) Compute the weight force on the robot.", unit: "N", answer: (p) => p.m * g, slips: (p) => [[p.m, "Weight is a force: multiply the mass by g."]] },
    {
      kind: "number",
      label: "a) Compute the force component parallel to the inclined plane.",
      unit: "N",
      answer: (p) => p.m * g * Math.sin(rad(p.th)),
      slips: (p) => [[p.m * g * Math.cos(rad(p.th)), "That’s the component into the slope (g cos θ); along the slope it is m g sin θ."]],
    },
    {
      kind: "number",
      label: "b) The terrain is made of moving stones, which decreases the friction. How much does the coefficient of static friction need to be so that, if we stop the robot, it does not start sliding back while the brake is engaged?",
      unit: "",
      answer: (p) => Math.tan(rad(p.th)),
      slips: (p) => distinct(Math.tan(rad(p.th)), [
        [Math.sin(rad(p.th)), "Friction is μ_S F_N with F_N = m g cos θ: the condition is μ_S ≥ tan θ."],
        [Math.cos(rad(p.th)), "Friction is μ_S F_N with F_N = m g cos θ: the condition is μ_S ≥ tan θ."],
      ]),
    },
    {
      kind: "number",
      label: "c) What is the maximal velocity that the robot can drive uphill?",
      unit: "m/s",
      answer: (p) => (p.P * 1000) / (p.m * g * Math.sin(rad(p.th))),
      slips: (p) => [[(p.P * 1000) / (p.m * g), "At constant speed the engine works against the slope component m g sin θ, not the whole weight."]],
    },
  ],
  hints: [
    () => tx`Resolve the weight along and perpendicular to the slope. Holding on a slope needs static friction; driving at constant speed uphill needs power $P = F v$.`,
    () => tx`Along the slope: $m g \sin\theta$; into the slope: $m g \cos\theta = F_N$. The maximum static friction is $\mu_S F_N$. At top speed the engine’s force just balances $m g \sin\theta$ (other losses neglected).`,
    (p) => tx`Set up, unsolved: $F_G = m g$; $F_\parallel = m g \sin\theta$; $\mu_S m g \cos\theta >= m g \sin\theta$; $${f(p.P)}$ kW $= m g \sin\theta * v_{max}$.`,
  ],
  steps: (p) => {
    const W = p.m * g;
    const s = Math.sin(rad(p.th));
    return [
      ans(tx`a) $F_G = m g$ = ${f(p.m)} × 9.81 N = ${u(W, "N", 4)}.`, 0, W),
      ans(tx`a) $F_\parallel = m g \sin\theta$ = ${n(W, 5)} N × sin ${f(p.th)}° = ${u(W * s, "N", 4)}.`, 1, W * s),
      ans(tx`b) $\mu_S m g \cos\theta >= m g \sin\theta$ gives $\mu_S >= \tan\theta$ = tan ${f(p.th)}° = ${n(Math.tan(rad(p.th)), 3)} (the mass drops out).`, 2, Math.tan(rad(p.th))),
      ans(tx`c) $v_{max} = \frac{P}{m g \sin\theta} = \frac{${f(p.P * 1000)}}{${n(W * s, 5)}}$ m/s = ${u((p.P * 1000) / (W * s), "m/s")} (≈ ${n(((p.P * 1000) / (W * s)) * 3.6, 3)} km/h).`, 3, (p.P * 1000) / (W * s)),
    ];
  },
  ranges: { 0: [9000, 25000], 1: [2000, 11000], 2: [0.2, 0.5], 3: [3, 40] },
};

// ---------------------------------------------------------------- 12 Spring-Mass System

export const t12: Twin = {
  id: "p02-t12",
  sheet: 2,
  num: "12",
  title: "Spring-Mass System",
  skill: "spring and friction",
  lecture: L9,
  usesG: true,
  params: { m: { min: 1.5, max: 5, step: 0.5 }, k: { min: 300, max: 900, step: 20 }, F: { min: 10, max: 30, step: 1 }, mu: { min: 0.2, max: 0.45, step: 0.05 } },
  sheetValues: { m: 3, k: 640, F: 16, mu: 0.5 },
  valid: (p) => p.F / (p.m * g) <= 1.2 && p.mu < p.F / (p.m * g) - 0.06,
  prompt: (p) => tx`A mass $m$ = ${f(p.m, 1)} kg lying on a horizontal plane is attached to a spring having elastic constant $k$ = ${f(p.k)} N/m. At the other end of the spring, a parallel force $F$ = ${f(p.F)} N is acting in the opposite direction with respect to where the mass is. The system is at rest in this configuration. Calculate:`,
  parts: [
    { kind: "number", label: "a) the elongation of the spring", unit: "m", answer: (p) => p.F / p.k, slips: (p) => [[p.F * p.k, "Hooke’s law F = k x: divide the force by k."]] },
    { kind: "number", label: "b) the minimum value of the static friction coefficient", unit: "", answer: (p) => p.F / (p.m * g), slips: (p) => [[p.F / p.m, "Friction is μ_S F_N with F_N = m g: divide by the weight, not the mass."]] },
    {
      kind: "number",
      label: (p) => tx`c) if the mass moves and $\mu_k$ = ${f(p.mu, 2)}, what is its acceleration?`,
      unit: "m/s^2",
      answer: (p) => p.F / p.m - p.mu * g,
      slips: (p) => [
        [p.F / p.m, "Kinetic friction μ_k m g still acts and brakes the mass."],
        [p.F / p.m + p.mu * g, "Friction opposes the motion: subtract it."],
      ],
    },
  ],
  hints: [
    () => tx`A light spring passes the force on unchanged: the spring force on the mass is $F$. At rest, static friction balances it; once moving, kinetic friction brakes it.`,
    () => tx`Hooke’s law for the spring: $F = k x$. On the mass: spring force $F$, friction (at most $\mu_S m g$ at rest, exactly $\mu_k m g$ when sliding), weight and normal force.`,
    () => tx`Set up, unsolved: $F = k x$; $F <= \mu_S m g$; $F - \mu_k m g = m a$.`,
  ],
  steps: (p) => [
    ans(tx`a) $x = \frac{F}{k} = \frac{${f(p.F)}}{${f(p.k)}}$ m = ${u(p.F / p.k, "m")} = ${u((100 * p.F) / p.k, "cm")}.`, 0, p.F / p.k),
    ans(tx`b) Rest needs $\mu_S m g >= F$: $\mu_S >= \frac{${f(p.F)}}{${f(p.m, 1)} * 9.81}$ = ${n(p.F / (p.m * g), 3)}.`, 1, p.F / (p.m * g)),
    ans(tx`c) $a = \frac{F - \mu_k m g}{m} = \frac{${f(p.F)} - ${n(p.mu * p.m * g, 4)}}{${f(p.m, 1)}}$ m/s² = ${u(p.F / p.m - p.mu * g, "m/s^2")}.`, 2, p.F / p.m - p.mu * g),
  ],
  ranges: { 0: [0.01, 0.1], 1: [0.2, 1.2], 2: [0.3, 12] },
};

// ---------------------------------------------------------------- 13 Skidding on a curve

const curve = (p: P) => {
  const v = p.v / 3.6;
  const need = (p.m * v * v) / p.r;
  return { v, need, dry: p.muD * p.m * g, icy: p.muI * p.m * g };
};
const SAFE = (ok: boolean): [string, string?][] =>
  ok
    ? [[tx`It can follow the curve: the needed friction is below the maximum.`], [tx`It skids: friction can’t supply the centripetal force.`, "Compare: the needed m v²/r is smaller than μ_S m g here, so static friction can provide it."]]
    : [[tx`It skids: friction can’t supply the centripetal force.`], [tx`It can follow the curve: the needed friction is below the maximum.`, "Compare: the needed m v²/r is larger than μ_S m g here; static friction can’t get that big."]];

export const t13: Twin = {
  id: "p02-t13",
  sheet: 2,
  num: "13",
  title: "Skidding on a curve",
  skill: "friction as centripetal force",
  lecture: L7,
  usesG: true,
  params: {
    m: { min: 800, max: 1800, step: 50 },
    v: { min: 36, max: 72, step: 2 },
    r: { min: 30, max: 90, step: 5 },
    muD: { min: 0.5, max: 0.8, step: 0.05 },
    muI: { min: 0.1, max: 0.3, step: 0.05 },
    c1: { min: 0, max: 1, step: 1 },
    c2: { min: 0, max: 1, step: 1 },
    c3: { min: 0, max: 3, step: 1 },
  },
  sheetValues: { m: 1000, v: 54, r: 50, muD: 0.6, muI: 0.25 },
  valid: (p) => {
    const c = curve(p);
    return Math.abs(c.need / c.dry - 1) > 0.05 && Math.abs(c.need / c.icy - 1) > 0.05;
  },
  prompt: (p) => tx`A ${f(p.m)} kg car travels at a constant speed of ${f(p.v)} km/h around a flat, horizontal curve with a radius of ${f(p.r)} m. The car relies entirely on static friction between its tires and the road to maintain its circular motion. Consider the following two road conditions:

- a) Dry pavement with a coefficient of static friction $\mu_s$ = ${f(p.muD, 2)}.
- b) Icy pavement with a coefficient of static friction $\mu_s$ = ${f(p.muI, 2)}.`,
  parts: [
    forces("c) Draw the free-body diagram of the car and identify the force responsible for its centripetal acceleration.", "the car", [
      force("W", "Weight F_G = mg, down"),
      force("cf", "Centrifugal force, away from the centre", NO_CENTRIFUGAL),
      force("N", "Normal force F_N from the road, up"),
      force("cp", "Centripetal force, towards the centre (an extra force)", NO_CENTRIPETAL),
      force("fs", "Static friction F_F, towards the centre", undefined, "Something real must pull the car towards the centre of the curve: what touches it?"),
      force("mv", "Force of motion, along the road", NO_MOTION_FORCE),
    ], ["W", "N", "fs"]),
    {
      kind: "number",
      label: "d) Determine the minimum friction force required to keep the car moving along the curve.",
      unit: "N",
      answer: (p) => curve(p).need,
      slips: (p) => [[(p.m * p.v * p.v) / p.r, "Convert km/h to m/s (÷ 3.6) before squaring."], [(p.m * curve(p).v) / p.r, "The centripetal force is m v²/r: square the speed."]],
    },
    {
      kind: "vector",
      label: "d) Calculate the maximum available static friction force for both road conditions.",
      fields: [
        { label: "dry", unit: "N", answer: (p) => curve(p).dry, slips: (p) => [[p.muD * p.m, "Friction is μ_s F_N with F_N = m g: multiply by g."]] },
        { label: "icy", unit: "N", answer: (p) => curve(p).icy, slips: (p) => [[p.muI * p.m, "Friction is μ_s F_N with F_N = m g: multiply by g."]] },
      ],
    },
    choice("e) Dry pavement: can the car safely follow the curve, or will it skid?", (p) => p.c1, (p) => SAFE(curve(p).need < curve(p).dry)),
    choice("e) Icy pavement: can the car safely follow the curve, or will it skid?", (p) => p.c2, (p) => SAFE(curve(p).need < curve(p).icy)),
    choice("f) Is the centripetal force an additional force, and does static friction always act at its maximum possible value?", (p) => p.c3, () => [
      [tx`It is provided by an existing force (here static friction), and static friction is only as large as needed, up to $\mu_s F_N$.`],
      [tx`It is an additional force, and static friction always equals $\mu_s F_N$.`, "No extra force appears in the FBD, and μ_s F_N is only the upper limit of static friction."],
      [tx`It is provided by friction, which always acts at its maximum $\mu_s F_N$.`, "Static friction adjusts to what is needed; μ_s F_N is only its maximum."],
      [tx`It is an additional force; static friction is only as large as needed.`, "The centripetal force is not an extra force: it is the net inward force, here the friction itself."],
    ]),
  ],
  hints: [
    () => tx`Uniform circular motion needs a net force $\frac{m v^2}{r}$ towards the centre. On a flat road only static friction can supply it.`,
    () => tx`Convert km/h to m/s. Vertically $F_N = m g$, so the maximum static friction is $\mu_s m g$. Compare it with what is needed.`,
    () => tx`Set up, unsolved: $F_{needed} = \frac{m v^2}{r}$; $F_{s,max} = \mu_s m g$; safe if $F_{needed} <= F_{s,max}$.`,
  ],
  steps: (p) => {
    const c = curve(p);
    return [
      st(tx`c) FBD: weight down, normal force up, static friction towards the centre. Friction is the centripetal force.`),
      ans(tx`d) $v$ = ${f(p.v)} ÷ 3.6 m/s = ${u(c.v, "m/s", 4)}; $F = \frac{m v^2}{r} = \frac{${f(p.m)} * ${n(c.v, 4)}^2}{${f(p.r)}}$ N = ${u(c.need, "N")}.`, 1, c.need),
      ans(tx`d) Dry: $\mu_s m g$ = ${f(p.muD, 2)} × ${f(p.m)} × 9.81 N = ${u(c.dry, "N")}.`, 2, c.dry, 0),
      ans(tx`d) Icy: ${f(p.muI, 2)} × ${f(p.m)} × 9.81 N = ${u(c.icy, "N")}.`, 2, c.icy, 1),
      ans(tx`e) Dry: ${u(c.need, "N")} ${c.need < c.dry ? "<" : ">"} ${u(c.dry, "N")}: ${c.need < c.dry ? "it follows the curve" : "it skids"}.`, 3, p.c1 % 2),
      ans(tx`e) Icy: ${u(c.need, "N")} ${c.need < c.icy ? "<" : ">"} ${u(c.icy, "N")}: ${c.need < c.icy ? "it follows the curve" : "it skids"}.`, 4, p.c2 % 2),
      ans(tx`f) The centripetal force is static friction, not an extra force. On dry pavement friction takes only the needed ${u(c.need, "N")}, not its maximum.`, 5, p.c3 % 4),
    ];
  },
  ranges: { 1: [1000, 30000] },
};

// ---------------------------------------------------------------- 14 Conic Pendulum

const conicFig = (p: P) => {
  const angle = rad(p.th);
  const x = 160;
  const y = 24;
  const radius = 120 * Math.sin(angle);
  const level = y + 120 * Math.cos(angle);
  const bob = x - radius;
  const body =
    hatch(110, y, 210, y, -1) +
    line(x, y, bob, level, "fig-ink") +
    line(x, y, x, level, "fig-grid", true) +
    path(`M${bob} ${level} a${radius} 14 0 1 0 ${2 * radius} 0 a${radius} 14 0 1 0 ${-2 * radius} 0`, "fig-grid", true) +
    line(bob, level, x, level, "fig-axis-line", true) +
    path(`M${x - 7} ${level}v-7h7`, "fig-axis-line") +
    dot(x, y, 3) +
    dot(x, level, 2) +
    circle(bob, level, 8, "fig-fill fig-accent") +
    text((x + bob) / 2 - 7, (y + level) / 2, sym("l"), "end", "fig-label") +
    path(`M${x} ${y + 27} A27 27 0 0 1 ${x - 27 * Math.sin(angle)} ${y + 27 * Math.cos(angle)}`, "fig-axis-line") +
    text(x + 7, y + 31, `θ = ${f(p.th)}°`, "start", "fig-small") +
    text((x + bob) / 2, level + 30, sym("r"), "middle", "fig-label");
  return svgFig(300, 185, body, "Conic pendulum: a ball on a rope of length l moves on a horizontal circle of radius r; the rope makes the angle θ with the vertical.");
};

const cone = (p: P) => {
  const th = rad(p.th);
  return { v: Math.sqrt(g * p.l * Math.sin(th) * Math.tan(th)), w: Math.sqrt(g / (p.l * Math.cos(th))), F: (p.m * g) / Math.cos(th) };
};
const coneSyms = { m: { unit: "kg", range: [0.1, 5] as [number, number] }, l: { unit: "m", range: [0.3, 3] as [number, number] }, theta: { unit: "rad", range: [0.2, 1.2] as [number, number] }, g: { unit: "m/s^2", range: [9, 10] as [number, number] } };

export const t14: Twin = {
  id: "p02-t14",
  sheet: 2,
  num: "14",
  title: "Conic Pendulum",
  skill: "conic pendulum",
  lecture: L7,
  usesG: true,
  params: { m: { min: 0.2, max: 2, step: 0.1 }, l: { min: 0.5, max: 2.5, step: 0.1 }, th: { min: 15, max: 60, step: 5 } },
  prompt: () => tx`A sphere with mass $m$ is hanging from the ceiling by a rope with length $l$. The ball moves in a horizontal circle of radius $r$ at constant speed $v$. The rope forms an angle $\theta$ with the vertical line, as shown in Fig. 5. Given the sphere’s mass, the rope’s length and the angle $\theta$, compute the speed $v$, the angular speed $\omega$ and the force on the rope $F$.`,
  figure: conicFig,
  parts: [
    { kind: "expr", label: "a) The speed v.", lhs: "v =", unit: "m/s", symbols: coneSyms, answer: () => "sqrt(g*l*sin(theta)*tan(theta))", slips: () => [["sqrt(g*l*tan(theta))", "The radius is r = l sin θ, not l: v² = g r tan θ."]] },
    { kind: "expr", label: "b) The angular velocity ω.", lhs: "ω =", unit: "rad/s", symbols: coneSyms, answer: () => "sqrt(g/(l*cos(theta)))", slips: () => [["sqrt(g/l)", "That’s the small-swing pendulum; here ω² = g/(l cos θ)."]] },
    { kind: "expr", label: "c) The force on the rope F.", lhs: "F =", unit: "N", symbols: coneSyms, answer: () => "m*g/cos(theta)", slips: () => [["m*g*cos(theta)", "Vertical balance is F cos θ = m g, so F = m g / cos θ."], ["m*g", "The rope also supplies the inward force: F cos θ = m g gives F > m g."]] },
    {
      kind: "vector",
      label: (p) => tx`d) With $m$ = ${f(p.m, 1)} kg, $l$ = ${f(p.l, 1)} m and $\theta$ = ${f(p.th)}°, evaluate $v$, $\omega$ and $F$.`,
      fields: [
        { label: "v", unit: "m/s", answer: (p) => cone(p).v },
        { label: "ω", unit: "rad/s", answer: (p) => cone(p).w },
        { label: "F", unit: "N", answer: (p) => cone(p).F },
      ],
    },
  ],
  hints: [
    () => tx`Uniform circular motion in a horizontal circle: the net force points to the centre and has size $\frac{m v^2}{r}$. Only weight and rope force act.`,
    () => tx`Resolve the rope force: $F \cos\theta$ balances $m g$; $F \sin\theta$ is the centripetal force. The radius is $r = l \sin\theta$, and $v = \omega r$.`,
    () => tx`Set up, unsolved: $F \cos\theta = m g$; $F \sin\theta = \frac{m v^2}{l \sin\theta}$; $v = \omega l \sin\theta$.`,
  ],
  steps: (p) => {
    const c = cone(p);
    return [
      st(tx`Divide the two equations: $\tan\theta = \frac{v^2}{g r}$ with $r = l \sin\theta$.`),
      ansExpr(tx`a) $v = \sqrt{g l \sin\theta \tan\theta}$.`, 0, "sqrt(g*l*sin(theta)*tan(theta))"),
      ansExpr(tx`b) $\omega = \frac{v}{l \sin\theta} = \sqrt{\frac{g}{l \cos\theta}}$.`, 1, "sqrt(g*l*sin(theta)*tan(theta))/(l*sin(theta))"),
      ansExpr(tx`c) $F = \frac{m g}{\cos\theta}$.`, 2, "m*g/cos(theta)"),
      ans(tx`d) $v = \sqrt{9.81 * ${f(p.l, 1)} * \sin ${f(p.th)}° * \tan ${f(p.th)}°}$ m/s = ${u(c.v, "m/s")}.`, 3, c.v, 0),
      ans(tx`d) $\omega = \sqrt{\frac{9.81}{${f(p.l, 1)} \cos ${f(p.th)}°}}$ rad/s = ${u(c.w, "rad/s")}.`, 3, c.w, 1),
      ans(tx`d) $F = \frac{${f(p.m, 1)} * 9.81}{\cos ${f(p.th)}°}$ N = ${u(c.F, "N")}.`, 3, c.F, 2),
    ];
  },
};

// ---------------------------------------------------------------- 15 Space station

const RE = 6371e3;
const station = (p: P) => {
  const R = (p.D * 1000) / 2;
  const w = Math.sqrt((p.k * g) / R);
  const r = RE / Math.sqrt(p.k);
  const v = Math.sqrt(p.k * g * r);
  return { R, w, revDay: (w * 86400) / (2 * Math.PI), vt: w * R, h: r - RE, r, v, T: (2 * Math.PI * r) / v };
};

export const t15: Twin = {
  id: "p02-t15",
  sheet: 2,
  num: "15",
  title: "Space station",
  skill: "rotating station; orbit",
  lecture: L7,
  usesG: true,
  params: { D: { min: 0.6, max: 2, step: 0.1 }, k: { min: 0.6, max: 0.95, step: 0.05 }, c: { min: 0, max: 3, step: 1 } },
  sheetValues: { D: 1.1, k: 0.9 },
  prompt: (p) => tx`A proposed space station consists of a circular tube that rotates about its center, similar to a tubular bicycle tire. The diameter of the station is ${f(p.D, 1)} km. Assume that the gravitational attraction of the station itself is negligible and that the sensation of artificial gravity is caused entirely by the station’s rotation.`,
  parts: [
    forces("a) Draw a free-body diagram of a person standing on the inner surface of the rotating station. Identify the force responsible for the person’s centripetal acceleration.", "the person", [
      force("W", "Weight mg, towards the floor", "Gravity is negligible out here; the “weight” you feel is the floor pushing on you."),
      force("N", "Normal force from the floor, towards the centre", undefined, "Something must push the person towards the centre: what touches them?"),
      force("cf", "Centrifugal force, outwards", NO_CENTRIFUGAL),
      force("cp", "Centripetal force, towards the centre (an extra force)", NO_CENTRIPETAL),
    ], ["N"]),
    {
      kind: "expr",
      label: (p) => tx`b) Apply Newton’s second law to derive an expression for the required angular velocity if the person is to experience an apparent acceleration of ${f(p.k, 2)} g. Use the station’s radius $R$.`,
      lhs: "ω =",
      unit: "rad/s",
      symbols: { g: { unit: "m/s^2", range: [9, 10] }, R: { unit: "m", range: [100, 2000] } },
      answer: (p) => `sqrt(${p.k}*g/R)`,
      slips: (p) => [[`sqrt(${p.k}*g*R)`, "From F_N = m ω² R = m a: ω² = a/R, divide by R."], [`${p.k}*g/R`, "That’s ω²: take the square root."]],
    },
    {
      kind: "number",
      label: "c) Calculate the required rotation speed in revolutions per day.",
      unit: "rev/day",
      answer: (p) => station(p).revDay,
      slips: (p) => [[station(p).revDay / Math.SQRT2, "Use the radius, half the diameter."]],
    },
    { kind: "number", label: "c) Calculate the tangential speed of a person standing on the inner surface.", unit: "m/s", signless: true, answer: (p) => station(p).vt, slips: (p) => [[station(p).vt * Math.SQRT2, "Use the radius, half the diameter."]] },
    {
      kind: "number",
      label: "d) Suppose the diameter of the station is doubled while its rotation speed remains unchanged. What apparent acceleration would a person experience?",
      unit: "m/s^2",
      answer: (p) => 2 * p.k * g,
      slips: (p) => [[4 * p.k * g, "a = ω² R is linear in R: doubling R doubles a."], [p.k * g * Math.SQRT2, "a = ω² R is linear in R: doubling R doubles a."]],
    },
    choice((p) => tx`d) How must the rotation speed change to restore the original ${f(p.k, 2)} g?`, (p) => p.c, () => [
      [tx`Divide it by $\sqrt{2}$: $\omega = \sqrt{a/R}$, and $R$ doubled.`],
      [tx`Halve it.`, "Halving ω quarters ω²; with R doubled, a would drop to half the target."],
      [tx`Multiply it by $\sqrt{2}$.`, "A larger station needs a slower rotation for the same a = ω² R."],
      [tx`Keep it: the diameter does not matter.`, "a = ω² R grows with R at the same ω."],
    ]),
    {
      kind: "expr",
      label: "e) Consider a satellite orbiting Earth in a circular orbit. Starting from Newton’s law of universal gravitation and the centripetal-force equation, derive an expression for the orbital speed in terms of Earth’s mass M and the orbital radius r.",
      lhs: "v =",
      unit: "m/s",
      symbols: { G: { unit: "N*m^2/kg^2", range: [6.6e-11, 6.7e-11] }, M: { unit: "kg", range: [5e24, 7e24] }, r: { unit: "m", range: [6.5e6, 4e7] } },
      answer: () => "sqrt(G*M/r)",
      slips: () => [["sqrt(2*G*M/r)", "That’s the escape speed; for a circle G M m/r² = m v²/r gives v² = G M/r."], ["G*M/r", "That’s v²: take the square root."]],
    },
    {
      kind: "number",
      label: (p) => tx`f) At what altitude above Earth’s surface would the gravitational acceleration be ${f(p.k, 2)} g? (Use $R_E$ = 6371 km.)`,
      unit: "km",
      answer: (p) => station(p).h / 1000,
      slips: (p) => [[(RE / p.k - RE) / 1000, "Gravity falls off like 1/r²: r = R_E/√(a/g), not R_E/(a/g)."], [station(p).r / 1000, "That’s the radius of the orbit; the altitude is measured from the surface."]],
    },
    { kind: "number", label: "f) Assuming a circular orbit at this altitude, calculate the satellite’s orbital speed.", unit: "km/s", answer: (p) => station(p).v / 1000 },
    { kind: "number", label: "f) … and its orbital period.", unit: "min", answer: (p) => station(p).T / 60 },
  ],
  hints: [
    () => tx`In the station, the floor’s normal force is the centripetal force: $F_N = m \omega^2 R$, and the person feels it as weight. For the satellite, gravity is the centripetal force.`,
    () => tx`Apparent acceleration $a = \omega^2 R$ with $R$ = half the diameter; $v = \omega R$. Gravity falls off like $\frac{1}{r^2}$: $g(r) = g \frac{R_E^2}{r^2}$, and $G M = g R_E^2$.`,
    (p) => tx`Set up, unsolved: $\omega^2 R = ${f(p.k, 2)} g$; $\frac{G M m}{r^2} = \frac{m v^2}{r}$; $g \frac{R_E^2}{r^2} = ${f(p.k, 2)} g$; $T = \frac{2 \pi r}{v}$.`,
  ],
  steps: (p) => {
    const s = station(p);
    return [
      st(tx`a) Only the floor’s normal force acts, pointing to the centre: it is the centripetal force.`),
      ansExpr(tx`b) $F_N = m \omega^2 R = m * ${f(p.k, 2)} g$, so $\omega = \sqrt{\frac{${f(p.k, 2)} g}{R}}$.`, 1, `sqrt(${p.k}*g/R)`),
      ans(tx`c) $R$ = ${f(s.R)} m: $\omega = \sqrt{\frac{${f(p.k, 2)} * 9.81}{${f(s.R)}}}$ rad/s = ${u(s.w, "rad/s", 4)}; × $\frac{86400}{2\pi}$ = ${u(s.revDay, "rev/day", 4)}.`, 2, s.revDay),
      ans(tx`c) $v = \omega R$ = ${u(s.vt, "m/s")}.`, 3, s.vt),
      ans(tx`d) Same $\omega$, $R$ doubled: $a = \omega^2 (2R)$ = ${n(2 * p.k, 3)} g = ${u(2 * p.k * g, "m/s^2")}.`, 4, 2 * p.k * g),
      ans(tx`d) To get back to ${f(p.k, 2)} g, $\omega^2$ must halve: divide $\omega$ by $\sqrt{2}$.`, 5, p.c % 4),
      ansExpr(tx`e) $\frac{G M m}{r^2} = \frac{m v^2}{r}$ gives $v = \sqrt{\frac{G M}{r}}$.`, 6, "sqrt(G*M/r)"),
      ans(tx`f) $g \frac{R_E^2}{r^2} = ${f(p.k, 2)} g$: $r = \frac{R_E}{\sqrt{${f(p.k, 2)}}}$ = ${u(s.r / 1000, "km", 5)}, altitude ${u(s.h / 1000, "km")}.`, 7, s.h / 1000),
      ans(tx`f) $v = \sqrt{\frac{G M}{r}} = \sqrt{${f(p.k, 2)} g r}$ = ${u(s.v / 1000, "km/s")}.`, 8, s.v / 1000),
      ans(tx`f) $T = \frac{2 \pi r}{v}$ = ${u(s.T, "s", 4)} = ${u(s.T / 60, "min")}.`, 9, s.T / 60),
    ];
  },
  ranges: { 2: [500, 5000], 3: [40, 140], 7: [150, 1900], 8: [6.5, 8], 9: [85, 140] },
};

export const set02b: Twin[] = [t09, t10, t11, t12, t13, t14, t15];
