/** Draws all buttons at once: every kind of thing is one set of copies. */
import * as THREE from 'three';
import type { Power } from '../game/board';
import { bow, button, COLOR, halo, needle, pompom, rainbow } from './buttons';
import { cloth, type G } from './fabric';

/** How one button looks right now. */
export interface Look {
  color: number;
  power: Power;
  x: number;
  y: number;
  z: number;
  /** size and how much it is squashed: 1 taller, −1 flatter */
  size: number;
  squash: number;
  /** radians in the plane of the cloth */
  turn: number;
  /** leaning to the sides */
  tiltX: number;
  tiltY: number;
  /** 0 … 1 lights up */
  glow: number;
  /** chosen: a frame around it */
  picked: number;
}
export const look = (color: number, power: Power, x: number, y: number): Look => ({ color, power, x, y, z: 0, size: 1, squash: 0, turn: 0, tiltX: 0, tiltY: 0, glow: 0, picked: 0 });

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const R = new THREE.Matrix4();
const C = new THREE.Color();
const QUARTER = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);

class Copies {
  readonly mesh: THREE.InstancedMesh;
  private readonly glow: THREE.InstancedBufferAttribute;
  n = 0;
  constructor(g: G, material: THREE.Material, max: number, shadow = true) {
    this.glow = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    g.setAttribute('aGlow', this.glow);
    this.mesh = new THREE.InstancedMesh(g, material, max);
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  add(m: THREE.Matrix4, glow: number, tint?: THREE.Color): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    this.mesh.setMatrixAt(this.n, m);
    this.glow.setX(this.n, glow);
    if (tint) this.mesh.setColorAt(this.n, tint);
    this.n++;
  }
  done(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.glow.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
    this.n = 0;
  }
}

const TINT = COLOR.map((c) => new THREE.Color(c));
const FLUFF = COLOR.map((c) => new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.12));

/** The material of buttons: every copy can light up on its own; what is loose flaps. */
function shine(flap = false): THREE.MeshStandardMaterial {
  return cloth(
    {
      defs: 'attribute float aGlow; varying float vGlow;',
      sway: `vGlow = aGlow;${flap ? 'float beat = sin(uTime * (3.0 + 9.0 * aGlow) + instanceMatrix[3][0] * 2.7 + instanceMatrix[3][1] * 1.9); transformed.z += loose * loose * (0.05 + 0.13 * (0.5 + 0.5 * beat)); transformed.x *= 1.0 - loose * 0.1 * (0.5 + 0.5 * beat);' : ''}`,
      coatDefs: 'varying float vGlow;',
      coat: 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.16, vGlow);',
    },
    true,
  );
}

export class Pieces {
  readonly group = new THREE.Group();
  private readonly buttons: Copies[];
  private readonly halos: Copies[];
  private readonly needles: Copies;
  private readonly pompoms: Copies;
  private readonly rainbows: Copies;
  private readonly bows: Copies;
  private readonly materials: THREE.Material[] = [];

  constructor(max = 110) {
    const m = shine();
    const flap = shine(true);
    const light = new THREE.MeshBasicMaterial({ color: '#fffbe6', transparent: true, opacity: 0.95, depthWrite: false });
    this.materials.push(m, flap, light);
    this.buttons = COLOR.map((_, i) => new Copies(button(i), m, max));
    this.halos = COLOR.map((_, i) => new Copies(halo(i), light, 6, false));
    this.needles = new Copies(needle(), m, max);
    this.pompoms = new Copies(pompom(), m, max);
    this.rainbows = new Copies(rainbow(), m, max);
    this.bows = new Copies(bow(), flap, max);
    for (const c of this.all) this.group.add(c.mesh);
  }
  private get all(): Copies[] {
    return [...this.buttons, ...this.halos, this.needles, this.pompoms, this.rainbows, this.bows];
  }

  draw(list: Iterable<Look>, time: number): void {
    for (const l of list) {
      if (l.size <= 0.001) continue;
      const wide = l.size * (1 - l.squash * 0.35);
      M.compose(P.set(l.x, l.y, l.z), Q.setFromEuler(E.set(l.tiltX, l.tiltY, l.turn)), S.set(wide, l.size * (1 + l.squash * 0.35), l.size));
      const { power, color, glow } = l;
      if (l.picked > 0 && color >= 0 && power !== 'rainbow') {
        const k = 1 + 0.05 * Math.sin(time * 7);
        this.halos[color]!.add(R.makeScale(k, k, 1).premultiply(M), 0);
      }
      switch (power) {
        case 'none':
          this.buttons[color]?.add(M, glow);
          break;
        case 'needleH':
        case 'needleV': {
          this.buttons[color]!.add(M, glow);
          // the needle rocks a little, as if it could not wait
          const rock = Math.sin(time * 2.2 + l.x * 1.7 + l.y) * 0.05;
          R.makeRotationZ(rock).scale(S.set(0.86, 0.95, 0.95)).setPosition(0, 0, 0.21);
          if (power === 'needleV') R.premultiply(QUARTER);
          this.needles.add(R.premultiply(M), glow);
          break;
        }
        case 'pompom':
          this.pompoms.add(M, glow, FLUFF[color]!);
          this.buttons[color]!.add(R.makeScale(0.58, 0.58, 0.7).setPosition(0, 0, 0.52).premultiply(M), glow);
          break;
        case 'bow':
          this.bows.add(M, glow, TINT[color]!);
          this.buttons[color]!.add(R.makeScale(0.6, 0.6, 0.8).setPosition(0, 0, 0.17).premultiply(M), glow);
          break;
        case 'rainbow':
          R.makeRotationFromEuler(E.set(time * 0.5, time * 0.8, 0)).setPosition(0, 0, 0.3);
          this.rainbows.add(R.premultiply(M), glow, C.set('#ffffff'));
      }
    }
    for (const c of this.all) c.done();
  }

  dispose(): void {
    for (const c of this.all) {
      c.mesh.geometry.dispose();
      c.mesh.dispose();
    }
    for (const m of this.materials) m.dispose();
    this.group.removeFromParent();
  }
}
