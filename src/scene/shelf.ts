import * as THREE from 'three';
import { ball, place, rbox } from '../kit/game/three/paint';
import { cloth, cut, sew, type G } from './fabric';
import { bare, rod } from './forms';

/** A plank on two ropes that go up over the picture: the wheel stands on it. */
export function shelf(): THREE.Mesh {
  const [x0, x1, y] = [-1.42, 2.32, -1.58];
  const ropes: G[] = [];
  for (const x of [x0, x1]) for (const z of [-0.62, 0.62]) ropes.push(rod([x, y + 0.02, z], [x, y + 1.5, z * 0.12 - 0.72], 0.032, 0.032, 6));
  const m = new THREE.Mesh(
    sew([
      cut(place(rbox(4.05, 0.13, 1.62, 0.05, 2), { x: (x0 + x1) / 2, y: y - 0.02 }), '#c58d55', 'wood', { fine: 0.6 }),
      cut(place(rbox(4.05, 0.05, 0.1, 0.02, 1), { x: (x0 + x1) / 2, y: y - 0.1, z: 0.7 }), '#9a6233', 'wood', { fine: 0.6 }),
      cut(bare([...ropes, ...[x0, x1].map((x) => rod([x, y + 1.49, -0.72], [x, y + 60, -0.72], 0.036, 0.036, 6))]), '#efdfbd', 'satin', { fine: 0.5 }),
      ...[x0, x1].flatMap((x) => [-0.62, 0.62].map((z) => cut(place(ball(0.075, 2), { x, y: y - 0.1, z }), '#efdfbd', 'satin', { fine: 0.4 }))),
      ...[x0, x1].map((x) => cut(place(ball(0.075, 2), { x, y: y + 1.5, z: -0.72 }), '#efdfbd', 'satin', { fine: 0.4 })),
    ]),
    cloth(),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
