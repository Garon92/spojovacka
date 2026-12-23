/** All fabrics and prints side by side. */
import * as THREE from 'three';
import { ball, place, rbox } from '../src/kit/game/three/paint';
import { cloth, cut, sew, STUFFS, type Stuff } from '../src/scene/fabric';
import { PRINT_IDS } from '../src/scene/weave';
import { bench } from './bench';

const { scene } = bench({ fov: 26, light: { reach: 7 }, look: (c) => c.position.set(0, 0, 13.5 * Math.max(1, 1.6 / c.aspect)) });
const COLORS = ['#e2483d', '#4f86d9', '#f2b632', '#4fa35c', '#8d63c4', '#ee8133', '#efe3cc', '#3c4a78'];
const parts: THREE.BufferGeometry[] = [];
STUFFS.forEach((s: Stuff, i) => {
  const x = (i % 9) * 1.08 - 4.3;
  const y = 2.3 - Math.floor(i / 9) * 1.6;
  const c = COLORS[i % COLORS.length]!;
  parts.push(cut(place(ball(0.42, 5), { x, y, z: 0.4 }), c, s, { ink: '#e9eef8' }));
});
PRINT_IDS.forEach((p, i) => {
  parts.push(cut(place(rbox(0.96, 0.96, 0.3, 0.12, 4), { x: (i % 9) * 1.08 - 4.3, y: -1, z: 0.1 }), COLORS[(i + 7) % 8]!, (['canvas', 'flannel', 'canvas', 'flannel', 'canvas', 'knit', 'velvet', 'denim', 'felt', 'canvas'] as const)[i]!, { print: p, ink: '#fff4e0', repeat: 0.5 }));
});
STUFFS.slice(0, 9).forEach((s, i) => parts.push(cut(place(rbox(0.96, 0.96, 0.3, 0.12, 4), { x: i * 1.08 - 4.3, y: -2.2, z: 0.1 }), COLORS[(i + 2) % 8]!, s, { ink: '#e9eef8' })));
const mesh = new THREE.Mesh(sew(parts), cloth());
mesh.castShadow = mesh.receiveShadow = true;
const wall = new THREE.Mesh(sew([cut(new THREE.PlaneGeometry(14, 8), '#e8dcc6', 'canvas')]), cloth());
wall.receiveShadow = true;
scene.add(wall, mesh);
