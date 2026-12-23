/** The map: ?hotovo=12 levels are done, ?u= where to look, ?blizko=0…1, ?vrat=7 sews that thing back */
import { COUNT, Blanket, LONG } from '../src/scene/blanket';
import { bench } from './bench';
import { count } from './count';

const q = new URLSearchParams(location.search);
const { stage, each, scene } = bench({ background: '#000' });
scene.visible = false;
const n = Number(q.get('hotovo') ?? 12);
const b = new Blanket(stage, 'myska');
const stars = Array.from({ length: COUNT }, (_, i) => (i < n ? 1 + ((i * 7) % 3) : 0));
b.set(stars);
const back = Number(q.get('vrat') ?? -1);
if (back >= 0) {
  stars[back] = 0;
  b.set(stars);
  b.mend(back, 3, false, () => {});
}
const render = stage.renderer.render.bind(stage.renderer);
stage.renderer.render = ((s: typeof scene, c: never) => (s === scene ? render(b.scene, b.camera) : render(s, c))) as typeof stage.renderer.render;
let first = true;
each((dt) => {
  const [w, h] = [stage.width, stage.height];
  b.arrange(w, h, { x: 0, y: h * 0.08, w, h: h * 0.9 });
  if (first) {
    if (back >= 0) b.lookAt(back, 1, true);
    else b.look(Number(q.get('u') ?? (n / 10) * LONG), Number(q.get('v') ?? 0), Number(q.get('blizko') ?? 0), true);
    first = false;
  }
  b.update(dt);
});
Object.assign(window, { b, info: () => ({ ...stage.renderer.info.render, list: count(b.scene, 24) }) });
