// CodeMirror 6 set up for short Python programs: 4-space indent, Tab indents (Esc then Tab leaves),
// colours from CSS variables so light/dark follow the page.
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { python, pythonLanguage } from "@codemirror/lang-python";
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState, Prec, RangeSetBuilder, type Extension } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin, drawSelection, highlightActiveLine, keymap, lineNumbers, placeholder as ph, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { highlightCode, tagHighlighter, tags as t } from "@lezer/highlight";

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--code-keyword)" },
  { tag: [t.string, t.special(t.string)], color: "var(--code-string)" },
  { tag: [t.number, t.bool, t.null], color: "var(--code-number)" },
  { tag: t.comment, color: "var(--code-comment)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--code-function)" },
  { tag: [t.standard(t.variableName), t.className], color: "var(--code-builtin)" },
]);

const staticHighlighter = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], class: "tok-kw" },
  { tag: [t.string, t.special(t.string)], class: "tok-str" },
  { tag: [t.number, t.bool, t.null], class: "tok-num" },
  { tag: t.comment, class: "tok-cmt" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], class: "tok-fn" },
  { tag: [t.standard(t.variableName), t.className], class: "tok-bi" },
]);

const theme = EditorView.theme({
  "&": { color: "var(--ink)", backgroundColor: "transparent", fontSize: "var(--input-code-size, var(--code-size))" },
  ".cm-content": { fontFamily: "var(--mono)", padding: "12px 0", caretColor: "var(--accent)" },
  ".cm-gutters": { backgroundColor: "transparent", color: "var(--faint)", border: "none", fontFamily: "var(--mono)" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 var(--gutter-num-r, 12px) 0 var(--gutter-num-l, 20px)", minWidth: "2.4em" },
  ".cm-activeLine": { backgroundColor: "var(--line-active)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--muted)" },
  "&.cm-focused": { outline: "none" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: "var(--selection) !important" },
  ".cm-cursor": { borderLeftColor: "var(--accent)", borderLeftWidth: "2px" },
  ".cm-matchingBracket": { backgroundColor: "var(--line-active)", outline: "1px solid var(--line)" },
  ".cm-placeholder": { color: "var(--faint)" },
  ".cm-scroller": { lineHeight: "1.6", overflow: "auto" },
});

// Phones: wrap long lines instead of hiding them past the right edge, and keep the caret clear of
// the bottom action bar (a fixed .toolbar) when CodeMirror scrolls it into view.
const phone = typeof matchMedia === "function" ? matchMedia("(max-width: 699px)") : null;
// Hanging indent for wrapped rows: a continuation row starts 2 columns deeper than its line's own
// indentation. Python indents in steps of 4, so a continuation can never line up with a real block
// level and never reads as a dedent. Done with padding-left + negative text-indent on the line.
const HANG = 2;
const hangCache = new Map<number, Decoration>();
function hangDeco(cols: number): Decoration {
  let d = hangCache.get(cols);
  if (!d) {
    d = Decoration.line({ attributes: { style: `padding-left: calc(6px + ${cols}ch); text-indent: -${cols}ch` } });
    hangCache.set(cols, d);
  }
  return d;
}
function hangingIndent(view: EditorView): DecorationSet {
  const b = new RangeSetBuilder<Decoration>();
  const tab = view.state.tabSize;
  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to; ) {
      const line = view.state.doc.lineAt(pos);
      let cols = 0;
      for (const ch of line.text) {
        if (ch === " ") cols++;
        else if (ch === "\t") cols += tab - (cols % tab);
        else break;
      }
      b.add(line.from, line.from, hangDeco(cols + HANG));
      pos = line.to + 1;
    }
  }
  return b.finish();
}
const hangingIndentPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = hangingIndent(view);
    }
    update(u: ViewUpdate) {
      if (u.docChanged || u.viewportChanged) this.decorations = hangingIndent(u.view);
    }
  },
  { decorations: (v) => v.decorations },
);

const phoneExts: Extension = [
  EditorView.lineWrapping,
  hangingIndentPlugin,
  EditorView.scrollMargins.of((view) => {
    const bar = view.dom.closest(".editor-pane")?.querySelector<HTMLElement>(".toolbar");
    return bar && getComputedStyle(bar).position === "fixed" ? { bottom: bar.offsetHeight + 8 } : null;
  }),
];
const wrapComps = new Set<{ comp: Compartment; view: EditorView }>();
phone?.addEventListener("change", () => {
  for (const { comp, view } of wrapComps) view.dispatch({ effects: comp.reconfigure(phone.matches ? phoneExts : []) });
});
function phoneAware(view: EditorView, comp: Compartment): EditorView {
  const entry = { comp, view };
  wrapComps.add(entry);
  const destroy = view.destroy.bind(view);
  view.destroy = () => {
    wrapComps.delete(entry);
    destroy();
  };
  return view;
}

const pythonExts: Extension = [indentOnInput(), bracketMatching(), closeBrackets(), python(), syntaxHighlighting(highlight)];
const pythonKeymapExts: Extension = keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]);
const plainKeymapExts: Extension = keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]);

export interface EditorOptions {
  doc: string;
  parent: HTMLElement;
  label: string;
  onChange?: (doc: string) => void;
  /** Cmd/Ctrl+Enter */
  onPrimary?: () => void;
  /** Cmd/Ctrl+Shift+Enter */
  onSecondary?: () => void;
  onEscape?: () => void;
  plain?: boolean; // a text answer, not Python
  placeholder?: string;
}

export function createEditor(o: EditorOptions): EditorView {
  const keys = Prec.highest(
    keymap.of([
      { key: "Mod-Enter", run: () => (o.onPrimary?.(), true) },
      { key: "Mod-Shift-Enter", run: () => (o.onSecondary?.(), true) },
    ]),
  );
  const wrapComp = new Compartment();
  const view = new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc,
      extensions: [
        keys,
        wrapComp.of(phone?.matches ? phoneExts : []),
        o.plain ? [] : lineNumbers(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        indentUnit.of("    "),
        EditorState.tabSize.of(4),
        o.plain ? [] : pythonExts,
        o.plain ? plainKeymapExts : pythonKeymapExts,
        o.placeholder ? ph(o.placeholder) : [],
        theme,
        EditorView.contentAttributes.of({
          "aria-label": o.label,
          autocapitalize: "off",
          autocorrect: "off",
          spellcheck: "false",
          enterkeyhint: "enter",
        }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) o.onChange?.(u.state.doc.toString());
        }),
      ],
    }),
  });
  return phoneAware(view, wrapComp);
}

// ---------- Pooled EditorView for instant exercise-to-exercise navigation

interface PooledEditor {
  view: EditorView;
  modeComp: Compartment;
  histComp: Compartment;
  phComp: Compartment;
  attrComp: Compartment;
  lastPlain: boolean;
  lastPlaceholder: string | undefined;
  callbacks: {
    onChange?: (doc: string) => void;
    onPrimary?: () => void;
    onSecondary?: () => void;
    onEscape?: () => void;
  };
  suppressChange: boolean;
  inUse: boolean;
}

let pool: PooledEditor | null = null;

function modeExt(plain: boolean): Extension {
  return plain ? [plainKeymapExts] : [lineNumbers(), pythonExts, pythonKeymapExts];
}

function contentAttrs(label: string): Extension {
  return EditorView.contentAttributes.of({
    "aria-label": label,
    autocapitalize: "off",
    autocorrect: "off",
    spellcheck: "false",
    enterkeyhint: "enter",
  });
}

function ensurePool(): PooledEditor {
  if (pool) return pool;
  const modeComp = new Compartment();
  const histComp = new Compartment();
  const phComp = new Compartment();
  const attrComp = new Compartment();
  const wrapComp = new Compartment();
  const callbacks: PooledEditor["callbacks"] = {};
  const entry: PooledEditor = {
    view: null as unknown as EditorView,
    modeComp,
    histComp,
    phComp,
    attrComp,
    lastPlain: false,
    lastPlaceholder: undefined,
    callbacks,
    suppressChange: false,
    inUse: false,
  };
  const keys = Prec.highest(
    keymap.of([
      { key: "Mod-Enter", run: () => (entry.callbacks.onPrimary?.(), true) },
      { key: "Mod-Shift-Enter", run: () => (entry.callbacks.onSecondary?.(), true) },
      {
        key: "Escape",
        run: () => {
          if (!entry.callbacks.onEscape) return false;
          entry.callbacks.onEscape();
          return true;
        },
      },
    ]),
  );
  entry.view = new EditorView({
    state: EditorState.create({
      doc: "",
      extensions: [
        keys,
        wrapComp.of(phone?.matches ? phoneExts : []),
        modeComp.of(modeExt(false)),
        histComp.of(history()),
        drawSelection(),
        highlightActiveLine(),
        indentUnit.of("    "),
        EditorState.tabSize.of(4),
        phComp.of([]),
        theme,
        attrComp.of(contentAttrs("Your code")),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !entry.suppressChange) entry.callbacks.onChange?.(u.state.doc.toString());
        }),
      ],
    }),
  });
  phoneAware(entry.view, wrapComp);
  pool = entry;
  return entry;
}

/** Pre-construct the pooled EditorView during idle time so the first Exercise navigation is instant. */
export function warmEditor() {
  ensurePool();
}

/** Acquire the pooled EditorView for an exercise page, reconfiguring it in place without teardown/rebuild. */
export function acquireEditor(o: EditorOptions): { view: EditorView; release: () => void } {
  const p = ensurePool();
  if (p.inUse) {
    const view = createEditor(o);
    return { view, release: () => view.destroy() };
  }
  p.inUse = true;
  p.callbacks.onChange = o.onChange;
  p.callbacks.onPrimary = o.onPrimary;
  p.callbacks.onSecondary = o.onSecondary;
  p.callbacks.onEscape = o.onEscape;
  p.suppressChange = true;
  const plain = !!o.plain;
  const effects = [p.histComp.reconfigure(history()), p.attrComp.reconfigure(contentAttrs(o.label))];
  if (plain !== p.lastPlain) {
    p.lastPlain = plain;
    effects.push(p.modeComp.reconfigure(modeExt(plain)));
  }
  if (o.placeholder !== p.lastPlaceholder) {
    p.lastPlaceholder = o.placeholder;
    effects.push(p.phComp.reconfigure(o.placeholder ? ph(o.placeholder) : []));
  }
  o.parent.append(p.view.dom);
  p.view.dispatch({
    changes: { from: 0, to: p.view.state.doc.length, insert: o.doc },
    selection: { anchor: 0 },
    effects,
  });
  p.suppressChange = false;
  return {
    view: p.view,
    release: () => {
      p.inUse = false;
      p.callbacks.onChange = undefined;
      p.callbacks.onPrimary = undefined;
      p.callbacks.onSecondary = undefined;
      p.callbacks.onEscape = undefined;
      p.view.dom.remove();
    },
  };
}

export function setDoc(view: EditorView, doc: string) {
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc } });
}

export interface StaticCodeHandle {
  destroy(): void;
}

/** Lightweight syntax-highlighted code block using Lezer without constructing a full EditorView. */
export function staticCode(
  code: string,
  parent: HTMLElement,
  label: string,
  lang: "python" | "text" = "python",
  withLineNumbers = false,
): StaticCodeHandle {
  const src = code.replace(/\n$/, "");
  const root = document.createElement("div");
  root.className = "cm-editor cm-static";
  const scroller = document.createElement("div");
  scroller.className = "cm-scroller";

  const lines = src.split("\n");
  if (withLineNumbers) {
    const gutters = document.createElement("div");
    gutters.className = "cm-gutters";
    gutters.setAttribute("aria-hidden", "true");
    const ln = document.createElement("div");
    ln.className = "cm-gutter cm-lineNumbers";
    const frag = document.createDocumentFragment();
    for (let i = 1; i <= lines.length; i++) {
      const el = document.createElement("div");
      el.className = "cm-gutterElement";
      el.textContent = String(i);
      frag.appendChild(el);
    }
    ln.appendChild(frag);
    gutters.appendChild(ln);
    scroller.appendChild(gutters);
  }

  const content = document.createElement("div");
  content.className = "cm-content";
  content.setAttribute("aria-label", label);
  if (withLineNumbers) content.tabIndex = 0;

  if (lang === "python") {
    const tree = pythonLanguage.parser.parse(src);
    const frag = document.createDocumentFragment();
    let lineEl = document.createElement("div");
    lineEl.className = "cm-line";
    highlightCode(
      src,
      tree,
      staticHighlighter,
      (text, cls) => {
        if (cls) {
          const sp = document.createElement("span");
          sp.className = cls;
          sp.textContent = text;
          lineEl.appendChild(sp);
        } else {
          lineEl.appendChild(document.createTextNode(text));
        }
      },
      () => {
        if (!lineEl.firstChild) lineEl.appendChild(document.createElement("br"));
        frag.appendChild(lineEl);
        lineEl = document.createElement("div");
        lineEl.className = "cm-line";
      },
    );
    if (!lineEl.firstChild) lineEl.appendChild(document.createElement("br"));
    frag.appendChild(lineEl);
    content.appendChild(frag);
  } else {
    const frag = document.createDocumentFragment();
    for (const line of lines) {
      const lineEl = document.createElement("div");
      lineEl.className = "cm-line";
      if (line) lineEl.textContent = line;
      else lineEl.appendChild(document.createElement("br"));
      frag.appendChild(lineEl);
    }
    content.appendChild(frag);
  }

  scroller.appendChild(content);
  root.appendChild(scroller);
  parent.appendChild(root);
  return { destroy: () => root.remove() };
}
