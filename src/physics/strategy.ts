// "Which law first?": the principle a problem starts from. Every twin maps to one primary principle; problems that
// chain two (a fall, then a landing; an impact, then a swing) list the second under `also`, which counts as a fair
// start with a pointer to the cleaner one. Feedback names the method only: never a value or a solved equation.
// Pure TS, no DOM.

export type Principle = "kinematics" | "dynamics" | "energy" | "momentum" | "vectors";

export const PRINCIPLE_ORDER: readonly Principle[] = ["kinematics", "dynamics", "energy", "momentum", "vectors"];

export interface PrincipleInfo {
  label: string;
  /** Why this principle is the right start when it is: the signs in a problem that point to it. */
  why: string;
}

export const PRINCIPLES: Record<Principle, PrincipleInfo> = {
  kinematics: {
    label: "Kinematics (motion equations)",
    why: "The question links positions, velocities, accelerations and times. The motion itself is described; no forces or masses are needed to answer it.",
  },
  dynamics: {
    label: "Newton’s 2nd Law (F = ma)",
    why: "Forces decide what happens here. Draw the free-body diagram, then write ΣF = m a along each axis (a = 0 when nothing accelerates).",
  },
  energy: {
    label: "Work & Energy conservation",
    why: "The question is about work, or ties speeds to heights, distances or spring compressions without asking for times. Compare the energy of two states, or the work done between them.",
  },
  momentum: {
    label: "Momentum & Impulse",
    why: "Something collides, explodes, is struck or ejects mass. Total momentum is conserved while only internal forces act; a force over a time gives an impulse, Δp.",
  },
  vectors: {
    label: "Vectors, Units & Geometry",
    why: "It is about units, components or the geometry of an object. Write each quantity in SI base units, or resolve it into components, before anything else.",
  },
};

export interface Strategy {
  primary: Principle;
  /** Also used in this problem (a later stage, or an equally valid start). */
  also?: Principle[];
  /** Why the primary is the cleaner start when the problem chains several principles. */
  note?: string;
}

/** What a mapping needs from a twin (kept structural so it works for any sheet). */
export interface StrategyTwin {
  id: string;
  sheet?: number;
  skill?: string;
  title?: string;
}

// The AAU sheets: each sheet's subject, then the twins that start elsewhere or chain two principles.
const SHEET_DEFAULT: Record<number, Principle> = { 0: "vectors", 1: "kinematics", 2: "dynamics", 4: "energy" };

const BY_ID: Record<string, Strategy> = {
  // Set 02: Newton with a motion stage
  "p02-t02": { primary: "dynamics", also: ["kinematics"], note: "The force comes straight from F = m a with the given deceleration; the stopping distance and time then follow from the motion equations." },
  "p02-t06": { primary: "kinematics", also: ["dynamics"], note: "The fall comes first: the motion equations give the speed at landing. Only then does Newton’s 2nd law give the force over the knee bend." },
  "p02-t11": { primary: "dynamics", also: ["energy"], note: "Resolve the weight along the slope first; power enters only at the end, as force times speed." },
  "p02-t13": { primary: "dynamics", also: ["kinematics"] },
  "p02-t14": { primary: "dynamics", also: ["kinematics"] },
  "p02-t15": { primary: "dynamics", also: ["kinematics"] },
  // Set 04: work and energy, with force balances, impacts and swings
  "p04-t01": { primary: "dynamics", also: ["energy"], note: "The piano does not accelerate, so a force balance gives the man’s force first; the work of each force follows from those forces." },
  "p04-t06": { primary: "energy", also: ["dynamics"], note: "Energy gives the speed at each point; Newton’s 2nd law along the radius then turns that speed into a normal force." },
  "p04-t07": { primary: "energy", also: ["dynamics"], note: "Energy gives the angle and the speeds; Newton’s 2nd law along the rope then gives the tension." },
  "p04-t13": { primary: "momentum" },
  "p04-t14": { primary: "momentum", also: ["energy"], note: "Momentum is conserved throughout, so it fixes the common speed at maximum compression; energy then gives the compression." },
  "p04-t15": { primary: "momentum", also: ["dynamics"], note: "Ejected mass carries momentum away: that is the thrust. Newton’s 2nd law on the rocket then links thrust, weight and acceleration." },
  "p04-t16": { primary: "momentum" },
  "p04-t17": { primary: "momentum" },
  "p04-t18": { primary: "momentum", also: ["energy"], note: "Both laws are needed: momentum (zero before) fixes how the speeds compare, energy (the spring’s) fixes their size." },
  "p04-t19": { primary: "energy", also: ["momentum"], note: "The work–energy theorem gives the work and the mean force; the impulse then gives the time." },
  "p04-t20": { primary: "energy", also: ["momentum"], note: "The parcel slides down first: energy gives its speed before the impact. The collision itself then needs momentum (and, being elastic, kinetic energy)." },
  "p04-t21": { primary: "momentum" },
  "p04-t22": { primary: "momentum", also: ["energy"], note: "The impact comes first, and in a perfectly inelastic collision only momentum is conserved. Energy takes over for the swing." },
};

// Any other sheet (Giancoli practice, new sheets): read the skill and title. Most specific signals first.
const KEYWORDS: [RegExp, Principle][] = [
  [/momentum|impulse|collision|collide|explo|recoil|rocket|thrust|bullet/i, "momentum"],
  [/energy|\bwork\b|power|spring|potential|kinetic|roller coaster|loop/i, "energy"],
  [/newton|force|friction|tension|incline|pulley|free-body|equilibrium|weight|normal|pendulum|centripetal force/i, "dynamics"],
  [/kinemat|projectile|velocity|speed|accelerat|free fall|motion|trajectory|circular|angular|relative/i, "kinematics"],
  [/vector|unit|\bSI\b|dimension|component|centre of mass|center of mass|\bCoM\b|significant|estimat|order of magnitude/i, "vectors"],
];

export function inferPrinciple(text: string): Principle | undefined {
  for (const [re, p] of KEYWORDS) if (re.test(text)) return p;
  return undefined;
}

/** The strategy for a twin: explicit entry, else its AAU sheet's subject, else keywords, else kinematics. */
export function strategyFor(t: StrategyTwin): Strategy {
  const known = BY_ID[t.id];
  if (known) return known;
  const aau = /^p\d\d-/.test(t.id) && t.sheet !== undefined ? SHEET_DEFAULT[t.sheet] : undefined;
  if (aau) return { primary: aau };
  return { primary: inferPrinciple(`${t.skill ?? ""} ${t.title ?? ""}`) ?? "kinematics" };
}

export type StrategyVerdict = "right" | "also" | "wrong";

export interface StrategyFeedback {
  verdict: StrategyVerdict;
  title: string;
  text: string;
}

/** Feedback for a pick: why the primary fits, or why it is the cleaner start than the one picked. */
export function judgeStrategy(s: Strategy, pick: Principle): StrategyFeedback {
  const best = PRINCIPLES[s.primary];
  if (pick === s.primary) return { verdict: "right", title: "Good start.", text: s.note ?? best.why };
  if (s.also?.includes(pick))
    return { verdict: "also", title: "Fair, it’s used here too.", text: `The cleaner start is ${best.label}. ${s.note ?? best.why}` };
  return { verdict: "wrong", title: `Start with ${best.label}.`, text: s.note ?? best.why };
}

export const isPrinciple = (x: unknown): x is Principle => typeof x === "string" && (PRINCIPLE_ORDER as readonly string[]).includes(x);
