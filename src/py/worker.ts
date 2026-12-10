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

let harness: Harness | undefined;

async function boot(indexURL: string) {
  const { loadPyodide } = await import(/* @vite-ignore */ indexURL + "pyodide.mjs");
  const py = await loadPyodide({ indexURL });
  py.FS.writeFile("/home/pyodide/harness.py", harnessSource);
  py.runPython("import sys; sys.path.insert(0, '/home/pyodide')");
  harness = py.pyimport("harness") as Harness;
  postMessage({ type: "ready" });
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
