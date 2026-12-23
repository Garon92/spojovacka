/**
 * The spinning wheel: somebody runs in it, the belt turns the spool and the thread on it says how soon they will help.
 * The axle goes along z, the middle of the wheel is in 0, 0, 0 and its inside is 1 in radius.
 */
import * as THREE from 'three';
import type { PetId } from '../game/pets';
import { place, rbox, ring, tube } from '../kit/game/three/paint';
import { cloth, cut, sew, type G } from './fabric';
import { moulded, circle, rod, worm } from './forms';
import { Pet } from './pets';

const WOOD = '#c98a4e';
const DARK = '#a5672f';
/** where the spool stands */
const SPOOL = [1.62, -0.72, 0.05] as const;

/** Colour of the thread that each of them spins. */
export const THREAD: Record<PetId, string> = { myska: '#e2574c', krecek: '#f2a63c', jezek: '#8fb04a', zajic: '#e88aa4', kocka: '#3f9fa8', liska: '#ef6a2a', pes: '#4c86d8', dino: '#48a85c' };

function wheelBody(): G {
  const parts: G[] = [];
  for (const z of [-0.42, 0.42]) parts.push(cut(place(ring(1.09, 0.075, 54, 9), { z }), WOOD, 'varnish'));
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    parts.push(cut(place(rbox(0.215, 0.05, 0.86, 0.02, 1), { x: Math.cos(a) * 1.045, y: Math.sin(a) * 1.045, rz: a + Math.PI / 2 }), i % 2 ? '#dda768' : '#e4b47a', 'varnish', { turn: Math.PI / 2 }));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(cut(rod([Math.cos(a) * 0.12, Math.sin(a) * 0.12, -0.46], [Math.cos(a) * 1.07, Math.sin(a) * 1.07, -0.44], 0.045, 0.035, 8), i % 3 ? DARK : '#e2574c', 'varnish'));
  }
  parts.push(cut(place(moulded(circle(0.2, 24), [[0.01, 0], [0, 0.03], [0.02, 0.1], [0.08, 0.13], [0.5, 0.14, true]], 'both'), { z: -0.52 }), '#f0c766', 'brass'));
  return sew(parts);
}

function stand(): G {
  const leg = (x: number): G => cut(rod([0, 0.05, -0.68], [x, -1.42, -0.62], 0.06, 0.075, 9), DARK, 'varnish');
  return sew([
    leg(0.62),
    leg(-0.62),
    cut(place(rbox(1.75, 0.13, 0.36, 0.05), { x: 0.06, y: -1.4, z: -0.5 }), WOOD, 'varnish'),
    cut(place(rbox(3.0, 0.13, 0.42, 0.05), { x: 0.72, y: -1.44, z: 0 }), WOOD, 'varnish'),
    // the fork that holds the spool
    ...[-0.4, 0.44].map((z) => cut(rod([SPOOL[0], -1.42, z * 0.8], [SPOOL[0], SPOOL[1], z], 0.05, 0.045, 8), DARK, 'varnish')),
    cut(rod([0, 0, -0.75], [0, 0, -0.4], 0.055, 0.055, 9), '#d8dde4', 'metal'),
    cut(rod([SPOOL[0], SPOOL[1], -0.48], [SPOOL[0], SPOOL[1], 0.52], 0.035, 0.035, 9), '#d8dde4', 'metal'),
  ]);
}

function reel(): G {
  const end = (z: number): G => cut(place(moulded(circle(0.36, 30), [[0.02, 0], [0, 0.02], [0, 0.07], [0.03, 0.1], [0.75, 0.1, true]], 'both'), { z }), '#e4b47a', 'varnish');
  return sew([end(-0.34), end(0.24), cut(place(tube(0.1, 0.1, 0.5, 18), { rx: Math.PI / 2 }), WOOD, 'varnish'), cut(place(moulded(circle(0.13, 5), [[0.01, 0], [0, 0.02], [0.03, 0.03]]), { z: 0.34 }), '#e2574c', 'matt')]);
}

/** Thread wound on the spool, 1 in radius. */
function winding(color: string): G {
  const rows = 9;
  return sew(Array.from({ length: rows }, (_, i) => cut(place(ring(0.93, 0.14, 30, 6), { z: (i - (rows - 1) / 2) * 0.052, sz: 0.23 }), color, 'satin', { fine: 1.2, shade: () => 0.9 + 0.1 * (i % 2) })));
}

export class Wheel {
  readonly group = new THREE.Group();
  /** with the plank it stands on */
  readonly size = { w: 3.25, h: 2.85, x: 0.42, y: -0.22 };
  pet: Pet;
  private readonly wheel = new THREE.Group();
  private readonly spool = new THREE.Group();
  private readonly thread: THREE.Mesh;
  private readonly belt: THREE.Mesh;
  private readonly tinted = cloth({ defs: 'varying float vHot;', sway: 'vHot = 1.0;', coatDefs: 'uniform float uHot; varying float vHot;', coat: 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.6 + 0.1, uHot * vHot);', uniforms: { uHot: { value: 0 } } }, true);
  private readonly hot: { value: number };
  /** 0 … 1 */
  private shown = 0;
  charge = 0;
  /** seconds of a fast run that is still to come */
  private rush = 0;
  private turned = 0;
  private t = 0;
  private helping = 0;

  constructor(id: PetId) {
    const mesh = (g: G, m: THREE.Material = cloth()): THREE.Mesh => {
      const x = new THREE.Mesh(g, m);
      x.castShadow = x.receiveShadow = true;
      return x;
    };
    this.hot = { value: 0 };
    this.tinted.onBeforeCompile = ((was) => (s: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => {
      was.call(this.tinted, s, r);
      s.uniforms.uHot = this.hot;
    })(this.tinted.onBeforeCompile);
    this.wheel.add(mesh(wheelBody()));
    this.thread = mesh(winding(THREAD[id]), this.tinted);
    this.spool.position.set(...SPOOL);
    this.spool.add(mesh(reel()), this.thread);
    this.belt = mesh(this.string(id));
    this.group.add(mesh(stand()), this.wheel, this.spool, this.belt);
    this.pet = new Pet(id);
    this.seat();
  }

  private string(id: PetId): G {
    // two runs of the belt, touching the wheel and the spool from outside
    const z = 0.52;
    const [sx, sy] = [SPOOL[0], SPOOL[1]];
    const a = Math.atan2(sy, sx);
    const d = Math.hypot(sx, sy);
    const open = Math.acos((1.13 - 0.16) / d);
    const at = (r: number, k: number, cx: number, cy: number): [number, number, number] => [cx + Math.cos(k) * r, cy + Math.sin(k) * r, z];
    return sew([worm([at(1.13, a + open, 0, 0), at(0.16, a + open, sx, sy)], [0.02], 10, 6), worm([at(1.13, a - open, 0, 0), at(0.16, a - open, sx, sy)], [0.02], 10, 6)].map((g) => cut(g, THREAD[id], 'satin')));
  }

  private seat(): void {
    const { pet } = this;
    const hips = petHeight(pet);
    pet.group.position.set(-0.02, -1.0 + hips, 0.02);
    pet.group.scale.setScalar(1.04);
    pet.ahead = 0.42;
    pet.mood = 'run';
    this.group.add(pet.group);
  }

  /** Somebody else runs from now on. */
  change(id: PetId): void {
    if (id === this.pet.id) return;
    this.pet.dispose();
    this.pet = new Pet(id);
    this.seat();
    this.thread.geometry.dispose();
    this.thread.geometry = winding(THREAD[id]);
    this.belt.geometry.dispose();
    this.belt.geometry = this.string(id);
  }

  /** n buttons were sewn on: run! */
  wind(n: number): void {
    this.rush = Math.min(2.2, this.rush + n * 0.13);
  }
  /** The pet jumps out and helps. */
  help(): void {
    this.helping = 1.5;
    this.pet.jump(2);
  }
  cheer(n = 3): void {
    this.pet.jump(n);
  }

  get ready(): boolean {
    return this.charge >= 1;
  }

  update(dt: number): void {
    this.t += dt;
    this.rush = Math.max(0, this.rush - dt);
    this.helping = Math.max(0, this.helping - dt);
    this.shown += (this.charge - this.shown) * Math.min(1, dt * 5);
    const want = this.helping > 0 ? 0 : this.ready ? 2.6 : this.rush > 0 ? 3 : 1.05;
    const { pet } = this;
    pet.speed += (want - pet.speed) * Math.min(1, dt * 5);
    pet.ahead = this.ready || this.helping > 0 ? 0.12 : 0.42;
    pet.update(dt);
    // one stride is about 0.8 of the way around the bottom
    this.turned += pet.speed * dt * 0.8;
    this.wheel.rotation.z = -this.turned;
    this.spool.rotation.z = -this.turned * 3.4;
    const r = 0.12 + this.shown * 0.2;
    this.thread.scale.set(r, r, 1);
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 6);
    this.hot.value += ((this.ready ? 0.35 + 0.65 * pulse : 0) - this.hot.value) * Math.min(1, dt * 10);
  }

  dispose(): void {
    this.pet.dispose();
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.tinted.dispose();
    this.group.removeFromParent();
  }
}

/** From the paws to the middle of the pet. */
function petHeight(p: Pet): number {
  const box = new THREE.Box3().setFromObject(p.group);
  return -box.min.y + 0.02;
}
