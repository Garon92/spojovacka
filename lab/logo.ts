/** The letters of the name on the clothesline */
import * as THREE from 'three';
import { cloth, cut, sew } from '../src/scene/fabric';
import { logo, pillow } from '../src/scene/logo';
import { Rope } from '../src/scene/rope';
import { bench } from './bench';

const { scene } = bench({ background: '#a8d8ea', look: (c) => c.position.set(0, 0, 9.4) });
const list = logo();
let x = 0;
const xs = list.map((l) => { const at = x + l.w / 2; x += l.w + 0.09; return at - 0; });
const rope = new Rope();
rope.hang(list.map((l, i) => ({ x: xs[i]! - x / 2, y: 1.2 + l.h / 2 - 0.36 })), 8, ['#e0b070', '#c98a4e', '#ecc88c']);
scene.add(rope.group);
list.forEach((l, i) => {
  l.group.position.set(xs[i]! - x / 2, 0.75, 0);
  l.group.rotation.z = Math.sin(i * 1.9) * 0.05;
  scene.add(l.group);
});
'0123456789'.split('').forEach((d, i) => {
  const p = pillow(d, 0.9, ['#e2302c', '#3d9bea', '#ffc328', '#22a653', '#9445dc'][i % 5]!, 'felt', '#ffffff');
  const m = new THREE.Mesh(p.geometry, cloth());
  m.position.set((i - 4.5) * 0.8, -1.2, 0);
  m.castShadow = true;
  scene.add(m);
});
const wall = new THREE.Mesh(sew([cut(new THREE.PlaneGeometry(40, 30), '#a8d8ea', 'felt')]), cloth());
wall.position.z = -1.5;
wall.receiveShadow = true;
scene.add(wall);
