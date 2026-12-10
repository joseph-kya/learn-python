// Copies the Pyodide runtime into public/pyodide so the app works offline,
// and pre-generates a compressed Pyodide memory snapshot with harness.py loaded
// so even cold browser boots skip Python interpreter initialization.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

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

function hashStr(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

const harnessPath = "src/harness/harness.py";
const snapOut = join(dest, "harness-snapshot.bin.gz");
const metaOut = join(dest, "harness-snapshot.hash");
if (existsSync(harnessPath)) {
  const harnessSource = readFileSync(harnessPath, "utf8");
  const wantHash = `0.29.5:${hashStr(harnessSource)}`;
  const curHash = existsSync(metaOut) ? readFileSync(metaOut, "utf8").trim() : "";
  if (curHash !== wantHash || !existsSync(snapOut)) {
    const { loadPyodide } = (await import(resolve(src, "pyodide.mjs"))) as {
      loadPyodide: (opts: Record<string, unknown>) => Promise<{
        FS: { writeFile(path: string, data: string): void };
        runPython(code: string): unknown;
        makeMemorySnapshot(): Uint8Array;
      }>;
    };
    const py = await loadPyodide({
      indexURL: resolve(src) + "/",
      _makeSnapshot: true,
    });
    py.FS.writeFile("/home/pyodide/harness.py", harnessSource);
    py.runPython("import sys; sys.path.insert(0, '/home/pyodide'); import harness");
    const snap = py.makeMemorySnapshot();
    const gz = gzipSync(snap, { level: 6 });
    writeFileSync(snapOut, gz);
    writeFileSync(metaOut, wantHash);
    console.log(`generated Pyodide snapshot (${(gz.length / 1024 / 1024).toFixed(2)} MB gz)`);
  }
}

console.log(`copied Pyodide (${files.length} files) to ${dest}`);
