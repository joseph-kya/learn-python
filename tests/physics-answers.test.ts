// The answer suite: messy-but-right answers must all pass, wrong ones must fail with the right kind of message,
// and unreadable input must say "could not read" (never "wrong"). Run with npm test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkExpr, checkNumberField, checkPart, previewNumber } from "../src/physics/check.ts";
import { ReadError, pretty, readExpression, readQuantity, readUnit } from "../src/physics/expr.ts";
import type { ChoicePart, ExprPart, ForcesPart, NumberField, NumberPart, UnitPart, VectorPart } from "../src/physics/types.ts";

const kN: NumberField = { label: "F", unit: "kN", answer: () => 19.1 };
const speed: NumberField = { label: "v", unit: "m/s", answer: () => 10 };
const angle: NumberField = { label: "θ", unit: "rad", answer: () => Math.PI / 2, angle: true };
const acc: NumberField = { label: "a", unit: "m/s^2", answer: () => 177 };
const dist: NumberField = { label: "h", unit: "m", answer: () => 11.47 };
const time: NumberField = { label: "t", unit: "s", answer: () => 5.07 };

const num = (f: NumberField, s: string) => checkNumberField(f, s, {});

const fall: ExprPart = {
  kind: "expr",
  label: "v",
  unit: "m/s",
  symbols: { g: { unit: "m/s^2", range: [9, 10] }, h: { unit: "m", range: [1, 50] } },
  answer: () => "sqrt(2*g*h)",
};
const xmax: ExprPart = {
  kind: "expr",
  label: "x_max",
  unit: "m",
  symbols: { v0: { unit: "m/s", range: [1, 30] }, a0: { unit: "m/s^2", range: [0.5, 5] } },
  answer: () => "v0^2/(2*a0)",
};
const proj: ExprPart = {
  kind: "expr",
  label: "x_F",
  unit: "m",
  symbols: { v0: { unit: "m/s", range: [5, 30] }, alpha: { unit: "rad", range: [0.2, 1.3] }, g: { unit: "m/s^2", range: [9, 10] } },
  answer: () => "v0^2*sin(2*alpha)/g",
};

test("messy but right: number with unit", () => {
  for (const s of ["19.1kN", "19.1 kN", "19100 N", "19 100 N".replace(" ", ""), "1.91e4 N", "1.91E4 N", "19.1*10^3 N", "19.1 * 10^3 N", "1.91×10⁴ N", "1.91 x 10^4 N", "19,1 kN", "  19.1   kN  ", "1.91e4 kg m s^-2", "19100 kg·m/s²", "0.0191 MN"]) {
    const r = num(kN, s);
    assert.equal(r.verdict, "pass", `${s}: ${r.message}`);
  }
});

test("messy but right: speeds, angles, accelerations, times", () => {
  for (const s of ["36 km/h", "36km/h", "36 kph", "10 m/s", "10 m s^-1", "10 m*s^-1", "10 m·s⁻¹", "1000 cm/s", "0.01 km/s", "600 m/min"]) assert.equal(num(speed, s).verdict, "pass", s);
  for (const s of ["90°", "90 °", "90 deg", "90deg", "pi/2 rad", "π/2 rad", "1.5708 rad", "0.25 rev", "450°", "-270°", "90 degrees"]) assert.equal(num(angle, s).verdict, "pass", s);
  for (const s of ["177 m/s^2", "177 m/s²", "177 m s^-2", "177 m/s/s", "0.177 km/s^2", "18.04 g"]) assert.equal(num(acc, s).verdict, "pass", s);
  for (const s of ["11.47 m", "11.5 m", "1147 cm", "0.01147 km", "11470 mm"]) assert.equal(num(dist, s).verdict, "pass", s);
  for (const s of ["5.07 s", "5070 ms", "5.07s", "5.07 sec", "0.0845 min"]) assert.equal(num(time, s).verdict, "pass", s);
});

test("messy but right: expressions", () => {
  for (const s of ["sqrt(2*g*h)", "sqrt( 2 g h )", "sqrt(2gh)", "√(2gh)", "(2*g*h)^0.5", "(2 g h)**(1/2)", "sqrt(2)*sqrt(g*h)", "sqrt(h*g*2)", "SQRT(2*G*H)".toLowerCase()]) {
    const r = checkExpr(fall, s, {});
    assert.equal(r.verdict, "pass", `${s}: ${r.message}`);
  }
  for (const s of ["v0^2/(2*a0)", "v0**2 / (2*a0)", "v_0^2/(2 a_0)", "0.5*v0^2/a0", "v0*v0/2/a0", "v0²/(2a0)", "(1/2) v0^2 / a0", "V0^2/(2*A0)"]) {
    const r = checkExpr(xmax, s, {});
    assert.equal(r.verdict, "pass", `${s}: ${r.message}`);
  }
  for (const s of ["v0^2*sin(2*alpha)/g", "2*v0^2*sin(alpha)*cos(alpha)/g", "2 v0^2 sin(α) cos(α) / g", "v0^2 sin(2α)/g"]) {
    const r = checkExpr(proj, s, {});
    assert.equal(r.verdict, "pass", `${s}: ${r.message}`);
  }
});

test("equal quantities: 36 km/h = 10 m/s and 90° = pi/2 rad", () => {
  assert.ok(Math.abs(readQuantity("36 km/h").q.v - readQuantity("10 m/s").q.v) < 1e-12);
  assert.ok(Math.abs(readQuantity("90°").q.v - readQuantity("pi/2 rad").q.v) < 1e-12);
});

test("wrong answers fail with the right message", () => {
  const wrongUnit = num(kN, "19.1 kg");
  assert.equal(wrongUnit.verdict, "fail");
  assert.match(wrongUnit.message, /Wrong unit: you gave kg/);
  const dimMsg = num(dist, "11.47 m/s");
  assert.equal(dimMsg.verdict, "fail");
  assert.match(dimMsg.message, /you gave m\/s, but a distance is in m/);
  assert.equal(num(kN, "21 kN").verdict, "fail"); // 10 % off
  assert.equal(num(kN, "19.5 kN").verdict, "fail"); // 2 % off
  const sign = num(kN, "-19.1 kN");
  assert.equal(sign.verdict, "fail");
  assert.match(sign.message, /wrong sign/);
  const kmh = num(speed, "36 m/s");
  assert.equal(kmh.verdict, "fail");
  assert.match(kmh.message, /km\/h/);
  const twice = num(dist, "22.94 m");
  assert.match(twice.message, /factor of 2/);
  const g10 = num(acc, `${(177 * 10) / 9.81} m/s^2`);
  assert.match(g10.message, /g = 10/);
  const degRad = num(angle, "90 rad");
  assert.equal(degRad.verdict, "fail");
  assert.match(degRad.message, /degrees/);
  // expressions
  assert.equal(checkExpr(fall, "sqrt(g*h)", {}).verdict, "fail");
  assert.match(checkExpr(xmax, "-v0^2/(2*a0)", {}).message, /wrong sign/);
  assert.match(checkExpr(xmax, "v0^2/a0", {}).message, /factor of 2/);
  assert.match(checkExpr(xmax, "v0/(2*a0)", {}).message, /unit s/);
});

test("missing unit, empty and garbage: could not read, never wrong", () => {
  const bare = num(kN, "19.1");
  assert.equal(bare.verdict, "unreadable");
  assert.match(bare.message, /Add the unit/);
  const bareAngle = num(angle, "1.5708");
  assert.equal(bareAngle.verdict, "unreadable");
  assert.match(bareAngle.message, /rad or °/);
  assert.equal(num(kN, "").verdict, "empty");
  assert.equal(num(kN, "   ").verdict, "empty");
  for (const s of ["19.1 kN)", "((19.1 kN", "19..1 kN", "kN 19.1", "19.1 foo", "abc", "19.1 kN + 3 m", "@#!", "1 2 kN", "19.1 kN = 3", "sqrt( kN"]) {
    const r = num(kN, s);
    assert.equal(r.verdict, "unreadable", `${s}: ${r.verdict} ${r.message}`);
    assert.match(r.message, /Could not read|Add the unit/, s);
  }
  for (const s of ["sqrt(2*g*x)", "sqrt(2*g*h", "2*g*h)", "sin()", "g h ^"]) {
    const r = checkExpr(fall, s, {});
    assert.equal(r.verdict, "unreadable", `${s}: ${r.verdict} ${r.message}`);
  }
});

test("could not verify is not wrong", () => {
  // log of a negative number everywhere: no point can be evaluated
  const r = checkExpr(fall, "sqrt(2*g*h)*ln(-h/h)", {});
  assert.equal(r.verdict, "unverifiable");
  // a rounded constant: close but not exact
  const r2 = checkExpr(fall, "1.41421*sqrt(g*h)", {});
  assert.equal(r2.verdict, "unverifiable");
});

test("vectors: per component, unit may be left out", () => {
  const v: VectorPart = {
    kind: "vector",
    label: "v",
    fields: [
      { label: "x", unit: "km/h", answer: () => 0 },
      { label: "y", unit: "km/h", answer: () => -34.6 },
    ],
  };
  assert.equal(checkPart(v, ["0", "-34.6"], {}).verdict, "pass");
  assert.equal(checkPart(v, ["0 km/h", "-9.61 m/s"], {}).verdict, "pass");
  assert.equal(checkPart(v, ["0.1", "-34.6"], {}).verdict, "pass"); // near-zero component: 0.5 % of the largest
  const bad = checkPart(v, ["0", "34.6"], {});
  assert.equal(bad.verdict, "fail");
  assert.match(bad.message, /wrong sign/);
  assert.equal(checkPart(v, ["0", ""], {}).verdict, "empty");
});

test("units part and bare-unit counts", () => {
  assert.equal(checkPart({ kind: "unit", label: "u", answer: "kg m^-1 s^-2" }, ["Pa"], {}).verdict, "pass");
  assert.equal(checkPart({ kind: "unit", label: "u", answer: "kg m^-1 s^-2" }, ["N/m^2"], {}).verdict, "pass");
  assert.equal(checkPart({ kind: "unit", label: "u", answer: "m/s" }, ["km/h"], {}).verdict, "fail");
  const turns: NumberPart = { kind: "number", label: "n", unit: "rev", bareUnit: "rev", answer: () => 0.955 };
  assert.equal(checkPart(turns, ["0.955"], {}).verdict, "pass");
  assert.equal(checkPart(turns, ["6 rad"], {}).verdict, "pass");
});

test("preview text reads back the parse", () => {
  assert.equal(pretty(readExpression("v0^2/(2*a0)", ["v0", "a0"])), "v₀²/(2·a₀)");
  assert.equal(pretty(readExpression("sqrt( 2 g h )", ["g", "h"])), "√(2·g·h)");
  const q = readQuantity("19.1 kN");
  assert.equal(q.q.v, 19100);
  assert.throws(() => readUnit("3 m"), ReadError);
});

test("Set 00 messy-but-right vs wrong: density, compact unit powers, SI-required conversions, percent", () => {
  const density: NumberField = { label: "ρ", unit: "kg/m^3", requireSI: true, answer: () => 7850 };
  for (const s of ["7.85e3 kg/m^3", "7850 kg/m3", "7850 kg/m^3", "7850 kg m^-3", "7850 kg·m⁻³", "7.85*10^3 kg/m3", "7850 kg m^(-3)"]) {
    const r = num(density, s);
    assert.equal(r.verdict, "pass", `${s}: ${r.message}`);
  }
  const unconverted = num(density, "7.85 g/cm^3");
  assert.equal(unconverted.verdict, "fail");
  assert.match(unconverted.message, /still in|not SI units/i);
  const pv = previewNumber(density, "7.85 g/cm3", {});
  assert.ok(pv?.ok && !pv.text.includes("7850"), `preview must not spoil SI conversion: ${pv?.text}`);
  assert.equal(num(density, "7.85 g/cm3").verdict, "fail");
  assert.equal(num(density, "7.85 kg/m^3").verdict, "fail"); // off by 10^3
  assert.match(num(density, "7.85 kg/m^3").message, /1000/);

  const convSpeed: NumberField = { label: "v", unit: "m/s", requireSI: true, answer: () => 100 / 3.6 };
  for (const s of ["27.78 m/s", "27.78 m s^-1", "27,78 m/s"]) assert.equal(num(convSpeed, s).verdict, "pass", s);
  const badKmh = num(convSpeed, "100 km/h");
  assert.equal(badKmh.verdict, "fail");
  assert.match(badKmh.message, /not SI units/);

  const convAcc: NumberField = { label: "a", unit: "m/s^2", requireSI: true, answer: () => 72000 / 3600 ** 2 };
  for (const s of ["5.56e-3 m/s^2", "0.00556 m/s2", "5.56e-3 m s^-2"]) assert.equal(num(convAcc, s).verdict, "pass", s);
  assert.equal(num(convAcc, "72 km/h2").verdict, "fail");

  const pct: NumberPart = { kind: "number", label: "reduction", unit: "%", bareUnit: "%", answer: () => 83.6 };
  for (const s of ["83.6%", "83.6 %", "83,6%", "83.6"]) assert.equal(checkPart(pct, [s], {}).verdict, "pass", s);
  assert.equal(checkPart(pct, ["16.4%"], {}).verdict, "fail");
  assert.equal(checkPart(pct, ["83.6 m"], {}).verdict, "fail");
});

test("Set 00 vectors: tuple notation (2, -1, 3) m and component boxes", () => {
  const v3: VectorPart = {
    kind: "vector",
    label: "S",
    fields: [
      { label: "x", unit: "m", answer: () => 2 },
      { label: "y", unit: "m", answer: () => -1 },
      { label: "z", unit: "m", answer: () => 3 },
    ],
  };
  for (const inp of [["(2, -1, 3) m"], ["[2, -1, 3] m"], ["(2, -1, 3)"], ["(2 m, -1 m, 3 m)"], ["2", "-1", "3"], ["2 m", "-100 cm", "3 m"]]) {
    const r = checkPart(v3, inp, {});
    assert.equal(r.verdict, "pass", `${JSON.stringify(inp)}: ${r.message}`);
  }
  const wrongSign = checkPart(v3, ["(2, 1, 3) m"], {});
  assert.equal(wrongSign.verdict, "fail");
  assert.match(wrongSign.message, /wrong sign/);
  assert.equal(checkPart(v3, ["(2, -1, 3) s"], {}).verdict, "fail");
  assert.equal(checkPart(v3, ["(2, -1) m"], {}).verdict, "unreadable");
});

test("Set 00 symbolic CoM expressions: L/2, 2L/3, R + 11a/18, h/3, and 0", () => {
  const rod: ExprPart = {
    kind: "expr",
    label: "x_CM",
    unit: "m",
    symbols: { L: { unit: "m", range: [0.5, 10] } },
    answer: () => "L/2",
  };
  for (const s of ["L/2", "0.5*L", "0.5 L", "l/2", "(1/2)*L"]) assert.equal(checkExpr(rod, s, {}).verdict, "pass", s);
  assert.equal(checkExpr(rod, "2L/3", {}).verdict, "fail");

  const rod23: ExprPart = { ...rod, answer: () => "2*L/3" };
  for (const s of ["2L/3", "2*L/3", "(2/3)*L", "2/3*L"]) assert.equal(checkExpr(rod23, s, {}).verdict, "pass", s);
  assert.equal(checkExpr(rod23, "L/2", {}).verdict, "fail");

  const zeroY: ExprPart = { ...rod, answer: () => "0" };
  for (const s of ["0", "0*L", "L - L"]) assert.equal(checkExpr(zeroY, s, {}).verdict, "pass", s);
  assert.equal(checkExpr(zeroY, "L", {}).verdict, "fail");

  const spheres: ExprPart = {
    kind: "expr",
    label: "y_CM",
    unit: "m",
    symbols: { R: { unit: "m", range: [0.2, 2] }, a: { unit: "m", range: [4, 20] } },
    answer: () => "R + sqrt(3)*a/6",
  };
  for (const s of ["R + sqrt(3)*a/6", "R + √(3)*a/6", "R + a*sqrt(3)/6", "(6*R + sqrt(3)*a)/6"]) {
    assert.equal(checkExpr(spheres, s, {}).verdict, "pass", s);
  }
  assert.equal(checkExpr(spheres, "sqrt(3)*a/6", {}).verdict, "fail");
});

test("Set 00 choice and dynamic unit parts", () => {
  const ch: ChoicePart = {
    kind: "choice",
    label: "SI unit of power",
    options: () => ["W = kg m² s⁻³", "W = kg m² s⁻²", "W = kg m s⁻²"],
    reasons: () => [undefined, "That's J (energy), not W (power).", "That's N (force), not W (power)."],
    answer: () => 0,
  };
  assert.equal(checkPart(ch, ["0"], {}).verdict, "pass");
  const bad1 = checkPart(ch, ["1"], {});
  assert.equal(bad1.verdict, "fail");
  assert.match(bad1.message, /energy/);
  assert.equal(checkPart(ch, [""], {}).verdict, "empty");
  assert.equal(checkPart(ch, ["9"], {}).verdict, "unreadable");

  const uPart: UnitPart = { kind: "unit", label: "Pressure", answer: () => "kg/(m*s^2)" };
  for (const s of ["Pa", "N/m^2", "N/m2", "kg/(m*s^2)", "kg/(m*s2)", "kg m^-1 s^-2", "kg·m⁻¹·s⁻²"]) {
    assert.equal(checkPart(uPart, [s], {}).verdict, "pass", s);
  }
  assert.equal(checkPart(uPart, ["bar"], {}).verdict, "fail");
  assert.equal(checkPart(uPart, ["N"], {}).verdict, "fail");
});

// ---------------------------------------------------------------- Set 02 / Set 04: forces, energy, momentum

test("Set 02/04 units: force, energy, power, friction coefficient, impulse", () => {
  const F: NumberField = { label: "F", unit: "N", answer: () => 19100 };
  for (const s of ["19.1kN", "19.1 kN", "19100 N", "19 100 N".replace(" ", ""), "1.91e4 N", "19100 kg m/s^2", "1.91*10^4 N"]) assert.equal(num(F, s).verdict, "pass", s);
  assert.equal(num(F, "19100").verdict, "unreadable", "a force needs its unit");
  assert.equal(num(F, "19.1 J").verdict, "fail", "energy is not a force");
  const E: NumberField = { label: "E", unit: "J", answer: () => 1200 };
  for (const s of ["1.2e3 J", "1.2 kJ", "1200 J", "1200 N m", "1200 N·m", "1200 kg m^2/s^2", "0.0012 MJ", "1200 W s"]) assert.equal(num(E, s).verdict, "pass", s);
  assert.equal(num(E, "1.2 J").verdict, "fail");
  assert.match(num(E, "1.2 J").message, /1000/);
  assert.equal(num(E, "1200 W").verdict, "fail", "power is not energy");
  const P: NumberField = { label: "P", unit: "W", answer: () => 450 };
  for (const s of ["450 W", "450W", "0.45 kW", "450 J/s", "450 N m/s", "450 kg m^2 s^-3"]) assert.equal(num(P, s).verdict, "pass", s);
  assert.equal(num(P, "450 J").verdict, "fail");
  const mu: NumberField = { label: "μ", unit: "", answer: () => 0.35 };
  for (const s of ["0.35", "0,35", ".35", "35 %", "0.350", "7/20"]) assert.equal(num(mu, s).verdict, "pass", s);
  for (const s of ["0.53", "0.035", "3.5"]) assert.equal(num(mu, s).verdict, "fail", s);
  assert.equal(num(mu, "0.35 N").verdict, "fail", "a coefficient has no unit");
  const J: NumberField = { label: "J", unit: "N*s", answer: () => 5.5 };
  assert.notEqual(num(J, "5.5 Ns").verdict, "fail", "an ambiguous Ns never costs an attempt");
  for (const s of ["5.5 N s", "5.5 N·s", "5.5 N*s", "5.5 kg m/s", "5.5 kg·m/s", "5.5 kg*m*s^-1", "5500 g m/s"]) assert.equal(num(J, s).verdict, "pass", s);
  assert.equal(num(J, "5.5 N").verdict, "fail", "a force is not an impulse");
  const k: NumberField = { label: "k", unit: "N/m", answer: () => 612.5 };
  for (const s of ["612.5 N/m", "0.6125 kN/m", "6.125 N/cm", "612.5 kg/s^2"]) assert.equal(num(k, s).verdict, "pass", s);
  const rot: NumberField = { label: "f", unit: "rev/day", answer: () => 1741 };
  for (const s of ["1741 rev/day", "1741 rev/d", "72.5 rev/h", "1.209 rpm", "0.1266 rad/s"]) assert.equal(num(rot, s).verdict, "pass", s);
});

test("Set 02/04 named slips: sin/cos, μs vs μk, mass vs weight, km/h, factor 2, sign", () => {
  const th = (30 * Math.PI) / 180;
  const along: NumberField = {
    label: "F∥",
    unit: "N",
    answer: () => 380 * 9.81 * Math.sin(th),
    slips: () => [[380 * 9.81 * Math.cos(th), "That’s the component into the incline (cos); along it is m g sin θ."]],
  };
  assert.match(num(along, `${(380 * 9.81 * Math.cos(th)).toFixed(1)} N`).message, /cos/);
  const weight: NumberField = { label: "F_G", unit: "N", answer: () => 1500 * 9.81 };
  assert.match(num(weight, "1500 N").message, /factor of g/, "mass typed as weight");
  const muS: NumberField = { label: "μs", unit: "", answer: () => 0.54, slips: () => [[0.5, "That’s μ_k; the question asks for static friction μ_s."]] };
  assert.match(num(muS, "0.5").message, /static/);
  const vkmh: NumberField = { label: "v", unit: "m/s", answer: () => 15 };
  assert.match(num(vkmh, "54 m/s").message, /km\/h/);
  const half: NumberField = { label: "E", unit: "J", answer: () => 112.5 };
  assert.match(num(half, "225 J").message, /factor of 2/, "forgotten ½");
  const v1f: NumberField = { label: "v1f", unit: "m/s", answer: () => -1.6 };
  assert.match(num(v1f, "1.6 m/s").message, /sign/);
});

test("Set 02/04 expressions: sqrt(2*g*h), m*g*sin(theta), (M+m)/m*2*sqrt(g*l)", () => {
  const inc: ExprPart = { kind: "expr", label: "F", unit: "N", symbols: { m: { unit: "kg", range: [1, 10] }, g: { unit: "m/s^2", range: [9, 10] }, theta: { unit: "rad", range: [0.1, 1.2] } }, answer: () => "m*g*sin(theta)" };
  for (const s of ["m*g*sin(theta)", "m g sin(θ)", "mg sin θ".replace(" θ", "(θ)"), "sin(theta)*g*m", "m*g*cos(pi/2 - theta)"]) assert.equal(checkExpr(inc, s, {}).verdict, "pass", s);
  assert.equal(checkExpr(inc, "m*g*cos(theta)", {}).verdict, "fail");
  assert.equal(checkExpr(inc, "m*sin(theta)", {}).verdict, "fail", "mass instead of weight: wrong unit");
  const bullet: ExprPart = { kind: "expr", label: "v", unit: "m/s", symbols: { M: { unit: "kg", range: [0.5, 10] }, m: { unit: "kg", range: [0.002, 0.2] }, g: { unit: "m/s^2", range: [9, 10] }, l: { unit: "m", range: [0.2, 3] } }, answer: () => "(M+m)/m*2*sqrt(g*l)" };
  for (const s of ["(M+m)/m*2*sqrt(g*l)", "2(M+m)√(gl)/m", "2*(1 + M/m)*sqrt(g*l)", "(M+m)/m * sqrt(4 g l)"]) assert.equal(checkExpr(bullet, s, {}).verdict, "pass", s);
  assert.equal(checkExpr(bullet, "(M+m)/m*sqrt(5*g*l)", {}).verdict, "fail");
  assert.equal(checkExpr(fall, "sqrt(2*g*h)", {}).verdict, "pass");
});

test("force checklist: the set must match; extra forces are named, missing ones hinted", () => {
  const fbd: ForcesPart = {
    kind: "forces",
    label: "FBD",
    body: "the block",
    options: [
      { id: "W", label: "Weight F_G = mg, down" },
      { id: "N", label: "Normal force F_N, up", missing: "What keeps it from sinking into the table?" },
      { id: "T", label: "Rope force, towards the pulley" },
      { id: "fr", label: "Friction", extra: "The surface is smooth: no friction." },
      { id: "cf", label: "Centrifugal force" },
    ],
    answer: ["W", "N", "T"],
  };
  for (const s of ["N,T,W", "W,N,T", "T, W, N", "W,N,T,W"]) assert.equal(checkPart(fbd, [s], {}).verdict, "pass", s);
  const missing = checkPart(fbd, ["W,T"], {});
  assert.equal(missing.verdict, "fail");
  assert.match(missing.message, /sinking/);
  assert.doesNotMatch(missing.message, /Normal force/, "a missing force is hinted, not named");
  const extra = checkPart(fbd, ["W,N,T,fr"], {});
  assert.equal(extra.verdict, "fail");
  assert.match(extra.message, /smooth/);
  const extraDefault = checkPart(fbd, ["W,N,T,cf"], {});
  assert.match(extraDefault.message, /Centrifugal force.*does not act on the block/);
  const two = checkPart(fbd, ["W"], {});
  assert.match(two.message, /2 forces are missing/);
  assert.equal(checkPart(fbd, [""], {}).verdict, "empty");
  assert.equal(checkPart(fbd, ["W,zzz"], {}).verdict, "unreadable");
});
