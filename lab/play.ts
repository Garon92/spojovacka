/** A robot plays: ?uroven=3&seme=5&tahu=4 (moves), ?speed= */
import { choose } from '../src/game/bot';
import { LEVELS, WORLDS } from '../src/game/levels';
import { PETS, type PetId } from '../src/game/pets';
import { finale, help, play, ready } from '../src/game/play';
import { Rng } from '../src/game/rng';
import { isWon, start } from '../src/game/state';
import { Hanging } from '../src/scene/hanging';
import { Patchwork } from '../src/scene/patchwork';
import { bench } from './bench';

const q = new URLSearchParams(location.search);
const level = LEVELS[Number(q.get('uroven') ?? 1) - 1]!;
const { stage, each, scene, camera } = bench({ background: '#000' });
const place = new Hanging(stage, WORLDS[level.world]!.id, (q.get('zvire') ?? 'myska') as PetId);
place.backdrop.stand(Array.from({ length: level.id }, (_, i) => i));
const g = start(level, Number(q.get('seme') ?? 5), (q.get('zvire') ?? 'myska') as PetId);
if (q.has('nabito')) g.pet!.charge = g.pet!.need;
const rng = new Rng(3);
const log: string[] = [];
const p = place.lay(g, {
  sound: (n) => log.push(n),
  goal: (kind, color) => (g.goals.some((x) => x.kind === kind && x.color === color) ? [0, p.h / 2 + 2] : null),
  counted: () => {},
  points: () => {},
  shake: () => {},
  wound: (n) => place.wheel?.wind(n),
  pet: () => [place.wheel!.group.position.x, place.wheel!.group.position.y],
  boss: () => {},
});
Object.assign(window, { place, g, p, log });
let left = Number(q.get('tahu') ?? 0);
if (!q.has('bez')) p.enter();
// the page of the lab draws `scene`, here it is another one
scene.visible = false;
const render = stage.renderer.render.bind(stage.renderer);
stage.renderer.render = ((s: typeof scene, c: typeof camera) => (s === scene ? render(place.scene, place.camera) : render(s, c))) as typeof stage.renderer.render;
each((dt) => {
  const [w, h] = [stage.width, stage.height];
  const tall = h > w;
  place.arrange(w, h, tall ? { x: 6, y: h * 0.2, w: w - 12, h: h * 0.56 } : { x: w * 0.24, y: h * 0.03, w: w * 0.5, h: h * 0.94 }, tall ? { x: w * 0.24, y: h * 0.79, w: w * 0.52, h: h * 0.2 } : { x: w * 0.77, y: h * 0.5, w: w * 0.21, h: h * 0.42 });
  if (left > 0 && p.script.idle) {
    left--;
    if (isWon(g)) p.play(finale(g).steps, g);
    else if (ready(g)) p.play(help(g).steps, g);
    else p.play(play(g, choose(g, rng, 30)!).steps, g);
  }
  if (p.script.idle && !p.same) console.error('picture and game differ');
  place.wheel!.charge = g.pet!.charge / g.pet!.need;
  place.update(dt);
});

/** Many games without pictures: does the cloth always end up as the rules say? */
Object.assign(window, {
  trial(from: number, to: number, moves: number) {
    const bad: string[] = [];
    let played = 0;
    let longest = 0;
    for (let i = from; i <= to; i++) {
      const l = LEVELS[i - 1]!;
      const pet = PETS[i % PETS.length]!.id;
      const game = start(l, i * 7, pet);
      const dice = new Rng(i);
      const cloth = new Patchwork(game, WORLDS[l.world]!.id, place.effects, { sound: () => {}, goal: (_, c) => (c === 0 ? [0, 5] : null), counted: () => {}, points: () => {}, shake: () => {}, wound: () => {}, pet: () => [0, -6], boss: () => {} }, !!game.toys);
      for (let m = 0; m < moves; m++) {
        if (game.pet && m % 5 === 4) game.pet.charge = game.pet.need;
        const won = isWon(game);
        const move = won ? null : choose(game, dice, 14);
        const r = won ? finale(game) : ready(game) ? help(game) : move ? play(game, move) : null;
        if (!r) break;
        cloth.play(r.steps, game);
        played++;
        let k = 0;
        while (!cloth.script.idle && k++ < 2000) cloth.update(1 / 24);
        longest = Math.max(longest, k / 24);
        if (!cloth.same) {
          bad.push(`${i}: move ${m} ${r.steps.map((x) => x.do).join(' ')}`);
          cloth.sync(game);
          if (!cloth.same) bad.push(`${i}: even after sync`);
        }
        if (won) break;
      }
      cloth.dispose();
    }
    return { played, longest, bad: bad.slice(0, 12), n: bad.length };
  },
});
