/** Small things in rows: ?co=prekazky */
import * as THREE from 'three';
import { BOSSES, type BossId } from '../src/game/bosses';
import { PETS } from '../src/game/pets';
import { BigMoth } from '../src/scene/bigmoth';
import { clock, cloth, cut, sew, type G } from '../src/scene/fabric';
import { moth, pin, slider, teeth, toy, TOYS, yarn } from '../src/scene/obstacles';
import { Pet } from '../src/scene/pets';
import { glasses, hoop, knitting, Machine, pincushion, scissors, spool, star, tapeMeasure, tea, thimble, workbox } from '../src/scene/tools';
import { Wheel } from '../src/scene/wheel';
import { bench } from './bench';

const q = new URLSearchParams(location.search);
const what = q.get('co') ?? 'prekazky';
const SETS: Record<string, () => { list: G[]; cols: number }> = {
  stroj: () => ({ list: [], cols: 4 }),
  naradi: () => ({ list: [spool('#e2453c'), scissors(), tapeMeasure(), pincushion(), star(), star(false), [...hoop(0.4).ring, hoop(0.4).cloth], tea(), glasses(), workbox(), knitting(), [thimble()]].map((g, i) => (i === 11 ? g[0]! : sew(g)).rotateX([1, 4, 5, 6].includes(i) ? 0 : 0.5).scale(0.62, 0.62, 0.62)), cols: 4 }),
  prekazky: () => ({ list: [yarn(1), yarn(2), yarn(3), pin(), moth(), teeth(['#d9483f', 'canvas', { fine: 0.6 }]), slider(), ...TOYS.map(toy)], cols: 4 }),
};
const pets = what === 'zviratka' ? PETS.map((p) => new Pet(p.id)) : [];
const big = what === 'moli' ? (Object.keys(BOSSES) as BossId[]).map((id) => new BigMoth(id)) : [];
const { list, cols } = SETS[what]?.() ?? { list: [] as G[], cols: what === 'kolo' ? 2 : big.length ? 3 : 4 };
const rows = Math.max(1, Math.ceil((list.length + pets.length + big.length) / cols));
const wheels = what === 'kolo' ? (['myska', 'dino'] as const).map((id, i) => { const w = new Wheel(id); w.charge = i ? 1 : 0.4; return w; }) : [];
const figures = [...pets, ...big, ...wheels];
const { scene, each } = bench({
  look: (c) => {
    const k = Math.tan((c.fov * Math.PI) / 360);
    c.position.set(0, 0, Math.max(rows / 2 / k, cols / 2 / k / c.aspect) * (what === 'kolo' ? 3.6 : big.length ? 2.3 : pets.length ? 1.6 : 1.16) + 0.5);
  },
});
const wall = new THREE.Mesh(sew([cut(new THREE.PlaneGeometry(30, 20), '#9fb7a5', 'canvas', { fine: 0.7 })]), cloth());
wall.receiveShadow = true;
scene.add(wall);
list.forEach((g, i) => {
  const m = new THREE.Mesh(g, cloth());
  m.castShadow = m.receiveShadow = true;
  m.position.set((i % cols) * 1.12 - ((cols - 1) * 1.12) / 2, ((rows - 1) * 1.12) / 2 - Math.floor(i / cols) * 1.12, 0.04);
  scene.add(m);
});
const space = 1.12 * (what === 'kolo' ? 3.2 : big.length ? 1.95 : pets.length ? 1.35 : 1);
figures.forEach((p, i) => {
  p.group.position.set((i % cols) * space - ((cols - 1) * space) / 2, ((rows - 1) * space) / 2 - Math.floor(i / cols) * space, 0.6);
  scene.add(p.group);
  if (p instanceof BigMoth) return;
  p.group.rotation.y = -0.45;
  if (p instanceof Wheel) return void (p.group.position.z = 1.4);
  p.mood = i % 2 ? 'run' : 'sit';
  p.speed = 2;
});
if (what === 'stroj') {
  const m = new Machine();
  m.speed = 2;
  m.group.scale.setScalar(0.7);
  m.group.position.set(-0.2, -0.75, 1);
  m.group.rotation.y = -0.4;
  scene.add(m.group);
  each((dt) => m.update(dt));
}
each((dt) => {
  clock.value += dt;
  for (const p of figures) p.update(dt);
});
console.info(list.map((g) => Math.round(g.attributes.position!.count / 3)).join(' '));
