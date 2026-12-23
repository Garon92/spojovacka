/** Fifty things that the moths ate, in the order of the levels. */
import * as THREE from 'three';
import type { WorldId } from '../../game/levels';
import { cloth, cut, sew, type G } from '../fabric';
import { circle, moulded, stitches, type P3 } from '../forms';
import { place } from '../../kit/game/three/paint';
import type { Dye } from '../animal';
import type { Make } from './kit';
import * as les from './les';
import * as louka from './louka';
import * as more from './more';
import * as noc from './noc';
import * as zima from './zima';

const MAKE: readonly Make[] = [
  louka.slunecnice, louka.beruska, louka.ul, louka.ovecka, louka.domecek, louka.jablon, louka.kacenka, louka.traktor, louka.mlyn, louka.slunicko,
  les.muchomurka, les.smrk, les.snek, les.veverka, les.sova, les.stan, les.houpacka, les.medved, les.most, les.jelen,
  zima.rukavice, zima.snehulak, zima.sanky, zima.budka, zima.stromecek, zima.kakao, zima.brusle, zima.tucnak, zima.chaloupka, zima.ledni,
  more.lodka, more.rybka, more.krab, more.majak, more.musle, more.chobotnice, more.ostrov, more.ponorka, more.konik, more.velryba,
  noc.hvezdicka, noc.netopyr, noc.raketa, noc.balon, noc.planeta, noc.ufo, noc.lucerna, noc.vlacek, noc.drak, noc.mesic,
];

/** What drives or swims from left to right turns a little towards us. */
const TURN: Readonly<Record<number, number>> = { 7: -0.3, 22: -0.25, 47: -0.42 };

export class Figure {
  readonly group = new THREE.Group();
  private readonly inner = new THREE.Group();
  private readonly moving: { o: THREE.Mesh; move: (o: THREE.Object3D, t: number) => void }[] = [];

  constructor(readonly id: number) {
    for (const p of MAKE[id]!()) {
      const m = new THREE.Mesh(p.ready ? p.parts[0]! : sew(p.parts), cloth(p.see ? { opacity: p.see } : {}));
      m.castShadow = !p.see;
      m.receiveShadow = !p.see;
      if (p.at) m.position.set(...p.at);
      m.userData.at = p.at ?? [0, 0, 0];
      m.userData.y = m.position.y;
      if (p.move) this.moving.push({ o: m, move: p.move });
      this.inner.add(m);
    }
    this.inner.rotation.y = TURN[id] ?? 0;
    this.group.add(this.inner);
    this.update(id * 1.7);
  }

  update(t: number): void {
    for (const m of this.moving) m.move(m.o, t);
  }

  dispose(): void {
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.group.removeFromParent();
  }
}
export const HAVE = MAKE.length;

const GROUND: Record<WorldId, readonly [Dye, string]> = {
  louka: [['#93bf63', 'felt', { fine: 0.6 }], '#f4ecc8'],
  les: [['#7f9a50', 'felt', { fine: 0.6 }], '#f0dba6'],
  zima: [['#ffffff', 'curls', { fine: 0.7 }], '#9ec7e0'],
  more: [['#ecd6a0', 'felt', { fine: 0.6 }], '#c98a4e'],
  noc: [['#6a5bb0', 'velvet', { fine: 0.6 }], '#f6d27c'],
};
/** The round patch on which a thing stands, lying flat, its top is at y = 0. */
export function ground(world: WorldId, seed = 1, r = 0.66): G {
  const [[color, stuff, more], thread] = GROUND[world];
  // cut by hand: the edge wanders in soft waves
  const line = circle(r, 60).map(([x, y]) => {
    const a = Math.atan2(y, x);
    const k = 1 + 0.016 * Math.sin(a * 3 + seed * 1.7) + 0.012 * Math.sin(a * 5 + seed * 4.1) + 0.007 * Math.sin(a * 9 + seed * 2.3);
    return [x * k, y * k] as const;
  });
  const inner = line.map(([x, y]): P3 => [x * 0.9, y * 0.9, 0.002]);
  return sew([cut(moulded(line, [[0, -0.07], [0, -0.035], [0.02, -0.008], [0.05, 0], [0.5, 0, true]]), color, stuff, more), cut(stitches(inner, { closed: true, long: 0.07, gap: 0.05, r: 0.012, lift: 0.8 }), thread, 'satin', { fine: 0.6 })].map((g) => place(g, { rx: -Math.PI / 2 })));
}
