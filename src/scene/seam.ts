/** The sewing machine at work: a strip of cloth runs under the needle, over the edge of the shelf and out of the picture. */
import * as THREE from 'three';
import { place, rbox } from '../kit/game/three/paint';
import { COLOR } from './buttons';
import { Copies, shine } from './copies';
import { cloth, cut, sew, type G } from './fabric';
import { bare, circle, moulded, stitches, worm } from './forms';
import type { Companion } from './place';
import { shelf } from './shelf';
import { Machine } from './tools';

const NEEDLE = -0.98;
const Y = 0.4;
const WIDE = 0.66;
/** the strip comes from behind the needle, goes to the viewer and falls down in front of the shelf */
const BACK = 0.24;
const EDGE = 0.86;
const BEND = 0.17;
const FLAT = BACK + EDGE;
const ARC = (BEND * Math.PI) / 2;
/** it is put together from short pieces, every fabric has a few of them */
const BIT = 0.1;
const MANY = 11;
const FABRICS = ['#f3e6c8', '#dd8a80', '#cfe0a4', '#a8c8dc', '#f0c169'] as const;
const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const C = new THREE.Color();

/** `s` along the strip → height, depth and how much it leans down */
function along(s: number): readonly [y: number, z: number, lean: number] {
  if (s < FLAT) return [Y, s - BACK, 0];
  const a = (s - FLAT) / BEND;
  if (a < Math.PI / 2) return [Y - BEND + Math.cos(a) * BEND, EDGE + Math.sin(a) * BEND, a];
  return [Y - BEND - (s - FLAT - ARC), EDGE + BEND, Math.PI / 2];
}

/** A plain button that lies on the strip. */
const small = (): G =>
  sew([
    cut(place(moulded(circle(0.13, 20), [[0.012, 0], [0, 0.02], [0.012, 0.05], [0.035, 0.06], [0.05, 0.045], [0.5, 0.045, true]], 'both'), { rx: -Math.PI / 2 }), '#ffffff', 'enamel'),
    cut(place(bare([rbox(0.075, 0.02, 0.022, 0.008, 1), place(rbox(0.075, 0.02, 0.022, 0.008, 1), { ry: Math.PI / 2 })]), { y: 0.055 }), '#fff6e6', 'satin'),
  ]);
const bit = (): G => {
  const line = (x: number): G => cut(place(stitches([[-BIT / 2, 0, 0], [BIT / 2, 0, 0]], { long: 0.062, gap: 0.038, r: 0.0125, lift: 0.8 }), { rx: -Math.PI / 2, ry: Math.PI / 2, y: 0.017, x }), '#ffffff', 'satin', { shade: () => 1.6 });
  return sew([cut(place(rbox(WIDE, 0.034, BIT * 1.16, 0.008, 1), {}), '#ffffff', 'canvas', { fine: 0.5 }), line(WIDE / 2 - 0.05), line(0.05 - WIDE / 2)]);
};

export class Seam implements Companion {
  readonly group = new THREE.Group();
  readonly size = { w: 4.05, h: 3.0, x: -0.06, y: 1.08 };
  readonly machine = new Machine();
  /** 1 … 4 */
  gear = 1;
  private readonly strip: Copies;
  private readonly buttons: Copies;
  private readonly material = shine();
  /** where on the strip they are */
  private readonly sewn: { s: number; x: number; color: number; age: number }[] = [];
  /** the strip has moved so far */
  private moved = 0;
  /** … and still has to */
  private togo = 0;
  private wait: number[] = [];
  private long = 6;
  private speed = 0;
  private odd = 0;

  constructor() {
    const board = shelf();
    board.scale.x = 0.88;
    board.position.set(-0.4, 1.52, -0.02);
    this.group.add(this.machine.group, board);
    // the pile of cloth that waits on the other side of the needle
    const pile = new THREE.Mesh(
      sew([0, 1, 2, 3].map((i) => cut(worm([[-0.46, Y + 0.03 + i * 0.075, -0.24 + i * 0.02], [-0.1, Y + 0.1 + i * 0.075, 0.26], [0.36, Y + 0.05 + i * 0.075, -0.2], [0.5, Y + 0.06 + i * 0.075, 0.22]], [0.09], 24, 8), FABRICS[i]!, 'canvas', { fine: 0.6 }))),
      cloth(),
    );
    pile.castShadow = pile.receiveShadow = true;
    this.strip = new Copies(bit(), this.material, 140);
    this.buttons = new Copies(small(), this.material, 130);
    this.group.add(pile, this.strip.mesh, this.buttons.mesh);
  }

  /** Lower edge of the picture in the world: the strip has to get behind it. */
  reach(y: number): void {
    const down = (this.group.position.y - y) / this.group.scale.x;
    this.long = Math.min(140 * BIT, FLAT + ARC + Math.max(0.5, down + Y + 0.4));
  }
  /** The needle, in the world. */
  get needle(): readonly [number, number] {
    const { position: p, scale: s } = this.group;
    return [p.x + NEEDLE * s.x, p.y + 0.72 * s.x];
  }

  /** A button arrived under the needle. */
  take(color: number): void {
    this.wait.push(color);
    this.togo += 0.15;
  }

  update(dt: number): void {
    // it hurries when a lot is waiting
    const want = this.togo > 0.01 ? 1.1 + this.gear * 0.7 + this.togo * 2.4 : 0;
    this.speed += (want - this.speed) * Math.min(1, dt * 9);
    const step = Math.min(this.togo, this.speed * dt);
    this.togo -= step;
    this.moved += step;
    this.machine.speed = this.speed > 0.05 ? 3 + this.speed * 5 : 0;
    this.machine.update(dt);
    const start = BACK;
    for (const b of this.sewn) {
      b.s += step;
      b.age += dt;
    }
    while (this.sewn.length && this.sewn[0]!.s > this.long) this.sewn.shift();
    // they come out one after another, in two lines
    const last = this.sewn.at(-1);
    if (this.wait.length && (!last || last.s > start + 0.13)) this.sewn.push({ s: start, x: this.odd++ % 2 ? 0.14 : -0.14, color: this.wait.shift()!, age: 0 });
    if (this.wait.length > 60) this.wait.splice(0, 20);

    const n = Math.ceil(this.long / BIT);
    const first = Math.floor(this.moved / BIT);
    const part = this.moved / BIT - first;
    for (let i = 0; i < n; i++) {
      // every piece keeps its colour while it moves on
      const id = i - first;
      const s = (i + part) * BIT;
      const [y, z, lean] = along(s);
      const k = ((Math.floor(id / MANY) % FABRICS.length) + FABRICS.length) % FABRICS.length;
      this.strip.add(M.compose(P.set(NEEDLE, y, z), Q.setFromEuler(E.set(lean, 0, 0)), S.set(1, 1, 1)), 0, C.set(FABRICS[k]!).multiplyScalar(((id % MANY) + MANY) % MANY === 0 ? 0.62 : 1));
    }
    this.strip.done();
    for (const b of this.sewn) {
      const pop = b.age < 0.25 ? 1 + 0.8 * (1 - b.age / 0.25) ** 2 : 1;
      const [y, z, lean] = along(b.s);
      this.buttons.add(M.compose(P.set(NEEDLE + b.x, y + Math.cos(lean) * 0.02, z + Math.sin(lean) * 0.02), Q.setFromEuler(E.set(lean, 0, 0)), S.setScalar(pop * 0.98)), b.age < 0.4 ? 0.6 * (1 - b.age / 0.4) : 0, C.set(b.color < 0 ? '#fff0c8' : COLOR[b.color]!));
    }
    this.buttons.done();
  }

  dispose(): void {
    this.machine.dispose();
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.buttons.mesh.dispose();
    this.strip.mesh.dispose();
    this.material.dispose();
    this.group.removeFromParent();
  }
}
