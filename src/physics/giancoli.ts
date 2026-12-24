// Giancoli Practice: five extra sheets of original problems in the style of Giancoli, "Physics for Scientists &
// Engineers" (4th ed.), on the topics of the AAU Physics for Engineers course. They are not twins of an exercise
// sheet: each problem is written for this course, with seeded numbers and computed answers like the twins.
import { giancoli1 } from "./sets/giancoli1.ts";
import { giancoli2 } from "./sets/giancoli2.ts";
import { giancoli3 } from "./sets/giancoli3.ts";
import { giancoli4 } from "./sets/giancoli4.ts";
import { giancoli5 } from "./sets/giancoli5.ts";
import type { Sheet } from "./types.ts";

/** Sheet numbers from 101 up, so they never collide with exercise-sheet numbers; ids "g1" … "g5". */
export const GIANCOLI_SHEETS: Sheet[] = [
  { n: 101, id: "g1", title: "Kinematics and 2D Motion", source: "Giancoli Practice G1 – Kinematics (Ch. 2–3)", twins: giancoli1 },
  { n: 102, id: "g2", title: "Dynamics, Friction and Circular Motion", source: "Giancoli Practice G2 – Newton’s Laws, Friction, Circular Motion (Ch. 4–5)", twins: giancoli2 },
  { n: 103, id: "g3", title: "Work, Energy and Power", source: "Giancoli Practice G3 – Work, Energy and Power (Ch. 7–8)", twins: giancoli3 },
  { n: 104, id: "g4", title: "Momentum, Impulse and Collisions", source: "Giancoli Practice G4 – Linear Momentum (Ch. 9)", twins: giancoli4 },
  { n: 105, id: "g5", title: "Conceptual Traps", source: "Giancoli Practice G5 – MisConceptual Questions (Ch. 2–9)", twins: giancoli5 },
];
