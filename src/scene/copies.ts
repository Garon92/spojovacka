/** Many copies of one sewn thing in a single draw call; every one can light up on its own. */
import * as THREE from 'three';
import { cloth, type G } from './fabric';

export class Copies {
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

/** The material of buttons: every copy can light up on its own; what is loose flaps. */
export function shine(flap = false): THREE.MeshStandardMaterial {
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
