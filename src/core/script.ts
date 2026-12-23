/** Time line of what is being played back: moves, bounces and things that happen at a moment. */
export type Ease = (k: number) => number;
export const linear: Ease = (k) => k;
export const inOut: Ease = (k) => k * k * (3 - 2 * k);
export const out: Ease = (k) => 1 - (1 - k) ** 3;
export const into: Ease = (k) => k * k;
/** goes a little too far and returns */
export const over: Ease = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;

interface Job {
  from: number;
  to: number;
  ease: Ease;
  run: (k: number) => void;
}

export class Script {
  time = 0;
  /** where the next thing may begin */
  cursor = 0;
  private jobs: Job[] = [];
  private readonly fresh: Job[] = [];
  private busy = false;

  /** Something at once. */
  at(t: number, run: () => void): void {
    this.add({ from: t, to: t, ease: linear, run });
  }
  /** Something that takes time; `run` always gets 1 at the end. */
  tween(t: number, long: number, run: (k: number) => void, ease: Ease = linear): void {
    this.add({ from: t, to: t + Math.max(1e-4, long), ease, run });
  }
  private add(j: Job): void {
    (this.busy ? this.fresh : this.jobs).push(j);
  }

  get idle(): boolean {
    return !this.jobs.length && !this.fresh.length;
  }
  /** Nothing is left of the part that has to be waited for. */
  get ready(): boolean {
    return this.time >= this.cursor;
  }

  advance(dt: number): void {
    this.time += dt;
    this.busy = true;
    // jobs of one moment run in the order in which they were written
    this.jobs.sort((a, b) => a.from - b.from);
    const rest: Job[] = [];
    for (const j of this.jobs) {
      if (this.time < j.from) {
        rest.push(j);
        continue;
      }
      const k = j.to === j.from ? 1 : Math.min(1, (this.time - j.from) / (j.to - j.from));
      j.run(k >= 1 ? 1 : j.ease(k));
      if (k < 1) rest.push(j);
    }
    this.busy = false;
    this.jobs = rest;
    if (this.fresh.length) this.jobs.push(...this.fresh.splice(0));
    if (this.idle) this.time = this.cursor = 0;
  }

  clear(): void {
    this.jobs.length = this.fresh.length = 0;
    this.time = this.cursor = 0;
  }
}
