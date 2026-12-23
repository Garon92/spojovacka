/** SPOJOVAČKA: every letter is a small pillow of its own, the two O's are buttons. */
import * as THREE from 'three';
import { disc, place } from '../kit/game/three/paint';
import { cloth, cut, sew, type Cut, type G, type Stuff } from './fabric';
import { bare, circle, moulded, stitches, worm } from './forms';
import { GLYPHS } from './glyphs';
import { contours, puffy } from './puff';

type Look = readonly [ch: string, color: string, stuff: Stuff, thread: string, more?: Cut];
const LOOK: readonly Look[] = [
  ['S', '#d8352e', 'canvas', '#fff3e2', { print: 'gingham', ink: '#f58a78', repeat: 0.3 }],
  ['P', '#4a78b8', 'denim', '#ffc95a', { ink: '#c7d8ea' }],
  ['O', '', 'brass', ''],
  ['J', '#4fa35a', 'cord', '#eaf7c9'],
  ['O', '', 'pearl', ''],
  ['V', '#f08a2c', 'felt', '#fff3d8', { print: 'dots', ink: '#ffe3a8', repeat: 0.32 }],
  ['A', '#8a55c8', 'velvet', '#ffdf82', { print: 'stars', ink: '#ffdf82', repeat: 0.5 }],
  ['Č', '#d6404a', 'knit', '#ffffff', { fine: 0.7 }],
  ['K', '#2f8f8a', 'flannel', '#ffe9b8', { print: 'tartan', ink: '#a8e0d2', repeat: 0.55 }],
  ['A', '#ffc833', 'canvas', '#c5362e', { print: 'blossoms', ink: '#fff6df', repeat: 0.55 }],
];

/** Digits and letters as pillows, centred; `size` is the height of an em. */
export function pillow(ch: string, size: number, color: string, stuff: Stuff, thread: string | null, more: Cut = {}, cell = 0.03): { geometry: G; w: number; h: number; y: number } {
  const lines = contours(GLYPHS[ch]!.d, size / 1000);
  const { geometry, seams } = puffy(lines, { cell: cell * size, soft: 0.115 * size, high: 0.09 * size });
  const parts = [cut(geometry, color, stuff, { fine: 0.6 * size, ...more })];
  if (thread) for (const s of seams) parts.push(cut(stitches(s, { closed: true, long: 0.06 * size, gap: 0.045 * size, r: 0.0085 * size, lift: 0.9 }), thread, 'satin', { fine: 0.4 }));
  const g = sew(parts);
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const [cx, cy] = [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2];
  g.translate(-cx, -cy, 0);
  return { geometry: g, w: b.max.x - b.min.x, h: b.max.y - b.min.y, y: cy };
}

/** A coat button with four holes. */
function round(color: string, stuff: Stuff, thread: string): G {
  const holes = [[0.075, 0.075], [-0.075, 0.075], [-0.075, -0.075], [0.075, -0.075]] as const;
  return sew([
    cut(moulded(circle(0.37, 48), [[0.04, -0.07], [0.008, -0.045], [0, 0], [0.014, 0.05], [0.045, 0.08], [0.08, 0.085], [0.115, 0.065], [0.14, 0.045], [0.6, 0.04, true], [0.3, 0.04, true]], 'both'), color, stuff),
    holes.map(([x, y]) => cut(place(disc(0.036, 14), { x, y, z: 0.043 }), '#3a2430', 'matt')),
    cut(bare([worm([[0.075, 0.075, 0.03], [0.04, 0.04, 0.066], [-0.04, -0.04, 0.066], [-0.075, -0.075, 0.03]], [0.021], 14, 7), worm([[-0.075, 0.075, 0.03], [-0.04, 0.04, 0.078], [0.04, -0.04, 0.078], [0.075, -0.075, 0.03]], [0.021], 14, 7)]), thread, 'satin', { fine: 0.4 }),
  ]);
}

export interface Stuffed {
  group: THREE.Group;
  w: number;
  h: number;
  /** from the baseline to the middle */
  y: number;
}

/** The letters of the name in order; the caller hangs them wherever it wants. */
export function logo(): Stuffed[] {
  return LOOK.map(([ch, color, stuff, thread, more], i) => {
    const group = new THREE.Group();
    let out: Omit<Stuffed, 'group'>;
    let g: G;
    if (ch === 'O') {
      g = round(i === 2 ? '#ffc328' : '#3d9bea', stuff, i === 2 ? '#c5362e' : '#fff7ea');
      out = { w: 0.74, h: 0.74, y: 0.33 };
    } else {
      // the little hook makes it taller than the others
      const p = pillow(ch, ch === 'Č' ? 0.9 : 1, color, stuff, thread, more);
      g = p.geometry;
      out = p;
    }
    const m = new THREE.Mesh(g, cloth());
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return { group, ...out };
  });
}
