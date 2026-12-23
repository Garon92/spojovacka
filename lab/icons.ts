/** Icons printed from the models of the game: ?cell=128 [&only=jehla,mol] [&set=velke] */
import * as THREE from 'three';
import { BOSSES, type BossId } from '../src/game/bosses';
import { PATTERNS, Work } from '../src/game/embroidery';
import type { PetId } from '../src/game/pets';
import { ball, disc, place, rbox, ring, tube } from '../src/kit/game/three/paint';
import { BigMoth } from '../src/scene/bigmoth';
import { bow, button, COLOR, needle, pompom, rainbow } from '../src/scene/buttons';
import { cloth, cut, sew, type Cut, type G, type Stuff } from '../src/scene/fabric';
import { bare, circle, flat, moulded, patch, pill, rod, rounded, starry, stitches, thread, torn, worm, type P2, type P3 } from '../src/scene/forms';
import { Hoop } from '../src/scene/hoop';
import { moth, pin, slider, teeth, toy, yarn } from '../src/scene/obstacles';
import { Pet } from '../src/scene/pets';
import { lights, mirror } from '../src/scene/room';
import { Figure } from '../src/scene/things';
import { glasses, Machine, scissors, spool, star, tapeMeasure, tea, thimble, workbox } from '../src/scene/tools';
import { COLS as SHEET_COLS, SHEET, type IconId } from '../src/ui/sheet';
import { granny } from './granny';

const q = new URLSearchParams(location.search);
/** velke = few pictures one by one, big */
const BIG_ONES = ['babicka', 'jezdec'] as const;
type Id = IconId | (typeof BIG_ONES)[number];
const large = q.get('set') === 'velke';
const LIST: readonly Id[] = large ? BIG_ONES : SHEET;
const COLS = large ? BIG_ONES.length : SHEET_COLS;
const CELL = Number(q.get('cell') ?? 128);
const only = q.get('only')?.split(',');
const N = CELL * 3;

const mesh = (g: G | G[]): THREE.Mesh => {
  const m = new THREE.Mesh(Array.isArray(g) ? sew(g) : g, cloth());
  m.castShadow = m.receiveShadow = true;
  return m;
};
const turn = (o: THREE.Object3D, x: number, y: number, z = 0): THREE.Object3D => {
  o.rotation.set(x, y, z);
  return new THREE.Group().add(o);
};
const at = (o: THREE.Object3D, x: number, y: number, z = 0, s = 1): THREE.Object3D => {
  o.position.set(x, y, z);
  o.scale.multiplyScalar(s);
  return o;
};
const patchwork: readonly (readonly [string, Stuff, Cut?])[] = [
  ['#c6dd96', 'canvas', { print: 'gingham', ink: '#eef6d6', repeat: 0.2, fine: 0.5 }],
  ['#d9483f', 'canvas', { print: 'dots', ink: '#ffe9d6', repeat: 0.2, fine: 0.5 }],
  ['#4a78b8', 'denim', { ink: '#c7d8ea', fine: 0.5 }],
  ['#f2b632', 'felt', { fine: 0.5 }],
  ['#7d4fb8', 'velvet', { print: 'stars', ink: '#ffdf82', repeat: 0.4, fine: 0.5 }],
  ['#a9c9e0', 'knit', { fine: 0.5 }],
];

const MADE: Partial<Record<Id, () => THREE.Object3D>> = {
  babicka: () => turn(mesh(granny()), 0.02, -0.16),
  jezdec: () => turn(mesh(slider()), 0, 0, -Math.PI / 2),
  jehla: () => turn(mesh(needle()), 0.1, -0.2, 0.7),
  bambule: () => mesh(pompom()),
  motylek: () => turn(mesh(bow()), 0.2, -0.2, 0.12),
  duha: () => mesh(rainbow()),
  plysak: () => turn(mesh(toy('medved')), 0.05, -0.2),
  klubko: () => mesh(yarn(2)),
  spendlik: () => turn(mesh(pin()), 0.2, -0.3, -0.1),
  mol: () => turn(mesh(moth()), 0.1, -0.1, 0.12),
  zip: () => {
    const g = new THREE.Group();
    for (let i = 0; i < 2; i++) g.add(at(mesh(teeth(['#d9483f', 'canvas', { fine: 0.6 }])), i - 0.4, 0));
    g.add(at(mesh(slider()), -0.62, 0, 0.05, 1.25));
    return turn(g, 0.1, -0.1, 0.5);
  },
  dira: () => {
    const line = torn(circle(0.42, 40), 0.05, 5);
    const frays = Array.from({ length: 40 }, (_, i) => {
      const [x, y] = line[i]!;
      const k = 0.7 + ((i * 7) % 5) * 0.05;
      return thread([x * 1.04, y * 1.04, 0.15], [x * k + (((i * 13) % 7) - 3) * 0.012, y * k + (((i * 5) % 7) - 3) * 0.012, 0.157], 0.012, 1, 4);
    });
    return turn(mesh([
      cut(patch(rounded([[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]], 0.14, 6), 0.1, 0.04), '#f0e2c0', 'canvas', { print: 'gingham', ink: '#d9b872', repeat: 0.42, fine: 0.6 }),
      cut(place(flat(line), { z: 0.145 }), '#3a2230', 'felt', { fine: 0.6 }),
      cut(bare(frays), '#fff6e2', 'satin', { fine: 0.5 }),
      cut(stitches(rounded([[-0.54, -0.54], [0.54, -0.54], [0.54, 0.54], [-0.54, 0.54]], 0.1, 6).map(([x, y]): P3 => [x, y, 0.145]), { closed: true, long: 0.1, gap: 0.07, r: 0.014, lift: 0.8 }), '#c5362e', 'satin'),
    ]), 0.15, -0.25, 0.05);
  },
  hvezda: () => turn(mesh(star()), 0.1, -0.2, 0.06),
  civka: () => turn(mesh(spool('#e2453c')), 0.35, -0.3, 0.1),
  nuzky: () => turn(mesh(scissors()), 0.1, 0, -0.5),
  metr: () => turn(mesh(tapeMeasure()), 0.4, -0.3),
  kosik: () => turn(mesh(workbox()), 0.4, -0.45),
  krizek: () => {
    const w = new Work(PATTERNS[1]!);
    while (!w.done) for (let c = 0; c < 6; c++) w.sew(c);
    const h = new Hoop(w);
    h.update(0.01);
    return turn(h.group, 0, -0.15);
  },
  stroj: () => {
    const m = new Machine();
    m.update(0.1);
    return turn(m.group, 0.2, -0.35);
  },
  naprstek: () => turn(mesh(thimble()), 0.35, -0.2, 0.1),
  caj: () => turn(mesh(tea()), 0.4, -0.4),
  bryle: () => turn(mesh(glasses()), 0.3, -0.2),
  deka: () => {
    // folded in four, patches on the top
    const parts: G[] = [];
    for (let k = 0; k < 3; k++) {
      const [c, s, o] = patchwork[(k * 2 + 2) % 6]!;
      parts.push(cut(place(rbox(1.5, 0.2, 1.2, 0.095, 3), { y: k * 0.2 }), c, s, o));
    }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const [c, s, o] = patchwork[(i + j * 3) % 6]!; parts.push(cut(place(rbox(0.5, 0.07, 0.6, 0.033, 2), { x: (i - 1) * 0.5, y: 0.52, z: (j - 0.5) * 0.6 }), c, s, o)); }
    parts.push(cut(bare([-0.25, 0.25].map((x) => place(stitches([[x, -0.56, 0], [x, 0.56, 0]], { long: 0.08, gap: 0.05, r: 0.014, lift: 0.8 }), { rx: -Math.PI / 2, y: 0.56 }))), '#fff6e2', 'satin'));
    parts.push(cut(place(stitches([[-0.72, 0, 0], [0.72, 0, 0]], { long: 0.08, gap: 0.05, r: 0.014, lift: 0.8 }), { rx: -Math.PI / 2, y: 0.56 }), '#fff6e2', 'satin'));
    return turn(mesh(parts), 0.55, -0.5);
  },
  kalendar: () => {
    // a leaf with rings and a patch on it
    const p: G[] = [
      cut(patch(rounded([[-0.58, -0.6], [0.58, -0.6], [0.58, 0.56], [-0.58, 0.56]], 0.1, 6), 0.12, 0.03), '#fff6e2', 'felt', { fine: 0.5 }),
      cut(place(patch(rounded([[-0.58, 0.2], [0.58, 0.2], [0.58, 0.56], [-0.58, 0.56]], 0.1, 6), 0.06, 0.03), { z: 0.08 }), '#d9483f', 'canvas', { fine: 0.5 }),
      cut(place(moulded(starry(5, 0.34, 0.17, 0.05, 4), [[0, 0], [0, 0.03], [0.03, 0.08], [0.6, 0.1, true]]), { y: -0.2, z: 0.08 }), '#f2b632', 'felt', { fine: 0.5 }),
      cut(stitches(starry(5, 0.27, 0.13, 0.04, 4).map(([x, y]): P3 => [x, y - 0.2, 0.18]), { closed: true, long: 0.07, gap: 0.05, r: 0.011, lift: 0.7 }), '#fff6e2', 'satin'),
      ...[-0.3, 0, 0.3].map((x) => cut(place(ring(0.09, 0.028, 22, 8), { x, y: 0.56, z: 0.07, ry: Math.PI / 2 }), '#d8dde4', 'metal')),
    ];
    return turn(mesh(p), 0.12, -0.28, 0.05);
  },
  bunda: () => {
    // jacket with three patches
    const body: P2[] = [[-0.42, -0.62], [0.42, -0.62], [0.44, 0.2], [0.78, -0.32], [1.0, -0.18], [0.66, 0.46], [0.36, 0.62], [0.16, 0.66], [0, 0.56], [-0.16, 0.66], [-0.36, 0.62], [-0.66, 0.46], [-1.0, -0.18], [-0.78, -0.32], [-0.44, 0.2]];
    const denim: [string, Stuff, Cut] = ['#4a72a8', 'denim', { ink: '#c7d8ea', fine: 0.5 }];
    const dot = (x: number, y: number, r: number, c: string): G[] => [cut(place(patch(circle(r, 26), 0.05, 0.02), { x, y, z: 0.13 }), c, 'felt', { fine: 0.5 }), cut(stitches(circle(r - 0.03, 26).map(([a, b]): P3 => [a + x, b + y, 0.16]), { closed: true, long: 0.05, gap: 0.035, r: 0.01, lift: 0.7 }), '#fff6e2', 'satin')];
    return turn(mesh([
      cut(moulded(rounded(body, 0.07, 4), [[0, -0.08], [-0.03, 0], [0.02, 0.09], [0.08, 0.12], [0.5, 0.12, true]], 'both'), ...denim),
      cut(bare([-1, 1].map((s) => place(patch(rounded([[0, 0], [0.26, 0.05], [0.18, -0.24]], 0.04, 4), 0.07, 0.02), { x: s * 0.02, y: 0.55, z: 0.12, ry: s < 0 ? Math.PI : 0 }))), '#5d86bb', 'denim', { ink: '#dbe7f3', fine: 0.5 }),
      cut(stitches([[0, 0.5, 0.135], [0, -0.6, 0.135]], { long: 0.08, gap: 0.05, r: 0.013, lift: 0.7 }), '#f2b250', 'satin'),
      ...[0.3, 0.02, -0.26, -0.52].map((y) => cut(place(moulded(circle(0.045, 16), [[0.005, 0], [0, 0.02], [0.02, 0.03], [0.5, 0.03, true]]), { x: 0.06, y, z: 0.13 }), '#f0c766', 'brass')),
      ...dot(-0.24, 0.26, 0.14, '#d9483f'),
      ...dot(0.27, 0.22, 0.12, '#f2b632'),
      ...dot(-0.2, -0.24, 0.16, '#3f9457'),
    ]), 0.05, -0.12);
  },
  hodinky: () => turn(mesh([
    cut(place(tube(0.56, 0.56, 0.16, 48), { rx: Math.PI / 2 }), '#f0c766', 'brass'),
    cut(place(ring(0.56, 0.06, 48, 10), { z: 0.06 }), '#f0c766', 'brass'),
    cut(place(disc(0.52, 40), { z: 0.085 }), '#fffaf0', 'enamel'),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return cut(rod([Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.09], [Math.sin(a) * 0.47, Math.cos(a) * 0.47, 0.09], i % 3 ? 0.012 : 0.02, i % 3 ? 0.012 : 0.02, 6), '#4a3040', 'matt'); }),
    cut(rod([0, 0, 0.11], [-0.03, 0.4, 0.11], 0.026, 0.014, 8), '#d9483f', 'matt'),
    cut(place(ball(0.05, 2), { z: 0.11 }), '#d9483f', 'enamel'),
    cut(place(tube(0.07, 0.07, 0.14, 14), { y: 0.68 }), '#f0c766', 'brass'),
    cut(place(ring(0.13, 0.03, 24, 8), { y: 0.85 }), '#f0c766', 'brass'),
  ]), 0.12, -0.25, 0.1),
  polstarek: () => turn(mesh([cut(moulded(rounded([[-0.6, -0.42], [0.6, -0.42], [0.6, 0.42], [-0.6, 0.42]], 0.16, 6), [[0.03, -0.22], [0, 0], [0.05, 0.13], [0.16, 0.2], [0.5, 0.24, true]], 'both'), '#a9c9e0', 'canvas', { print: 'stripes', ink: '#ffffff', repeat: 0.22, fine: 0.5 })]), 0.15, -0.3, -0.08),
};
void pill;
void worm;
void COLOR;

function make(id: Id): THREE.Object3D {
  const own = MADE[id];
  if (own) return own();
  if (/^v\d/.test(id)) return turn(new Figure(Number(id.slice(1))).group, 0.24, -0.3);
  if (/^k\d/.test(id)) return turn(mesh(button(Number(id.slice(1)))), 0.12, -0.16);
  if (id.startsWith('p-')) {
    const p = new Pet(id.slice(2) as PetId);
    p.mood = 'sit';
    p.ahead = 0.1;
    p.update(0.01);
    return turn(p.group, 0.06, -0.35);
  }
  if (id.startsWith('b-') && id.slice(2) in BOSSES) {
    const b = new BigMoth(id.slice(2) as BossId);
    b.update(0.01);
    return turn(b.group, 0.02, -0.1);
  }
  throw new Error(`nothing for ${id}`);
}

// ---------------------------------------------------------------- printing

const gl = document.createElement('canvas');
const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
r.toneMapping = THREE.NeutralToneMapping;
r.toneMappingExposure = 1.04;
r.setPixelRatio(1);
r.setSize(N, N, false);
const scene = new THREE.Scene();
scene.environment = mirror(r);
scene.environmentIntensity = 0.62;
const l = lights({ reach: 3, power: 2.6, fill: 0.7 });
scene.add(l.all);
const FOV = 12;
const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);

const sheet = document.querySelector<HTMLCanvasElement>('#sheet')!;
sheet.width = COLS * CELL;
sheet.height = Math.ceil(LIST.length / COLS) * CELL;
const out = sheet.getContext('2d')!;
out.imageSmoothingQuality = 'high';
const paper = (): CanvasRenderingContext2D => {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  return c.getContext('2d', { willReadFrequently: true })!;
};
LIST.forEach((id, i) => {
  if (only && !only.includes(id)) return;
  const o = make(id);
  scene.add(o);
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o, true);
  const s = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const half = Math.max(s.x, s.y) / 2 / 0.9 + s.z * 0.05;
  const far = half / Math.tan((FOV / 2) * (Math.PI / 180));
  cam.position.set(c.x, c.y, c.z + far);
  cam.near = Math.max(0.1, far - 10);
  cam.far = far + 20;
  cam.updateProjectionMatrix();
  l.sun.position.set(c.x - 4, c.y + 7, c.z + 9);
  l.sun.target.position.copy(c);
  const reach = half * 1.6;
  Object.assign(l.sun.shadow.camera, { left: -reach, bottom: -reach, right: reach, top: reach });
  l.sun.shadow.camera.updateProjectionMatrix();
  r.setClearColor(0, 0);
  r.render(scene, cam);
  // cut close to the thing, a soft shadow under it
  const raw = paper();
  raw.drawImage(gl, 0, 0);
  const px = raw.getImageData(0, 0, N, N).data;
  const b: [number, number, number, number] = [N, N, 0, 0];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (px[(y * N + x) * 4 + 3]! > 24) (b[0] = Math.min(b[0], x)), (b[1] = Math.min(b[1], y)), (b[2] = Math.max(b[2], x)), (b[3] = Math.max(b[3], y));
  const [w, h] = [b[2] - b[0] + 1, b[3] - b[1] + 1];
  const k = (CELL * (large ? 0.94 : 0.9)) / Math.max(w, h);
  const [x, y] = [(i % COLS) * CELL + (CELL - w * k) / 2, Math.floor(i / COLS) * CELL + (CELL - h * k) / 2 - CELL * 0.012];
  out.save();
  out.shadowColor = 'rgb(40 20 20 / 0.42)';
  out.shadowBlur = CELL * 0.035;
  out.shadowOffsetY = CELL * 0.022;
  out.drawImage(raw.canvas, b[0], b[1], w, h, x, y, w * k, h * k);
  out.restore();
  o.removeFromParent();
});
document.title = 'ready';
