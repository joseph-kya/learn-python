# Liquid Glass & Motion Specification

This document defines the Apple Liquid Glass material system and 60fps GPU-composited motion system shared across **Python reps** and **Physics reps** (`src/ui/liquid-glass.css`, `src/ui/motion.ts`).

---

## 1. Design Restraint & Surface Hierarchy

Following iOS 26 / iPadOS 26 / macOS Tahoe restraint:

- **Floating functional chrome uses Liquid Glass:** top navigation bar (`.topbar`), floating status & course-switch pills (`.course-switch`, `.segmented`, `.py-status` over the Home mesh), mobile bottom action bar (`.toolbar` at `<= 699px`), floating Math keyboard (`#math-pad`), account/settings popover (`.settings-popover`), Constants & SI drawers/sheets (`.constants-drawer`, `.constants-sheet`, `.si-drawer`, `[data-glass="drawer"]`, `[data-glass="sheet"]`), and modal dialogs (`dialog`, `dialog.glass-dialog`, `dialog.fig-viewer`).
- **Content surfaces stay opaque and calm:** reading panes, code editors, answer forms, unit/sheet lists, and exercise cards use solid `--surface` / `--raised` so dense text, equations, and Python code never sit over muddy translucent blur.
- **Anti-slop guarantees:**
  - Zero coloured accent stripes on card edges.
  - Zero boxed gradients under cards.
  - Zero grey tap-highlight flashes (`-webkit-tap-highlight-color: transparent` across all interactive controls, accent-tinted active fills instead of muddy grey boxes).
  - Mobile hero Start/Continue cards wrap titles cleanly (`white-space: normal; text-wrap: pretty`) so exercise and twin titles never clip awkwardly mid-word at `390px` or `360px`.

---

## 2. Liquid Glass Surface Tokens

Defined on `:root` in `src/ui/liquid-glass.css`. All colour tokens use CSS `light-dark(...)` and adapt automatically to both system colour scheme and `:root[data-theme="light" | "dark"]`.

### Optical Blur & Vibrancy

| Token | Value | Use |
| --- | --- | --- |
| `--glass-blur-pill` | `16px` | Floating pills, segmented controls, Home status pill |
| `--glass-blur-bar` | `20px` | Top bar, mobile bottom action bar, floating popovers |
| `--glass-blur-sheet` | `24px` | Math keyboard, Constants & SI drawer/sheet, modal dialogs |
| `--glass-sat` | `180%` | `backdrop-filter: blur(...) saturate(180%)` vibrancy boost |

### Translucent Fills

| Token | Light | Dark | Surface |
| --- | --- | --- | --- |
| `--glass-bg-pill` | `rgba(255, 255, 255, 0.68)` | `rgba(34, 34, 40, 0.68)` | Segmented tracks, floating pills |
| `--glass-bg-bar` | `rgba(246, 246, 249, 0.78)` | `rgba(18, 18, 22, 0.78)` | `.topbar`, mobile `.toolbar` |
| `--glass-bg-popover` | `rgba(252, 252, 254, 0.82)` | `rgba(28, 28, 34, 0.82)` | `.settings-popover`, `.glass-surface` |
| `--glass-bg-sheet` | `rgba(252, 252, 254, 0.84)` | `rgba(26, 26, 31, 0.84)` | `#math-pad`, dialogs, Constants & SI sheets |
| `--glass-bg-thumb` | `rgba(255, 255, 255, 0.94)` | `rgba(255, 255, 255, 0.16)` | Active sliding `.segmented-thumb` |
| `--glass-bg-key` | `rgba(255, 255, 255, 0.86)` | `rgba(255, 255, 255, 0.11)` | Translucent `#math-pad` keycaps |
| `--glass-scrim` | `rgba(12, 14, 20, 0.34)` | `rgba(0, 0, 0, 0.56)` | `dialog::backdrop` dimming scrim (`blur(4px)`) |

### Home Mesh Glass Tokens

Used when the bold Home mesh gradient is active (`body[data-mesh]` / `.has-mesh`):

| Token | Value | Use |
| --- | --- | --- |
| `--glass-mesh-track` | `rgba(255, 255, 255, 0.15)` | `.course-switch` track & `.py-status` pill over mesh |
| `--glass-mesh-thumb` | `rgba(255, 255, 255, 0.94)` | Sliding course-switch active pill over mesh |
| `--glass-mesh-edge` | `rgba(255, 255, 255, 0.24)` | Subtle optical perimeter ring over mesh |
| `--glass-mesh-specular` | `rgba(255, 255, 255, 0.44)` | Specular top catchlight over mesh |

### Specular Catchlights & Layered Elevation

Every floating Liquid Glass surface combines a subtle specular top hairline (`inset 0 1px 0`), an optical perimeter ring (`0.5px`), and a soft dual-layer shadow (contact + ambient):

| Token | Target |
| --- | --- |
| `--glass-specular-top` | Top rim catchlight (`rgba(255,255,255,0.88)` light / `rgba(255,255,255,0.19)` dark) |
| `--glass-specular-bottom` | Subtle lower rim depth |
| `--glass-border` / `--glass-ring` | Inner optical border + outer separation hairline |
| `--glass-shadow-pill` | `.glass-pill`, `.segmented`, `[data-glass="pill"]` |
| `--glass-shadow-thumb` | Sliding `.segmented-thumb` |
| `--glass-shadow-bar` | Mobile `.toolbar`, `.glass-bar`, `[data-glass="bar"]` |
| `--glass-shadow-popover` | `.settings-popover`, `.glass-surface`, `[data-glass="surface"]` |
| `--glass-shadow-sheet` | `#math-pad`, `dialog`, `.constants-drawer`, `.constants-sheet`, `.si-drawer`, `[data-glass="sheet"]`, `[data-glass="drawer"]` |
| `--glass-shadow-key` | `#math-pad` tactile keycaps |

### Reusable Hooks

Any new floating surface (including Constants & SI drawers/sheets) can opt into Liquid Glass with semantic attributes or classes:

- `data-glass="pill"` / `.glass-pill`
- `data-glass="bar"` / `.glass-bar`
- `data-glass="surface"` / `.glass-surface`
- `data-glass="sheet"` / `.glass-sheet` / `.constants-sheet`
- `data-glass="drawer"` / `.glass-drawer` / `.constants-drawer` / `.si-drawer` / `[data-drawer]`

---

## 3. Spring Easing Curves & Durations

All motion animates **`transform` and `opacity` only** (zero layout shift, off-main-thread GPU compositing). Never `transition: all`, never `ease-in` on UI entrances, never `scale(0)` entrances.

### Easing Curves

| CSS Token | `MOTION_EASE` key | Curve | Role |
| --- | --- | --- | --- |
| `--ease-out` | `out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Primary UI entrances, press-in, hints, feedback |
| `--ease-in-out` | `inOut` | `cubic-bezier(0.77, 0, 0.175, 1)` | On-screen morphing & symmetric transitions |
| `--ease-drawer` | `drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | iOS/iPadOS sheets, `#math-pad`, Constants & SI drawers |
| `--ease-spring` | `spring` | `cubic-bezier(0.22, 1, 0.36, 1)` | Critically damped spring release, dialogs, progress fills |
| `--ease-spring-thumb` | `springThumb` | `cubic-bezier(0.34, 1.24, 0.64, 1)` | Tactile spring overshoot on sliding segmented pill thumb |
| `--ease-spring-pop` | `springPop` | `cubic-bezier(0.34, 1.45, 0.64, 1)` | Correct-answer checkmark spring pop (rare confirmation delight) |
| `--spring` | — | `linear(0, 0.21 5%, 0.53 13%, 0.77 23%, 0.9 33%, 0.96 44%, 0.99 58%, 1)` | Critically damped CSS `linear()` spring (~320ms) |

### Durations

| CSS Token | `MOTION_DURATION` key | Value | Role |
| --- | --- | --- | --- |
| `--dur-press` | `press` | `90ms` | Instant tactile press-down (`:active`) |
| `--dur-release` | `release` | `240ms` | Springy release back to resting scale |
| `--dur-micro` | `micro` | `160ms` | Hover tints, popover opacity, numeric count ticks |
| `--dur-enter` | `enter` | `220ms` | View/pane/verdict/hint entrances |
| `--dur-sheet` | `sheet` | `260ms` | Dialogs, `#math-pad`, Constants & SI drawers |
| `--dur-thumb` | `thumb` | `320ms` | Sliding segmented control thumb |
| `--dur-check` | `check` | `320ms` | Correct-answer checkmark pop |
| `--dur-shake` | `shake` | `320ms` | Gentle non-punishing wrong-answer slip (`±4px` damped) |
| `--dur-progress` | `progress` | `340ms` | Progress bar `scaleX` fill |
| `--stagger-step` | — | `32ms` | Card/step entrance stagger increment (capped at 8 cards / 5 steps) |

---

## 4. Interaction & Choreography Catalog

| Interaction | Mechanism | Properties | Notes |
| --- | --- | --- | --- |
| Python \| Physics segmented thumb | `attachSegmentedThumb` + cross-route FLIP (`src/ui/course.ts`, `src/ui/motion.ts`) | `transform: translate3d(...) scaleX(...)` | Zero navigation latency; cancels in-flight animation on rapid re-clicks; pixel-aligned on resize. |
| Other segmented controls (Settings, self-mark) | Ambient `attachSegmentedThumb` in `src/ui/motion.ts` | `transform: translate3d(...) scaleX(...)` | Hides thumb cleanly when no button is pressed (`aria-pressed="true"` absent). |
| Primary buttons & interactive cards press | CSS `:active` transition | `transform: scale(0.97)` (`.btn`), `0.985` (`.continue`, `.unit-row`), `0.988` (`.option`, `.fig-frame`), `0.99` (`.ex-row`), `0.94` (`.icon-btn`, `#math-pad button`) | Fast `90ms` press-in, `240ms` spring release. Hover motion gated by `@media (hover: hover) and (pointer: fine)`. |
| Route & card entrance choreography | CSS `@keyframes` (`lg-rise`, `lg-card-in`, `lg-pane-in`) | `transform`, `opacity` | Stagger capped at 8 Home cards (`<= 224ms` total delay), `animation-fill-mode: backwards` so interaction is never blocked. On mobile (`< 700px`), `.ex-page` / `.tw-page` panes never use `transform` so fixed bottom bars and `#math-pad` stay anchored to the viewport. |
| Correct-answer check | CSS + `animatePassCheck` (WAAPI) | `transform: scale(0.65 -> 1.12 -> 1)`, `opacity` | Fires on `.verdict.pass`, `.tw-summary.is-pass`, `.solved-badge`, and Physics `.tw-part[data-state="pass"] .tw-result`. |
| Wrong-answer check | CSS + `animateWrongSlip` (WAAPI) | `transform: translate3d(±4px, 0, 0)`, `opacity` | Calm, damped, non-punishing slip on `.verdict.fail` and failed Physics parts on Check only. Immediately cancelled if the user starts typing. |
| Hints, strategy feedback, worked solutions | CSS (`lg-reveal`, `.tw-steps > li` stagger) | `transform`, `opacity` | Covers `.hint.is-new`, `.hint.explain`, `.strategy-feedback`, `.tw-strategy`, `[data-strategy-feedback]`, `.tw-explanation`, `.tw-comparison`, `.tw-model`, `.solution`, `.tw-solution`. |
| Math keyboard & Constants/SI drawers | CSS (`lg-drawer-in`) + `animateDrawerIn` | `transform: translate3d(0, 22px, 0)`, `opacity` | `#math-pad` closes synchronously on Escape/Done with zero lag; `position()` accounts for desktop floating bottom inset. |
| Modal dialogs & diagram viewer | CSS (`lg-dialog-in`, `lg-fade-in`) | `transform: scale(0.95) translate3d(0, 8px, 0)`, `opacity` | Centered `transform-origin`; backdrop click dismisses cleanly. |
| Progress bars & counts | `.progress-fill` / `animateProgressFill` + `animateCountUpdate` | `transform: scaleX(...)`, `opacity` | Uses `font-variant-numeric: tabular-nums` and GPU `scaleX` with `transform-origin: left center`. |

---

## 5. Accessibility & Fallback Guarantees

### Reduced Motion (`@media (prefers-reduced-motion: reduce)`)

- **Zero transform motion:** every slide, rise, spring pop, wrong-answer slip, hover shift, stagger delay, and `:active` scale is disabled (`animation: none !important; transform: none !important`).
- **Instant or gentle opacity crossfade only:** interactive feedback transitions use at most `140ms ease` on `opacity` / `background-color` / `color`, and `motion.ts` checks `prefersReducedMotion()` before every WAAPI call (falling back to subtle opacity fade or instant placement).
- `#math-pad` resolves to `animation-name: none`.

### Reduced Transparency (`@media (prefers-reduced-transparency: reduce)`) & No `backdrop-filter` Support

- `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` swaps all `--glass-bg-*` tokens to opaque `var(--surface)` / `var(--canvas)` / `var(--raised)` automatically.
- `@media (prefers-reduced-transparency: reduce)` strips `backdrop-filter: none !important` across every Liquid Glass surface, raises backgrounds to crisp opaque tokens, and switches floating overlays to clean `1px` `--hairline-strong` elevation.
- `@media (prefers-contrast: more)` elevates floating glass surfaces to near-solid `--surface` with stronger perimeter rings.

### Zero Motion While Typing

- CodeMirror (`.cm-editor`), `<input>`, `<textarea>`, `<select>`, and `[contenteditable]` never animate layout or transform on focus or keystrokes.
- `src/ui/motion.ts` tracks active typing via `isTypingTarget` (capturing `input` events) and suppresses ambient feedback animations while typing, immediately cancelling any lingering check slip animation on the active physics part the moment the user begins editing.
