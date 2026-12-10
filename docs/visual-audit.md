# Visual and accuracy audit

Branch `visual-audit`, baseline `9090b11`. The Python readings are sections of the 11 unit routes. The capture also covers all 261 exercise routes, both course homes, settings, all four physics sheet lists, and all 76 twins. At 360 × 780, 390 × 844, and 1440 × 900 each twin has default, first-hint, incorrect-input, and worked-solution evidence. The two phone sizes also have scrolled-to-bottom captures. The 390 px captures use a 2× scale. The matrix includes light and dark themes, reduced motion, fresh storage, missing routes, Python output and traceback, physics parse and verification errors, and the force and choice controls.

## Findings

| # | Page or route | Viewport | Issue | Severity | Fix | Commit |
|---|---|---|---|---|---|---|
| 1 | `#/p/sheet4/t02` | All | The last force segment extended above zero beyond the prescribed endpoint. | Critical | End the plotted segment at the seeded final position with zero force. | `c0d224d` |
| 2 | `#/p/sheet1/t05` | All | The sketch implied sideways motion for a vertical throw. The upward axis tip sat outside the viewBox. | Critical | Draw a vertical path over the cliff edge with a vertical launch arrow and move the axis and origin label inside the figure. | `c0d224d` |
| 3 | `#/p/sheet1/t15` | All | The tip-to-tail wind triangle and speed label could leave the canvas. The heading angle lacked an arc. | High | Raise the common baseline, give the components vertical room, and draw the arc from east to the air-velocity vector. | `c0d224d` |
| 4 | `#/p/sheet1/t17` | All | A fixed 45° launch arrow and mismatched trajectory tangent depicted every launch angle. | Critical | Draw the arrow, angle and tangent from the seed. Label both position axes with metres. | `c0d224d` |
| 5 | `#/p/sheet1/t18` | All | A steep seeded slope put the nozzle and launch vector beyond the frame. The arbitrary curve control point did not preserve the path implied by the launch tangent and slope intersection. | Critical | Fit the slope and vector in the diagram and place the quadratic control point at the horizontal midpoint on the launch tangent. | `c0d224d` |
| 6 | `#/p/sheet2/t14` | All | The pendulum showed a fixed rope angle and placed the bob inside the drawn orbit. | Critical | Derive the rope endpoints from the seed, join the bob to the centre with a radius line, and show the seeded angle. | `c0d224d` |
| 7 | `#/p/sheet4/t20` | All | A shallow seed could put the ramp foot beyond the viewport or to the right of the stationary parcel. The moving parcel floated near the ramp. | High | Hold the ramp run inside the frame, use the seeded angle for its rise, and anchor the rotating parcel at the ramp. | `c0d224d` |
| 8 | `#/p/sheet1/t04` and `#/p/sheet1/t16` | All | The worked products for free-fall speed, free-fall distance and projectile range attached the result unit to time and left the first operand dimensionless. | Medium | Display acceleration × time, acceleration × time², and speed × time with each factor's units. | `c0d224d` |
| 9 | `#/p/sheet4/t03` | All | The first height label could start outside the coaster viewBox. | Medium | Put its value inside the left edge, alongside the height marker. | `c0d224d` |
| 10 | `#/p/sheet1/tE1` | All | The balloon plot named its axes without their units or an explicit origin. | Medium | Label both axes in metres and mark A at (0, 0). | `b6fae10` |
| 11 | Python exercises and physics twins | 360 and 390 | The keyboard lifted the fixed toolbar but the scrollable page had only enough bottom clearance for the toolbar alone. | High | Apply the measured keyboard inset to the page and let the toolbar inherit it. | `ad04606` |
| 12 | Unit lists, result details and Python code | All | Secondary status text and code comments fell below 4.5:1 on sampled surfaces. | High | Darken the light-theme tokens and lighten the dark-theme tokens. Sampled ratios improve from 2.32–3.77:1 to at least 5.22:1. | `ad04606` |
| 13 | Unknown routes | All | Unrecognised hashes silently displayed Home. | Medium | Show a missing-page heading and a home link. | `ad04606` |
| 14 | Missing unit, exercise, sheet and twin views | 360 and 390 | The recovery links used inline text-sized targets. | Medium | Use the small-button style, which is 44 px tall on coarse pointers. | `9e70417` |
| 15 | Python and physics result surfaces | All | Reduced-motion mode still animated results and dialogs. Physics options also transitioned a shadow and used a grey press fill. | Medium | Render the result states without animation in reduced-motion mode and simplify option feedback. | `ad04606` |
| 16 | Python and physics homes, physics figures | All | Fresh homes defaulted to a bright gradient. Figures hugged the left side in wider panes. | Low | Centred figures within their content columns. Changing the fresh-home default to Plain was reverted at Joseph's request so fresh homes keep the gradient default (Plain remains available in settings). | `ad04606` (gradient default restored in follow-up commit) |

## Accuracy

- Seeds **101, 202, 303, 404** were read from `paramsFor` and used to render each prompt and model with SVG content. This produced **108 twin/seed captures and 120 SVGs** across **27 figure-bearing twins**. The bounds check found no out-of-frame geometry or text after the fixes.
- The script checked **28 analytic plots**. It compares plotted samples, endpoints and relevant integrals against the seeded position, velocity, acceleration, force and impulse equations. It checks where the bicycle's velocity and acceleration change pieces and checks its integrated velocity against displacement.
- The worked-text fixes are in row 8. The only exercise-prompt wording edit changes “90 deg” to “90°” in the spray twin. The remaining edits change figure labels, geometry, or worked-solution unit notation. The exercise prompts, numerical answers, and grading logic otherwise remain as authored.
- The existing checker independently recomputes 57,600 answers in SymPy across 15,200 draws. It also checks the engine's reference inputs, displayed step answers and slip distinctness. These checks complement the sampled diagram review. They do not prove every phrase in every hint or slip is correct or that all schematic proportions are metric.

| Figure | Seed | Seeded values represented | Evidence |
|---|---:|---|---|
| Bicycle position, velocity, acceleration | 101 | Transition at 12 s and end at 32 s. Velocity reaches 4.8 m/s, acceleration steps from 0.4 m/s² to zero, and total displacement is 124.8 m, rounded to 125 m on the tick. | [s–t, v–t and a–t](audit-shots/figures/p01-t03-seed101-360x780.png) |
| Work by a variable force | 101 | +200 N and −250 N plateaus. The graph crosses zero at 8 m and ends at 13.5 m. The signed area is 325 J. | [Fₓ versus x](audit-shots/figures/p04-t02-seed101-360x780.png) |
| Tennis-ball impulse | 101 | Pulse starts at 0.030 s, peaks at 280 N and ends at 0.075 s. Its area is 6.3 N·s. | [F versus t](audit-shots/figures/p04-t13-seed101-360x780.png) |

## Before and after

| Screen | Before | After |
|---|---|---|
| Fresh Python home, 390 px | [Before](audit-shots/before/python-home-default-390x844.png) | [After](audit-shots/after/python-home-default-390x844.png) |
| Seeded projectile, 390 px | [Before](audit-shots/before/p-sheet1-t17-default-390x844.png) | [After](audit-shots/after/p-sheet1-t17-default-390x844.png) |
| Collision ramp, 1440 px | [Before](audit-shots/before/p-sheet4-t20-default-1440x900.png) | [After](audit-shots/after/p-sheet4-t20-default-1440x900.png) |
| Force graph, 390 px | [Before](audit-shots/before/p-sheet4-t02-default-390x844.png) | [After](audit-shots/after/p-sheet4-t02-default-390x844.png) |
| Keyboard on a twin, 390 px | [Before](audit-shots/before/p-sheet1-t05-keyboard-390x844.png) | [After](audit-shots/after/p-sheet1-t05-keyboard-390x844.png) |

## Verification scope

The findings total 16, with 5 critical, 4 high, 6 medium, and 1 low. The matching evidence matrix contains 2,262 files per side. Document-width measurement reported zero sideways overflow on the captured routes. A separate 360 px scan measured 1,479 inline math spans across all 76 twins with hints and solutions open and found zero clipped fragments.

The screenshot scripts write local evidence under `docs/audit-shots/`. They keep screenshots and logs out of Git. The browser captured the rendered route matrix and measured document width and target sizes. Mobile control measurements use the wrapping label for a checkbox or radio. The keyboard test simulates a 300 px visual-viewport reduction after input focus. At both phone widths the sampled Python and physics inputs measured 16 px and the bottom content cleared the lifted toolbar by at least 16 px. The contrast measurements cover the changed tokens on sampled surfaces. Full WCAG conformance, an exhaustive manual text review and hardware keyboard testing remain unverified. Wrong-input captures exercise the available feedback on each route. They include generic wrong-answer or parse feedback where a named slip was unavailable or the input did not trigger it.

## Reproduce the checks

Use a free local port and run Vite on loopback with `--strictPort`. The two capture commands take their base URLs explicitly so they can be pointed at the baseline archive and the audited worktree. Run the figure check from the audited worktree.

```sh
node scripts/visual-audit.ts before http://127.0.0.1:44317/learn-python/
node scripts/visual-audit.ts after http://127.0.0.1:44318/learn-python/
node scripts/audit-physics-figures.ts
```

The first capture attempt hit `ERR_INVALID_TYPESCRIPT_SYNTAX` in the filename regex. A concurrent capture run later reported `Target page, context or browser has been closed`. The corrected runner builds filenames from the hash path and captures one viewport at a time per browser. The matrix was recaptured and the two filename sets match. During development, TypeScript caught a missing SVG helper argument, and subsequently two unchecked model-element lookups plus an undeclared measurement property. The SVG body argument, model assertions and measurement type corrected those failures.

## Release gates

| Command | Result |
|---|---|
| `npm run build` | Passed. TypeScript, repository validation and the Vite production build completed. |
| `npm test` | 33 passed, 0 failed. |
| `npm run check` | Passed. 261 Python exercises, 865 checks, 76 physics twins × 200 seeds, and 57,600 independently recomputed SymPy answers. |
| `npm run e2e -- --no-build --port 44321` | 11 of 11 journeys passed against the preceding production build. |
| `node scripts/audit-physics-figures.ts` | 120 SVGs fit their viewBoxes across 108 twin/seed captures. 28 plots passed analytic checks. |

The screenshot runner installs the seed fixture before the new document runs any app code. It reads back both twin ID and seed from the live engine before capture. The before/after route matrix uses seed 101. Earlier captures could lose the fixture when the outgoing page saved progress on reload. The recapture verifies the active seed before writing each twin screenshot. The figure sweep uses all four seeds independently.
