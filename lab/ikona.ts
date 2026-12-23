/** Icon of the app: the mouse has found the heart of the blanket. ?maska leaves room around it for systems that cut icons their own way. */
import * as THREE from 'three';
import { disc, place, ring } from '../src/kit/game/three/paint';
import { egg } from '../src/scene/animal';
import { cloth, cut, sew, type G } from '../src/scene/fabric';
import { bare, heart, moulded, rounded, stitches, worm, type P3 } from '../src/scene/forms';
import { Pet } from '../src/scene/pets';
import { bench } from './bench';

const room = new URLSearchParams(location.search).has('maska') ? 0.8 : 1;
const { scene } = bench({
  fov: 16,
  env: 0.7,
  light: { reach: 2, from: [-4, 6, 7], power: 2.7, fill: 0.7 },
  look: (c) => {
    c.position.set(0, -0.5, 1 / Math.tan((8 * Math.PI) / 180));
    c.lookAt(0, 0, 0);
  },
});
const add = (g: G, set: (m: THREE.Mesh) => void = () => {}): void => {
  const m = new THREE.Mesh(g, cloth());
  m.castShadow = m.receiveShadow = true;
  set(m);
  scene.add(m);
};
const denim = (x: number, y: number): number => 1.06 - 0.16 * Math.hypot(x, y - 0.15);
add(sew([cut(new THREE.PlaneGeometry(4, 4, 24, 24), '#456fae', 'denim', { ink: '#8fb2dc', fine: 1.15, shade: denim })]));
const edge = 0.83 * room;
add(sew([cut(stitches(rounded([[-edge, -edge], [edge, -edge], [edge, edge], [-edge, edge]], 0.36 * room, 9).map(([x, y]): P3 => [x, y, 0.01]), { closed: true, long: 0.165, gap: 0.1, r: 0.034, lift: 0.8 }), '#ffb640', 'satin', { fine: 0.5 })]));
// a heart with rounder curves than the ones in the game have
const line = heart(0.45, 120);
const DISH = [[0.052, 0], [0.018, 0.018], [0.003, 0.05], [0.001, 0.09], [0.012, 0.132], [0.032, 0.162], [0.058, 0.178], [0.088, 0.178], [0.112, 0.166], [0.132, 0.148], [0.152, 0.137], [0.175, 0.132], [0.7, 0.128, true], [0.36, 0.126, true]] as const;
const holes = [[-0.095, 0], [0.095, 0]] as const;
const bridge = (y: number): G => worm([[-0.095, y, 0.1], [-0.08, y, 0.16], [0, y, 0.18], [0.08, y, 0.16], [0.095, y, 0.1]], [0.026], 26, 10);
add(
  sew([
    cut(moulded(line, DISH), '#e62f2b', 'enamel'),
    cut(bare(holes.map(([x, y]) => place(disc(0.056, 28), { x, y, z: 0.1315 }))), '#7d0f1c', 'matt'),
    cut(bare(holes.map(([x, y]) => place(ring(0.06, 0.014, 32, 10), { x, y, z: 0.131 }))), '#e62f2b', 'enamel'),
    cut(bare([bridge(0.03), bridge(-0.03)]), '#fff2d6', 'satin', { fine: 0.35 }),
  ]),
  (m) => {
    m.scale.setScalar(1.12 * room);
    m.position.set(0.07 * room, -0.42 * room, 1.1 * room);
    m.rotation.set(0.05, -0.05, -0.07);
  },
);
// two paws hold it
for (const [x, y, turn] of [[-0.31, -0.2, 0.5], [0.47, -0.17, -0.5]] as const)
  add(sew([cut(place(egg(0.1, 0.075, 0.075, 4), {}), '#f5b8bd', 'velvet', { fine: 0.6 }), ...[-0.055, 0, 0.055].map((d) => cut(place(egg(0.034, 0.05, 0.04, 3), { x: d, y: -0.055, z: 0.03 }), '#f5b8bd', 'velvet', { fine: 0.6 }))]), (m) => {
    m.scale.setScalar(1.05 * room);
    m.position.set(x * room, y * room, 1.34 * room);
    m.rotation.z = turn * 0.4;
  });
const pet = new Pet('myska');
pet.mood = 'sit';
pet.ahead = 0.1;
for (let i = 0; i < 6; i++) pet.update(0.1);
pet.group.scale.setScalar(1.24 * room);
pet.group.rotation.set(0.1, -0.5, 0);
pet.group.position.set(-0.21 * room, -0.16 * room, 0.35);
// its front paws are busy
pet.group.children[0]!.children.forEach((o) => { if (o.position.x > 0.2 && o.position.y < -0.05) o.visible = false; });
scene.add(pet.group);
