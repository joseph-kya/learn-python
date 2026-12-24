// Reference card for the twin pages: constants, SI units, prefixes and trig reminders. General facts only, never a
// problem's result. A section that would answer a twin outright (the SI-unit and conversion problems of Set 00) is
// withheld on that twin. Text is math-lite (see format.ts). Pure TS, no DOM.

export interface RefItem {
  /** The fact in math-lite, e.g. "$g = 9.81~[[m/s^2]]$". */
  expr: string;
  name: string;
  /** Machine-checkable content, verified by tests/physics-ux.test.ts. */
  check?:
    | { kind: "value"; value: number; unit: string }
    | { kind: "unit"; unit: string; base: string }
    | { kind: "prefix"; symbol: string; exponent: number }
    | { kind: "trig"; fn: "sin" | "cos" | "tan"; deg: number; value: number }
    | { kind: "angle"; rad: number; deg: number };
}

export interface RefSection {
  id: "constants" | "units" | "prefixes" | "conversions" | "trig";
  title: string;
  items: RefItem[];
  /** Twins whose question this section would answer outright. */
  withheldOn?: string[];
}

export const REFERENCE: RefSection[] = [
  {
    id: "constants",
    title: "Constants",
    items: [
      { expr: "$g = 9.81~[[m/s^2]]$", name: "Free-fall acceleration near Earth’s surface", check: { kind: "value", value: 9.81, unit: "m/s^2" } },
      { expr: "$G = 6.674 \\times 10^{-11}~[[N*m^2/kg^2]]$", name: "Gravitational constant", check: { kind: "value", value: 6.674e-11, unit: "N*m^2/kg^2" } },
      { expr: "$c = 2.998 \\times 10^8~[[m/s]]$", name: "Speed of light in vacuum", check: { kind: "value", value: 2.998e8, unit: "m/s" } },
      { expr: "$\\pi = 3.14159…$", name: "", check: { kind: "value", value: 3.14159, unit: "" } },
      { expr: "$180° = \\pi~[[rad]]$", name: "Half a turn", check: { kind: "angle", rad: Math.PI, deg: 180 } },
      { expr: "$1~[[rad]] = 57.30°$", name: "One radian in degrees", check: { kind: "angle", rad: 1, deg: 57.3 } },
      { expr: "$1° = 0.01745~[[rad]]$", name: "One degree in radians", check: { kind: "angle", rad: 0.01745, deg: 1 } },
    ],
  },
  {
    id: "units",
    title: "Derived SI units",
    withheldOn: ["p00-t01", "p00-t03"],
    items: [
      { expr: "$[[N]] = [[kg*m/s^2]]$", name: "Newton, force", check: { kind: "unit", unit: "N", base: "kg*m/s^2" } },
      { expr: "$[[J]] = [[N*m]] = [[kg*m^2/s^2]]$", name: "Joule, work and energy", check: { kind: "unit", unit: "J", base: "N*m" } },
      { expr: "$[[W]] = [[J/s]] = [[kg*m^2/s^3]]$", name: "Watt, power", check: { kind: "unit", unit: "W", base: "J/s" } },
      { expr: "$[[Pa]] = [[N/m^2]] = [[kg*m^-1*s^-2]]$", name: "Pascal, pressure", check: { kind: "unit", unit: "Pa", base: "N/m^2" } },
    ],
  },
  {
    id: "prefixes",
    title: "SI prefixes",
    withheldOn: ["p00-t02", "p00-t04"],
    items: [
      { expr: "G = $10^9$", name: "giga", check: { kind: "prefix", symbol: "G", exponent: 9 } },
      { expr: "M = $10^6$", name: "mega", check: { kind: "prefix", symbol: "M", exponent: 6 } },
      { expr: "k = $10^3$", name: "kilo", check: { kind: "prefix", symbol: "k", exponent: 3 } },
      { expr: "c = $10^{-2}$", name: "centi", check: { kind: "prefix", symbol: "c", exponent: -2 } },
      { expr: "m = $10^{-3}$", name: "milli", check: { kind: "prefix", symbol: "m", exponent: -3 } },
      { expr: "μ = $10^{-6}$", name: "micro", check: { kind: "prefix", symbol: "μ", exponent: -6 } },
      { expr: "n = $10^{-9}$", name: "nano", check: { kind: "prefix", symbol: "n", exponent: -9 } },
    ],
  },
  {
    id: "conversions",
    title: "Conversions",
    withheldOn: ["p00-t02", "p00-t04"],
    items: [
      { expr: "$1~[[km/h]] = \\frac{1}{3.6}~[[m/s]]$", name: "Speed", check: { kind: "value", value: 1 / 3.6, unit: "m/s" } },
      { expr: "$1~[[h]] = 3600~[[s]]$", name: "Hour", check: { kind: "value", value: 3600, unit: "s" } },
      { expr: "$1~[[rev]] = 2\\pi~[[rad]] = 360°$", name: "One turn", check: { kind: "angle", rad: 2 * Math.PI, deg: 360 } },
    ],
  },
  {
    id: "trig",
    title: "Trig and components",
    items: [
      { expr: "$\\sin 30° = \\cos 60° = 0.5$", name: "", check: { kind: "trig", fn: "sin", deg: 30, value: 0.5 } },
      { expr: "$\\sin 45° = \\cos 45° = 0.7071$", name: "√2 / 2", check: { kind: "trig", fn: "sin", deg: 45, value: 0.7071 } },
      { expr: "$\\sin 60° = \\cos 30° = 0.8660$", name: "√3 / 2", check: { kind: "trig", fn: "sin", deg: 60, value: 0.866 } },
      { expr: "$\\tan 45° = 1$", name: "", check: { kind: "trig", fn: "tan", deg: 45, value: 1 } },
      { expr: "$A_x = A \\cos\\theta$, $A_y = A \\sin\\theta$", name: "θ measured from the +x axis" },
      { expr: "$A = \\sqrt{A_x^2 + A_y^2}$", name: "Magnitude from components" },
      { expr: "$\\tan\\theta = A_y / A_x$", name: "Check the quadrant from the signs" },
    ],
  },
];

/** The sections for one twin, each marked withheld when it would answer that twin. */
export function referenceFor(twinId: string): { section: RefSection; withheld: boolean }[] {
  return REFERENCE.map((section) => ({ section, withheld: section.withheldOn?.includes(twinId) ?? false }));
}
