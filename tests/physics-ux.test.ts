// The learning-loop helpers: slip buckets, backward-compatible progress, weak-spot choice, "Which law first?" and the
// Constants & SI reference card. Run with node --test tests/physics-ux.test.ts (also part of npm test).
import assert from "node:assert/strict";
import { test } from "node:test";
import { REFERENCE, referenceFor } from "../src/physics/constants.ts";
import { readUnit } from "../src/physics/expr.ts";
import { SLIP_KINDS, classifySlip, emptyRound, parsePhysics, pickWeakSpot, topSlip, type TwinRecord } from "../src/physics/progress.ts";
import { SHEETS } from "../src/physics/sheets.ts";
import { PRINCIPLES, PRINCIPLE_ORDER, inferPrinciple, isPrinciple, judgeStrategy, strategyFor } from "../src/physics/strategy.ts";

// ---------------------------------------------------------------- slip classification

test("built-in checker messages land in the right bucket", () => {
  const cases: [string, string][] = [
    ["Wrong unit: you gave a plain number, but the speed is in m/s.", "units"],
    ["That's still in km/h, not SI units. Convert it to m/s.", "units"],
    ["Looks like a km/h value used as m/s: divide km/h by 3.6 first.", "units"],
    ["Off by a factor of 1000 (10³): check unit prefixes (g ↔ kg, mm ↔ m, km ↔ m).", "units"],
    ["Right kind of unit, but not the SI unit: 1 km = 1000 m.", "units"],
    ["Your expression has the unit m, but the speed is in m/s.", "units"],
    ["That's the angle in degrees with a radian unit (or the other way round): 180° = π rad.", "trig"],
    ["Right size, wrong sign. Check which way your axis points.", "sign"],
    ["Right size, wrong sign. Check the direction of your axis.", "sign"],
    ["Off by a factor of 2: yours is twice the answer. Check for a ½ or a 2 (e.g. ½at², v²/(2a), 2v₀/g).", "factor"],
    ["Off by a factor of 2: yours is half the answer.", "factor"],
    ["Off by a factor of g = 9.81: was g left out, or put in twice?", "factor"],
    ["Close: that's what g = 10 m/s² gives. Use g = 9.81 m/s².", "factor"],
  ];
  for (const [msg, kind] of cases) assert.equal(classifySlip(msg, "number"), kind, msg);
});

test("named slips from the sheets land in the right bucket", () => {
  const cases: [string, string][] = [
    ["sin and cos swapped: the vertical part is v₀ sin α.", "trig"],
    ["Your calculator was in DEG mode: the angle is in rad.", "trig"],
    ["Wrong quadrant: arctan(−d_south / −d_west) gives a first-quadrant angle (north-east); the aircraft is south-west, so add 180°.", "trig"],
    ["That’s the angle with the horizontal; θ is measured from the vertical.", "trig"],
    ["The hour is squared: divide by 3600², not by 3600 (÷3.6 is for km/h).", "units"],
    ["Wrong direction: 1 mm = 10⁻³ m, so divide by 1000.", "units"],
    ["That's the number in rad/s; to get rpm multiply by 60/(2π).", "units"],
    ["Opposite sign: check the order S₂ × S₁ (not S₁ × S₂).", "sign"],
    ["The rod lies to the left of O, so x_CM is negative.", "sign"],
    ["The law has a minus sign: x = x₀ − v t.", "sign"],
    ["That’s v²: take the square root.", "factor"],
    ["Use the radius, half the diameter.", "factor"],
    ["That’s only the net force m·a; the legs must also carry the weight: F = m(g + a).", "factor"],
    ["While the spring expands, the ball also rises by x: subtract m g x from the spring energy.", "factor"],
    ["That's the horizontal distance; R is measured along the slope.", "concept"],
    ["That's the geometric centre; weight each sphere by its mass.", "concept"],
  ];
  for (const [msg, kind] of cases) assert.equal(classifySlip(msg, "number"), kind, msg);
});

test("catch-all messages are 'other', and wrong choices are concept slips", () => {
  assert.equal(classifySlip("Check the set-up and the numbers you put in.", "number"), "other");
  assert.equal(classifySlip("Close, but outside the 1 % tolerance. Keep more digits in the steps.", "number"), "other");
  assert.equal(classifySlip("Not equal to the expected expression (compared at 12 random points).", "expr"), "other");
  assert.equal(classifySlip("", "number"), "other");
  assert.equal(classifySlip("Not this one. Work it out on paper first, then compare.", "choice"), "concept");
  assert.equal(classifySlip("", "choice"), "concept");
  for (const k of SLIP_KINDS) assert.ok(["units", "sign", "trig", "factor", "concept", "other"].includes(k));
});

test("topSlip picks the most frequent named slip and never 'other'", () => {
  assert.equal(topSlip(undefined), undefined);
  assert.equal(topSlip({}), undefined);
  assert.equal(topSlip({ other: 9 }), undefined);
  assert.deepEqual(topSlip({ units: 2, sign: 5, other: 12 }), { kind: "sign", count: 5 });
  assert.deepEqual(topSlip({ trig: 3, units: 3 }), { kind: "units", count: 3 }, "ties keep the bucket order");
});

// ---------------------------------------------------------------- progress persistence

const legacy = {
  version: 1,
  last: "p01-t05",
  twins: {
    "p01-t05": {
      round: { seed: 42, inputs: { "0.0": "12 m" }, ok: { "0": true }, attempts: 2, hintsUsed: 1, solutionSeen: false, gaveUp: false, solved: true, revealed: [] },
      rounds: 1,
      solvedEver: true,
      independentEver: false,
      last: "assisted",
      updatedAt: 1700000000000,
    },
  },
};

test("progress stored before slips and preferences existed still parses unchanged", () => {
  const p = parsePhysics(structuredClone(legacy));
  assert.equal(p.version, 1);
  assert.equal(p.last, "p01-t05");
  assert.equal(p.slips, undefined);
  assert.equal(p.prefs, undefined);
  const rec = p.twins["p01-t05"];
  assert.equal(rec.round.seed, 42);
  assert.equal(rec.round.inputs["0.0"], "12 m");
  assert.equal(rec.round.strategy, undefined);
  assert.equal(rec.last, "assisted");
  assert.equal(rec.solvedEver, true);
  // and it survives a round trip without gaining fields
  assert.deepEqual(parsePhysics(JSON.parse(JSON.stringify(p))), p);
});

test("slips, preferences and the picked strategy round-trip; junk is dropped", () => {
  const raw = structuredClone(legacy) as Record<string, unknown> & { twins: Record<string, { round: Record<string, unknown> }> };
  raw.slips = { units: 3, sign: "2", trig: -1, factor: 1.7, bogus: 5, concept: Number.NaN };
  raw.prefs = { strategyFirst: true, extra: "x" };
  raw.twins["p01-t05"].round.strategy = "kinematics";
  const p = parsePhysics(JSON.parse(JSON.stringify(raw)));
  assert.deepEqual(p.slips, { units: 3, sign: 2, factor: 1 });
  assert.deepEqual(p.prefs, { strategyFirst: true });
  assert.equal(p.twins["p01-t05"].round.strategy, "kinematics");
  assert.deepEqual(parsePhysics(JSON.parse(JSON.stringify(p))), p);
  // a malformed preference falls back to off; an empty slip record is left out
  const q = parsePhysics({ ...legacy, slips: { other: 0 }, prefs: { strategyFirst: "yes" } });
  assert.equal(q.slips, undefined);
  assert.deepEqual(q.prefs, { strategyFirst: false });
});

test("unknown versions and broken data still give empty progress", () => {
  assert.deepEqual(parsePhysics(null), { version: 1, twins: {} });
  assert.deepEqual(parsePhysics({ version: 2, twins: {} }), { version: 1, twins: {} });
  assert.deepEqual(parsePhysics({ version: 1, twins: [] }), { version: 1, twins: {} });
});

// ---------------------------------------------------------------- weak spots

function rec(over: Partial<TwinRecord> & { attempts?: number; hintsUsed?: number }): TwinRecord {
  const round = { ...emptyRound(1), attempts: over.attempts ?? 0, hintsUsed: over.hintsUsed ?? 0 };
  return { round, rounds: 0, solvedEver: false, independentEver: false, updatedAt: 0, ...over };
}

test("weak spot: helped-only problems first, then tried-but-open ones, in course order", () => {
  const order = ["a", "b", "c", "d", "e"];
  assert.equal(pickWeakSpot(order, {}), undefined, "nothing tried, nothing to suggest");
  const twins: Record<string, TwinRecord> = {
    a: rec({ solvedEver: true, independentEver: true }),
    b: rec({ attempts: 2 }),
    c: rec({ solvedEver: true, independentEver: false, last: "assisted" }),
    d: rec({ solvedEver: true, independentEver: false, last: "review" }),
  };
  assert.deepEqual(pickWeakSpot(order, twins), { id: "c", reason: "helped" });
  twins.c = rec({ solvedEver: true, independentEver: true });
  assert.deepEqual(pickWeakSpot(order, twins), { id: "d", reason: "helped" });
  twins.d = rec({ solvedEver: true, independentEver: true });
  assert.deepEqual(pickWeakSpot(order, twins), { id: "b", reason: "open" });
  twins.b = rec({ solvedEver: true, independentEver: true });
  twins.e = rec({}); // opened only: left to "Continue"
  assert.equal(pickWeakSpot(order, twins), undefined);
});

// ---------------------------------------------------------------- strategy

test("every twin maps to one of the five principles", () => {
  let count = 0;
  for (const sheet of SHEETS)
    for (const t of sheet.twins) {
      const s = strategyFor(t);
      if (t.id.startsWith("g")) assert.ok(s.note, t.id);
      assert.ok(isPrinciple(s.primary), `${t.id}: ${s.primary}`);
      for (const a of s.also ?? []) {
        assert.ok(isPrinciple(a), `${t.id} also ${a}`);
        assert.notEqual(a, s.primary, `${t.id}: 'also' repeats the primary`);
      }
      count++;
    }
  assert.equal(count, 120);
});

test("the AAU sheets map to their subjects, with the known exceptions", () => {
  assert.equal(strategyFor({ id: "p00-t05", sheet: 0 }).primary, "vectors");
  assert.equal(strategyFor({ id: "p01-t16", sheet: 1 }).primary, "kinematics");
  assert.equal(strategyFor({ id: "p02-t03", sheet: 2 }).primary, "dynamics");
  assert.equal(strategyFor({ id: "p04-t03", sheet: 4 }).primary, "energy");
  assert.equal(strategyFor({ id: "p04-t13", sheet: 4 }).primary, "momentum", "impulse from F(t)");
  assert.equal(strategyFor({ id: "p04-t22", sheet: 4 }).primary, "momentum", "the impact comes before the swing");
  assert.equal(strategyFor({ id: "p02-t06", sheet: 2 }).primary, "kinematics", "the fall comes before the landing");
  assert.equal(strategyFor({ id: "p04-t01", sheet: 4 }).primary, "dynamics", "force balance first");
});

test("other sheets are read from the skill and title", () => {
  assert.equal(strategyFor({ id: "future-t01", sheet: 101, skill: "projectile launched from a cliff" }).primary, "kinematics");
  assert.equal(strategyFor({ id: "future-t02", skill: "block on an incline with friction" }).primary, "dynamics");
  assert.equal(strategyFor({ id: "future-t03", skill: "roller coaster speed at the bottom" }).primary, "energy");
  assert.equal(strategyFor({ id: "future-t04", skill: "elastic collision of two carts" }).primary, "momentum");
  assert.equal(strategyFor({ id: "future-t05", skill: "adding vectors by components" }).primary, "vectors");
  assert.equal(inferPrinciple("nothing recognisable"), undefined);
  assert.equal(strategyFor({ id: "future-t06", skill: "nothing recognisable" }).primary, "kinematics");
});

test("strategy feedback: right, fair (used later), wrong", () => {
  const s = strategyFor({ id: "p04-t22", sheet: 4 });
  assert.equal(judgeStrategy(s, "momentum").verdict, "right");
  const also = judgeStrategy(s, "energy");
  assert.equal(also.verdict, "also");
  assert.match(also.text, /Momentum & Impulse/);
  const wrong = judgeStrategy(s, "kinematics");
  assert.equal(wrong.verdict, "wrong");
  assert.match(wrong.title, /Momentum & Impulse/);
  // a twin without a note explains with its principle's reasons
  const plain = strategyFor({ id: "p01-t05", sheet: 1 });
  assert.equal(judgeStrategy(plain, "kinematics").text, PRINCIPLES.kinematics.why);
});

test("the five principles carry the agreed labels", () => {
  assert.deepEqual([...PRINCIPLE_ORDER], ["kinematics", "dynamics", "energy", "momentum", "vectors"]);
  assert.equal(PRINCIPLES.kinematics.label, "Kinematics (motion equations)");
  assert.equal(PRINCIPLES.dynamics.label, "Newton’s 2nd Law (F = ma)");
  assert.equal(PRINCIPLES.energy.label, "Work & Energy conservation");
  assert.equal(PRINCIPLES.momentum.label, "Momentum & Impulse");
  assert.equal(PRINCIPLES.vectors.label, "Vectors, Units & Geometry");
  for (const k of PRINCIPLE_ORDER) assert.ok(PRINCIPLES[k].why.length > 40);
});

test("strategy feedback never contains a number (method only, no results)", () => {
  for (const sheet of SHEETS)
    for (const t of sheet.twins) {
      const s = strategyFor(t);
      for (const pick of PRINCIPLE_ORDER) {
        const fb = judgeStrategy(s, pick);
        // "Newton’s 2nd law" and "a = 0 when nothing accelerates" are the only digits allowed
        let text = `${fb.title} ${fb.text}`;
        for (const k of PRINCIPLE_ORDER) text = text.split(PRINCIPLES[k].label).join("");
        text = text.replace("a = 0 when nothing accelerates", "").replace(/Newton’s 2nd law/gi, "");
        assert.doesNotMatch(text, /\d/, `${t.id} → ${pick}`);
      }
    }
});

// ---------------------------------------------------------------- constants & SI

const close = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.abs(b);
const SHOWN = 5e-4; // values are printed to four significant figures

test("constants and conversions are accurate", () => {
  const items = REFERENCE.flatMap((s) => s.items);
  for (const it of items) {
    const c = it.check;
    if (!c) continue;
    if (c.kind === "angle") assert.ok(close((c.rad * 180) / Math.PI, c.deg, SHOWN), it.expr);
    if (c.kind === "trig") {
      const x = (c.deg * Math.PI) / 180;
      const v = c.fn === "sin" ? Math.sin(x) : c.fn === "cos" ? Math.cos(x) : Math.tan(x);
      assert.ok(close(v, c.value, SHOWN), it.expr);
    }
    if (c.kind === "prefix") assert.match(it.expr, new RegExp(`10\\^\\{?${c.exponent}\\}?`), it.expr);
  }
  const value = (name: string) => items.find((i) => i.name === name)?.check;
  assert.deepEqual(value("Free-fall acceleration near Earth’s surface"), { kind: "value", value: 9.81, unit: "m/s^2" });
  const G = value("Gravitational constant");
  assert.ok(G?.kind === "value" && close(G.value, 6.6743e-11, 1e-3));
  const c = value("Speed of light in vacuum");
  assert.ok(c?.kind === "value" && close(c.value, 299792458, 1e-3));
  const pi = items.find((i) => i.expr.includes("3.14159"))?.check;
  assert.ok(pi?.kind === "value" && close(pi.value, Math.PI, 1e-5));
  const kmh = value("Speed");
  assert.ok(kmh?.kind === "value" && close(kmh.value, 1000 / 3600, 1e-12));
});

test("derived units equal their base-unit forms (dimension and factor)", () => {
  const units = REFERENCE.find((s) => s.id === "units")!;
  assert.deepEqual(units.items.map((i) => (i.check?.kind === "unit" ? i.check.unit : "")), ["N", "J", "W", "Pa"]);
  for (const it of units.items) {
    if (it.check?.kind !== "unit") continue;
    const a = readUnit(it.check.unit);
    const b = readUnit(it.check.base);
    assert.deepEqual(a.dim, b.dim, it.expr);
    assert.ok(close(a.factor, b.factor, 1e-12), it.expr);
  }
  // every form written in the row is the same unit
  for (const [u, forms] of [["J", ["N*m", "kg*m^2/s^2"]], ["W", ["J/s", "kg*m^2/s^3"]], ["Pa", ["N/m^2", "kg*m^-1*s^-2"]], ["N", ["kg*m/s^2"]]] as const) {
    for (const f of forms) assert.deepEqual(readUnit(f).dim, readUnit(u).dim, `${u} = ${f}`);
  }
});

test("prefixes run G, M, k, c, m, μ, n with the right powers of ten", () => {
  const prefixes = REFERENCE.find((s) => s.id === "prefixes")!.items.map((i) => (i.check?.kind === "prefix" ? [i.check.symbol, i.check.exponent] : null));
  assert.deepEqual(prefixes, [["G", 9], ["M", 6], ["k", 3], ["c", -2], ["m", -3], ["μ", -6], ["n", -9]]);
});

test("a section that would answer a twin is withheld there, and only there", () => {
  const ids = new Set(SHEETS.flatMap((s) => s.twins.map((t) => t.id)));
  for (const s of REFERENCE) for (const id of s.withheldOn ?? []) assert.ok(ids.has(id), `${s.id} names unknown twin ${id}`);
  const onUnits = referenceFor("p00-t03");
  assert.equal(onUnits.find((r) => r.section.id === "units")?.withheld, true);
  assert.equal(onUnits.find((r) => r.section.id === "constants")?.withheld, false);
  const onConv = referenceFor("p00-t02");
  assert.equal(onConv.find((r) => r.section.id === "prefixes")?.withheld, true);
  assert.equal(onConv.find((r) => r.section.id === "conversions")?.withheld, true);
  assert.ok(referenceFor("p01-t05").every((r) => !r.withheld));
  // the card holds no twin's prompt numbers as a result: no item mentions a twin id or "answer"
  for (const it of REFERENCE.flatMap((s) => s.items)) assert.doesNotMatch(`${it.expr} ${it.name}`, /answer|p\d\d-t/i);
});
