// The answer suite: messy-but-right answers must all pass, wrong ones must fail with the right kind of message,
// and unreadable input must say "could not read" (never "wrong"). Run with npm test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkExpr, checkNumberField, checkPart } from "../src/physics/check.ts";
import { ReadError, pretty, readExpression, readQuantity, readUnit } from "../src/physics/expr.ts";
import type { ExprPart, NumberField, NumberPart, VectorPart } from "../src/physics/types.ts";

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
