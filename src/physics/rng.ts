// Seeded randomness: the same seed always gives the same numbers (reproducible twins and tests).
import type { P, ParamSpec } from "./types.ts";

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** Decimals of a step: 0.05 → 2, 5 → 0. */
export function decimalsOf(step: number): number {
  const s = String(step);
  if (s.includes("e-")) return Number(s.split("e-")[1]);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
}

export function sampleParam(spec: ParamSpec, rnd: () => number): number {
  if ("pick" in spec) return spec.pick[Math.floor(rnd() * spec.pick.length)];
  const n = Math.round((spec.max - spec.min) / spec.step);
  const k = Math.floor(rnd() * (n + 1));
  const dp = decimalsOf(spec.step);
  return Number((spec.min + k * spec.step).toFixed(dp));
}

export interface Sampled {
  p: P;
  tries: number;
}

/** Draw parameters for a seed; rejects draws that repeat a sheet value or break the twin's constraints. */
export function sampleParams(
  params: Record<string, ParamSpec>,
  seed: number,
  ok: (p: P) => boolean,
  derived?: (p: P) => P,
): Sampled {
  const rnd = mulberry32(seed);
  for (let tries = 1; tries <= 5000; tries++) {
    const p: P = {};
    for (const [k, spec] of Object.entries(params)) p[k] = sampleParam(spec, rnd);
    const full = derived ? { ...p, ...derived(p) } : p;
    if (ok(full)) return { p: full, tries };
  }
  throw new Error("no valid parameters found for seed " + seed);
}
