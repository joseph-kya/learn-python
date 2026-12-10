// Set 02 (linear dynamics), twins of problems 1–8. Wording and notation follow the sheet; only the numbers change.
import type { P, Twin } from "../types.ts";
import { arrow, circle, dot, hatch, line, rect, svgFig, sym, text } from "../svg.ts";
import { NO_MA_FORCE, NO_MOTION_FORCE, ans, ansExpr, choice, deg, distinct, f, force, forces, g, hyp, n, rad, st, tx, u } from "./kit.ts";

const L8 = "8 Newton's Laws and Forces";
const L9 = "9 Free-Body Diagrams and Friction";

// ---------------------------------------------------------------- 1 Ice Hockey

const aC = (p: P) => (p.F3 * Math.cos(rad(p.th)) - p.F2) / p.m;

export const t01: Twin = {
  id: "p02-t01",
  sheet: 2,
  num: "1",
  title: "Ice Hockey",
  skill: "net force, slanted force",
  lecture: L8,
  params: { m: { min: 0.15, max: 0.4, step: 0.05 }, F1: { min: 2, max: 8, step: 0.5 }, F2: { min: 0.5, max: 4, step: 0.5 }, F3: { min: 0.5, max: 3.5, step: 0.5 }, th: { pick: [15, 20, 25, 35, 40, 45, 50] } },
  sheetValues: { m: 0.2, F1: 4, F2: 2, F3: 1, th: 30 },
  valid: (p) => p.F2 < p.F1 && Math.abs(p.F3 * Math.cos(rad(p.th)) - p.F2) > 0.15 && Math.abs(p.F3 - p.F2) > 0.15 && Math.abs(p.F3 * Math.sin(rad(p.th)) - p.F2) > 0.15,
  prompt: (p) => tx`Consider an ice-hockey disc with a mass of $m$ = ${f(p.m, 2)} kg moving in one dimension along the x-axis over ice without any friction.

- a) One force $\vec{F}_1$ = ${f(p.F1, 1)} N facing in the positive direction acting on the disc.
- b) Next to $\vec{F}_1$, an opposing force $\vec{F}_2$ = ${f(p.F2, 1)} N acts upon the disc as well.
- c) $F_1$ no longer acts on the disc, but $F_2$ and an additional third force $\vec{F}_3$ with a magnitude of ${f(p.F3, 1)} N in the positive direction, under an angle of $\theta$ = ${f(p.th)}° downwards into the ice.

What is the acceleration of the disc in each case? Start by drawing a diagram of the disc and a free-body diagram.`,
  parts: [
    forces("Free-body diagram of the disc in case c): which forces act on it?", "the disc", [
      force("W", "Weight F_G = mg, down"),
      force("F1", "F₁, in +x", "F₁ no longer acts in case c)."),
      force("N", "Normal force F_N from the ice, up", undefined, "The ice pushes back on the disc: what keeps it from sinking in?"),
      force("fr", "Friction from the ice, against the motion", "The ice is frictionless here."),
      force("F2", "F₂, in −x"),
      force("mv", "Force of motion, along the velocity", NO_MOTION_FORCE),
      force("F3", "F₃, forwards and down into the ice"),
    ], ["W", "N", "F2", "F3"]),
    { kind: "number", label: "a) The acceleration with $\\vec{F}_1$ alone.", axis: "x positive in the direction of F₁", unit: "m/s^2", answer: (p) => p.F1 / p.m, slips: (p) => [[p.F1 * p.m, "Newton’s second law: a = F/m, divide by the mass."]] },
    {
      kind: "number",
      label: "b) The acceleration with $\\vec{F}_1$ and $\\vec{F}_2$.",
      unit: "m/s^2",
      answer: (p) => (p.F1 - p.F2) / p.m,
      slips: (p) => [[(p.F1 + p.F2) / p.m, "F₂ opposes F₁: subtract it."]],
    },
    {
      kind: "number",
      label: "c) The acceleration with $\\vec{F}_2$ and $\\vec{F}_3$.",
      unit: "m/s^2",
      answer: aC,
      slips: (p) => distinct(aC(p), [
        [(p.F3 * Math.sin(rad(p.th)) - p.F2) / p.m, "sin and cos swapped: the component along the ice is F₃ cos θ (θ is measured from the ice)."],
        [(p.F3 - p.F2) / p.m, "Only the horizontal component of F₃ pushes the disc along x: F₃ cos θ."],
        [(p.F3 * Math.cos(rad(p.th)) + p.F2) / p.m, "F₂ points in −x: subtract it."],
      ]),
    },
  ],
  hints: [
    () => tx`Newton’s second law along x: $\sum F_x = m a_x$. Only components along the ice count; the vertical ones are balanced by the normal force.`,
    () => tx`Take +x in the direction of $F_1$. $F_2$ is negative. $F_3$ is tilted by $\theta$ below the ice line, so its x-component is $F_3 \cos\theta$ and its y-component presses into the ice.`,
    () => tx`Set up, unsolved: a) $F_1 = m a$; b) $F_1 - F_2 = m a$; c) $F_3 \cos\theta - F_2 = m a$.`,
  ],
  steps: (p) => {
    const fx = p.F3 * Math.cos(rad(p.th));
    return [
      st(tx`FBD in c): weight $mg$ down, normal force $F_N$ up, $F_2$ in −x, $F_3$ forwards and down. No friction, and $F_1$ is gone.`),
      ans(tx`a) $a = \frac{F_1}{m} = \frac{${f(p.F1, 1)}}{${f(p.m, 2)}}$ m/s² = ${u(p.F1 / p.m, "m/s^2")}.`, 1, p.F1 / p.m),
      ans(tx`b) $a = \frac{F_1 - F_2}{m} = \frac{${f(p.F1, 1)} - ${f(p.F2, 1)}}{${f(p.m, 2)}}$ m/s² = ${u((p.F1 - p.F2) / p.m, "m/s^2")}.`, 2, (p.F1 - p.F2) / p.m),
      ans(tx`c) $F_{3x} = F_3 \cos\theta$ = ${f(p.F3, 1)} × cos ${f(p.th)}° N = ${u(fx, "N", 4)}; $a = \frac{${n(fx, 4)} - ${f(p.F2, 1)}}{${f(p.m, 2)}}$ m/s² = ${u(aC(p), "m/s^2")}${aC(p) < 0 ? " (in −x: the disc slows down or moves back)" : ""}.`, 3, aC(p)),
    ];
  },
  ranges: { 1: [4, 60], 2: [1, 60], 3: [0.3, 30] },
};

// ---------------------------------------------------------------- 2 Newton's Law

export const t02: Twin = {
  id: "p02-t02",
  sheet: 2,
  num: "2",
  title: "Newton’s Law",
  skill: "braking: Newton + kinematics",
  lecture: L8,
  usesG: true,
  params: { k: { min: 20, max: 40, step: 1 }, m: { min: 50, max: 95, step: 1 }, v: { min: 60, max: 130, step: 5 }, c1: { min: 0, max: 3, step: 1 }, c2: { min: 0, max: 2, step: 1 } },
  sheetValues: { k: 30, m: 65, v: 95 },
  prompt: (p) => tx`Assume that a person experiences a constant deceleration with a magnitude of ${f(p.k)} g during an automobile braking maneuver. Consider a person with a mass of ${f(p.m)} kg whose initial speed is ${f(p.v)} km/h.`,
  parts: [
    forces("a) Draw a free-body diagram of the person during the deceleration.", "the person", [
      force("W", "Weight F_G = mg, down"),
      force("mv", "Force of motion, forwards", NO_MOTION_FORCE),
      force("N", "Normal force from the seat, up"),
      force("ma", "Inertial force m·a, forwards", NO_MA_FORCE),
      force("belt", "Force from the seat belt, backwards", undefined, "Something must slow the person down: which force points against the motion?"),
    ], ["W", "N", "belt"]),
    {
      kind: "number",
      label: "a) Assuming the net force is horizontal, calculate its magnitude using Newton’s second law.",
      unit: "N",
      signless: true,
      answer: (p) => p.m * p.k * g,
      slips: (p) => [[p.m * p.k, `${f(p.k)} g means ${f(p.k)} × 9.81 m/s²: multiply by g.`]],
    },
    {
      kind: "number",
      label: "b) Using the equations of motion, determine the stopping distance if the person is brought to rest at this constant deceleration.",
      unit: "m",
      answer: (p) => (p.v / 3.6) ** 2 / (2 * p.k * g),
    },
    choice("c) Why does the stopping distance decrease when the magnitude of the deceleration increases?", (p) => p.c1, () => [
      [tx`From $v_0^2 = 2 a d$: $d = \frac{v_0^2}{2a}$, so for the same $v_0$ the distance falls like $\frac{1}{a}$.`],
      [tx`A larger deceleration means a smaller initial speed.`, "The initial speed is given and the same in both cases; only a changes."],
      [tx`$d = \frac{1}{2} a t^2$ grows with $a$, so it must be the time that shrinks the distance.`, "That law is for starting from rest; here v₀ is fixed and the time-free law v₀² = 2ad links d and a directly."],
      [tx`The person’s mass gets smaller under a large deceleration.`, "The mass does not change; it does not even enter the stopping distance."],
    ]),
    {
      kind: "number",
      label: "d) How much time does it take for the person to come to rest?",
      unit: "s",
      answer: (p) => p.v / 3.6 / (p.k * g),
    },
    choice("d) How is this time related to the stopping distance?", (p) => p.c2, () => [
      [tx`$d = \frac{v_0}{2} t$: at constant deceleration the average speed is $\frac{v_0}{2}$.`],
      [tx`$d = v_0 t$: the person keeps the initial speed until the stop.`, "The speed drops steadily from v₀ to 0, so the average is v₀/2, not v₀."],
      [tx`$d = a t$.`, "Check the units: a·t is a speed, not a distance."],
    ]),
  ],
  hints: [
    () => tx`Newton’s second law gives the net force: $F = m a$. The motion is uniformly decelerated (UALM), so the time-free law and $v = v_0 - a t$ apply.`,
    (p) => tx`Convert: $v_0$ = ${f(p.v)} km/h ÷ 3.6, $a$ = ${f(p.k)} × 9.81 m/s². The net force on the person comes from the seat belt; seat and gravity cancel vertically.`,
    () => tx`Set up, unsolved: $F = m a$; $0 = v_0^2 - 2 a d$; $0 = v_0 - a t$.`,
  ],
  steps: (p) => {
    const v0 = p.v / 3.6;
    const a = p.k * g;
    return [
      st(tx`FBD: weight down and the seat’s normal force up cancel; the belt pulls backwards and is the net force.`),
      st(tx`$v_0$ = ${f(p.v)} ÷ 3.6 m/s = ${u(v0, "m/s", 4)}; $a$ = ${f(p.k)} × 9.81 m/s² = ${u(a, "m/s^2", 4)}.`),
      ans(tx`a) $F = m a$ = ${f(p.m)} kg × ${n(a, 4)} m/s² = ${u(p.m * a, "N")} = ${u((p.m * a) / 1000, "kN")}.`, 1, p.m * a),
      ans(tx`b) $d = \frac{v_0^2}{2a} = \frac{${n(v0, 4)}^2}{2 * ${n(a, 4)}}$ m = ${u((v0 * v0) / (2 * a), "m")}.`, 2, (v0 * v0) / (2 * a)),
      ans(tx`c) $d = \frac{v_0^2}{2a}$: double the deceleration, half the distance.`, 3, p.c1 % 4),
      ans(tx`d) $t = \frac{v_0}{a} = \frac{${n(v0, 4)}}{${n(a, 4)}}$ s = ${u(v0 / a, "s")}.`, 4, v0 / a),
      ans(tx`d) Check: $\frac{v_0}{2} t$ = ${n(v0 / 2, 4)} m/s × ${n(v0 / a, 3)} s = ${u((v0 * v0) / (2 * a), "m")}, the stopping distance.`, 5, p.c2 % 3),
    ];
  },
  ranges: { 1: [8000, 40000], 2: [0.3, 4], 4: [0.03, 0.25] },
};

// ---------------------------------------------------------------- 3 Newton's Law - 2D Blocks

const blocksFig = () => {
  const body =
    hatch(20, 80, 200, 80) +
    line(200, 80, 200, 200, "fig-ground") +
    rect(60, 48, 70, 32) +
    text(95, 69, sym("m", "1"), "middle", "fig-label") +
    circle(210, 70, 10) +
    dot(210, 70, 2) +
    line(130, 60, 210, 60, "fig-ink") +
    line(220, 70, 220, 140, "fig-ink") +
    rect(204, 140, 32, 34) +
    text(220, 162, sym("m", "2"), "middle", "fig-label");
  return svgFig(260, 210, body, "Block 1 on a smooth horizontal surface, connected by a rope over a pulley to block 2 hanging vertically.");
};

export const t03: Twin = {
  id: "p02-t03",
  sheet: 2,
  num: "3",
  title: "Newton’s Law - 2D Blocks",
  skill: "two blocks, rope, pulley",
  lecture: L9,
  usesG: true,
  params: { m1: { min: 5, max: 20, step: 1 }, m2: { min: 2, max: 12, step: 1 } },
  sheetValues: { m1: 13, m2: 6 },
  valid: (p) => p.m1 !== p.m2,
  prompt: (p) => tx`In Fig. 1 block 1 is shown with the mass $m_1$ = ${f(p.m1)} kg resting on a smooth surface. Block 2 with mass $m_2$ = ${f(p.m2)} kg is connected to block 1 with a rope and is hanging in a vertical direction.`,
  figure: blocksFig,
  parts: [
    forces("a) Draw the force diagram for block 1.", "block 1", [
      force("W1", "Weight F_G1 = m₁g, down"),
      force("fr", "Friction from the surface, backwards", "The surface is smooth: no friction."),
      force("N1", "Normal force F_N from the surface, up"),
      force("W2", "Weight of block 2, down", "Block 2’s weight acts on block 2; block 1 only feels it through the rope."),
      force("T", "Rope force F_R, towards the pulley", undefined, "Block 1 is pulled along: by what?"),
    ], ["W1", "N1", "T"]),
    forces("a) Draw the force diagram for block 2.", "block 2", [
      force("T", "Rope force F_R, up"),
      force("N2", "Normal force, up", "Block 2 hangs freely: nothing supports it from below."),
      force("W2", "Weight F_G2 = m₂g, down"),
      force("ma", "Force m₂a, down", NO_MA_FORCE),
    ], ["T", "W2"]),
    {
      kind: "number",
      label: "b) Compute the acceleration of the system.",
      unit: "m/s^2",
      signless: true,
      answer: (p) => (p.m2 * g) / (p.m1 + p.m2),
      slips: (p) => [
        [(p.m2 * g) / p.m1, "Both blocks are accelerated: divide by m₁ + m₂."],
        [g, "Block 2 doesn’t fall freely: the rope holds it back."],
      ],
    },
    {
      kind: "number",
      label: "b) Compute the tension force in the rope.",
      unit: "N",
      answer: (p) => (p.m1 * p.m2 * g) / (p.m1 + p.m2),
      slips: (p) => [[p.m2 * g, "That’s the weight of block 2; the rope pulls less, because block 2 accelerates downwards."]],
    },
  ],
  hints: [
    () => tx`Newton’s second law for each block separately, along its direction of motion. The rope is light and does not stretch: both blocks have the same $a$, and $F_R$ is the same at both ends.`,
    () => tx`Block 1: only the rope force pulls it along (smooth surface; weight and normal force cancel). Block 2: weight down, rope force up.`,
    () => tx`Set up, unsolved: $F_R = m_1 a$; $m_2 g - F_R = m_2 a$.`,
  ],
  steps: (p) => {
    const a = (p.m2 * g) / (p.m1 + p.m2);
    return [
      st(tx`Block 1: $F_{G1}$ down, $F_N$ up (they cancel), rope force $F_R$ towards the pulley. Block 2: $F_{G2}$ down, $F_R$ up.`),
      ans(tx`b) Add the two equations: $m_2 g = (m_1 + m_2) a$, so $a = \frac{${f(p.m2)} * 9.81}{${f(p.m1)} + ${f(p.m2)}}$ m/s² = ${u(a, "m/s^2")}.`, 2, a),
      ans(tx`b) $F_R = m_1 a$ = ${f(p.m1)} kg × ${n(a, 4)} m/s² = ${u(p.m1 * a, "N")} (less than $m_2 g$ = ${u(p.m2 * g, "N")}).`, 3, p.m1 * a),
    ];
  },
  ranges: { 2: [0.5, 8], 3: [10, 120] },
};

// ---------------------------------------------------------------- 4 Newton's Law - 2D Ring

const ringR = (p: P): [number, number] => [p.FA * Math.cos(rad(p.aA)) + p.FC * Math.cos(rad(p.aC)), p.FA * Math.sin(rad(p.aA)) + p.FC * Math.sin(rad(p.aC))];
const ringB = (p: P) => {
  const [x, y] = ringR(p);
  return { mag: hyp(x, y), dir: ((deg(Math.atan2(-y, -x)) % 360) + 360) % 360, back: ((deg(Math.atan2(y, x)) % 360) + 360) % 360 };
};

export const t04: Twin = {
  id: "p02-t04",
  sheet: 2,
  num: "4",
  title: "Newton’s Law - 2D Ring",
  skill: "2D equilibrium of three forces",
  lecture: L8,
  params: { FA: { min: 120, max: 260, step: 10 }, aA: { min: 15, max: 75, step: 5 }, FC: { min: 80, max: 220, step: 10 }, aC: { min: 100, max: 170, step: 5 }, c: { min: 0, max: 3, step: 1 } },
  sheetValues: { FA: 200, aA: 35, FC: 150, aC: 140 },
  valid: (p) => ringB(p).mag > 40,
  prompt: (p) => tx`Three students are pulling on a ring using three ropes attached to it. The ring remains stationary due to the forces acting on it.
The first student pulls with a force of $F_A$ = ${f(p.FA)} N at an angle of ${f(p.aA)}° above the positive x-axis. The second student pulls with a force of $F_C$ = ${f(p.FC)} N at an angle of ${f(p.aC)}° measured counterclockwise from the positive x-axis.
Determine the magnitude and direction of the force $F_B$ that the third student must apply to keep the ring in equilibrium. Assume that all forces act in the same horizontal plane.
What would happen if the third student suddenly released the rope? In which direction would the ring initially accelerate, and why?`,
  parts: [
    {
      kind: "vector",
      label: tx`a) The magnitude and direction of $F_B$.`,
      axis: "θ_B counter-clockwise from the +x axis",
      fields: [
        { label: "F_B", unit: "N", answer: (p) => ringB(p).mag, slips: (p) => distinct(ringB(p).mag, [[p.FA + p.FC, "Forces add as vectors, not as numbers: add the components."]]) },
        { label: "θ_B", unit: "deg", angle: true, abs: 0.3, answer: (p) => ringB(p).dir, slips: (p) => [[ringB(p).back, "That’s the direction of F_A + F_C; F_B must point the opposite way to cancel it."]] },
      ],
    },
    choice("b) If the third student suddenly released the rope, in which direction would the ring initially accelerate, and why?", (p) => p.c, (p) => [
      [tx`Along $\vec{F}_A + \vec{F}_C$, at ${n(ringB(p).back, 3)}° (opposite to the old $\vec{F}_B$): that sum is now the net force, and $\vec{a}$ points along the net force.`],
      [tx`Along the old $\vec{F}_B$, at ${n(ringB(p).dir, 3)}°.`, "F_B is gone. What is left is F_A + F_C, which is exactly −F_B."],
      [tx`Nowhere: the ring was at rest, so it stays at rest.`, "At rest only while the net force is zero. Without F_B the net force is F_A + F_C ≠ 0."],
      [tx`Along $\vec{F}_A$, the larger pull.`, "Both remaining forces act: the ring accelerates along their vector sum."],
    ]),
  ],
  hints: [
    () => tx`Equilibrium (Newton’s first law): the vector sum of all forces is zero, $\vec{F}_A + \vec{F}_B + \vec{F}_C = \vec{0}$.`,
    () => tx`Resolve $\vec{F}_A$ and $\vec{F}_C$ into x- and y-components ($F \cos\alpha$, $F \sin\alpha$). $\vec{F}_B$ is minus their sum. Mind the quadrant when you take the angle.`,
    (p) => tx`Set up, unsolved: $F_{Bx} = -(${f(p.FA)} \cos ${f(p.aA)}° + ${f(p.FC)} \cos ${f(p.aC)}°)$ N; $F_{By} = -(${f(p.FA)} \sin ${f(p.aA)}° + ${f(p.FC)} \sin ${f(p.aC)}°)$ N.`,
  ],
  steps: (p) => {
    const [x, y] = ringR(p);
    const b = ringB(p);
    return [
      st(tx`$\vec{F}_A + \vec{F}_C$ = (${n(x, 4)}, ${n(y, 4)}) N, so $\vec{F}_B$ = (${n(-x, 4)}, ${n(-y, 4)}) N.`),
      ans(tx`a) $F_B = \sqrt{${n(x, 4)}^2 + ${n(y, 4)}^2}$ N = ${u(b.mag, "N")}.`, 0, b.mag, 0),
      ans(tx`a) Direction: the components put $\vec{F}_B$ in the ${-x >= 0 ? (-y >= 0 ? "first" : "fourth") : -y >= 0 ? "second" : "third"} quadrant, $\theta_B$ = ${u(b.dir, "deg", 4)} from +x.`, 0, b.dir, 1),
      ans(tx`b) Without $\vec{F}_B$ the net force is $\vec{F}_A + \vec{F}_C$, of size ${u(b.mag, "N")} at ${u(b.back, "deg")}: the ring starts to accelerate that way.`, 1, p.c % 4),
    ];
  },
  ranges: { 0: [40, 480] },
};

// ---------------------------------------------------------------- 5 Equilibrium - Suspended Weight

// sin θ_max = s; the strings are nearly horizontal (θ < θ_max) when m > W / (2 s g)
const SUSP = [
  { s: 1 / 4, ang: "14.5", c: "2W/g", cm: tx`\frac{2W}{g}` },
  { s: 1 / 3, ang: "19.5", c: "3W/(2g)", cm: tx`\frac{3W}{2g}` },
  { s: 3 / 5, ang: "36.9", c: "5W/(6g)", cm: tx`\frac{5W}{6g}` },
  { s: 2 / 3, ang: "41.8", c: "3W/(4g)", cm: tx`\frac{3W}{4g}` },
];

export const t05: Twin = {
  id: "p02-t05",
  sheet: 2,
  num: "5",
  title: "Equilibrium - Suspended Weight",
  skill: "equilibrium, strings over pulleys",
  lecture: L9,
  params: { s: { min: 0, max: 3, step: 1 }, c1: { min: 0, max: 3, step: 1 }, c2: { min: 0, max: 2, step: 1 } },
  prompt: (p) => tx`A metal object with a weight of $W$ is suspended by two identical strings. Each string passes over an ideal, frictionless pulley and is attached to a block of mass $m$. The system is in static equilibrium.
Let $\theta$ denote the angle between each string and the horizontal direction.
For the strings to be considered nearly horizontal, the angle must satisfy $\theta < ${SUSP[p.s].ang}°$ ($\sin\theta < ${n(SUSP[p.s].s, 3)}$).`,
  parts: [
    choice("a) Which of the following conditions must the mass m satisfy?", (p) => p.c1, (p) => {
      const c = SUSP[p.s].cm;
      return [
        [tx`$m > ${c}$`],
        [tx`$m < \frac{W}{2g}$`, "Then even vertical strings (2mg) could not hold W: no equilibrium at all."],
        [tx`$\frac{W}{2g} < m < ${c}$`, "In that range there is an equilibrium, but the strings are steeper than the limit."],
        [tx`$m < ${c}$`, "Lighter blocks give steeper strings: sin θ = W/(2mg) grows as m shrinks."],
      ];
    }),
    choice("b) What happens to the angle θ as the mass m increases?", (p) => p.c2, () => [
      [tx`θ decreases: $\sin\theta = \frac{W}{2 m g}$, so a larger tension $m g$ needs a smaller vertical share to carry $W$.`],
      [tx`θ increases: heavier blocks pull the strings down.`, "The blocks pull along the strings, over the pulleys; what holds W is the vertical part 2mg sin θ, so sin θ must shrink."],
      [tx`θ stays the same: it is fixed by the pulleys.`, "The angle adjusts until 2 m g sin θ = W."],
    ]),
  ],
  hints: [
    () => tx`Static equilibrium of the metal object. Ideal pulleys: the tension in each string equals the hanging block’s weight, $m g$.`,
    () => tx`Each string pulls on the object with $m g$ at angle $\theta$ above the horizontal. The horizontal parts cancel; the vertical parts carry $W$.`,
    () => tx`Set up, unsolved: $2 m g \sin\theta = W$, then impose $\sin\theta < \sin\theta_{max}$ (and $\sin\theta <= 1$).`,
  ],
  steps: (p) => [
    st(tx`Vertical balance at the object: $2 m g \sin\theta = W$, so $\sin\theta = \frac{W}{2 m g}$.`),
    ans(tx`a) $\sin\theta < ${n(SUSP[p.s].s, 3)}$ means $\frac{W}{2 m g} < ${n(SUSP[p.s].s, 3)}$, i.e. $m > \frac{W}{${n(2 * SUSP[p.s].s, 3)} g} = ${SUSP[p.s].cm}$.`, 0, p.c1 % 4),
    ans(tx`b) As $m$ grows, $\frac{W}{2 m g}$ shrinks, so $\theta$ shrinks: the strings become more and more horizontal (but never exactly, since $W > 0$).`, 1, p.c2 % 3),
  ],
};

// ---------------------------------------------------------------- 6 Rooftop Jump

export const t06: Twin = {
  id: "p02-t06",
  sheet: 2,
  num: "6",
  title: "Rooftop Jump",
  skill: "landing: support force",
  lecture: L8,
  usesG: true,
  params: { H: { min: 2, max: 4.5, step: 0.1 }, s: { min: 0.4, max: 0.9, step: 0.05 }, m: { min: 35, max: 55, step: 1 }, c: { min: 0, max: 2, step: 1 } },
  sheetValues: { H: 2.8, s: 0.7, m: 42 },
  prompt: (p) => tx`A person jumps from the roof of a house ${f(p.H, 1)} m above the ground. Upon landing, he bends his knees so that his torso decelerates over an approximate vertical distance of ${f(p.s, 2)} m. The mass of his torso, excluding his legs, is ${f(p.m)} kg. Assume that air resistance is negligible and that the acceleration of the torso is constant during deceleration.`,
  parts: [
    forces("a) Draw a free-body diagram of the torso during deceleration. Identify all forces acting on it.", "the torso", [
      force("legs", "Force from the legs, up", undefined, "Something stops the torso: what pushes it from below?"),
      force("ground", "Normal force from the ground, up", "The ground pushes on the feet, not on the torso; the legs pass it on."),
      force("W", "Weight F_G = mg, down"),
      force("air", "Air resistance, up", "Air resistance is negligible here."),
      force("ma", "Force of the impact m·a, down", NO_MA_FORCE),
    ], ["W", "legs"]),
    { kind: "number", label: "b) Determine the speed of the torso immediately before the person’s feet strike the ground.", unit: "m/s", signless: true, answer: (p) => Math.sqrt(2 * g * p.H), slips: (p) => [[2 * g * p.H, "That’s v²: take the square root."]] },
    {
      kind: "number",
      label: "c) Apply Newton’s second law to calculate the magnitude of the average upward force exerted by the legs on the torso during deceleration.",
      unit: "N",
      answer: (p) => p.m * g * (1 + p.H / p.s),
      slips: (p) => [
        [(p.m * g * p.H) / p.s, "That’s only the net force m·a; the legs must also carry the weight: F = m(g + a)."],
        [p.m * g * (p.H / p.s - 1), "Sign: the net force is up, so F_legs − mg = m·a, i.e. F_legs = m(g + a)."],
      ],
    },
    { kind: "number", label: "d) Calculate the magnitude of the torso’s deceleration.", unit: "m/s^2", signless: true, answer: (p) => (g * p.H) / p.s },
    choice("d) Why is the force exerted by the legs greater than the gravitational force acting on the torso?", (p) => p.c, () => [
      [tx`The net force must point up to decelerate the falling torso, so the legs must push harder than gravity pulls: $F_{legs} = m g + m a$.`],
      [tx`Because the torso is heavier while it moves.`, "Mass and weight do not change with speed."],
      [tx`Because the ground pushes on the torso as well.`, "The ground touches only the feet. On the torso, the legs push up and gravity pulls down."],
    ]),
    { kind: "number", label: "e) Calculate the ratio of the force exerted by the legs to the weight of the torso.", unit: "", answer: (p) => 1 + p.H / p.s, slips: (p) => [[p.H / p.s, "That’s a/g; the legs carry the weight too: F/(mg) = 1 + a/g."]] },
  ],
  hints: [
    () => tx`Two phases. Free fall from the roof (UALM with $g$), then a constant deceleration over the knee bend, where Newton’s second law gives the leg force.`,
    () => tx`Free fall gives the landing speed. Over the bend, the time-free law gives the deceleration. On the torso act only its weight (down) and the legs’ push (up); the net force points up.`,
    (p) => tx`Set up, unsolved (up positive in the bend): $v^2 = 2 g * ${f(p.H, 1)}$ m; $0 = v^2 - 2 a * ${f(p.s, 2)}$ m; $F_{legs} - m g = m a$.`,
  ],
  steps: (p) => {
    const v = Math.sqrt(2 * g * p.H);
    const a = (g * p.H) / p.s;
    const F = p.m * (g + a);
    return [
      st(tx`FBD of the torso: weight $m g$ down, push of the legs up. The ground acts on the feet only.`),
      ans(tx`b) $v = \sqrt{2 g H} = \sqrt{2 * 9.81 * ${f(p.H, 1)}}$ m/s = ${u(v, "m/s")}.`, 1, v),
      ans(tx`d) $a = \frac{v^2}{2 s} = \frac{${n(v * v, 4)}}{2 * ${f(p.s, 2)}}$ m/s² = ${u(a, "m/s^2")} (about ${n(a / g, 3)} g).`, 3, a),
      ans(tx`c) $F_{legs} = m (g + a)$ = ${f(p.m)} kg × (9.81 + ${n(a, 4)}) m/s² = ${u(F, "N")}.`, 2, F),
      ans(tx`d) The legs carry the weight and, on top, give the net upward force $m a$ that stops the torso.`, 4, p.c % 3),
      ans(tx`e) $\frac{F_{legs}}{m g} = 1 + \frac{a}{g} = 1 + \frac{H}{s}$ = ${n(1 + p.H / p.s, 3)}: the legs push about ${n(1 + p.H / p.s, 2)} times the torso’s weight.`, 5, 1 + p.H / p.s),
    ];
  },
  ranges: { 1: [5, 10], 2: [900, 6500], 3: [15, 120], 5: [2, 13] },
};

// ---------------------------------------------------------------- 7 Car Charm

export const t07: Twin = {
  id: "p02-t07",
  sheet: 2,
  num: "7",
  title: "Car Charm",
  skill: "hanging mass, accelerating frame",
  lecture: L9,
  usesG: true,
  params: { v: { min: 12, max: 35, step: 1 }, t: { min: 3, max: 9, step: 0.5 }, c: { min: 0, max: 2, step: 1 } },
  sheetValues: { v: 25, t: 6 },
  prompt: (p) => tx`An object of mass m hangs from a string attached to your rearview mirror. While you decelerate uniformly from ${f(p.v)} m/s to rest in ${f(p.t, 1)} s, you observe that the string makes an angle with the vertical.`,
  parts: [
    forces("a) Draw a free-body diagram of the object.", "the object", [
      force("W", "Weight F_G = mg, down"),
      force("fwd", "Force pushing it towards the windshield", "In the road’s frame no force pushes it forwards: it tends to keep its velocity, and the string must slow it down."),
      force("T", "String force F_R, along the string", undefined, "What holds the object up and slows it down?"),
      force("air", "Air resistance", "There is no wind inside the car; neglect it."),
    ], ["W", "T"]),
    {
      kind: "expr",
      label: "a) Apply Newton’s second law in the horizontal and vertical directions to derive an expression for the angle θ in terms of the car’s acceleration a (its size) and the gravitational acceleration g.",
      lhs: "θ =",
      unit: "",
      symbols: { a: { unit: "m/s^2", range: [0.5, 8] }, g: { unit: "m/s^2", range: [9, 10] } },
      answer: () => "atan(a/g)",
      slips: () => [
        ["atan(g/a)", "That’s the angle with the horizontal; θ is measured from the vertical."],
        ["asin(a/g)", "Divide the two equations: F_R sin θ = m a and F_R cos θ = m g give tan θ = a/g."],
      ],
    },
    { kind: "number", label: "b) Calculate the magnitude of the car’s acceleration.", axis: "x in the direction of travel: a is negative", unit: "m/s^2", signless: true, answer: (p) => p.v / p.t },
    { kind: "number", label: "c) Determine the angle θ between the string and the vertical.", unit: "deg", answer: (p) => deg(Math.atan(p.v / p.t / g)), slips: (p) => [[90 - deg(Math.atan(p.v / p.t / g)), "That’s the angle with the horizontal."]] },
    choice("c) Does the object tilt toward the windshield or toward the rear of the car?", (p) => p.c, () => [
      [tx`Toward the windshield: the string must pull the object backwards to decelerate it, so it hangs forward of the vertical.`],
      [tx`Toward the rear: the deceleration throws it back.`, "That happens when you speed up. When braking, the net force must point backwards, so the string slants backwards from the object to the mirror: the object sits forward."],
      [tx`Neither: a uniform deceleration keeps it vertical.`, "A vertical string could not give the horizontal force m·a that slows the object down."],
    ]),
  ],
  hints: [
    () => tx`The object moves with the car, so it has the car’s acceleration. Newton’s second law in the road’s frame: only weight and string force act on it.`,
    () => tx`Resolve the string force: $F_R \cos\theta$ vertically balances $m g$, $F_R \sin\theta$ horizontally gives $m a$. The car’s acceleration follows from $v = v_0 + a t$.`,
    () => tx`Set up, unsolved: $F_R \sin\theta = m a$; $F_R \cos\theta - m g = 0$; $0 = v_0 + a t$.`,
  ],
  steps: (p) => {
    const a = p.v / p.t;
    return [
      st(tx`FBD: weight $m g$ down, string force $F_R$ along the string, tilted by $\theta$ from the vertical.`),
      ansExpr(tx`a) Divide $F_R \sin\theta = m a$ by $F_R \cos\theta = m g$: $\tan\theta = \frac{a}{g}$, so $\theta = \arctan\frac{a}{g}$ (independent of $m$).`, 1, "atan(a/g)"),
      ans(tx`b) $a = \frac{0 - ${f(p.v)}}{${f(p.t, 1)}}$ m/s² = −${u(a, "m/s^2")}: size ${u(a, "m/s^2")}, pointing backwards.`, 2, a),
      ans(tx`c) $\theta = \arctan\frac{${n(a, 4)}}{9.81}$ = ${u(deg(Math.atan(a / g)), "deg")}.`, 3, deg(Math.atan(a / g))),
      ans(tx`c) The net force on the object points backwards, so the string slants backwards from the object up to the mirror: the object hangs towards the windshield.`, 4, p.c % 3),
    ];
  },
  ranges: { 2: [1, 12], 3: [5, 51] },
};

// ---------------------------------------------------------------- 8 Lowering a sewer inspection robot

const sewerFig = () => {
  const body =
    circle(150, 30, 12) +
    dot(150, 30, 2.5) +
    line(140, 23, 60, 120, "fig-ink") +
    line(162, 30, 162, 110, "fig-ink") +
    arrow(80, 96, 66, 113, "fig-accent") +
    text(86, 112, sym("T"), "start", "fig-label") +
    rect(140, 110, 60, 34) +
    text(170, 132, "robot", "middle", "fig-small") +
    rect(120, 144, 100, 6, "fig-rod") +
    hatch(20, 200, 280, 200) +
    arrow(240, 120, 240, 160, "fig-orange") +
    text(248, 145, sym("a"), "start", "fig-label");
  return svgFig(300, 215, body, "A robot on a platform hangs from a rope over a pulley and is lowered with acceleration a.");
};

export const t08: Twin = {
  id: "p02-t08",
  sheet: 2,
  num: "8",
  title: "Lowering a sewer inspection robot",
  skill: "lowering on a rope, tension",
  lecture: L9,
  usesG: true,
  params: { m: { min: 200, max: 420, step: 10 }, a: { min: 0.4, max: 1.5, step: 0.1 }, Fm: { min: 100, max: 400, step: 10 }, H: { min: 6, max: 16, step: 1 } },
  sheetValues: { m: 300, a: 0.8, Fm: 150, H: 10 },
  prompt: (p) => tx`One usage of robots is to perform inspection tasks in environments that might be dangerous or unhealthy for humans, e.g., sewers. In order to bring an inspection robot down in the canal, we can lower it from a manhole using a pulley system. Consider the pulley system in Figure 2. The robot (mass = ${f(p.m)} kg) stands on the platform being lowered down, and is equipped with a motor that can apply a force $F_m$ to control the descent. The rope has a tension $T$, and the robot is accelerating downwards at $a$ = ${f(p.a, 1)} m s⁻². The total height to be traveled is ${f(p.H)} m.`,
  figure: sewerFig,
  parts: [
    forces("a) Draw a free-body diagram (ignore the mass of the platform).", "the robot", [
      force("W", "Weight F_G = mg, down"),
      force("T", "Rope tension T, up"),
      force("ma", "Force m·a, down", NO_MA_FORCE),
      force("Fm", "Motor force F_m, up", undefined, "The robot controls its descent itself: with which force?"),
      force("floor", "Normal force from the canal floor, up", "It hangs in the shaft; it does not touch the floor yet."),
    ], ["W", "T", "Fm"]),
    {
      kind: "number",
      label: (p) => tx`b) Determine the tension on the rope $T$ if the robot applies an upward force of ${f(p.Fm)} N.`,
      unit: "N",
      answer: (p) => p.m * (g - p.a) - p.Fm,
      slips: (p) => [
        [p.m * (g + p.a) - p.Fm, "Sign: the robot accelerates downwards, so the upward forces are smaller than the weight: mg − T − F_m = m a."],
        [p.m * (g - p.a), "The motor’s upward force carries part of the load too: subtract it."],
        [p.m * (g - p.a) + p.Fm, "The motor pushes up, like the rope: T = m(g − a) − F_m."],
      ],
    },
    {
      kind: "number",
      label: "c) After descending halfway, the motor fails. The pulley system prevents free falling. What is the tension now, if the robot continues to descend at a constant speed?",
      unit: "N",
      answer: (p) => p.m * g,
      slips: (p) => [[p.m * (g - p.a), "At constant speed a = 0: the rope carries the whole weight."]],
    },
    {
      kind: "number",
      label: "d) Calculate the descending speed.",
      unit: "m/s",
      signless: true,
      answer: (p) => Math.sqrt(p.a * p.H),
      slips: (p) => [[Math.sqrt(2 * p.a * p.H), "The motor fails halfway: the robot accelerates over H/2 only."]],
    },
  ],
  hints: [
    () => tx`Newton’s second law for the robot, with the platform’s mass ignored. Then kinematics (UALM from rest) for the speed reached at the halfway point.`,
    () => tx`On the robot: weight down; rope tension and motor force up. With the axis pointing down, $m g$ is positive and $T$, $F_m$ are negative. Constant speed means zero acceleration.`,
    (p) => tx`Set up, unsolved: b) $m g - T - F_m = m a$; c) $m g - T = 0$; d) $v^2 = 2 a \frac{${f(p.H)} m}{2}$.`,
  ],
  steps: (p) => {
    const T = p.m * (g - p.a) - p.Fm;
    const v = Math.sqrt(p.a * p.H);
    return [
      st(tx`FBD (axis down): weight $m g$ = ${u(p.m * g, "N", 4)} down, rope tension $T$ up, motor force $F_m$ up.`),
      ans(tx`b) $T = m (g - a) - F_m$ = ${f(p.m)} × (9.81 − ${f(p.a, 1)}) N − ${f(p.Fm)} N = ${u(T, "N", 4)}.`, 1, T),
      ans(tx`c) Constant speed: $a = 0$ and no motor, so $T = m g$ = ${u(p.m * g, "N", 4)}.`, 2, p.m * g),
      ans(tx`d) From rest over $\frac{H}{2}$ = ${f(p.H / 2, 1)} m: $v = \sqrt{2 a \frac{H}{2}} = \sqrt{${f(p.a, 1)} * ${f(p.H)}}$ m/s = ${u(v, "m/s")}, kept from then on.`, 3, v),
    ];
  },
  ranges: { 1: [1000, 4000], 2: [1900, 4200], 3: [1.4, 5] },
};

export const set02a: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08];
