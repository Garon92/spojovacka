/** ?co=titul|stroj|kruh &svet= &hotovo= &predloha= &usito= */
import { embroideryRules, PATTERNS, Work } from '../src/game/embroidery';
import type { WorldId } from '../src/game/levels';
import type { PetId } from '../src/game/pets';
import { RUSH } from '../src/game/rush';
import { start } from '../src/game/state';
import { Hanging } from '../src/scene/hanging';
import { Hoop } from '../src/scene/hoop';
import type { Place } from '../src/scene/place';
import { Title } from '../src/scene/title';
import { bench } from './bench';

const q = new URLSearchParams(location.search);
const kind = q.get('co') ?? 'titul';
const world = (q.get('svet') ?? 'louka') as WorldId;
const { stage, each, scene, camera } = bench({ background: '#000' });
let place: Place;
let arrange: (w: number, h: number) => void;
const quiet = { sound: () => {}, goal: () => null, counted: () => {}, points: () => {}, shake: () => {}, wound: () => {}, pet: () => [0, 0] as const, boss: () => {} };
if (kind === 'titul') {
  const t = new Title(stage, world, (q.get('zvire') ?? 'myska') as PetId);
  t.backdrop.stand(Array.from({ length: Number(q.get('hotovo') ?? 50) }, (_, i) => i));
  if (!q.has('bez')) t.enter(() => {});
  arrange = (w, h) => (h > w ? t.arrange(w, h, { x: 12, y: h * 0.1, w: w - 24, h: h * 0.3 }, { x: w * 0.2, y: h * 0.44, w: w * 0.6, h: h * 0.2 }) : t.arrange(w, h, { x: w * 0.08, y: h * 0.07, w: w * 0.84, h: h * 0.3 }, { x: w * 0.66, y: h * 0.5, w: w * 0.26, h: h * 0.42 }));
  place = t;
} else {
  const work = new Work(PATTERNS[Number(q.get('predloha') ?? 0)]!);
  for (let i = 0; i < Number(q.get('usito') ?? 0); i++) work.sew(i % 6);
  const hoop = kind === 'kruh' ? new Hoop(work) : null;
  const p = new Hanging(stage, world, hoop ? { kind: 'hoop', hoop } : { kind: 'machine' });
  p.lay(start(hoop ? embroideryRules(work.pattern) : RUSH, 4), quiet);
  arrange = (w, h) => (h > w ? p.arrange(w, h, { x: 6, y: h * 0.44, w: w - 12, h: h * 0.54 }, { x: w * 0.12, y: h * 0.1, w: w * 0.76, h: h * 0.33 }) : p.arrange(w, h, { x: w * 0.03, y: h * 0.03, w: w * 0.52, h: h * 0.94 }, { x: w * 0.6, y: h * 0.2, w: w * 0.36, h: h * 0.66 }));
  let n = 0;
  if (!hoop) each((dt) => { n += dt * 14; while (n > 1) { n--; p.machine!.gear = 3; p.machine!.take(Math.floor(Math.random() * 6)); } });
  place = p;
}
Object.assign(window, { place });
scene.visible = false;
const render = stage.renderer.render.bind(stage.renderer);
stage.renderer.render = ((s: typeof scene, c: typeof camera) => (s === scene ? render(place.scene, place.camera) : render(s, c))) as typeof stage.renderer.render;
let size = '';
each((dt) => {
  if (size !== `${stage.width}×${stage.height}`) arrange(stage.width, stage.height);
  size = `${stage.width}×${stage.height}`;
  place.update(dt);
});
