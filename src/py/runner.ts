// Main-thread side of the Python worker: one job at a time, a time limit per job,
// and stop() which kills the worker and boots a fresh one.
import type { CheckResult, Exercise, RunResult } from "../types.ts";

export type RunnerState = "loading" | "ready" | "busy" | "error";

const TIME_LIMIT_MS = 5000;

interface Pending {
  id: number;
  resolve: (v: { result?: unknown; ms: number; timedOut?: boolean; stopped?: boolean }) => void;
  timer: number;
}

class Runner {
  private worker?: Worker;
  private ready!: Promise<void>;
  private pending: Pending | undefined;
  private nextId = 1;
  private chain: Promise<unknown> = Promise.resolve();
  state: RunnerState = "loading";
  private listeners = new Set<(s: RunnerState) => void>();

  /** Physics-only sessions never need the interpreter or its runtime downloads. */
  start() {
    if (!this.worker) this.boot();
  }

  onState(fn: (s: RunnerState) => void) {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  private set(s: RunnerState) {
    this.state = s;
    for (const fn of this.listeners) fn(s);
  }

  private boot() {
    this.set("loading");
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    this.worker = worker;
    this.ready = new Promise((resolve, reject) => {
      worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === "ready") {
          this.set("ready");
          resolve();
        } else if (m.type === "boot-error") {
          this.set("error");
          reject(new Error(m.message));
        } else if (this.pending && m.id === this.pending.id) {
          const p = this.pending;
          this.pending = undefined;
          clearTimeout(p.timer);
          this.set("ready");
          p.resolve(m.type === "done" ? { result: m.result, ms: m.ms } : { result: { error: { type: "InternalError", message: m.message, traceback: m.message } }, ms: 0 });
        }
      };
    });
    this.ready.catch(() => {});
    const indexURL = new URL("pyodide/", new URL(import.meta.env.BASE_URL, document.baseURI)).href;
    worker.postMessage({ type: "boot", indexURL });
  }

  /** Kill the running program (endless loop) and start a fresh interpreter. */
  stop() {
    this.restart(false);
  }

  private restart(timedOut: boolean) {
    this.worker?.terminate();
    const p = this.pending;
    this.pending = undefined;
    if (p) {
      clearTimeout(p.timer);
      p.resolve({ ms: TIME_LIMIT_MS, timedOut, stopped: !timedOut });
    }
    this.boot();
  }

  private send(job: Record<string, unknown>) {
    this.start();
    const run = async () => {
      await this.ready;
      return new Promise<{ result?: unknown; ms: number; timedOut?: boolean; stopped?: boolean }>((resolve) => {
        const id = this.nextId++;
        const timer = window.setTimeout(() => this.restart(true), TIME_LIMIT_MS);
        this.pending = { id, resolve, timer };
        this.set("busy");
        this.worker!.postMessage({ ...job, id });
      });
    };
    const next = this.chain.then(run, run);
    this.chain = next.catch(() => {});
    return next;
  }

  async run(code: string, stdin: string, pre = "", post = ""): Promise<RunResult & { stopped?: boolean }> {
    const r = await this.send({ type: "run", code, stdin, pre, post });
    if (r.timedOut || r.stopped) return { stdout: "", timedOut: r.timedOut, stopped: r.stopped, ms: r.ms };
    return { ...(r.result as RunResult), ms: r.ms };
  }

  async check(exercise: Exercise, submission: string): Promise<CheckResult & { stopped?: boolean }> {
    const payload = payloadOf(exercise);
    const r = await this.send({ type: "check", exercise: payload, submission });
    if (r.timedOut || r.stopped) return { passed: false, results: [], timedOut: r.timedOut, stopped: r.stopped, ms: r.ms };
    return { ...(r.result as Omit<CheckResult, "ms">), ms: r.ms };
  }

  async expectedOutput(exercise: Exercise): Promise<string> {
    const r = await this.send({ type: "expected", exercise: payloadOf(exercise) });
    return typeof r.result === "string" ? r.result : "";
  }

  /** quiz: the right answer per part index. */
  async quizAnswers(exercise: Exercise): Promise<Record<string, string | number[]>> {
    const r = await this.send({ type: "answers", exercise: payloadOf(exercise) });
    return (r.result ?? {}) as Record<string, string | number[]>;
  }
}

const payloadCache = new WeakMap<Exercise, string>();

function payloadOf(e: Exercise): string {
  let s = payloadCache.get(e);
  if (!s) {
    s = JSON.stringify({ kind: e.kind, tests: e.tests, solution: e.solution, stdin: e.stdin ?? "", parts: e.parts ?? [], show: e.show ?? "" });
    payloadCache.set(e, s);
  }
  return s;
}

export const runner = new Runner();
export { TIME_LIMIT_MS };
