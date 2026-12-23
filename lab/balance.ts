/**
 * npm run balance [ids…]   – lets two players go through the levels: a good one who sees a dozen moves at once and
 * a child who takes the better one of the two it sees.
 * Writes how many stitches a level gets and how many points two and three stars cost (src/game/balance.json).
 * GAMES=60 more games, DRY=1 only prints.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { playOut } from '../src/game/bot';
import { LEVELS, isBoss } from '../src/game/levels';
import { Rng } from '../src/game/rng';
import { start } from '../src/game/state';

const FILE = new URL('../src/game/balance.json', import.meta.url);
const GAMES = Number(process.env.GAMES ?? 40);
const ids = process.argv.slice(2).map((n) => Number(n) - 1);
const table = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, { stitches: number; stars: [number, number] }>;
const at = (list: number[], p: number): number => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))]!;
const CHILD = 2;
const GOOD = 12;

console.log('level   needs good 50/80   child 50/80   stitches   wins good/child   stars');
for (const level of LEVELS) {
  if (ids.length && !ids.includes(level.id)) continue;
  const needs = (look: number): number[] => Array.from({ length: GAMES }, (_, k) => playOut(start({ ...level, stitches: 120 }, 1000 + k * 97, 'myska'), new Rng(k * 31 + 5), look, 120).moves);
  const good = needs(GOOD);
  const small = needs(CHILD);
  // the good one nearly always gets there, the child in two games out of three
  let stitches = Math.max(12, Math.round(Math.max(at(good, 0.9), at(small, 0.65)) * (isBoss(level.id) ? 0.96 : 1.04)) + (level.id < 10 ? 3 : 1));
  if (level.id < 3) stitches = Math.max(stitches, 15);
  const games = (look: number): ReturnType<typeof playOut>[] => Array.from({ length: GAMES }, (_, k) => playOut(start({ ...level, stitches }, 5000 + k * 89, 'myska'), new Rng(k * 17 + 3), look));
  let s = games(CHILD);
  for (let more = 0; more < 12 && s.filter((r) => r.won).length < GAMES * 0.6; more++) {
    stitches++;
    s = games(CHILD);
  }
  const g = games(GOOD);
  const won = [...g, ...s].filter((r) => r.won).map((r) => r.score);
  const round = (n: number): number => Math.round(n / 100) * 100;
  const stars: [number, number] = [round(at(won, 0.25)), round(at(won, 0.68))];
  table[level.id] = { stitches, stars };
  const rate = (list: typeof g): string => `${Math.round((list.filter((r) => r.won).length / list.length) * 100)} %`;
  console.log(`${String(level.id + 1).padStart(3)}     ${at(good, 0.5)}/${at(good, 0.8)}`.padEnd(28), `${at(small, 0.5)}/${at(small, 0.8)}`.padEnd(13), String(stitches).padEnd(10), `${rate(g)} / ${rate(s)}`.padEnd(17), stars.join(' '));
}
if (!process.env.DRY) writeFileSync(FILE, `{\n${Object.keys(table).sort((a, b) => Number(a) - Number(b)).map((k) => `  "${k}": ${JSON.stringify(table[k])}`).join(',\n')}\n}\n`);
