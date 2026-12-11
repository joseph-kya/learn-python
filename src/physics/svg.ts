// Tiny SVG builders for twin figures and the model graphs revealed by self-check parts. Pure strings, no DOM.
// Colours come from CSS (currentColor, .fig-accent, .fig-muted), so figures follow light and dark mode.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r1 = (x: number) => Math.round(x * 10) / 10;

export function svgFig(w: number, h: number, body: string, label: string): string {
  return `<svg class="fig-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

export function line(x1: number, y1: number, x2: number, y2: number, cls = "", dash = false): string {
  return `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="${cls}"${dash ? ' stroke-dasharray="4 4"' : ""}/>`;
}

export function path(d: string, cls = "", dash = false): string {
  return `<path d="${d}" class="${cls}" fill="none"${dash ? ' stroke-dasharray="4 4"' : ""}/>`;
}

export function poly(points: [number, number][], cls = ""): string {
  return `<polygon points="${points.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ")}" class="${cls}"/>`;
}

/** An arrow from (x1,y1) to (x2,y2) with a filled head. */
export function arrow(x1: number, y1: number, x2: number, y2: number, cls = "fig-accent"): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const L = 9;
  const W = 4;
  const bx = x2 - L * Math.cos(a);
  const by = y2 - L * Math.sin(a);
  const head: [number, number][] = [
    [x2, y2],
    [bx + W * Math.sin(a), by - W * Math.cos(a)],
    [bx - W * Math.sin(a), by + W * Math.cos(a)],
  ];
  return `<g class="${cls}">${line(x1, y1, bx, by, "fig-stroke")}${poly(head, "fig-fill")}</g>`;
}

export function text(x: number, y: number, s: string, anchor: "start" | "middle" | "end" = "start", cls = ""): string {
  return `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
}

/** Italic symbol with a subscript, for labels: sym("v","0") */
export function sym(s: string, sub = ""): string {
  return `<tspan font-style="italic">${esc(s)}</tspan>${sub ? `<tspan class="fig-sub" dy="3">${esc(sub)}</tspan><tspan dy="-3"></tspan>` : ""}`;
}

export function dot(x: number, y: number, rad = 3, cls = "fig-fill"): string {
  return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${rad}" class="${cls}"/>`;
}

export interface PlotSpec {
  w?: number;
  h?: number;
  xMax: number;
  yMin?: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  xTicks: number[];
  yTicks: number[];
  fmt: (x: number) => string;
  /** Pieces drawn as polylines (a jump in an a–t graph is two pieces). */
  pieces: { from: number; to: number; f: (t: number) => number }[];
  title?: string;
}

/** A small graph with axes, ticks and the curve; used for the v–t / a–t models. */
export function plot(spec: PlotSpec): string {
  const W = spec.w ?? 320;
  const H = spec.h ?? 170;
  const left = 46;
  const right = 14;
  const top = 18;
  const bottom = 30;
  const yMin = spec.yMin ?? 0;
  const X = (t: number) => left + ((W - left - right) * t) / spec.xMax;
  const Y = (v: number) => top + ((H - top - bottom) * (spec.yMax - v)) / (spec.yMax - yMin);
  let body = "";
  // axes
  body += arrow(left, Y(0), W - 4, Y(0), "fig-axis");
  body += arrow(left, H - bottom + 6, left, 4, "fig-axis");
  body += text(W - 6, Y(0) - 6, spec.xLabel, "end", "fig-small");
  body += text(left + 6, 12, spec.yLabel, "start", "fig-small");
  for (const t of spec.xTicks) {
    body += line(X(t), Y(0) - 3, X(t), Y(0) + 3, "fig-axis-line");
    body += text(X(t), Y(0) + 16, spec.fmt(t), "middle", "fig-small");
  }
  for (const v of spec.yTicks) {
    body += line(left - 3, Y(v), left + 3, Y(v), "fig-axis-line");
    body += text(left - 6, Y(v) + 4, spec.fmt(v), "end", "fig-small");
    body += line(left, Y(v), W - right, Y(v), "fig-grid", true);
  }
  for (const piece of spec.pieces) {
    const pts: string[] = [];
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const t = piece.from + ((piece.to - piece.from) * i) / n;
      pts.push(`${i === 0 ? "M" : "L"}${r1(X(t))} ${r1(Y(piece.f(t)))}`);
    }
    body += path(pts.join(" "), "fig-curve");
  }
  // At a jump the two one-sided limits are distinct. Neither is the derivative at the corner.
  for (let i = 1; i < spec.pieces.length; i++) {
    const prev = spec.pieces[i - 1];
    const next = spec.pieces[i];
    if (prev.to !== next.from) continue;
    const t = next.from;
    if (prev.f(t) === next.f(t)) body += dot(X(t), Y(next.f(t)), 3, "fig-fill fig-accent");
    else {
      body += circle(X(t), Y(prev.f(t)), 3.2, "fig-open");
      body += circle(X(t), Y(next.f(t)), 3.2, "fig-open");
    }
  }
  return svgFig(W, H, body, spec.title ?? `${spec.yLabel} against ${spec.xLabel}`);
}

/** A block or plate (filled with the raised colour, ink outline). */
export function rect(x: number, y: number, w: number, h: number, cls = "fig-box", rot?: { deg: number; cx: number; cy: number }): string {
  const tr = rot ? ` transform="rotate(${r1(rot.deg)} ${r1(rot.cx)} ${r1(rot.cy)})"` : "";
  return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="2" class="${cls}"${tr}/>`;
}

export function circle(cx: number, cy: number, rad: number, cls = "fig-box"): string {
  return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rad)}" class="${cls}"/>`;
}

/** A zig-zag spring from (x1,y1) to (x2,y2). */
export function spring(x1: number, y1: number, x2: number, y2: number, coils = 7, amp = 6): string {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const lead = Math.min(8, L * 0.1);
  const pts: string[] = [`M${r1(x1)} ${r1(y1)}`, `L${r1(x1 + ux * lead)} ${r1(y1 + uy * lead)}`];
  const n = coils * 2;
  for (let i = 1; i < n; i++) {
    const s = lead + ((L - 2 * lead) * i) / n;
    const side = i % 2 ? amp : -amp;
    pts.push(`L${r1(x1 + ux * s - uy * side)} ${r1(y1 + uy * s + ux * side)}`);
  }
  pts.push(`L${r1(x2 - ux * lead)} ${r1(y2 - uy * lead)}`, `L${r1(x2)} ${r1(y2)}`);
  return path(pts.join(" "), "fig-ink fig-spring");
}

/** Hatched ground or wall along a line (short ticks on one side). */
export function hatch(x1: number, y1: number, x2: number, y2: number, side = 1, step = 9): string {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  let ticks = "";
  for (let s = step / 2; s < L; s += step) {
    const x = x1 + ux * s;
    const y = y1 + uy * s;
    const nx = -uy * side;
    const ny = ux * side;
    ticks += `M${r1(x)} ${r1(y)}L${r1(x - 5 * ux + 6 * nx)} ${r1(y - 5 * uy + 6 * ny)}`;
  }
  return line(x1, y1, x2, y2, "fig-ground") + path(ticks, "fig-hatch");
}
