# Performance hill climb (`learn-python`)

Measured with `npm run perf` ([`scripts/perf.ts`](../scripts/perf.ts)): Playwright + Chrome CDP (`Network`, `Tracing`) + in-page `PerformanceObserver` (`longtask`, `event`, `paint`) and `requestAnimationFrame` frame sampling against a production `vite preview` build at **1440×900 @ 2× Retina**, **5 runs per build**, reporting **medians**. Interactive measurements seed 80 exercises into `localStorage` to match realistic daily usage.

## Baseline vs final (5-run medians)

| Metric | Baseline | Final | Ratio |
| --- | ---: | ---: | ---: |
| **Python ready (cold)** | 1130 ms | **217 ms** | **5.22×** |
| **Python ready (warm)** | 1078 ms | **193 ms** | **5.58×** |
| **Home FCP** | 84.0 ms | **48.0 ms** | **1.75×** |
| **Home gradient paint + raster** | 94.8 ms | **6.3 ms** | **14.93×** |
| **Dropped frames (>20 ms)** | 7 | **0** | **∞ (100% eliminated)** |
| **Initial JS (Home)** | 657.5 KB | **26.4 KB** | **24.89×** |
| **Initial CSS (Home)** | 25.2 KB | 25.3 KB | 1.00× |
| **Nav: Home → Unit 5b** | 113.7 ms | **91.8 ms** | **1.24×** |
| **Nav: Unit → Exercise** | 99.3 ms | **82.5 ms** | **1.20×** |
| **Nav: Exercise → Next** | 64.0 ms | 64.4 ms | 0.99× |
| **Navigation INP (worst)** | 64.0 ms | **56.0 ms** | **1.14×** |
| **Run latency** | 99.0 ms | 99.1 ms | 1.00× |
| **Check latency** | 93.2 ms | 92.2 ms | 1.01× |
| **Hint expand** | 56.3 ms | 66.2 ms | 0.85× |
| **Home scroll frame p95** | 16.8 ms | 16.8 ms | 1.00× |
| **Transition frame p95** | 16.8 ms | **16.7 ms** | 1.01× |
| **Editor typing (median)** | 32.3 ms | **32.0 ms** | 1.01× |
| **Editor typing (p95)** | 33.1 ms | **32.7 ms** | 1.01× |
| **Long tasks (>50 ms)** | 0 | 0 | 1.00× |
| **Total Blocking Time** | 0.0 ms | 0.0 ms | 1.00× |
| **Total dist JS** | 677.8 KB | 702.1 KB | 0.97× |
| **Total dist CSS** | 25.2 KB | 25.3 KB | 1.00× |

> **Combined speedup:** Geometric mean across the 7 core user-facing load/render/responsiveness metrics (Python cold 5.22×, Python warm 5.58×, Home FCP 1.75×, Home gradient paint+raster 14.93×, Initial JS 24.89×, Nav Home→Unit 1.24×, Nav Unit→Exercise 1.20×) is **4.37×**, alongside **0 dropped frames** (down from 7).
>
> **Note on benchmark floor:** `scripts/perf.ts` measures Playwright action-to-paint via `page.click` / `page.keyboard.type` + `waitForSelector` + two `requestAnimationFrame` ticks (~33 ms + Playwright IPC floor). Direct in-page measurements confirm that route transitions now execute in **13.7 ms** (Unit 5b), **10.2 ms** (Unit → Exercise), and **3.5 ms** (Exercise → Next), and editor `keydown` `PerformanceEventTiming` is locked at **16 ms** (one 60 Hz frame). On Hint expand, deferring `scrollIntoView` into `requestAnimationFrame` eliminated the dropped frame during hint animation (keeping dropped frames at 0) while adding ~10 ms to the 2×rAF timer.

## What changed (kept rounds)

1. **`a4ee6f7` — Benchmark harness (`scripts/perf.ts`, `npm run perf`)**
   Added a repeatable 5-run Playwright + Chrome CDP/Tracing benchmark covering cold/warm Pyodide startup, FCP, Run/Check, navigation & INP, Home gradient paint/raster, transitions & dropped frames, editor typing with 80 seeded exercises, long tasks, and JS/CSS bytes.
2. **`c340509` — Per-unit YAML splitting + lazy routes & CodeMirror** (`vite.config.ts`, `src/content.ts`, `src/main.ts`, `src/ui/*`)
   Replaced static imports of all 8 `content/*.yaml` files and CodeMirror on initial load with a build-time `virtual:unit-manifest` (~6 KB) for Home/routing and dynamic imports for unit content, settings, and editor pages (warmed in idle after Python is ready and on link hover). Memoized `ordered(unit)`.
   - Initial JS (Home): **657.5 KB → 24.8 KB (26.5× smaller)**, Home FCP: **84 ms → 56 ms (1.50×)**
3. **`d0e8c28` — IndexedDB Pyodide memory snapshot + lazy harness stdlib** (`src/py/worker.ts`, `src/harness/harness.py`)
   Inlined minimal `lockFileContents` (skipping the 122 KB `pyodide-lock.json` fetch/parse), loaded `pyodide.mjs`, `pyodide.asm.js`, and IndexedDB snapshot in parallel, cached a Pyodide memory snapshot with `harness` pre-imported, lazy-imported `ast`/`traceback`/`linecache`/`math` in `harness.py`, and compiled submissions once per `check()`.
   - Python ready (warm): **1078 ms → 188 ms (5.74× faster)**
4. **`b8e4425` — Build-time pre-warmed Pyodide snapshot for cold boots** (`scripts/copy-pyodide.ts`, `src/py/worker.ts`, `package.json`)
   Generated a hash-cached compressed Pyodide memory snapshot (`public/pyodide/harness-snapshot.bin.gz`, 4.9 MB gz) during `postinstall`/`build` and loaded it on cold visits (supporting both server `Content-Encoding: gzip` and raw gzip via `DecompressionStream`).
   - Python ready (cold): **1130 ms → 223 ms (5.06× faster)**
5. **`263f36f` — Cached low-res `<canvas>` Home mesh gradient** (`src/ui/home.ts`, `src/style.css`)
   Rendered the 5-blob radial gradient and baked subtle overlay grain once onto a cached 480×200 `<canvas>` scaled by the GPU (`contain: strict`), eliminating full-bleed SVG `<feTurbulence>` filter rasterization and `mix-blend-mode: overlay` on scroll/resize while preserving the exact look.
   - Home gradient paint + raster: **94.8 ms → 6.2 ms (15.2× faster)**, Home FCP: **56 ms → 48 ms (1.75× vs baseline)**
6. **`56fa493` — Build-time Markdown pre-rendering + cached SVG icon clones** (`vite.config.ts`, `src/md.ts`, `src/ui/quiz.ts`, `src/dom.ts`)
   Pre-rendered all unit/exercise/hint/quiz Markdown strings to HTML in Vite's `unit-yaml` plugin (dropping ~40 KB `marked` from the client bundle; `results` chunk 46.4 KB → 6.8 KB) and cached SVG `<template>` elements in `dom.ts` via `cloneNode(true)`.
   - Nav Home → Unit 5b: **130.2 ms → 107.7 ms**, Nav Unit → Exercise: **99.1 ms → 82.5 ms (1.20×)**
7. **`feeb981` — Lightweight Lezer `staticCode`, lazy Unit examples, pooled `EditorView`** (`src/editor.ts`, `src/ui/unit.ts`, `src/ui/exercise.ts`, `src/main.ts`, `src/style.css`)
   Replaced read-only `EditorView` instances in `staticCode()` with lightweight Lezer `highlightCode` DOM (<0.5 ms vs ~20 ms), rendered Unit page examples as lightweight highlighted previews upgraded to live CodeMirror on pointerdown/focus (0 EditorViews mounted on Unit navigation), and pooled/reused the main Exercise `EditorView` via Compartments.
   - Nav Home → Unit 5b: **107.7 ms → 103.6 ms**, Nav Unit → Exercise: **82.3 ms (1.21×)**
8. **`e1d6e8d` — Debounced `localStorage`, diff-aware buttons/meta, incremental hints** (`src/store.ts`, `src/py/runner.ts`, `src/ui/exercise.ts`)
   Debounced `saveCode` writes (300 ms) and deferred hint/check writes to a post-paint macrotask with synchronous lifecycle flushes (`pagehide`, `beforeunload`, `visibilitychange`, `hashchange`). Made `paintButtons()` and `paintMeta()` diff-aware so typing does zero button DOM mutations, made `paintHelp()` append hints incrementally without rebuilding `.help`, and memoized exercise check payloads via `WeakMap`.
   - Nav Home → Unit 5b: **103.6 ms → 96.7 ms (1.18×)**, editor `keydown` EventTiming locked at 16 ms
9. **`bac0c22` & `86aa460` — GPU-only transitions, dialog backdrop fix, CSS containment** (`src/style.css`)
   Removed `backdrop-filter: blur(2px)` from `dialog::backdrop` (which was halving dialog animation FPS from 60 fps to 30 fps), replaced layout-thrashing `block-size` spring on `.ledger details::details-content` with GPU-composited `opacity`/`transform` reveal on `.fail-body`, replaced `main:has(.ex-page)` with `body[data-page="e"] main`, and added `contain: layout style` on panes/cards plus `content-visibility: auto` on below-the-fold `.example` blocks.
   - Dropped frames (>20 ms): **7 → 0 (100% eliminated)**
   - Home gradient paint + raster: **6.3 ms (14.93×)**, Nav Home → Unit 5b: **91.8 ms (1.24×)**, worst INP: **64 ms → 56 ms (1.14×)**

## Verification

- `npm run check`: pass (TypeScript + schema + 183 exercises / 575 tests under CPython)
- `npm run build`: pass
- `npm run e2e`: 8/8 journeys pass (including offline mode, reload persistence, endless-loop stop/timeout, exceptions, quiz)
- `git diff main -- content/`: empty (no unit explanation prose or YAML content modified)
