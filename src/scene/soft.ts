/** Depth of field for what is far behind: a small picture, blurred by a round lens and laid under everything else. */
import * as THREE from 'three';

const TAPS = 30;
const disc = (n: number): THREE.Vector2[] => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + 0.5) / n); const a = i * 2.39996; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); });

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const lens = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, reach: { value: new THREE.Vector2() }, taps: { value: disc(TAPS) } },
    vertexShader: VERTEX,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D map; uniform vec2 reach; uniform vec2 taps[${TAPS}];
      void main() {
        vec4 sum = vec4(0.0);
        for (int i = 0; i < ${TAPS}; i++) sum += texture2D(map, vUv + taps[i] * reach);
        gl_FragColor = sum / ${TAPS}.0;
      }`,
    depthTest: false,
    depthWrite: false,
  });

/** One big triangle over the whole picture. */
function sheet(m: THREE.Material): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

export class Soft {
  /** goes into the scene that is in front */
  readonly quad: THREE.Mesh;
  /** width of the blur in shares of the height of the picture */
  blur = 0.016;
  /** 0 … 1 how much of the haze lies over it */
  readonly haze = { value: new THREE.Vector4(1, 1, 1, 0) };
  private readonly a = target(true);
  private readonly b = target(false);
  private readonly c = target(false);
  private readonly pass = lens();
  private readonly tool = sheet(this.pass);
  private readonly eye = new THREE.Camera();
  private readonly scene = new THREE.Scene();

  constructor() {
    this.scene.add(this.tool);
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.c.texture }, haze: this.haze },
      vertexShader: VERTEX,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D map; uniform vec4 haze;
        void main() {
          vec3 c = texture2D(map, vUv).rgb;
          gl_FragColor = vec4(mix(c, haze.rgb, haze.a), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = sheet(m);
    this.quad.renderOrder = -1000;
  }

  /** `fine` = lines of the picture that gets blurred */
  resize(aspect: number, fine = 460): void {
    const h = Math.round(aspect < 1 ? fine * 1.15 : fine);
    const w = Math.max(2, Math.round(h * aspect));
    if (this.a.width === w && this.a.height === h) return;
    this.a.setSize(w, h);
    this.b.setSize(w >> 1, h >> 1);
    this.c.setSize(w >> 1, h >> 1);
  }

  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    const [tone, was] = [renderer.toneMapping, renderer.getRenderTarget()];
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(this.a);
    renderer.render(scene, camera);
    const aspect = this.a.width / this.a.height;
    const go = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, r: number): void => {
      this.pass.uniforms.map!.value = from.texture;
      this.pass.uniforms.reach!.value.set(r / aspect, r);
      renderer.setRenderTarget(to);
      renderer.render(this.scene, this.eye);
    };
    go(this.a, this.b, this.blur);
    go(this.b, this.c, this.blur * 0.42);
    renderer.setRenderTarget(was);
    renderer.toneMapping = tone;
  }

  dispose(): void {
    for (const t of [this.a, this.b, this.c]) t.dispose();
    this.pass.dispose();
    this.tool.geometry.dispose();
    this.quad.geometry.dispose();
    (this.quad.material as THREE.Material).dispose();
  }
}

const target = (deep: boolean): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: deep, samples: 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
