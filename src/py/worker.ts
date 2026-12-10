// Runs Python in Pyodide, off the main thread. The main thread kills this worker to stop endless loops.
import harnessSource from "../harness/harness.py?raw";

type Job =
  | { id: number; type: "run"; code: string; stdin: string; pre: string; post: string }
  | { id: number; type: "check"; exercise: string; submission: string }
  | { id: number; type: "expected"; exercise: string }
  | { id: number; type: "answers"; exercise: string };

interface Harness {
  run(code: string, stdin: string, pre: string, post: string): string;
  answers(exercise: string): string;
  check(exercise: string, submission: string): string;
  expected_output(exercise: string): string;
}

// Inline empty lockfile so Pyodide skips fetching and parsing the 122 KB pyodide-lock.json on every boot.
const MINIMAL_LOCKFILE = {
  info: { abi_version: "2025_0", arch: "wasm32", platform: "emscripten_4_0_9", python: "3.13.2" },
  packages: {},
};

const SNAP_DB = "learn-python:pyodide-snap:v1";
const SNAP_STORE = "snapshots";

function hashStr(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

const HARNESS_HASH = hashStr(harnessSource);

function openSnapDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(SNAP_DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(SNAP_STORE)) req.result.createObjectStore(SNAP_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readSnapshot(key: string): Promise<Uint8Array | null> {
  const db = await openSnapDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SNAP_STORE, "readonly");
      const req = tx.objectStore(SNAP_STORE).get(key);
      req.onsuccess = () => {
        const v = req.result;
        resolve(v instanceof Uint8Array ? v : v instanceof ArrayBuffer ? new Uint8Array(v) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    } finally {
      db.close();
    }
  });
}

async function writeSnapshot(key: string, data: Uint8Array): Promise<void> {
  const db = await openSnapDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SNAP_STORE, "readwrite");
      tx.objectStore(SNAP_STORE).put(data, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    } finally {
      db.close();
    }
  });
}

async function deleteSnapshot(key: string): Promise<void> {
  const db = await openSnapDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(SNAP_STORE, "readwrite");
      tx.objectStore(SNAP_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    } finally {
      db.close();
    }
  });
}

let harness: Harness | undefined;

const SNAP_KEY = `0.29.5:${HARNESS_HASH}`;

async function fetchPrebuiltSnapshot(indexURL: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(indexURL + "harness-snapshot.bin.gz");
    if (!res.ok) return null;
    const raw = new Uint8Array(await res.arrayBuffer());
    // If the server sent Content-Encoding: gzip, fetch already decompressed it.
    // Otherwise (raw gzipped bytes, magic 0x1f 0x8b), decompress via DecompressionStream.
    if (raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b) {
      if (typeof DecompressionStream === "undefined") return null;
      const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return raw;
  } catch {
    return null;
  }
}

async function boot(indexURL: string) {
  // Start reading IndexedDB snapshot immediately; if empty (cold boot), start fetching the prebuilt
  // compressed snapshot right away in parallel with pyodide.mjs and pyodide.asm.js.
  const snapP = readSnapshot(SNAP_KEY).then(async (snap) => {
    if (snap) return { snap, fromPrebuilt: false };
    const prebuilt = await fetchPrebuiltSnapshot(indexURL);
    return { snap: prebuilt, fromPrebuilt: !!prebuilt };
  });

  const [pyMod, , snapRes] = await Promise.all([
    import(/* @vite-ignore */ indexURL + "pyodide.mjs"),
    import(/* @vite-ignore */ indexURL + "pyodide.asm.js").catch(() => {}),
    snapP,
  ]);
  const { loadPyodide, version } = pyMod as {
    loadPyodide: (opts: Record<string, unknown>) => Promise<{
      FS: { writeFile(path: string, data: string): void };
      runPython(code: string): unknown;
      pyimport(name: string): unknown;
      makeMemorySnapshot(): Uint8Array;
    }>;
    version?: string;
  };

  const snapKey = `${version ?? "0.29.5"}:${HARNESS_HASH}`;
  let snapToUse = snapKey === SNAP_KEY ? snapRes.snap : await readSnapshot(snapKey);
  let fromPrebuilt = snapKey === SNAP_KEY ? snapRes.fromPrebuilt : false;
  if (!snapToUse && snapKey !== SNAP_KEY) {
    snapToUse = await fetchPrebuiltSnapshot(indexURL);
    fromPrebuilt = !!snapToUse;
  }

  if (snapToUse) {
    try {
      const py = await loadPyodide({
        indexURL,
        lockFileContents: MINIMAL_LOCKFILE,
        packageBaseUrl: indexURL,
        _loadSnapshot: snapToUse,
      });
      harness = py.pyimport("harness") as Harness;
      postMessage({ type: "ready" });
      if (fromPrebuilt) void writeSnapshot(snapKey, snapToUse);
      return;
    } catch {
      if (!fromPrebuilt) void deleteSnapshot(snapKey);
    }
  }

  const py = await loadPyodide({
    indexURL,
    lockFileContents: MINIMAL_LOCKFILE,
    packageBaseUrl: indexURL,
    _makeSnapshot: true,
  });
  py.FS.writeFile("/home/pyodide/harness.py", harnessSource);
  py.runPython("import sys; sys.path.insert(0, '/home/pyodide'); import harness");

  // Capture memory snapshot before creating JS PyProxies, then persist asynchronously after signaling ready.
  let snap: Uint8Array | null = null;
  try {
    snap = py.makeMemorySnapshot();
  } catch {
    snap = null;
  }

  harness = py.pyimport("harness") as Harness;
  postMessage({ type: "ready" });

  if (snap) {
    void writeSnapshot(snapKey, snap);
  }
}

self.onmessage = (e: MessageEvent) => {
  const msg = e.data;
  if (msg.type === "boot") {
    boot(msg.indexURL).catch((err) => postMessage({ type: "boot-error", message: String(err) }));
    return;
  }
  const job = msg as Job;
  const started = performance.now();
  try {
    let out: string;
    if (job.type === "run") out = harness!.run(job.code, job.stdin, job.pre, job.post);
    else if (job.type === "check") out = harness!.check(job.exercise, job.submission);
    else if (job.type === "answers") out = harness!.answers(job.exercise);
    else out = JSON.stringify(harness!.expected_output(job.exercise));
    postMessage({ type: "done", id: job.id, result: JSON.parse(out), ms: performance.now() - started });
  } catch (err) {
    postMessage({ type: "failed", id: job.id, message: String(err) });
  }
};
