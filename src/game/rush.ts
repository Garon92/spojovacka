/** The sewing machine: a minute, the seam is measured in metres. The faster you are, the faster it sews. */
import type { Family } from './board';
import type { Rules } from './state';

export const SECONDS = 60;
export const RUSH: Rules = { layout: Array<string>(8).fill('.'.repeat(8)), palette: [0, 1, 2, 3, 4], stitches: null, goals: [] };
/** centimetres for one button at the lowest gear */
const STEP = 3;
/** how much one button warms the machine up, and how fast it cools down in every gear (measured by lab/machine.js: one move sews about sixteen buttons) */
const WARM = 0.04;
const COOL = [0, 0.05, 0.12, 0.22, 0.36] as const;
/** metres for one, two and three stars */
export const MEDALS = [12, 30, 70] as const;
/** seconds as a present for something special */
const PRESENT: Record<Family, number> = { needle: 1, pompom: 1, bow: 1, rainbow: 3 };
/** … but the machine has to cool down one day */
const MOST = 60;

export class Rush {
  left = SECONDS;
  private extra = 0;
  /** centimetres */
  length = 0;
  /** 0 … 1 in every gear, falls by itself */
  heat = 0;
  gear: 1 | 2 | 3 | 4 = 1;
  best = 1;
  running = false;

  /** Buttons went under the needle: how many centimetres that was. */
  sew(n: number): number {
    const cm = Math.round(n * STEP * this.gear);
    this.length += cm;
    this.heat += n * WARM;
    while (this.heat >= 1) {
      if (this.gear === 4) {
        this.heat = 1;
        break;
      }
      this.heat -= 0.75;
      this.gear = (this.gear + 1) as 2 | 3 | 4;
      this.best = Math.max(this.best, this.gear);
    }
    return cm;
  }
  made(f: Family): number {
    const s = Math.min(PRESENT[f], MOST - this.extra);
    this.extra += s;
    this.left += s;
    return s;
  }
  /** Returns false when the time is over. */
  step(dt: number): boolean {
    if (!this.running) return true;
    this.left = Math.max(0, this.left - dt);
    this.heat -= dt * COOL[this.gear];
    if (this.heat < 0) {
      if (this.gear > 1) {
        this.gear = (this.gear - 1) as 1 | 2 | 3;
        this.heat = 0.7;
      } else this.heat = 0;
    }
    return this.left > 0;
  }
  get metres(): number {
    return this.length / 100;
  }
}
export const medal = (metres: number): number => MEDALS.filter((m) => metres >= m).length;
export const metresText = (m: number): string => `${m.toLocaleString('cs-CZ', { minimumFractionDigits: m < 100 ? 1 : 0, maximumFractionDigits: m < 100 ? 1 : 0 })} m`;
