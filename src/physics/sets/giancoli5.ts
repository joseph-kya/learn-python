// Giancoli Practice G5: conceptual traps in the spirit of Giancoli's "MisConceptual Questions" (Ch. 2–9).
// Each twin is a one-tap choice whose wrong options name a common misconception, mostly with a short numeric follow-up.
// Original questions written for this course; the numbers and settings are seeded.
import type { ChoicePart, Label, P, Twin } from "../types.ts";
import { arrow, circle, hatch, line, path, rect, svgFig, text } from "../svg.ts";
import { ans, distinct, f, g, n, rad, rot, tx, u } from "./kit.ts";
import { CH2, CH3 } from "./giancoli1.ts";
import { CH4, CH5 } from "./giancoli2.ts";
import { CH7, CH8 } from "./giancoli3.ts";
import { CH9 } from "./giancoli4.ts";

/** [option text, reason shown when this wrong option is picked, numeric value the option stands for]. */
type Opt = [text: string, reason?: string, value?: number];

/** A one-tap choice; the first item is the right one, and the seeded `k(p)` moves it to position k. */
function mcq(label: Label, k: (p: P) => number, items: (p: P) => Opt[], numeric = false): ChoicePart {
  const order = (p: P) => rot(items(p), k(p));
  return {
    kind: "choice",
    label,
    options: (p) => order(p).map((x) => x[0]),
    reasons: (p) => order(p).map((x) => x[1]),
    answer: (p) => ((k(p) % items(p).length) + items(p).length) % items(p).length,
    ...(numeric ? { optionValues: (p: P) => order(p).map((x) => x[2] ?? NaN) } : {}),
  };
}

const K = { k: { pick: [0, 1, 2, 3] } };
const pos = (p: P) => p.k;
/** Letter of the right option, for the worked step. */
const letter = (p: P) => "ABCD"[p.k];

// ---------------------------------------------------------------- 1 Truck meets car

export const t01: Twin = {
  id: "g05-t01",
  sheet: 105,
  num: "1",
  title: "Truck Meets Car",
  skill: "Newton’s third law in a collision",
  lecture: CH4,
  params: { ...K, mT: { min: 8000, max: 20000, step: 1000 }, mc: { min: 900, max: 1500, step: 50 }, vT: { min: 10, max: 25, step: 1 }, vc: { min: 10, max: 30, step: 1 } },
  prompt: (p) =>
    tx`A ${f(p.mT)} kg truck moving at ${u(p.vT, "m/s")} collides head-on with a ${f(p.mc)} kg car moving at ${u(p.vc, "m/s")} in the opposite direction.`,
  figure: () =>
    svgFig(
      320,
      110,
      hatch(10, 80, 310, 80, 1) + rect(30, 34, 110, 46, "fig-box") + text(85, 62, "truck", "middle", "fig-label") + rect(200, 54, 70, 26, "fig-box") + text(235, 72, "car", "middle", "fig-label") + arrow(146, 46, 186, 46, "fig-accent") + arrow(276, 46, 236, 46, "fig-orange"),
      "A heavy truck and a small car approach each other head-on.",
    ),
  parts: [
    mcq("(a) During the collision, how does the force of the truck on the car compare with the force of the car on the truck?", pos, (p) => [
      ["They are equal in size and opposite in direction."],
      [`The truck’s force is about ${n(p.mT / p.mc, 2)} times larger.`, "Newton’s third law: the two forces are an action–reaction pair and always equal in size. The mass ratio shows up in the accelerations, not in the forces."],
      ["The car’s force is larger, because the car is damaged more.", "Damage follows the acceleration a = F/m, which is larger for the light car. The forces on the two vehicles are equal in size."],
      ["The faster vehicle exerts the larger force.", "Speeds do not enter: at every instant of contact the two forces form a third-law pair."],
    ]),
    {
      kind: "number",
      label: "(b) What is the ratio of the size of the car’s average acceleration to that of the truck during the collision?",
      unit: "",
      answer: (p) => p.mT / p.mc,
      slips: (p) => distinct(p.mT / p.mc, [[p.mc / p.mT, "Upside down: equal forces give a ∝ 1/m, so the light car has the larger acceleration."]]),
    },
  ],
  hints: [
    () => tx`Newton’s third law: if A pushes on B, B pushes on A with a force of the same size in the opposite direction, whatever the masses or speeds.`,
    () => tx`The two forces act on different bodies. Each body responds to the force on it according to its own mass: $a = F / m$.`,
    () => tx`Set up, unsolved: $F_{truck on car} = -F_{car on truck}$; $a_{car} / a_{truck} = (F / m_{car}) / (F / m_{truck})$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: the forces are a third-law pair, equal in size and opposite in direction, at every instant of the collision.`, 0, p.k),
    ans(tx`(b) Same force size, so $a_{car} / a_{truck} = m_{truck} / m_{car}$ = ${f(p.mT)} / ${f(p.mc)} = ${n(p.mT / p.mc, 3)}.`, 1, p.mT / p.mc),
  ],
  ranges: { 1: [5, 23] },
};

// ---------------------------------------------------------------- 2 Top of a vertical throw

export const t02: Twin = {
  id: "g05-t02",
  sheet: 105,
  num: "2",
  title: "At the Top of a Vertical Throw",
  skill: "velocity vs. acceleration at the turning point",
  lecture: CH2,
  usesG: true,
  params: { ...K, v0: { min: 8, max: 25, step: 0.5 } },
  prompt: (p) => tx`A ball is thrown straight up at ${u(p.v0, "m/s")}. Ignore air resistance.`,
  parts: [
    mcq("(a) At the very top of its flight, what are the ball’s velocity and acceleration?", pos, (p) => [
      ["v = 0 and a = 9.81 m/s² downward"],
      ["v = 0 and a = 0", "The velocity is zero only for an instant. Gravity still acts, so the velocity keeps changing, from upward to downward: a = g down."],
      ["v = 0 and a = 9.81 m/s² upward", "Gravity points down during the whole flight. On the way up the ball slows down precisely because a points against v."],
      [`v = ${n(p.v0 / 2, 3)} m/s and a = 9.81 m/s² downward`, "At the top the vertical velocity is zero, and a ball thrown straight up has no other velocity component."],
    ]),
    {
      kind: "number",
      label: "(b) How long after the throw does it reach the top?",
      unit: "s",
      answer: (p) => p.v0 / g,
      slips: (p) => [[(2 * p.v0) / g, "That’s the time for the whole flight, up and back down."]],
    },
  ],
  hints: [
    () => tx`Acceleration is the rate of change of velocity. A velocity that passes through zero is still changing.`,
    () => tx`In free flight the only force is gravity, so $a = -g$ (up positive) at every point of the path, the top included.`,
    () => tx`Set up, unsolved: $v(t) = v_0 - g t$; the top is where $v(t) = 0$; $a = dv/dt$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: $v = 0$ at the top, but $a = dv/dt = -g$ there as everywhere: 9.81 m/s² downward.`, 0, p.k),
    ans(tx`(b) $0 = v_0 - g t$, $t = v_0 / g$ = ${f(p.v0, 1)} / 9.81 s = ${u(p.v0 / g, "s")}.`, 1, p.v0 / g),
  ],
  ranges: { 1: [0.8, 2.6] },
};

// ---------------------------------------------------------------- 3 Work done by the normal force

export const t03: Twin = {
  id: "g05-t03",
  sheet: 105,
  num: "3",
  title: "Work Done by the Normal Force",
  skill: "a force perpendicular to the motion does no work",
  lecture: CH7,
  usesG: true,
  params: { ...K, m: { min: 2, max: 10, step: 0.5 }, th: { min: 15, max: 40, step: 1 }, d: { min: 1, max: 5, step: 0.5 } },
  prompt: (p) => tx`A ${f(p.m, 1)} kg block slides ${f(p.d, 1)} m down a frictionless ramp inclined at ${f(p.th)}°.`,
  parts: [
    mcq("(a) How much work does the normal force from the ramp do on the block?", pos, (p) => {
      const Nd = p.m * g * Math.cos(rad(p.th)) * p.d;
      return [
        ["Zero, because the normal force is perpendicular to the displacement."],
        [`m g cos θ · d = ${n(Nd, 3)} J`, "That would be its work if it pointed along the motion. N is perpendicular to the surface: W = N d cos 90° = 0."],
        [`m g sin θ · d = ${n(p.m * g * Math.sin(rad(p.th)) * p.d, 3)} J`, "That is the work done by gravity (through its component along the ramp)."],
        [`−m g cos θ · d = −${n(Nd, 3)} J`, "Negative work needs a force component against the motion; N has no component along the motion at all."],
      ];
    }),
    {
      kind: "number",
      label: "(b) How much work does gravity do on the block?",
      unit: "J",
      answer: (p) => p.m * g * p.d * Math.sin(rad(p.th)),
      slips: (p) => distinct(p.m * g * p.d * Math.sin(rad(p.th)), [[p.m * g * p.d, "Only the component of gravity along the path does work: m g d sin θ (the drop in height is d sin θ)."], [p.m * g * p.d * Math.cos(rad(p.th)), "sin and cos swapped: the component along the ramp is m g sin θ."]]),
    },
  ],
  hints: [
    () => tx`Work of a constant force: $W = F d \cos\varphi$, where $\varphi$ is the angle between the force and the displacement.`,
    () => tx`The normal force is perpendicular to the ramp; the block moves along the ramp. Gravity points straight down, at $90° - \theta$ to the ramp.`,
    () => tx`Set up, unsolved: $W_N = N d \cos 90°$; $W_g = m g d \cos(90° - \theta)$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: $\varphi$ = 90° between $\vec{N}$ and the displacement, so $W_N = N d \cos 90° = 0$.`, 0, p.k),
    ans(tx`(b) $W_g = m g d \sin\theta$ = ${f(p.m, 1)} × 9.81 × ${f(p.d, 1)} × sin ${f(p.th)}° J = ${u(p.m * g * p.d * Math.sin(rad(p.th)), "J")}.`, 1, p.m * g * p.d * Math.sin(rad(p.th))),
  ],
  ranges: { 1: [5, 320] },
};

// ---------------------------------------------------------------- 4 Which quantity survives the collision?

const MOM_ONLY = "Momentum is conserved; kinetic energy is not.";
const BOTH = "Both momentum and kinetic energy are conserved.";
const KE_ONLY = "Kinetic energy is conserved; momentum is not.";
const NEITHER = "Neither momentum nor kinetic energy is conserved.";
const kAfter = (p: P) => (p.el === 1 ? 0.5 * p.m1 * p.v1 ** 2 : (0.5 * (p.m1 * p.v1) ** 2) / (p.m1 + p.m2));

export const t04: Twin = {
  id: "g05-t04",
  sheet: 105,
  num: "4",
  title: "What Survives the Collision?",
  skill: "momentum vs. kinetic energy in collisions",
  lecture: CH9,
  params: { ...K, el: { pick: [0, 1] }, m1: { min: 0.2, max: 1, step: 0.1 }, m2: { min: 0.2, max: 1, step: 0.1 }, v1: { min: 0.5, max: 2.5, step: 0.1 } },
  prompt: (p) =>
    p.el === 1
      ? tx`On a level air track, a ${f(p.m1, 1)} kg glider moving at ${u(p.v1, "m/s")} hits a ${f(p.m2, 1)} kg glider at rest. Their ends carry springy magnetic bumpers, and the gliders bounce apart without any loss of kinetic energy.`
      : tx`On a level air track, a ${f(p.m1, 1)} kg glider moving at ${u(p.v1, "m/s")} hits a ${f(p.m2, 1)} kg glider at rest. Their ends carry putty, and the gliders stick together and move off as one.`,
  parts: [
    mcq("(a) Which statement is true for the system of the two gliders in this collision?", pos, (p) =>
      p.el === 1
        ? [
            [BOTH],
            [MOM_ONLY, "In this elastic collision the bumpers store and give back all the energy: kinetic energy is conserved too."],
            [KE_ONLY, "Momentum is conserved in every collision with no external force, elastic or not."],
            [NEITHER, "The track is frictionless and level: no external horizontal force, so momentum is conserved; and elastic means kinetic energy is too."],
          ]
        : [
            [MOM_ONLY],
            [BOTH, "Gliders that stick together lose kinetic energy (to heat and deformation of the putty). Only momentum is conserved."],
            [KE_ONLY, "It’s the other way round: momentum is always conserved without external forces; kinetic energy is lost when the gliders stick."],
            [NEITHER, "No external horizontal force acts during the collision, so momentum is conserved."],
          ],
    ),
    {
      kind: "number",
      label: "(b) The total kinetic energy of the gliders just after the collision.",
      unit: "J",
      answer: kAfter,
      slips: (p) =>
        distinct(kAfter(p), [
          p.el === 1
            ? [(0.5 * (p.m1 * p.v1) ** 2) / (p.m1 + p.m2), "That’s what sticking together would leave. An elastic collision keeps all the kinetic energy."]
            : [0.5 * p.m1 * p.v1 ** 2, "Sticking together turns part of the kinetic energy into other forms: use V = m₁v₁/(m₁ + m₂)."],
        ]),
    },
  ],
  hints: [
    () => tx`With no net external force, the total momentum of a system is conserved in every collision. Kinetic energy is conserved only in elastic collisions.`,
    () => tx`Gliders that stick together have the largest possible loss of kinetic energy (completely inelastic). Springy bumpers that bounce without loss make the collision elastic.`,
    () => tx`Set up, unsolved: $m_1 v_1 = m_1 v_1' + m_2 v_2'$ in both cases; sticking: $v_1' = v_2' = V$; elastic: also $\frac{1}{2} m_1 v_1^2 = \frac{1}{2} m_1 v_1'^2 + \frac{1}{2} m_2 v_2'^2$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: ${p.el === 1 ? BOTH : MOM_ONLY}`, 0, p.k),
    ans(
      p.el === 1
        ? tx`(b) Elastic: $K' = K = \frac{1}{2} m_1 v_1^2$ = ${u(kAfter(p), "J")}.`
        : tx`(b) $V = m_1 v_1 / (m_1 + m_2)$ = ${u((p.m1 * p.v1) / (p.m1 + p.m2), "m/s")}; $K' = \frac{1}{2} (m_1 + m_2) V^2$ = ${u(kAfter(p), "J")} (down from ${u(0.5 * p.m1 * p.v1 ** 2, "J")}).`,
      1,
      kAfter(p),
    ),
  ],
  ranges: { 1: [0.004, 3.2] },
};

// ---------------------------------------------------------------- 5 Which way does friction push?

export const t05: Twin = {
  id: "g05-t05",
  sheet: 105,
  num: "5",
  title: "Which Way Does Friction Push?",
  skill: "static friction drives forward motion",
  lecture: CH5,
  params: { ...K, s: { pick: [0, 1] }, mc: { min: 1000, max: 1600, step: 50 }, mr: { min: 55, max: 85, step: 1 }, a: { min: 1, max: 3, step: 0.1 } },
  prompt: (p) =>
    p.s === 0
      ? tx`A ${f(p.mc)} kg front-wheel-drive car pulls away from a traffic light on a level road with an acceleration of ${u(p.a, "m/s^2")}. Its tyres roll without slipping.`
      : tx`A ${f(p.mr)} kg sprinter leaves the starting line on a level track with an acceleration of ${u(p.a, "m/s^2")}. Her shoes do not slip on the track.`,
  parts: [
    mcq((p) => (p.s === 0 ? "(a) Which way does the friction force from the road on the driven tyres point?" : "(a) Which way does the friction force from the track on her planted shoe point?"), pos, () => [
      ["Forwards, in the direction of the acceleration."],
      ["Backwards, opposing the motion.", "Friction opposes slipping, not motion. The foot or tyre pushes the ground backwards; by the third law the ground pushes it forwards, and that is what speeds the body up."],
      ["There is none, because nothing slips.", "Static friction acts exactly when the surfaces do not slip: it is the grip."],
      ["Backwards, and it is kinetic friction μk N.", "Nothing slides over the ground, so the friction is static, and it points forwards."],
    ]),
    {
      kind: "number",
      label: "(b) How large is that friction force? (Ignore air resistance and rolling resistance.)",
      unit: "N",
      answer: (p) => (p.s === 0 ? p.mc : p.mr) * p.a,
      slips: (p) => distinct((p.s === 0 ? p.mc : p.mr) * p.a, [[(p.s === 0 ? p.mc : p.mr) * g, "That’s the weight. Static friction is whatever the motion needs, here m a, up to its maximum μs N."]]),
    },
  ],
  hints: [
    () => tx`Something external must push the body forwards to accelerate it. Friction opposes the relative slipping of the two surfaces, not the motion of the body.`,
    () => tx`Picture ice: the foot or tyre would slide backwards over the ground. Friction opposes that backward slip, so on the body it points forwards.`,
    () => tx`Set up, unsolved: horizontally, the only external force is friction, so $f = m a$ (in the direction of $a$).`,
  ],
  steps: (p) => {
    const F = (p.s === 0 ? p.mc : p.mr) * p.a;
    return [
      ans(tx`(a) Option ${letter(p)}: static friction points forwards; it is the only horizontal external force, and the body accelerates forwards.`, 0, p.k),
      ans(tx`(b) $f = m a$ = ${f(p.s === 0 ? p.mc : p.mr)} × ${n(p.a)} N = ${u(F, "N")}.`, 1, F),
    ];
  },
  ranges: { 1: [50, 5000] },
};

// ---------------------------------------------------------------- 6 Scale in an elevator

const LIFT = ["moving upwards and slowing down", "moving downwards and speeding up", "moving upwards and speeding up", "moving downwards and slowing down"];
/** Acceleration with up positive, for each state. */
const ay = (p: P) => (p.s < 2 ? -p.a : p.a);
const LESS = "Less than m g";
const MORE = "More than m g";
const EQUAL = "Exactly m g";
const ZERO = "Zero";

export const t06: Twin = {
  id: "g05-t06",
  sheet: 105,
  num: "6",
  title: "The Scale in the Elevator",
  skill: "apparent weight follows acceleration, not velocity",
  lecture: CH4,
  usesG: true,
  params: { ...K, s: { pick: [0, 0, 1, 2, 3] }, m: { min: 50, max: 95, step: 1 }, a: { min: 0.5, max: 3, step: 0.1 } },
  prompt: (p) => tx`A ${f(p.m)} kg passenger stands on a scale in an elevator that is ${LIFT[p.s]}, at a rate of ${u(p.a, "m/s^2")}.`,
  parts: [
    mcq("(a) Compared with the passenger’s weight m g, the scale reads:", pos, (p) => {
      const less = ay(p) < 0;
      const wrongDir = less
        ? "The direction of motion does not matter; the acceleration does. Here it points down, so the floor pushes less than the weight."
        : "The direction of motion does not matter; the acceleration does. Here it points up, so the floor pushes more than the weight.";
      return [
        [less ? LESS : MORE],
        [less ? MORE : LESS, wrongDir],
        [EQUAL, "Only at rest or at constant velocity (a = 0). The elevator is accelerating."],
        [ZERO, "Zero only in free fall (a = g downwards)."],
      ];
    }),
    {
      kind: "number",
      label: "(b) What does the scale read?",
      unit: "N",
      answer: (p) => p.m * (g + ay(p)),
      slips: (p) => distinct(p.m * (g + ay(p)), [[p.m * (g - ay(p)), "Check the direction of the acceleration: speeding up means a along v, slowing down means a against v."]]),
    },
  ],
  hints: [
    () => tx`The scale reads the normal force. Newton’s second law for the passenger involves the acceleration, not the velocity.`,
    () => tx`Speeding up: the acceleration points along the velocity. Slowing down: it points against the velocity. Take up as positive.`,
    () => tx`Set up, unsolved: $N - m g = m a_y$, with $a_y = +a$ or $-a$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: ${LIFT[p.s]} means the acceleration points ${ay(p) < 0 ? "down" : "up"}, so $N$ ${ay(p) < 0 ? "<" : ">"} $m g$.`, 0, p.k),
    ans(tx`(b) $N = m (g + a_y)$ = ${f(p.m)} × (9.81 ${ay(p) < 0 ? "−" : "+"} ${n(p.a)}) N = ${u(p.m * (g + ay(p)), "N")} (weight ${u(p.m * g, "N")}).`, 1, p.m * (g + ay(p))),
  ],
  ranges: { 1: [300, 1250] },
};

// ---------------------------------------------------------------- 7 Dropped or thrown?

export const t07: Twin = {
  id: "g05-t07",
  sheet: 105,
  num: "7",
  title: "Dropped or Thrown?",
  skill: "independence of horizontal and vertical motion",
  lecture: CH3,
  usesG: true,
  params: { ...K, H: { min: 5, max: 80, step: 1 }, v: { min: 3, max: 25, step: 0.5 } },
  prompt: (p) =>
    tx`From the top of a cliff ${f(p.H)} m above level ground, one ball is simply released while, at the same instant, an identical ball is thrown horizontally at ${u(p.v, "m/s")}. Ignore air resistance.`,
  figure: (p) => {
    const top = 30;
    const base = 160;
    let d = `M60 ${top}`;
    for (let i = 1; i <= 20; i++) {
      const s = i / 20;
      d += ` L${(60 + 200 * s).toFixed(1)} ${(top + (base - top) * s * s).toFixed(1)}`;
    }
    return svgFig(
      320,
      180,
      rect(10, top, 50, base - top, "fig-support") + line(10, top, 60, top, "fig-ground") + line(60, top, 60, base, "fig-ground") + hatch(60, base, 310, base, 1) + line(66, top, 66, base, "fig-grid", true) + path(d, "fig-curve", true) + circle(66, top - 6, 5, "fig-fill fig-accent") + circle(76, top - 6, 5, "fig-fill fig-orange") + arrow(84, top - 6, 116, top - 6, "fig-orange") + text(30, 100, `${f(p.H)} m`, "middle", "fig-small"),
      "One ball is dropped from a cliff while another is thrown horizontally from the same point.",
    );
  },
  parts: [
    mcq("(a) Which ball reaches the ground first?", pos, () => [
      ["Both reach the ground at the same time."],
      ["The dropped ball.", "The horizontal velocity does not change the vertical motion: both start with zero vertical velocity and fall with acceleration g."],
      ["The thrown ball, because it moves faster.", "Its extra speed is horizontal. Vertically both balls start from rest and fall the same height with the same acceleration."],
      ["It depends on how fast the ball is thrown.", "Any horizontal speed gives the same fall time √(2H/g) when air resistance is ignored."],
    ]),
    { kind: "number", label: "(b) How long does each ball take to reach the ground?", unit: "s", answer: (p) => Math.sqrt((2 * p.H) / g), slips: (p) => [[Math.sqrt(p.H / g), "H = ½ g t², so t = √(2H/g)."]] },
    { kind: "number", label: "(c) How far from the foot of the cliff does the thrown ball land?", unit: "m", answer: (p) => p.v * Math.sqrt((2 * p.H) / g) },
  ],
  hints: [
    () => tx`In projectile motion the horizontal and vertical motions are independent: gravity acts only vertically.`,
    () => tx`Compare the two balls’ vertical motions: same starting height, same initial vertical velocity (zero), same acceleration.`,
    () => tx`Set up, unsolved: $H = \frac{1}{2} g t^2$ for both; $x = v t$ for the thrown ball.`,
  ],
  steps: (p) => {
    const t = Math.sqrt((2 * p.H) / g);
    return [
      ans(tx`(a) Option ${letter(p)}: identical vertical motions (start at rest vertically, acceleration $g$), so identical fall times.`, 0, p.k),
      ans(tx`(b) $t = \sqrt{2 H / g}$ = √(2 × ${f(p.H)} / 9.81) s = ${u(t, "s")} for both.`, 1, t),
      ans(tx`(c) $x = v t$ = ${f(p.v, 1)} × ${n(t, 4)} m = ${u(p.v * t, "m")}.`, 2, p.v * t),
    ];
  },
  ranges: { 1: [1, 4.1], 2: [3, 110] },
};

// ---------------------------------------------------------------- 8 At the top of a projectile’s path

export const t08: Twin = {
  id: "g05-t08",
  sheet: 105,
  num: "8",
  title: "At the Top of the Arc",
  skill: "projectile: constant horizontal velocity, constant acceleration",
  lecture: CH3,
  usesG: true,
  params: { ...K, v0: { min: 12, max: 30, step: 0.5 }, al: { min: 25, max: 70, step: 1 } },
  valid: (p) => Math.abs(p.al - 45) >= 3,
  prompt: (p) => tx`A ball is kicked at ${u(p.v0, "m/s")}, ${f(p.al)}° above the horizontal, over level ground. Ignore air resistance.`,
  parts: [
    mcq("(a) At the highest point of its path, which describes the ball’s velocity and acceleration?", pos, () => [
      ["Velocity horizontal, v₀ cos α; acceleration g, straight down."],
      ["Velocity zero; acceleration zero.", "Only the vertical velocity component vanishes at the top. The horizontal component v₀ cos α never changes, and gravity still acts."],
      ["Velocity horizontal, v₀ cos α; acceleration zero.", "Gravity acts throughout the flight: a = g downwards at every point, the top included."],
      ["Velocity zero; acceleration g, straight down.", "The horizontal velocity component v₀ cos α is constant during the whole flight, so the speed at the top is not zero."],
    ]),
    {
      kind: "number",
      label: "(b) How fast is the ball moving at the top?",
      unit: "m/s",
      answer: (p) => p.v0 * Math.cos(rad(p.al)),
      slips: (p) => distinct(p.v0 * Math.cos(rad(p.al)), [[p.v0 * Math.sin(rad(p.al)), "That’s the initial vertical component, which is zero at the top. The horizontal component v₀ cos α remains."]]),
    },
  ],
  hints: [
    () => tx`With no air resistance, the only force is gravity: the acceleration is $g$ downwards at every point of the flight.`,
    () => tx`No horizontal force means the horizontal velocity never changes. At the top the vertical velocity is momentarily zero.`,
    () => tx`Set up, unsolved: $v_x = v_0 \cos\alpha$ (constant); $v_y = v_0 \sin\alpha - g t$, zero at the top; $\vec{a} = (0, -g)$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: at the top $v_y = 0$, $v_x = v_0 \cos\alpha$, and $\vec{a} = (0, -g)$ throughout.`, 0, p.k),
    ans(tx`(b) $v = v_x = v_0 \cos\alpha$ = ${f(p.v0, 1)} × cos ${f(p.al)}° m/s = ${u(p.v0 * Math.cos(rad(p.al)), "m/s")}.`, 1, p.v0 * Math.cos(rad(p.al))),
  ],
  ranges: { 1: [4, 28] },
};

// ---------------------------------------------------------------- 9 Tension in a rope

export const t09: Twin = {
  id: "g05-t09",
  sheet: 105,
  num: "9",
  title: "Tension in a Rope",
  skill: "tension equals the pull at each end, not the sum",
  lecture: CH4,
  params: { ...K, F: { min: 100, max: 900, step: 10 }, sc: { pick: [0, 1] } },
  prompt: (p) =>
    p.sc === 0
      ? tx`In a tug-of-war, two teams pull on the ends of a light rope in opposite directions, each with a force of ${f(p.F)} N. Nobody moves.`
      : tx`One end of a light rope is tied to a wall. A team pulls horizontally on the other end with a force of ${f(p.F)} N. Nothing moves.`,
  figure: (p) =>
    svgFig(
      320,
      90,
      line(70, 45, 250, 45, "fig-ink") +
        (p.sc === 0 ? arrow(70, 45, 20, 45, "fig-accent") + text(40, 36, `${f(p.F)} N`, "middle", "fig-small") : rect(50, 15, 20, 60, "fig-support") + hatch(70, 15, 70, 75, -1)) +
        arrow(250, 45, 300, 45, "fig-accent") +
        text(280, 36, `${f(p.F)} N`, "middle", "fig-small"),
      p.sc === 0 ? "A rope pulled at both ends with equal forces." : "A rope tied to a wall and pulled at its free end.",
    ),
  parts: [
    mcq(
      "What is the tension in the rope?",
      pos,
      (p) => [
        [`${f(p.F)} N`, undefined, p.F],
        [`${f(2 * p.F)} N`, "Tension is the pull each end transmits, not the sum of the two pulls. A wall pulling back gives exactly the same rope as a second team.", 2 * p.F],
        ["0 N, because the two forces cancel", "The forces on the rope do cancel (net force zero, no acceleration), but each piece of rope is still being stretched by the force at its ends.", 0],
        [`${f(p.F / 2)} N`, "Nothing halves the pull: every piece of a light rope transmits the full force at its end.", p.F / 2],
      ],
      true,
    ),
  ],
  hints: [
    () => tx`The tension at a point is the force with which the rope on one side of the point pulls on the rope on the other side.`,
    () => tx`Cut the rope anywhere and look at one piece. It is at rest, so the forces on it balance.`,
    () => tx`Set up, unsolved: for the piece between the cut and one end, $T - F = 0$.`,
  ],
  steps: (p) => [ans(tx`Option ${letter(p)}: a piece of rope at rest has $T - F = 0$, so $T = F$ = ${f(p.F)} N. ${p.sc === 0 ? "The second team plays the role of a wall." : `The wall pulls back with the same ${f(p.F)} N.`}`, 0, p.k)],
};

// ---------------------------------------------------------------- 10 Compress the spring further

export const t10: Twin = {
  id: "g05-t10",
  sheet: 105,
  num: "10",
  title: "Compress the Spring Further",
  skill: "spring energy scales with x²",
  lecture: CH8,
  params: { ...K, c: { pick: [2, 3] }, ks: { min: 200, max: 800, step: 50 }, x: { min: 3, max: 10, step: 1 }, m: { min: 0.1, max: 0.5, step: 0.05 } },
  prompt: (p) =>
    tx`A spring gun ($k$ = ${f(p.ks)} N/m) is compressed by ${f(p.x)} cm and fires a ${f(p.m, 2)} kg ball horizontally along a frictionless track. Then it is compressed by ${f(p.c)} times as much, ${f(p.c * p.x)} cm.`,
  parts: [
    mcq(
      (p) => tx`(a) Compared with the first compression, the energy stored in the spring is now:`,
      pos,
      (p) => [
        [`${f(p.c ** 2)} times as large`, undefined, p.c ** 2],
        [`${f(p.c)} times as large`, "The spring force grows as you compress it, so the energy is not proportional to x: U = ½ k x² grows with the square.", p.c],
        [`${f(p.c ** 3)} times as large`, "U = ½ k x²: the square, not the cube, of the compression.", p.c ** 3],
        [`√${f(p.c)} ≈ ${n(Math.sqrt(p.c), 3)} times as large`, "More compression stores more energy, by the factor (x₂/x₁)², not its square root.", Math.sqrt(p.c)],
      ],
      true,
    ),
    {
      kind: "number",
      label: "(b) How fast does the ball leave the gun after the larger compression?",
      unit: "m/s",
      answer: (p) => ((p.c * p.x) / 100) * Math.sqrt(p.ks / p.m),
      slips: (p) => [[((p.c ** 2 * p.x) / 100) * Math.sqrt(p.ks / p.m), "The energy grows by c², but the speed only by c: v ∝ √U ∝ x."]],
    },
  ],
  hints: [
    () => tx`The energy stored in a spring compressed by $x$ is $U = \frac{1}{2} k x^2$, the area under the force–compression line.`,
    () => tx`Compare the two energies as a ratio; $k$ cancels. On a frictionless track all of that energy becomes kinetic energy of the ball.`,
    () => tx`Set up, unsolved: $U_2 / U_1 = (x_2 / x_1)^2$; $\frac{1}{2} k x_2^2 = \frac{1}{2} m v_2^2$.`,
  ],
  steps: (p) => {
    const v = ((p.c * p.x) / 100) * Math.sqrt(p.ks / p.m);
    return [
      ans(tx`(a) Option ${letter(p)}: $U_2 / U_1 = (${f(p.c)} x)^2 / x^2$ = ${f(p.c ** 2)}.`, 0, p.k),
      ans(tx`(b) $v_2 = x_2 \sqrt{k / m}$ = ${n((p.c * p.x) / 100, 3)} × √(${f(p.ks)} / ${f(p.m, 2)}) m/s = ${u(v, "m/s")}: ${f(p.c)} times the first speed, not ${f(p.c ** 2)} times.`, 1, v),
    ];
  },
  ranges: { 1: [1, 60] },
};

// ---------------------------------------------------------------- 11 Bounce or stick?

export const t11: Twin = {
  id: "g05-t11",
  sheet: 105,
  num: "11",
  title: "Bounce or Stick?",
  skill: "impulse = change of momentum, a bounce reverses it",
  lecture: CH9,
  params: { ...K, m: { min: 0.1, max: 0.5, step: 0.05 }, v: { min: 3, max: 12, step: 0.5 }, e: { min: 0.5, max: 0.9, step: 0.05 } },
  prompt: (p) =>
    tx`Two balls of the same mass, ${f(p.m, 2)} kg, hit a wall head-on at the same speed, ${u(p.v, "m/s")}. The clay ball sticks to the wall; the rubber ball bounces straight back at ${u(p.e * p.v, "m/s")}.`,
  parts: [
    mcq("(a) Which ball receives the larger impulse from the wall?", pos, () => [
      ["The rubber ball."],
      ["The clay ball, because it stops completely.", "Stopping removes the momentum m v. Bouncing removes it and then gives momentum in the opposite direction, so the change is larger."],
      ["Both receive the same impulse.", "Same momentum before, different momentum after: the change of momentum, and so the impulse, differs."],
      ["Neither: the wall does not move, so it gives no impulse.", "Impulse is ∫F dt. The wall pushes for a short time, so the impulse is not zero, even though the wall does no work."],
    ]),
    {
      kind: "number",
      label: "(b) How large is the impulse on the rubber ball?",
      unit: "N*s",
      answer: (p) => p.m * p.v * (1 + p.e),
      slips: (p) => [
        [p.m * p.v * (1 - p.e), "The final velocity points the other way: Δp = m(e v) − m(−v) = m v (1 + e)."],
        [p.m * p.v, "That is the clay ball’s impulse. The rubber ball also needs momentum m e v back the other way."],
      ],
    },
  ],
  hints: [
    () => tx`The impulse on a body equals its change of momentum, $\vec{J} = \Delta\vec{p} = m \vec{v}_f - m \vec{v}_i$. Velocity has a direction.`,
    () => tx`Take the direction away from the wall as positive: the incoming velocity is $-v$. The clay ball ends at 0; the rubber ball ends at $+e v$.`,
    () => tx`Set up, unsolved: $J_{clay} = m(0) - m(-v)$; $J_{rubber} = m(e v) - m(-v)$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: $J_{clay} = m v$ = ${u(p.m * p.v, "N*s")}, $J_{rubber} = m v (1 + e)$, larger.`, 0, p.k),
    ans(tx`(b) $J = m (e v) - m (-v)$ = ${f(p.m, 2)} × (${n(p.e * p.v, 3)} + ${f(p.v, 1)}) N·s = ${u(p.m * p.v * (1 + p.e), "N*s")}.`, 1, p.m * p.v * (1 + p.e)),
  ],
  ranges: { 1: [0.4, 12] },
};

// ---------------------------------------------------------------- 12 The exploding shell

const shell = (p: P) => {
  const R = (p.v0 ** 2 * Math.sin(2 * rad(p.al))) / g;
  return { R, xB: (R * (1 - p.fr / 2)) / (1 - p.fr) };
};

export const t12: Twin = {
  id: "g05-t12",
  sheet: 105,
  num: "12",
  title: "The Exploding Shell",
  skill: "internal forces don’t change the centre-of-mass motion",
  lecture: CH9,
  usesG: true,
  params: { ...K, v0: { min: 20, max: 40, step: 1 }, al: { min: 30, max: 60, step: 1 }, fr: { pick: [0.5, 0.4, 0.6, 0.25] } },
  prompt: (p) =>
    tx`A shell is fired at ${u(p.v0, "m/s")}, ${f(p.al)}° above the horizontal, over level ground. At the top of its path it explodes into two fragments. Fragment A, with ${f(p.fr * 100)} % of the mass, has zero velocity just after the explosion and falls straight down. Ignore air resistance.`,
  figure: (p) => {
    const base = 160;
    const R = shell(p).R;
    const k = 120 / R;
    const top = base - (R / 4) * Math.tan(rad(p.al)) * k; // apex height R tan α / 4
    const ox = 20;
    const d = `M${ox} ${base} Q${ox + (R / 2) * k} ${(2 * top - base).toFixed(1)} ${ox + R * k} ${base}`;
    return svgFig(
      320,
      180,
      hatch(10, base, 310, base, 1) + path(d, "fig-curve", true) + line(ox + (R / 2) * k, top, ox + (R / 2) * k, base, "fig-orange", true) + circle(ox + (R / 2) * k, top, 6, "fig-fill fig-orange") + text(ox + (R / 2) * k + 10, top - 6, "explodes", "start", "fig-small") + text(ox + (R / 2) * k - 8, (top + base) / 2, "A", "end", "fig-label"),
      "A shell follows a parabola and explodes at the top; fragment A falls straight down.",
    );
  },
  parts: [
    mcq("(a) Until the first fragment lands, how does the centre of mass of the two fragments move?", pos, () => [
      ["It continues along the original parabola, as if nothing had happened."],
      ["It falls straight down from the point of the explosion.", "The explosion forces are internal and cancel in pairs; they cannot change the motion of the centre of mass. Only gravity, an external force, acts."],
      ["It moves in a straight line at constant velocity.", "Gravity still acts on every fragment, so the centre of mass keeps accelerating at g downwards."],
      ["It stops for an instant, then follows the heavier fragment.", "Internal forces never change the total momentum, so the centre of mass carries on without a jolt."],
    ]),
    {
      kind: "number",
      label: "(b) How far from the launch point does fragment B land?",
      unit: "m",
      answer: (p) => shell(p).xB,
      slips: (p) =>
        distinct(shell(p).xB, [
          [shell(p).R, "The centre of mass lands at the original range R; fragment B lands beyond it, balancing fragment A at R/2."],
          [1.5 * shell(p).R, "1.5 R holds only when the fragments have equal masses. Weight the positions by the actual masses."],
        ]),
    },
  ],
  hints: [
    () => tx`The explosion’s forces are internal: they cancel in pairs and cannot change the total momentum. The centre of mass moves as if all the mass were one particle acted on by gravity alone.`,
    () => tx`Both fragments start the fall from the top with zero vertical velocity, so they land together. At that moment the centre of mass is where the unexploded shell would have landed.`,
    () => tx`Set up, unsolved: $R = v_0^2 \sin(2\alpha) / g$; fragment A lands at $R/2$; $m_A (R/2) + m_B x_B = (m_A + m_B) R$.`,
  ],
  steps: (p) => {
    const s = shell(p);
    return [
      ans(tx`(a) Option ${letter(p)}: only the external force (gravity) acts on the system, so the centre of mass follows the original parabola.`, 0, p.k),
      ans(tx`(b) $R$ = ${f(p.v0)}² sin(${f(2 * p.al)}°) / 9.81 m = ${u(s.R, "m", 4)}. With $m_A$ = ${f(p.fr, 2)} $M$: $x_B = R (1 - ${f(p.fr / 2, 3)}) / ${f(1 - p.fr, 2)}$ = ${u(s.xB, "m")}.`, 1, s.xB),
    ];
  },
  ranges: { 1: [40, 300] },
};

// ---------------------------------------------------------------- 13 Braking distance

export const t13: Twin = {
  id: "g05-t13",
  sheet: 105,
  num: "13",
  title: "Braking Distance",
  skill: "work–energy: stopping distance ∝ v²",
  lecture: CH7,
  params: { ...K, c: { pick: [1.5, 2, 3] }, v1: { min: 30, max: 60, step: 5 }, d1: { min: 8, max: 30, step: 1 } },
  prompt: (p) =>
    tx`With the brakes fully applied, a car travelling at ${f(p.v1)} km/h stops in ${f(p.d1)} m. Assume the braking force is the same at any speed.`,
  parts: [
    mcq(
      (p) => tx`(a) At ${f(p.c, 1)} times that speed (${f(p.c * p.v1, 1)} km/h), the braking distance becomes:`,
      pos,
      (p) => [
        [`${n(p.c ** 2, 3)} times as long`, undefined, p.c ** 2],
        [`${n(p.c, 3)} times as long`, "The braking force must remove the kinetic energy, ½ m v², which grows with the square of the speed.", p.c],
        [`${n(p.c ** 3, 3)} times as long`, "F d = ½ m v²: the distance grows with v², not v³.", p.c ** 3],
        [`${n(Math.sqrt(p.c), 3)} times as long`, "Faster means more kinetic energy to remove, by the factor (v₂/v₁)², not its square root.", Math.sqrt(p.c)],
      ],
      true,
    ),
    {
      kind: "number",
      label: "(b) The braking distance at the higher speed.",
      unit: "m",
      answer: (p) => p.c ** 2 * p.d1,
      slips: (p) => [[p.c * p.d1, "Twice the speed needs four times the distance: d ∝ v²."]],
    },
  ],
  hints: [
    () => tx`Work–energy theorem: the work done by the braking force equals the change of kinetic energy, from $\frac{1}{2} m v^2$ to 0.`,
    () => tx`The force is the same at both speeds, so the distance is proportional to the kinetic energy that must be removed.`,
    () => tx`Set up, unsolved: $-F d = 0 - \frac{1}{2} m v^2$, so $d_2 / d_1 = (v_2 / v_1)^2$.`,
  ],
  steps: (p) => [
    ans(tx`(a) Option ${letter(p)}: $d \propto v^2$, so $d_2 / d_1 = ${f(p.c, 1)}^2$ = ${n(p.c ** 2, 3)}.`, 0, p.k),
    ans(tx`(b) $d_2 = ${n(p.c ** 2, 3)} * ${f(p.d1)}$ m = ${u(p.c ** 2 * p.d1, "m")}.`, 1, p.c ** 2 * p.d1),
  ],
  ranges: { 1: [17, 270] },
};

// ---------------------------------------------------------------- 14 What holds the car on a banked curve?

export const t14: Twin = {
  id: "g05-t14",
  sheet: 105,
  num: "14",
  title: "What Holds the Car on a Banked Curve?",
  skill: "the normal force’s horizontal component is centripetal",
  lecture: CH5,
  usesG: true,
  params: { ...K, m: { min: 900, max: 1800, step: 50 }, th: { min: 10, max: 35, step: 1 }, R: { min: 50, max: 300, step: 10 } },
  prompt: (p) =>
    tx`A ${f(p.m)} kg car rounds an icy (frictionless) curve of radius ${f(p.R)} m banked at ${f(p.th)}°, at exactly the speed for which no friction is needed.`,
  parts: [
    mcq("(a) Which force provides the car’s centripetal acceleration?", pos, () => [
      ["The horizontal component of the normal force, N sin θ."],
      ["The component of gravity along the slope, m g sin θ.", "Gravity is vertical; it has no component towards the centre of the curve, which is horizontal. Use horizontal and vertical axes here, not axes along the slope."],
      ["The vertical component of the normal force, N cos θ.", "N cos θ is vertical: it balances the weight."],
      ["Friction from the road.", "The road is frictionless here: the tilted normal force alone supplies the centripetal force."],
    ]),
    {
      kind: "number",
      label: "(b) How large is the normal force on the car?",
      unit: "N",
      answer: (p) => (p.m * g) / Math.cos(rad(p.th)),
      slips: (p) => distinct((p.m * g) / Math.cos(rad(p.th)), [[p.m * g * Math.cos(rad(p.th)), "m g cos θ is the normal force on a car parked on a slope. Here the acceleration is horizontal: N cos θ = m g."]]),
    },
    {
      kind: "number",
      label: "(c) At what speed is the car moving?",
      unit: "m/s",
      answer: (p) => Math.sqrt(p.R * g * Math.tan(rad(p.th))),
      slips: (p) => distinct(Math.sqrt(p.R * g * Math.tan(rad(p.th))), [[Math.sqrt(p.R * g * Math.sin(rad(p.th))), "From N sin θ = m v²/R and N cos θ = m g: v² = R g tan θ, not R g sin θ."]]),
    },
  ],
  hints: [
    () => tx`The centripetal acceleration points horizontally towards the centre of the curve. Look for the forces (or components) that point that way.`,
    () => tx`Only gravity (vertical) and the normal force (perpendicular to the road, tilted $\theta$ from the vertical) act. Resolve $N$ into horizontal and vertical parts.`,
    () => tx`Set up, unsolved: $N \cos\theta = m g$; $N \sin\theta = m v^2 / R$.`,
  ],
  steps: (p) => {
    const N = (p.m * g) / Math.cos(rad(p.th));
    const v = Math.sqrt(p.R * g * Math.tan(rad(p.th)));
    return [
      ans(tx`(a) Option ${letter(p)}: gravity is vertical, so the only horizontal force is the horizontal part of the normal force, $N \sin\theta = m v^2 / R$.`, 0, p.k),
      ans(tx`(b) $N = m g / \cos\theta$ = ${f(p.m)} × 9.81 / cos ${f(p.th)}° N = ${u(N, "N")}.`, 1, N),
      ans(tx`(c) Dividing: $\tan\theta = v^2 / (R g)$, $v = \sqrt{R g \tan\theta}$ = ${u(v, "m/s")}.`, 2, v),
    ];
  },
  ranges: { 1: [8800, 22000], 2: [9, 46] },
};

export const giancoli5: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08, t09, t10, t11, t12, t13, t14];
