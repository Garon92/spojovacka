/** Light. A room with a big window is what buttons mirror, the sun comes from the upper left. */
import * as THREE from 'three';

let env: THREE.Texture | null = null;

/** Grandma's room seen by a button: warm walls, a window with a cross, a lamp and a table below. */
export function mirror(renderer: THREE.WebGLRenderer): THREE.Texture {
  if (env) return env;
  const scene = new THREE.Scene();
  const glow = (color: string, k: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, look = true): void => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    if (look) mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  // walls run from warm floor to light ceiling
  const wall = new THREE.SphereGeometry(20, 24, 16);
  const colors: number[] = [];
  const p = wall.attributes.position!;
  const [low, mid, high] = [new THREE.Color('#8a6248'), new THREE.Color('#d9b894'), new THREE.Color('#fff1dc')];
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 20;
    const c = (t < 0 ? mid.clone().lerp(low, Math.min(1, -t * 1.6)) : mid.clone().lerp(high, t)).multiplyScalar(0.85);
    colors.push(c.r, c.g, c.b);
  }
  wall.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(wall, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // four panes, up on the left and in front
  for (const [dx, dy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.8), glow('#eaf4ff', 11));
    const frame = new THREE.Group();
    pane.position.set(dx * 2.35, dy * 2.65, 0);
    frame.add(pane);
    frame.position.set(-8, 9, 9);
    frame.lookAt(0, 0, 0);
    scene.add(frame);
  }
  add(new THREE.SphereGeometry(1.5, 12, 8), glow('#ffd9a0', 9), 11, 5, 6);
  add(new THREE.PlaneGeometry(16, 5), glow('#ffe9cf', 1.6), 4, 2, 15);
  const gen = new THREE.PMREMGenerator(renderer);
  env = gen.fromScene(scene, 0.015).texture;
  env.userData.shared = true;
  gen.dispose();
  scene.traverse((n) => {
    if (!(n instanceof THREE.Mesh)) return;
    n.geometry.dispose();
    (n.material as THREE.Material).dispose();
  });
  return env;
}

export interface LightOptions {
  /** half of the area that gets shadows */
  reach?: number;
  sun?: string;
  power?: number;
  sky?: string;
  ground?: string;
  fill?: number;
  shadow?: number;
  /** direction the light comes from */
  from?: readonly [number, number, number];
}

export function lights(o: LightOptions = {}): { sun: THREE.DirectionalLight; fill: THREE.HemisphereLight; all: THREE.Group } {
  const { reach = 6, from = [-4, 7, 9] } = o;
  const sun = new THREE.DirectionalLight(o.sun ?? '#fff0d6', o.power ?? 2.5);
  sun.position.set(...from);
  sun.castShadow = true;
  sun.shadow.mapSize.set(o.shadow ?? 2048, o.shadow ?? 2048);
  const c = sun.shadow.camera;
  c.left = c.bottom = -reach;
  c.right = c.top = reach;
  c.near = 1;
  c.far = 30;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  const fill = new THREE.HemisphereLight(o.sky ?? '#dcecff', o.ground ?? '#c99c78', o.fill ?? 0.55);
  const all = new THREE.Group();
  all.add(sun, sun.target, fill);
  return { sun, fill, all };
}
