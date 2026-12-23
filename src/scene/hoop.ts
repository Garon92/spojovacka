/** A wooden hoop with aida cloth: the pattern is printed on it faintly and the crosses are sewn over it one by one. */
import * as THREE from 'three';
import { SIZE, type Work } from '../game/embroidery';
import { THREADS } from '../game/threads';
import { place, ring, rbox, tube } from '../kit/game/three/paint';
import { Copies, shine } from './copies';
import { cloth, cut, sew, type G } from './fabric';
import { circle, flat, thread, worm } from './forms';
import type { Companion } from './place';

const R = 1.6;
/** the picture fills this much of it */
const FULL = 1.42;

const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const TURN = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const C = new THREE.Color();

/** One cross: a stitch and another one over it. */
const cross = (): G =>
  sew([
    cut(thread([-0.43, -0.43, 0], [0.43, 0.43, 0], 0.17, 0.9, 5), '#e8e8e8', 'satin', { fine: 0.35 }),
    cut(thread([-0.43, 0.43, 0.11], [0.43, -0.43, 0.11], 0.17, 0.9, 5), '#ffffff', 'satin', { fine: 0.35 }),
  ]);

/** Cloth with holes in a grid: painted by hand, because the squares have to fit the pattern. */
function aida(color: string, square: number, ox: number, oy: number): THREE.CanvasTexture {
  const n = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, n, n);
  const step = (n * square) / (R * 2);
  const [x0, y0] = [((((ox / (R * 2) + 0.5) * n) % step) + step) % step - step, ((((0.5 - oy / (R * 2)) * n) % step) + step) % step - step];
  // four threads over four threads in every square
  for (let y = y0; y < n; y += step)
    for (let x = x0; x < n; x += step) {
      g.fillStyle = 'rgb(255 255 255 / 0.2)';
      g.fillRect(x + step * 0.16, y + step * 0.2, step * 0.7, step * 0.24);
      g.fillStyle = 'rgb(0 0 0 / 0.07)';
      g.fillRect(x + step * 0.16, y + step * 0.56, step * 0.7, step * 0.2);
      g.fillStyle = 'rgb(20 16 40 / 0.36)';
      g.beginPath();
      g.arc(x, y, step * 0.115, 0, 7);
      g.fill();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Hoop implements Companion {
  readonly group = new THREE.Group();
  readonly size = { w: 3.6, h: 3.95, x: 0, y: 0.14 };
  private readonly crosses: Copies;
  private readonly marks: THREE.InstancedMesh;
  private readonly material = shine();
  private readonly texture: THREE.CanvasTexture;
  /** seconds since a cross was sewn */
  private readonly age = new Map<number, number>();
  private readonly face = new THREE.Group();
  private t = 0;
  private hop = 0;
  /** one square and the corner of the pattern */
  private readonly square: number;
  private readonly corner: readonly [number, number];
  /** 0 … 1 the light that runs over the finished picture */
  private shining = -1;

  constructor(readonly work: Work) {
    // small pictures get bigger crosses
    const [xs, ys] = [work.cells.map((c) => c.x), work.cells.map((c) => c.y)];
    const [mx, my] = [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...ys) + Math.max(...ys) + 1) / 2];
    this.square = FULL / Math.max(...work.cells.map((c) => Math.hypot(Math.abs(c.x + 0.5 - mx) + 0.5, Math.abs(c.y + 0.5 - my) + 0.5)));
    this.corner = [-mx * this.square, my * this.square];
    const Q = this.square;
    const wood = (g: G, color = '#d9a566'): G => cut(g, color, 'varnish', { fine: 0.7 });
    const frame = new THREE.Mesh(
      sew([
        wood(place(ring(R + 0.03, 0.085, 72, 10), { sz: 1.5 }), '#c98a4e'),
        wood(place(ring(R + 0.15, 0.06, 72, 10), { sz: 2.1 })),
        // the screw that holds it tight
        cut(place(rbox(0.16, 0.22, 0.24, 0.03, 1), { x: -0.13, y: R + 0.27 }), '#f0c766', 'brass'),
        cut(place(rbox(0.16, 0.22, 0.24, 0.03, 1), { x: 0.13, y: R + 0.27 }), '#f0c766', 'brass'),
        cut(place(tube(0.045, 0.045, 0.72, 12), { rz: Math.PI / 2, y: R + 0.29 }), '#d8dde4', 'metal'),
        cut(place(tube(0.1, 0.1, 0.13, 10), { rz: Math.PI / 2, x: 0.38, y: R + 0.29 }), '#f0c766', 'brass'),
        // a loop to hang it on
        cut(worm([[-0.02, R + 0.36, 0], [-0.16, R + 0.52, 0], [0, R + 0.66, 0], [0.16, R + 0.52, 0], [0.02, R + 0.36, 0]], [0.022], 24, 6), '#e2574c', 'satin'),
      ]),
      cloth(),
    );
    frame.castShadow = frame.receiveShadow = true;
    this.texture = aida(work.pattern.cloth, Q, ...this.corner);
    const linen = flat(circle(R, 72));
    const p = linen.attributes.position!;
    linen.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / R / 2 + 0.5, p.getY(i) / R / 2 + 0.5]).flat(), 2));
    const sheet = new THREE.Mesh(linen, new THREE.MeshStandardMaterial({ map: this.texture, roughness: 0.95 }));
    sheet.receiveShadow = true;
    // the edge of the cloth that sticks out behind the hoop
    const hem = new THREE.Mesh(sew([cut(place(flat(circle(R + 0.3, 60).map(([x, y], i) => [x * (1 + 0.025 * Math.sin(i * 1.9)), y * (1 + 0.03 * Math.sin(i * 2.7))])), { z: -0.09 }), work.pattern.cloth, 'canvas', { fine: 0.6 })]), cloth());
    hem.receiveShadow = hem.castShadow = true;

    // the print: a small square of the thread that belongs there
    const dot = new THREE.PlaneGeometry(Q * 0.72, Q * 0.72);
    this.marks = new THREE.InstancedMesh(dot, new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.42 }), work.total);
    this.marks.receiveShadow = true;
    work.cells.forEach((c, i) => {
      const [x, y] = this.at(i);
      this.marks.setMatrixAt(i, M.makeTranslation(x, y, 0.004));
      this.marks.setColorAt(i, C.set(THREADS[c.thread]!));
    });
    this.marks.computeBoundingSphere();
    this.crosses = new Copies(cross(), this.material, work.total, false);
    this.face.add(frame, hem, sheet, this.marks, this.crosses.mesh);
    this.group.add(this.face);
  }

  private at(i: number): readonly [number, number] {
    const c = this.work.cells[i]!;
    return [this.corner[0] + (c.x + 0.5) * this.square, this.corner[1] - (c.y + 0.5) * this.square];
  }

  /** The next cross of this colour, in the world. */
  spot(i: number): readonly [number, number] {
    const [x, y] = this.at(i);
    const { position: p, scale: s } = this.group;
    return [p.x + x * s.x, p.y + y * s.x];
  }
  /** These were sewn right now. */
  sewn(list: readonly number[]): void {
    list.forEach((i, k) => this.age.set(i, -k * 0.05));
    this.hop = Math.min(1, this.hop + 0.3);
  }
  /** The picture is finished: light runs over it. */
  shine(): void {
    this.shining = 0;
    this.hop = 1;
  }

  update(dt: number): void {
    this.t += dt;
    this.hop = Math.max(0, this.hop - dt * 3);
    if (this.shining >= 0) this.shining += dt * 0.8;
    if (this.shining > 1.4) this.shining = -1;
    const { t } = this;
    this.face.rotation.z = Math.sin(t * 0.8) * 0.02;
    this.face.rotation.x = Math.sin(t * 0.57) * 0.015 - this.hop * 0.05;
    const s = 1 + Math.sin(this.hop * Math.PI) * 0.02;
    this.face.scale.setScalar(s);
    const { work } = this;
    work.cells.forEach((c, i) => {
      if (!work.has(i)) return;
      const age = this.age.get(i) ?? 9;
      if (age < 9) this.age.set(i, age + dt);
      if (age < 0) return;
      const pop = age < 0.35 ? 1 + 1.7 * (1 - age / 0.35) ** 2 : 1;
      const [x, y] = this.at(i);
      const k = this.shining >= 0 ? (c.x + c.y) / (SIZE * 2) - this.shining : 9;
      const glow = Math.max(age < 0.5 ? 0.7 * (1 - age / 0.5) : 0, k < 9 ? 0.9 * Math.exp(-((k * 9) ** 2)) : 0);
      this.crosses.add(M.compose(P.set(x, y, 0.012 + (pop - 1) * 0.08), TURN.setFromEuler(E.set(0, 0, 0)), S.setScalar(this.square * pop)), glow, C.set(THREADS[c.thread]!));
    });
    this.crosses.done();
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      const m = o.material as THREE.Material;
      if (!m.userData.shared) m.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    this.texture.dispose();
    this.group.removeFromParent();
  }
}
