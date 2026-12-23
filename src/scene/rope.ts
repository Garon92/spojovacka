/** The clothesline on which everything hangs, and its pegs. */
import * as THREE from 'three';
import { place, rbox } from '../kit/game/three/paint';
import { cloth, cut, sew, type G } from './fabric';
import { rod, worm, type P3 } from './forms';

/** Wooden peg that bites at 0, 0; it reaches up and to the front. */
export function peg(color = '#e0b070'): G {
  const half = (z: number, tilt: number): G => place(rbox(0.13, 0.52, 0.06, 0.022, 2), { y: 0.1, z, rx: tilt });
  return sew([
    cut(half(0.052, 0.09), color, 'wood', { fine: 0.3, turn: Math.PI / 2 }),
    cut(half(-0.052, -0.09), color, 'wood', { fine: 0.3, turn: Math.PI / 2, shade: () => 0.85 }),
    cut(rod([-0.09, 0.1, 0.06], [0.09, 0.1, 0.06], 0.026, 0.026, 8), '#c9d0d8', 'metal'),
    cut(rod([-0.075, 0.1, 0.095], [-0.075, 0.27, 0.12], 0.012, 0.012, 6), '#c9d0d8', 'metal'),
    cut(rod([0.075, 0.1, 0.095], [0.075, 0.27, 0.12], 0.012, 0.012, 6), '#c9d0d8', 'metal'),
  ]);
}

export interface Clip {
  x: number;
  y: number;
}

export class Rope {
  readonly group = new THREE.Group();
  private line: THREE.Mesh | null = null;
  private readonly pegs: THREE.Mesh[] = [];

  /** From the left to the right through all the pegs; it hangs a little between them and climbs behind the edges. */
  hang(clips: readonly Clip[], reach: number, colors: readonly string[] = ['#e0b070']): void {
    this.clear();
    const pts: P3[] = [];
    const first = clips[0]!;
    const last = clips.at(-1)!;
    pts.push([first.x - reach, first.y + reach * 0.16, -0.3], [first.x - reach * 0.45, first.y + reach * 0.03, -0.12]);
    clips.forEach((c, i) => {
      if (i) {
        const p = clips[i - 1]!;
        pts.push([(p.x + c.x) / 2, (p.y + c.y) / 2 - Math.min(0.12, (c.x - p.x) * 0.03) + 0.06, -0.01]);
      }
      pts.push([c.x, c.y + 0.06, 0]);
    });
    pts.push([last.x + reach * 0.45, last.y + reach * 0.03, -0.12], [last.x + reach, last.y + reach * 0.16, -0.3]);
    this.line = new THREE.Mesh(sew([cut(worm(pts, [0.032], 220, 7), '#f4e6c8', 'satin', { fine: 0.5 })]), cloth());
    this.line.castShadow = true;
    this.group.add(this.line);
    clips.forEach((c, i) => {
      const m = new THREE.Mesh(peg(colors[i % colors.length]), cloth());
      m.castShadow = m.receiveShadow = true;
      m.position.set(c.x, c.y, 0.05);
      m.rotation.z = Math.sin(i * 2.7) * 0.07;
      this.pegs.push(m);
      this.group.add(m);
    });
  }

  clear(): void {
    for (const m of [this.line, ...this.pegs]) {
      m?.geometry.dispose();
      m?.removeFromParent();
    }
    this.pegs.length = 0;
    this.line = null;
  }
}
