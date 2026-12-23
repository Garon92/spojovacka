/** Where the triangles are: the biggest meshes under a node, thousands (copies included). */
import * as THREE from 'three';

export function count(root: THREE.Object3D, top = 14): string[] {
  const list: [string, number][] = [];
  let sum = 0;
  root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = o.geometry as THREE.BufferGeometry;
    const one = (g.index ? g.index.count : g.attributes.position!.count) / 3;
    const n = o instanceof THREE.InstancedMesh ? o.count : 1;
    sum += one * n;
    list.push([`${o.name || o.parent?.name || o.type} ${Math.round(one)}×${n}`, one * n]);
  });
  list.sort((a, b) => b[1] - a[1]);
  return [`${Math.round(sum / 1000)}k in ${list.length} meshes`, ...list.slice(0, top).map(([name, n]) => `${(n / 1000).toFixed(1)}k  ${name}`)];
}
