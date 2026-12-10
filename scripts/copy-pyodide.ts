// Copies the Pyodide runtime into public/pyodide so the app works offline.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const src = "node_modules/pyodide";
const dest = "public/pyodide";
const files = [
  "pyodide.mjs",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
];
if (!existsSync(src)) process.exit(0);
mkdirSync(dest, { recursive: true });
for (const f of files) cpSync(join(src, f), join(dest, f));
console.log(`copied Pyodide (${files.length} files) to ${dest}`);
