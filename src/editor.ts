// CodeMirror 6 set up for short Python programs: 4-space indent, Tab indents (Esc then Tab leaves),
// colours from CSS variables so light/dark follow the page.
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState, Prec } from "@codemirror/state";
import { EditorView, drawSelection, highlightActiveLine, keymap, lineNumbers, placeholder as ph } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--code-keyword)" },
  { tag: [t.string, t.special(t.string)], color: "var(--code-string)" },
  { tag: [t.number, t.bool, t.null], color: "var(--code-number)" },
  { tag: t.comment, color: "var(--code-comment)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--code-function)" },
  { tag: [t.standard(t.variableName), t.className], color: "var(--code-builtin)" },
]);

const theme = EditorView.theme({
  "&": { color: "var(--ink)", backgroundColor: "transparent", fontSize: "var(--code-size)" },
  ".cm-content": { fontFamily: "var(--mono)", padding: "12px 0", caretColor: "var(--accent)" },
  ".cm-gutters": { backgroundColor: "transparent", color: "var(--faint)", border: "none", fontFamily: "var(--mono)" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 12px 0 20px", minWidth: "2.4em" },
  ".cm-activeLine": { backgroundColor: "var(--line-active)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--muted)" },
  "&.cm-focused": { outline: "none" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: "var(--selection) !important" },
  ".cm-cursor": { borderLeftColor: "var(--accent)", borderLeftWidth: "2px" },
  ".cm-matchingBracket": { backgroundColor: "var(--line-active)", outline: "1px solid var(--line)" },
  ".cm-placeholder": { color: "var(--faint)" },
  ".cm-scroller": { lineHeight: "1.6", overflow: "auto" },
});

export interface EditorOptions {
  doc: string;
  parent: HTMLElement;
  label: string;
  onChange?: (doc: string) => void;
  /** Cmd/Ctrl+Enter */
  onPrimary?: () => void;
  /** Cmd/Ctrl+Shift+Enter */
  onSecondary?: () => void;
  plain?: boolean; // a text answer, not Python
  placeholder?: string;
}

export function createEditor(o: EditorOptions): EditorView {
  const lang = new Compartment();
  const keys = Prec.highest(
    keymap.of([
      { key: "Mod-Enter", run: () => (o.onPrimary?.(), true) },
      { key: "Mod-Shift-Enter", run: () => (o.onSecondary?.(), true) },
    ]),
  );
  const view = new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc,
      extensions: [
        keys,
        o.plain ? [] : lineNumbers(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        indentUnit.of("    "),
        EditorState.tabSize.of(4),
        o.plain ? [] : [indentOnInput(), bracketMatching(), closeBrackets(), lang.of(python()), syntaxHighlighting(highlight)],
        keymap.of([...(o.plain ? [] : closeBracketsKeymap), ...defaultKeymap, ...historyKeymap, indentWithTab]),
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
  return view;
}

export function setDoc(view: EditorView, doc: string) {
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc } });
}

/** Read-only highlighted code (examples' companions, solutions). */
export function staticCode(code: string, parent: HTMLElement, label: string, lang: "python" | "text" = "python"): EditorView {
  return new EditorView({
    parent,
    state: EditorState.create({
      doc: code.replace(/\n$/, ""),
      extensions: [
        EditorState.readOnly.of(true),
        EditorView.editable.of(false),
        lang === "python" ? [python(), syntaxHighlighting(highlight)] : [],
        theme,
        EditorView.contentAttributes.of({ "aria-label": label }),
      ],
    }),
  });
}
