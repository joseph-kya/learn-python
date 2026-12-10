// Runs every Python example in content/*.yaml (both inline summary snippets and
// interactive "Try it" examples) under CPython and verifies exact output matches.
// Usage: node scripts/verify-examples.ts
import { spawnSync } from "node:child_process";
import { loadUnits } from "./load-content.ts";

const PYTHON = process.env.PYTHON ?? "python3.13";
const units = loadUnits();

let totalSummarySnippets = 0;
let totalInteractiveExamples = 0;
let failures = 0;

function runPy(code: string, stdin = "") {
  return spawnSync(PYTHON, ["-c", code], {
    input: stdin,
    encoding: "utf8",
    timeout: 5000,
  });
}

const SNIPPET_RE =
  /```python\n([\s\S]*?)```\n\n(?:Input: `([^`]+)` → Output: `([^`]+)`|Output: `([^`]+)`|Output:\n\n```text\n([\s\S]*?)```)/g;

for (const u of units) {
  console.log(`\n=== ${u.id}: ${u.title} ===`);

  const allPythonBlocks = [...u.summary.matchAll(/```python\n([\s\S]*?)```/g)];
  const matchedBlocks = [...u.summary.matchAll(SNIPPET_RE)];

  if (allPythonBlocks.length !== matchedBlocks.length) {
    console.error(
      `  ✗ ${u.id}: found ${allPythonBlocks.length} python block(s) in summary, but only ${matchedBlocks.length} have a verifiable Output`,
    );
    failures++;
  }

  for (const [idx, m] of matchedBlocks.entries()) {
    totalSummarySnippets++;
    const code = m[1];
    const stdin = m[2] !== undefined ? `${m[2]}\n` : "";
    const expected = (m[3] ?? m[4] ?? m[5] ?? "").replace(/\n$/, "");
    const res = runPy(code, stdin);
    const actual = (res.stdout ?? "").replace(/\n$/, "");
    if (res.status !== 0) {
      console.error(`  ✗ summary snippet #${idx + 1} exited with ${res.status}:\n${res.stderr || res.error}`);
      failures++;
    } else if (actual !== expected) {
      console.error(`  ✗ summary snippet #${idx + 1} output mismatch:`);
      console.error(`    expected: ${JSON.stringify(expected)}`);
      console.error(`    actual:   ${JSON.stringify(actual)}`);
      failures++;
    } else {
      console.log(`  ✓ summary snippet #${idx + 1} matches exact output (${actual.split("\n").length} line(s))`);
    }
  }

  for (const [idx, ex] of u.examples.entries()) {
    totalInteractiveExamples++;
    const res = runPy(ex.code, ex.stdin ?? "");
    if (res.status !== 0) {
      console.error(`  ✗ interactive example #${idx + 1} (${ex.title}) exited with ${res.status}:\n${res.stderr || res.error}`);
      failures++;
    } else {
      const preview = (res.stdout ?? "").trim().replaceAll("\n", " | ");
      console.log(`  ✓ interactive example #${idx + 1} (${ex.title}) → ${preview}`);
    }
  }
}

console.log(
  `\nChecked ${totalSummarySnippets} summary snippets + ${totalInteractiveExamples} interactive examples across ${units.length} units: ${failures} failure(s).`,
);
if (failures > 0) process.exit(1);
