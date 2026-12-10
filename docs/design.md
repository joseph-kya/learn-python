# Design: learn-python ("Python reps")

**Reference:** `awesome-design-md/apple` (Apple's DESIGN.md). Borrowed principles: near-invisible chrome so the content (here: code and test feedback) is the product; one action colour that marks every interactive element; system type with tight tracking at display sizes and a 17px body; pill-shaped primary actions with `scale(0.97)` press; elevation by surface change, not shadows. Not borrowed: Apple's palette hexes, product tiles, photography. Joseph's own rules (calm, Apple-like, generous rounding, one shared scale, state shown by tint and icon, bold gradient only on home with an off switch) win where they differ.

**Mode:** Operate (a tool used daily on a Mac in Chrome/Arc). Desktop first (1440×900, 1280×800); narrow screens stack and must not break.

## The idea
A calm workbench. The code editor and the test feedback are the brightest, highest-contrast things on screen; everything else recedes onto a soft canvas. On desktop the exercise is three panes side by side, task | editor | results, so a rep is: read, type, ⌘↵, read the ledger, ⌘↵ again for the next one, without scrolling. The one loud moment is the home page's full-bleed grainy mesh gradient, which can be switched off.

## Colour tokens
| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--canvas` | `#f3f3f5` | `#0f0f11` | page ground |
| `--surface` | `#ffffff` | `#1a1a1d` | cards, editor (code stays on the cleanest surface) |
| `--raised` | `#f8f8fa` | `#222226` | inset blocks inside a card (I/O boxes, examples) |
| `--ink` | `#1c1c1e` | `#f2f2f4` | text |
| `--muted` | `#636368` | `#a3a3a9` | secondary text (≥ 4.5:1 on canvas and surface) |
| `--faint` | `#a1a1a6` | `#5f5f65` | line numbers, decoration only |
| `--hairline` | `rgba(0,0,0,.08)` | `rgba(255,255,255,.09)` | separators, card edge |
| `--accent` | `#2259d6` | `#6b96ff` | every interactive element, focus ring |
| `--accent-tint` | `#eaf0fc` | `rgba(107,150,255,.14)` | hint cards, selected option |
| `--pass` / `--pass-tint` | `#18794a` / `#e6f4ec` | `#56c98a` / `rgba(86,201,138,.13)` | passed test, solved row |
| `--fail` / `--fail-tint` | `#c0331f` / `#fcece9` | `#ff8a78` / `rgba(255,138,120,.13)` | failed test |
| syntax | keyword `#3a3fb0`, string `#9a5800`, number `#0a7584`, comment `#86868b`, function `#1d5f99`, builtin `#94336e` | lighter equivalents | code only |

One accent. Pass/fail are always paired with an icon and words. No purple, no gradient anywhere except the home mesh.

**Home mesh** (`--mesh-*`): deep ink-blue `#0e1f4d`, ultramarine `#2156e0`, teal `#0f8f86`, warm coral `#ef7b52`, as overlapping radial gradients plus an SVG-noise grain layer. Text on it is white and large; the darkest blobs sit behind the text and the warm one stays away from it, so contrast is fixed by placing the text, never by dulling the mesh. Off switch: Settings → Home background.

## Type
System stack (`-apple-system, system-ui` → SF Pro on the Mac), code in `ui-monospace` (SF Mono). Weights 400 and 600 only.

| Token | Size / line height | Tracking | Use |
| --- | --- | --- | --- |
| display | 56 / 1.05 | -0.03em | home title |
| title-1 | 34 / 1.1 | -0.025em | unit title |
| title-2 | 26 / 1.15 | -0.02em | exercise title |
| headline | 17 / 1.3, 600 | -0.01em | card and section heads |
| body | 17 / 1.5 | -0.01em | explanations |
| body-ui | 15 / 1.47 | -0.005em | prompts in the task pane, controls |
| caption | 13 / 1.38 | 0 | meta, labels (sentence case, never tracked caps) |
| code | 14.5 desktop (setting: 12–22) / 1.6 | 0 | editor, I/O |

## Space, radii, elevation
- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 48, 64, 96. Every margin, padding and gap comes from it.
- Radii: pill `999px` (all buttons, chips, segmented controls); card `28px`; inner block inside a card `16px`; small inline chip `8px`; sheet/dialog `40px`. Nested radius = outer minus padding.
- Elevation: cards are white on the grey canvas with a hairline ring, no drop shadow. The only shadow is the dialog sheet.

## Layout
- Container 1200px for reading pages (home, unit, settings); the exercise workbench uses the full width with a 16px frame.
- Exercise ≥ 1180px: grid `minmax(340px, 400px) | minmax(0, 1fr) | minmax(360px, 420px)`, full viewport height under a 56px bar; each pane scrolls on its own. 900–1179px: task | editor, results under the editor. < 900px: one column (works, not polished).
- Unit ≥ 1000px: reading column (explanation, examples) left, exercise list in a sticky card right.
- Home ≥ 1000px: mesh band with title and the continue card, then units as a two-column list of rows.

## State
- Solved exercise: row tinted `--pass-tint` with a filled check; tried: accent ring icon; todo: empty ring.
- Ledger: passed rows plain with a green check; failed rows tinted `--fail-tint`, the first one open.
- The exercise title gets a check and "Solved" once passed; the Check button turns into "Next exercise".
- Never: coloured stripes on card edges, boxed gradients under cards, grey boxes on press, helper text repeating its label, controls that do nothing new.

## Motion
Curves: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`; spring for expand/collapse via CSS `linear()` (critically damped, ~320ms).
| What | How | Why |
| --- | --- | --- |
| Button press | `scale(0.97)`, 120ms ease-out on `:active` | instant feedback |
| Verdict and ledger after Check | fade + 6px rise, 200ms; ledger rows 30ms stagger, first 5 only | state change, reads as one wave |
| Test details, hints, solution | height spring via `::details-content` / `interpolate-size`, 320ms | smooth expand/collapse |
| New hint | fade + 8px rise, 220ms (`@starting-style`) | shows what changed |
| Route changes, keyboard shortcuts, typing | no animation | used hundreds of times a day |
`prefers-reduced-motion: reduce` keeps opacity only, no movement. Hover effects are gated by `(hover: hover) and (pointer: fine)`.

## Keyboard
⌘↵ check (next exercise once solved), ⌘⇧↵ run, Esc leaves the editor. Outside the editor: `N` next, `P` previous, `H` next hint, `R` run, `E` back to the editor. The results pane lists them while empty.
