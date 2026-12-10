// Twin content model. A twin mirrors one exercise-sheet problem; only its numbers (and, where needed, the setting) change.
// Every answer is a function of the twin's parameters, so nothing is typed in by hand.

export type P = Record<string, number>;

/** A randomised parameter: values min, min+step, … max (shown with as many decimals as step has), or a fixed list. */
export type ParamSpec = { min: number; max: number; step: number } | { pick: number[] };

export type Label = string | ((p: P) => string);

/** A slip: a wrong value that a typical mistake produces, with the message to show. */
export type Slip = [value: number, message: string];

export interface NumberField {
  label: Label; // "x", "|v|", "y(1 s)"
  unit: string; // stated unit, also the unit assumed when the box has none
  answer: (p: P) => number; // in `unit`
  tol?: number; // relative, default 1 %
  abs?: number; // absolute, in `unit` (near zero)
  signless?: boolean; // "how fast": the size counts, either sign is accepted
  angle?: boolean; // compare modulo a full turn
  /** Require a coherent SI unit (unit factor = 1), so unit-conversion problems don't accept the unconverted input. */
  requireSI?: boolean;
  slips?: (p: P) => Slip[];
}

interface PartBase {
  label: Label; // the sheet's wording of this part, e.g. "a) Compute the maximal height that the ball will reach."
  /** Axis or sign convention shown next to the box ("y up, origin at the throw"). */
  axis?: string;
}

export interface NumberPart extends PartBase, NumberField {
  kind: "number";
  /** When set, a bare number is read in this unit (for counts such as turns); otherwise a unit is required. */
  bareUnit?: string;
}

/** Several numbers in one part: the components of a vector, or a list (positions at 1, 2, 3 s). A unit may be left out. */
export interface VectorPart extends PartBase {
  kind: "vector";
  fields: NumberField[];
}

export interface ExprSymbol {
  unit: string; // "" for plain numbers in SI laws such as x(t) = 3 + 5t
  range: [number, number];
}

export interface ExprPart extends PartBase {
  kind: "expr";
  symbols: Record<string, ExprSymbol>;
  /** The reference expression in the same syntax the learner types (^ for powers). May use the twin's numbers. */
  answer: (p: P) => string;
  /** Expected unit of the result ("" = do not check dimensions, e.g. laws written in SI numbers). */
  unit: string;
  slips?: (p: P) => [expr: string, message: string][];
  /** How the answer is written, shown as the placeholder ("x(t) = …"). */
  lhs?: string;
}

export interface UnitPart extends PartBase {
  kind: "unit";
  answer: string | ((p: P) => string); // any unit with this SI factor and dimension is right
}

export interface ChoicePart extends PartBase {
  kind: "choice";
  options: (p: P) => string[];
  answer: (p: P) => number;
  /** Optional per-option reason shown when a wrong choice is selected. */
  reasons?: (p: P) => (string | undefined)[];
  /** For the verifier: the numeric value each option stands for (when options are numbers). */
  optionValues?: (p: P) => number[];
}

export interface SelfPart extends PartBase {
  kind: "self";
  /** The model answer revealed after the learner has done it on paper (HTML: SVG figure and/or text). */
  reveal: (p: P) => string;
}

/** One force a learner can tick in a force checklist ("draw a free-body diagram" parts). */
export interface ForceOption {
  id: string; // stable short id, e.g. "W", "N", "fk-up"
  label: string; // "Weight mg, down" (plain text, also used in messages)
  /** Shown when this force acts but was not ticked (should hint, not give it away). */
  missing?: string;
  /** Shown when this force was ticked but does not act on the body. */
  extra?: string;
}

/** A force checklist: tick every force that acts on the named body; checked as a set. */
export interface ForcesPart extends PartBase {
  kind: "forces";
  body: string; // "the disc", "block 1"
  options: ForceOption[] | ((p: P) => ForceOption[]);
  answer: string[] | ((p: P) => string[]);
}

export type Part = NumberPart | VectorPart | ExprPart | UnitPart | ChoicePart | SelfPart | ForcesPart;

export interface Step {
  text: string; // math-lite markup with the computed values in it
  /** Marks the step that yields part `part` (field `field` for vectors), with the value it computed (in the part's unit). */
  part?: number;
  field?: number;
  value?: number;
  expr?: string;
  unit?: string;
}

export interface Twin {
  id: string; // "p01-t05", stable forever (progress keys on it)
  sheet: number; // 1 (the Set number: 0, 1, 2, 4)
  num: string; // "5", "E1"
  title: string; // the sheet problem's title
  skill: string; // "vertical throw, cliff"
  lecture: string; // lecture note it relies on
  params: Record<string, ParamSpec>;
  /** The sheet's own numbers: a twin never shows any of them. */
  sheetValues?: Record<string, number>;
  /** Extra plausibility constraints (rejection sampling). */
  valid?: (p: P) => boolean;
  /** Values computed from the parameters and shown in the prompt (rounded like a sheet would print them). */
  derived?: (p: P) => P;
  prompt: (p: P) => string; // math-lite markup
  figure?: (p: P) => string; // inline SVG
  parts: Part[];
  hints: ((p: P) => string)[]; // principle → system/relations → equations set up (unsolved)
  steps: (p: P) => Step[];
  /** Physically sensible range for each part's (first) answer, checked by the verifier over many seeds. */
  ranges?: Record<number, [number, number]>;
  usesG?: boolean;
}

export interface Sheet {
  n: number;
  id: string; // "sheet1"
  title: string; // "Kinematics"
  source: string; // "Set 01 – Kinematics"
  /** Optional aside in the sheet's intro line (e.g. the name Moodle uses). */
  note?: string;
  twins: Twin[];
}
