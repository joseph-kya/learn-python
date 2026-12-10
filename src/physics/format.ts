// Number and unit formatting, and "math-lite": the small markup twins use instead of LaTeX. Pure TS, no DOM.

const SUPD: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const sup = (s: string) => s.split("").map((c) => SUPD[c] ?? c).join("");

/** A number with `sig` significant figures, trailing zeros dropped: 19.1, 0.0272, 1.91 × 10⁴. */
export function fmt(x: number, sig = 3): string {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0 || Math.abs(x) < 1e-12) return "0";
  const ax = Math.abs(x);
  if (ax >= 1e6 || ax < 1e-3) {
    const [m, e] = x.toExponential(sig - 1).split("e");
    return `${trimZeros(m)} × 10${sup(String(Number(e)))}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(ax)));
  let s = x.toFixed(Math.min(digits, 10));
  if (s.includes(".")) s = trimZeros(s);
  return s.replace("-", "−");
}

/** The same number in a form the answer parser reads back (1.91e4, -3.5): used for reference answers and tests. */
export function fmtPlain(x: number, sig = 5): string {
  if (x === 0) return "0";
  const ax = Math.abs(x);
  if (ax >= 1e6 || ax < 1e-3) {
    const [m, e] = x.toExponential(sig - 1).split("e");
    return `${trimZeros(m)}e${Number(e)}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(ax)));
  const s = x.toFixed(Math.min(digits, 12));
  return s.includes(".") ? trimZeros(s) : s;
}

function trimZeros(s: string): string {
  return s.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

/** A parameter as printed in a prompt: fixed decimals (18.0 m stays 18.0). */
export function fixed(x: number, dp: number): string {
  return x.toFixed(dp).replace("-", "−");
}

/** "m/s^2" → "m/s²", "deg" → "°", "*" → "·". */
export function unitText(u: string): string {
  return u
    .replace(/\^\(?(-?\d+)\)?/g, (_, e: string) => sup(e))
    .replace(/\*/g, "·")
    .replace(/\bdeg\b/g, "°");
}

/** A quantity for prose: "19.1 m/s²", "30°". */
export function q(x: number, unit: string, sig = 3): string {
  const u = unitText(unit);
  if (u === "°") return `${fmt(x, sig)}°`;
  return u ? `${fmt(x, sig)} ${u}` : fmt(x, sig);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", theta: "θ", phi: "φ", varphi: "φ", omega: "ω", tau: "τ", pi: "π", rho: "ρ", mu: "μ", lambda: "λ", sigma: "σ",
};

/** Math inside $…$: identifiers italic (numbers and units upright), _x / _{xy} subscripts, ^x / ^{xy} superscripts,
 *  * → ·, -> → →, Greek names → letters, \vec{v} → v⃗ (bold), \hat{i} → î. Units are written in [[m/s^2]]. */
function mathHtml(src: string): string {
  let out = "";
  let i = 0;
  const readGroup = (): string => {
    if (src[i] === "{") {
      let depth = 0;
      const start = i + 1;
      for (; i < src.length; i++) {
        if (src[i] === "{") depth++;
        else if (src[i] === "}" && --depth === 0) break;
      }
      const g = src.slice(start, i);
      i++;
      return g;
    }
    const m = /^(\\?[A-Za-z]+|[0-9.]+|.)/.exec(src.slice(i))!;
    i += m[0].length;
    return m[0];
  };
  while (i < src.length) {
    const c = src[i];
    const rest = src.slice(i);
    let m: RegExpExecArray | null;
    if (c === "_" || c === "^") {
      i++;
      const g = readGroup();
      out += c === "_" ? `<sub>${mathHtml(g)}</sub>` : `<sup>${mathHtml(g)}</sup>`;
    } else if ((m = /^\[\[([^\]]*)\]\]/.exec(rest))) {
      out += `<span class="mu">${esc(unitText(m[1]))}</span>`;
      i += m[0].length;
    } else if ((m = /^\\vec\{([^}]*)\}/.exec(rest))) {
      out += `<b class="mv">${mathHtml(m[1])}</b>`;
      i += m[0].length;
    } else if ((m = /^\\hat\{([^}]*)\}/.exec(rest))) {
      out += `<b class="mv">${esc(m[1])}̂</b>`;
      i += m[0].length;
    } else if ((m = /^\\bar\{([^}]*)\}/.exec(rest))) {
      out += `<span class="mbar">${mathHtml(m[1])}</span>`;
      i += m[0].length;
    } else if ((m = /^\\sqrt\{([^}]*)\}/.exec(rest))) {
      out += `√<span class="ov">${mathHtml(m[1])}</span>`;
      i += m[0].length;
    } else if ((m = /^\\frac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/.exec(rest))) {
      out += `<span class="fr"><span>${mathHtml(m[1])}</span><span>${mathHtml(m[2])}</span></span>`;
      i += m[0].length;
    } else if ((m = /^\\(sin|cos|tan|arctan|arcsin|arccos|ln|exp|lim|max|min|asinh)\b/.exec(rest))) {
      out += m[1];
      i += m[0].length;
    } else if ((m = /^\\(times|cdot|angle|int|pm)\b/.exec(rest))) {
      out += { times: "×", cdot: "·", angle: "∠", int: "∫", pm: "±" }[m[1]]!;
      i += m[0].length;
    } else if ((m = /^\\([A-Za-z]+)/.exec(rest))) {
      out += GREEK[m[1]] ? `<i>${GREEK[m[1]]}</i>` : esc(m[1]);
      i += m[0].length;
    } else if (rest.startsWith("->")) {
      out += " → ";
      i += 2;
    } else if (rest.startsWith("<=")) {
      out += " ≤ ";
      i += 2;
    } else if (rest.startsWith(">=")) {
      out += " ≥ ";
      i += 2;
    } else if (c === "*") {
      out += "·";
      i++;
    } else if (c === "-") {
      out += "−";
      i++;
    } else if (/[A-Za-z]/.test(c)) {
      m = /^[A-Za-z]/.exec(rest)!;
      out += `<i>${m[0]}</i>`;
      i++;
    } else if (c === "~") {
      out += " ";
      i++;
    } else {
      out += esc(c);
      i++;
    }
  }
  return out;
}

/** Inline markup: $math$, **bold**, *italic*. */
export function inline(src: string): string {
  const parts = src.split(/(\$[^$]+\$)/g);
  return parts
    .map((part) => {
      if (part.startsWith("$") && part.endsWith("$") && part.length > 1) return `<span class="m">${mathHtml(part.slice(1, -1))}</span>`;
      return esc(part)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    })
    .join("");
}

/** Block markup: paragraphs separated by blank lines; "$$…$$" lines become display maths; "- " lines a list. */
export function block(src: string): string {
  return src
    .trim()
    .split(/\n\s*\n/)
    .map((para) => {
      const t = para.trim();
      if (t.startsWith("$$") && t.endsWith("$$")) return `<p class="mdisp"><span class="m">${mathHtml(t.slice(2, -2).trim())}</span></p>`;
      const lines = t.split("\n");
      if (lines.every((l) => l.startsWith("- "))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join("")}</ul>`;
      return `<p>${lines.map(inline).join("<br>")}</p>`;
    })
    .join("");
}

/** Plain text of markup (for titles, aria labels and tests). */
export function plain(src: string): string {
  return block(src).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
