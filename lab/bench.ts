/** The table for all lab pages: a stage, light and `shot()` that gives a picture without waiting for the screen. */
import * as THREE from 'three';
import { Stage } from '../src/kit/game/three/stage';
import { lights, mirror, type LightOptions } from '../src/scene/room';

export interface Bench {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  stage: Stage;
  /** called with the step and the time, before the picture is drawn */
  each: (f: (dt: number, t: number) => void) => void;
}

export function bench(o: { background?: string; fov?: number; look?: (camera: THREE.PerspectiveCamera, w: number, h: number) => void; light?: LightOptions; env?: number } = {}): Bench {
  document.body.innerHTML = '<style>html,body,#app{margin:0;height:100%;background:#cdbfae}canvas{display:block;width:100%;height:100%}</style><div id="app"><canvas></canvas></div>';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(o.background ?? '#d8cbb8');
  const camera = new THREE.PerspectiveCamera(o.fov ?? 28, 1, 0.1, 200);
  const jobs: ((dt: number, t: number) => void)[] = [];
  const frame = (dt: number, t: number): void => {
    for (const j of jobs) j(dt, t);
    stage.render(scene, camera);
  };
  const stage: Stage = new Stage({
    canvas: document.querySelector('canvas')!,
    resize: (w, h) => {
      camera.aspect = w / h;
      o.look?.(camera, w, h);
      camera.updateProjectionMatrix();
    },
    frame,
  });
  scene.environment = mirror(stage.renderer);
  scene.environmentIntensity = o.env ?? 0.6;
  scene.add(lights(o.light).all);
  // a picture after `seconds` of life, step by step
  Object.assign(window, {
    shot: (seconds = 0.5) => {
      stage.stop();
      let t = stage.time;
      for (let k = 0; k < seconds * 30; k++) for (const j of jobs) j(1 / 30, (t += 1 / 30));
      stage.render(scene, camera);
      return stage.renderer.domElement.toDataURL('image/png');
    },
    bench: { scene, camera, stage },
  });
  queueMicrotask(() => {
    if (!new URLSearchParams(location.search).has('stoj')) stage.start();
  });
  return { scene, camera, stage, each: (f) => jobs.push(f) };
}
