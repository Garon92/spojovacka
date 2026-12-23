/** Things on the blanket: ?svet=louka shows ten of them, ?jen=3 a single one from near */
import * as THREE from 'three';
import { PER_WORLD, WORLDS } from '../src/game/levels';
import { clock, cloth, cut, sew } from '../src/scene/fabric';
import { QUILTS } from '../src/scene/looks';
import { Figure, ground, HAVE } from '../src/scene/things';
import { bench } from './bench';

const q = new URLSearchParams(location.search);
const only = q.get('jen');
const world = only ? Math.floor(Number(only) / PER_WORLD) : Math.max(0, WORLDS.findIndex((w) => w.id === q.get('svet')));
const ids = (only ? [Number(only)] : Array.from({ length: PER_WORLD }, (_, i) => world * PER_WORLD + i)).filter((i) => i < HAVE);
const cols = only ? 1 : 5;
const rows = Math.ceil(ids.length / cols);
const tilt = Number(q.get('sklon') ?? 32) * (Math.PI / 180);
const { scene, each } = bench({
  look: (c) => {
    const k = Math.tan((c.fov * Math.PI) / 360);
    const far = Math.max((rows * 1.25) / 2 / k, (cols * 1.5) / 2 / k / c.aspect) + 0.8;
    c.position.set(0, 0.45 + Math.sin(tilt) * far, Math.cos(tilt) * far);
    c.lookAt(0, 0.4, 0);
  },
});
const id = WORLDS[world]!.id;
const [color, stuff, more] = QUILTS[id].cells[0];
const floor = new THREE.Mesh(sew([cut(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), color, stuff, more)]), cloth());
floor.position.y = -0.05;
floor.receiveShadow = true;
scene.add(floor);
const figures = ids.map((k, i) => {
  const f = new Figure(k);
  const base = new THREE.Mesh(ground(id, k), cloth());
  base.receiveShadow = true;
  f.group.add(base);
  f.group.position.set((i % cols) * 1.5 - ((cols - 1) * 1.5) / 2, 0, (Math.floor(i / cols) - (rows - 1) / 2) * 2);
  scene.add(f.group);
  return f;
});
console.info(figures.map((f) => { let n = 0; f.group.traverse((o) => { if (o instanceof THREE.Mesh) n += o.geometry.attributes.position!.count / 3; }); return Math.round(n); }).join(' '));
let t = 0;
each((dt) => {
  clock.value += dt;
  t += dt;
  figures.forEach((f, i) => f.update(t + i * 1.7));
});
