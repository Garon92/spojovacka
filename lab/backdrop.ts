/** Theatre behind the cloth: ?svet=les&ostre (no blur) &veci=9 (how many things have come back) */
import type { WorldId } from '../src/game/levels';
import { PER_WORLD, WORLDS } from '../src/game/levels';
import { Backdrop, MOODS } from '../src/scene/backdrop';
import { clock } from '../src/scene/fabric';
import { Soft } from '../src/scene/soft';
import { bench } from './bench';

const q = new URLSearchParams(location.search);
const world = (q.get('svet') ?? 'louka') as WorldId;
const { scene, stage, each } = bench({ background: '#000000' });
const soft = new Soft();
const back = new Backdrop(stage.renderer, world);
const first = WORLDS.findIndex((w) => w.id === world) * PER_WORLD;
back.stand(Array.from({ length: Number(q.get('veci') ?? 10) }, (_, i) => first + i));
if (q.has('ostre')) soft.blur = 0;
else soft.haze.value.set(...rgb(MOODS[world].haze[0]), MOODS[world].haze[1]);
scene.add(soft.quad);
each((dt) => {
  clock.value += dt;
  const aspect = stage.width / stage.height;
  soft.resize(aspect, q.has('ostre') ? 1100 : 460);
  back.resize(aspect);
  back.update(dt);
  soft.draw(stage.renderer, back.scene, back.camera);
});
function rgb(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2) as [number, number, number];
}
