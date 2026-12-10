"use client";

/* AssetManager (PROMPT.md §9): every critical asset registers a task; the
   loader's five lights follow the combined progress. Progress is weighted by
   bytes where a task knows its size, otherwise every task counts as one
   equal share. Progress only moves forward. A failed task is retried once,
   then counted as done and logged, so a light never stalls. */

export type AssetTask = {
  id: string;
  /** The loader detail line, verb included: "Loading helmet", "Compiling shaders". Real asset names only. */
  label: string;
  /** Size in bytes when known (Content-Length), used for weighting. */
  bytes?: number;
  run: (onProgress: (fraction: number) => void) => Promise<unknown>;
};

type Listener = (progress: number, label: string) => void;

class AssetManager {
  private tasks = new Map<string, { task: AssetTask; fraction: number; done: boolean }>();
  private listeners = new Set<Listener>();
  private reported = 0;
  private label = "";
  private sealed = false;
  private sealWaiters: (() => void)[] = [];

  register(task: AssetTask) {
    if (this.tasks.has(task.id)) return;
    if (this.expected && !this.expected.includes(task.id)) return;
    const entry = { task, fraction: 0, done: false };
    this.tasks.set(task.id, entry);
    this.label = task.label;
    const attempt = (left: number): Promise<unknown> =>
      task.run((f) => {
        entry.fraction = Math.max(entry.fraction, Math.min(1, f));
        this.label = task.label;
        this.emit();
      }).catch((err) => {
        if (left > 0) return attempt(left - 1);
        console.warn(`[loader] ${task.id} failed after a retry; counted as done`, err);
      });
    attempt(1).finally(() => {
      entry.fraction = 1;
      entry.done = true;
      this.emit();
    });
    this.checkExpected();
    this.emit();
  }

  private expected: string[] | null = null;

  /** Declare the critical task ids for the current render path. The list
      seals itself once every expected id has registered. Calling it again
      (lite mode chosen mid-load) replaces the expectation; tasks that are no
      longer expected stop counting. */
  expect(ids: string[]) {
    this.expected = ids;
    for (const [id] of this.tasks) if (!ids.includes(id)) this.tasks.delete(id);
    this.sealed = false;
    this.checkExpected();
  }

  private checkExpected() {
    if (this.expected && this.expected.every((id) => this.tasks.has(id))) this.seal();
  }

  /** No more critical tasks will be registered: 100% now means done. */
  seal() {
    this.sealed = true;
    this.sealWaiters.splice(0).forEach((w) => w());
    this.emit();
  }

  whenSealed() {
    return this.sealed ? Promise.resolve() : new Promise<void>((r) => this.sealWaiters.push(r));
  }

  get progress() {
    return this.reported;
  }

  subscribe(l: Listener) {
    this.listeners.add(l);
    l(this.reported, this.label);
    return () => {
      this.listeners.delete(l);
    };
  }

  private compute() {
    /* Before the loader declares its list, a task that finishes early (the
       3D stage chunk starts before hydration) is not yet a share of anything. */
    if (!this.expected && !this.sealed) return 0;
    const entries = [...this.tasks.values()];
    /* An expected task that has not registered yet (its module is still
       downloading) is a share at 0%, so fonts alone never light four pods. */
    const waiting = this.expected ? this.expected.filter((id) => !this.tasks.has(id)).length : 0;
    if (entries.length === 0) return this.sealed ? 1 : 0;
    const known = entries.filter((e) => e.task.bytes && e.task.bytes > 0);
    const knownBytes = known.reduce((s, e) => s + (e.task.bytes ?? 0), 0);
    /* Unknown-size tasks get the mean known size (or 1 when none is known),
       so the two kinds share one scale. */
    const unit = known.length ? knownBytes / known.length : 1;
    let total = waiting * unit;
    let loaded = 0;
    for (const e of entries) {
      const w = e.task.bytes && e.task.bytes > 0 ? e.task.bytes : unit;
      total += w;
      loaded += w * e.fraction;
    }
    const p = total ? loaded / total : 0;
    /* Never report 100% before the task list is sealed. */
    return this.sealed ? p : Math.min(p, 0.99);
  }

  private emit() {
    const p = Math.max(this.reported, this.compute());
    this.reported = p;
    this.listeners.forEach((l) => l(p, this.label));
  }
}

export const assets = new AssetManager();

/** Fetch with byte-level progress (used for GLBs, frames, Rive files). */
export async function fetchWithProgress(url: string, onProgress: (f: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`${url}: ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    if (total) onProgress(got / total);
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out.buffer;
}
