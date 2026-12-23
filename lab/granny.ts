/** Grandma as a doll: only her head, for the pictures that talk. */
import { place, ring } from '../src/kit/game/three/paint';
import { cut, sew, type G } from '../src/scene/fabric';
import { circle, moulded, pair, rod, worm } from '../src/scene/forms';
import { egg, eye, smile } from '../src/scene/animal';

const SKIN = '#f6cfae';
const HAIR = '#eef0f4';

export function granny(): G {
  const curl = (x: number, y: number, z: number, r: number): G => cut(egg(r, r, r).translate(x, y, z), HAIR, 'curls', { fine: 0.55 });
  return sew([
    cut(egg(0.56, 0.54, 0.46, 5), SKIN, 'felt', { fine: 0.5, shade: (_x, y) => 1 - 0.12 * Math.max(0, -y - 0.1) }),
    // hair: curls around the face, a bun with two needles in it
    ...[-1, 1].flatMap((s) => [curl(s * 0.5, 0.2, -0.02, 0.2), curl(s * 0.56, -0.02, -0.08, 0.17), curl(s * 0.36, 0.43, 0.08, 0.2), curl(s * 0.13, 0.52, 0.15, 0.19)]),
    curl(0, 0.36, -0.2, 0.46),
    curl(0, 0.82, -0.1, 0.27),
    cut(place(ring(0.2, 0.045, 30, 8), { rx: Math.PI / 2, y: 0.64, z: -0.08 }), '#e2574c', 'satin'),
    ...pair((s) => cut(rod([s * 0.42, 1.06, -0.05], [-s * 0.34, 0.6, -0.02], 0.026, 0.02, 8), '#e0b070', 'varnish')),
    ...pair((s) => cut(egg(0.055, 0.055, 0.055).translate(s * 0.43, 1.07, -0.05), '#3d9bea', 'enamel')),
    // glasses that slipped a little
    ...pair((s) => cut(place(ring(0.165, 0.021, 34, 7), { x: s * 0.2, y: -0.0, z: 0.47 }), '#c9973a', 'brass')),
    cut(worm([[-0.05, 0.02, 0.485], [0, 0.05, 0.5], [0.05, 0.02, 0.485]], [0.018], 10, 6), '#c9973a', 'brass'),
    ...pair((s) => cut(rod([s * 0.365, 0.01, 0.46], [s * 0.54, 0.05, 0.1], 0.016, 0.016, 6), '#c9973a', 'brass')),
    ...[-1, 1].flatMap((s) => eye(s * 0.19, 0.0, 0.4, 0.075)),
    cut(egg(0.07, 0.06, 0.07).translate(0, -0.115, 0.47), '#f0b08d', 'felt', { fine: 0.4 }),
    ...pair((s) => cut(egg(0.105, 0.075, 0.05).translate(s * 0.31, -0.19, 0.36), '#f29a8c', 'felt', { fine: 0.4 })),
    smile(0, -0.23, 0.43, 0.15, 0.085, 0.017),
    ...pair((s) => cut(worm([[s * 0.1, 0.225, 0.42], [s * 0.2, 0.26, 0.4], [s * 0.3, 0.215, 0.36]], [0.022], 10, 6), HAIR, 'satin')),
    // collar with a button instead of a brooch
    cut(egg(0.17, 0.2, 0.16).translate(0, -0.52, 0), SKIN, 'felt', { fine: 0.5, shade: () => 0.82 }),
    cut(egg(0.6, 0.23, 0.38, 4).translate(0, -0.74, -0.04), '#7a6bb8', 'knit', { fine: 0.6 }),
    ...pair((s) => cut(place(egg(0.25, 0.08, 0.16), { x: s * 0.19, y: -0.56, z: 0.22, rz: s * -0.35, rx: 0.4 }), '#fff6e6', 'canvas', { fine: 0.4 })),
    cut(place(moulded(circle(0.1, 24), [[0.01, 0], [0, 0.02], [0.012, 0.04], [0.03, 0.045], [0.6, 0.035, true]], 'both'), { y: -0.66, z: 0.37, rx: -0.2 }), '#e2302c', 'enamel'),
  ].flat());
}
