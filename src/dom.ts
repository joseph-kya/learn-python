// Tiny element builder. Children may be nodes, strings, arrays, or false/null (skipped).
export type Child = Node | string | number | false | null | undefined | Child[];
type Attrs = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
      else if (k === "class") el.className = String(v);
      else if (k === "html") el.innerHTML = String(v);
      else if (k === "dataset") Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? "" : String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el: Node, children: Child[]) {
  for (const c of children) {
    if (c === false || c === null || c === undefined) continue;
    if (Array.isArray(c)) append(el, c);
    else el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
}

const svgCache = new Map<string, Element>();

/** An element from an SVG string (icons), cloned from a cached template node. */
export function svg(markup: string): Element {
  let cached = svgCache.get(markup);
  if (!cached) {
    const t = document.createElement("template");
    t.innerHTML = markup.trim();
    cached = t.content.firstElementChild!;
    svgCache.set(markup, cached);
  }
  return cached.cloneNode(true) as Element;
}
