/** How many moves does a picture take? Plays the rules only: `npx tsx lab/embroidery.ts [look]` */
import { choose } from '../src/game/bot';
import { embroideryRules, PATTERNS, Work } from '../src/game/embroidery';
import { play } from '../src/game/play';
import { Rng } from '../src/game/rng';
import { start } from '../src/game/state';
import { THINGS } from '../src/game/things';

const look = Number(process.argv[2] ?? 12);
const all: number[] = [];
for (const p of PATTERNS) {
  const list: number[] = [];
  for (const seed of [1, 2, 3]) {
    const w = new Work(p);
    // whoever plays looks for the colours that are missing
    const goals = [0, 1, 2, 3, 4, 5].flatMap((color) => (w.need(color) ? [{ kind: 'color' as const, color, need: w.need(color) }] : []));
    const g = start({ ...embroideryRules(p), goals }, seed, null);
    const rng = new Rng(seed);
    while (!w.done && g.moves < 400) {
      const m = choose(g, rng, look);
      if (!m) break;
      const r = play(g, m);
      for (const s of r.steps) if (s.do === 'sew') for (const x of s.gone) w.sew(x.color);
    }
    list.push(g.moves);
  }
  all.push(...list);
  console.log(String(new Work(p).total).padStart(4), list.join(' ').padEnd(12), THINGS[p.thing]!.name);
}
all.sort((a, b) => a - b);
console.log('median', all[all.length >> 1], 'max', all.at(-1));
