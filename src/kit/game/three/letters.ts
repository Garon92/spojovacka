/**
 * Solid letters for logos and signs. A few outlines are all a logo needs, so the font itself is never parsed:
 * `swift g92-kit/lab/outline.swift <font.woff2> "TEXT"` prints them as `Glyph[]`.
 */
import * as THREE from 'three';

export interface Glyph {
  ch: string;
  /** advance in thousandths of an em */
  adv: number;
  /** outline as an SVG path, same units, y up */
  d: string;
}

export interface LetterOptions {
  /** height of an em in units */
  size?: number;
  depth?: number;
  bevel?: number;
  /** extra space between letters in units */
  track?: number;
  /** points per curve */
  curve?: number;
}

export interface Letter {
  ch: string;
  /** centred on its own middle; the front faces +z */
  geometry: THREE.ExtrudeGeometry;
  /** middle of the letter in the line, which is centred on 0 with its baseline at y = 0 */
  x: number;
  y: number;
  w: number;
  h: number;
}

function shapesOf(d: string, k: number): THREE.Shape[] {
  const path = new THREE.ShapePath();
  for (const [, cmd, body] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (body!.match(/-?\d+(?:\.\d+)?/g) ?? []).map((v) => Number(v) * k);
    if (cmd === 'M') path.moveTo(n[0]!, n[1]!);
    else if (cmd === 'L') path.lineTo(n[0]!, n[1]!);
    else if (cmd === 'Q') path.quadraticCurveTo(n[0]!, n[1]!, n[2]!, n[3]!);
    else if (cmd === 'C') path.bezierCurveTo(n[0]!, n[1]!, n[2]!, n[3]!, n[4]!, n[5]!);
  }
  return path.toShapes();
}

export function letters(glyphs: readonly Glyph[], o: LetterOptions = {}): Letter[] {
  const { size = 1, depth = 0.2, bevel = 0.02, track = 0, curve = 6 } = o;
  const k = size / 1000;
  const out: Letter[] = [];
  let pen = 0;
  for (const g of glyphs) {
    if (g.d) {
      const geometry = new THREE.ExtrudeGeometry(shapesOf(g.d, k), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: curve });
      geometry.computeBoundingBox();
      const b = geometry.boundingBox!;
      const cx = (b.min.x + b.max.x) / 2;
      const cy = (b.min.y + b.max.y) / 2;
      geometry.translate(-cx, -cy, -depth / 2);
      out.push({ ch: g.ch, geometry, x: pen + cx, y: cy, w: b.max.x - b.min.x, h: b.max.y - b.min.y });
    }
    pen += g.adv * k + track;
  }
  const lo = Math.min(...out.map((l) => l.x - l.w / 2));
  const hi = Math.max(...out.map((l) => l.x + l.w / 2));
  for (const l of out) l.x -= (lo + hi) / 2;
  return out;
}

/** Split colours of an extruded letter: front, bevelled rim and sides, painted through `paint`-style attributes. */
export function paintLetter(g: THREE.BufferGeometry, front: THREE.ColorRepresentation, rim: THREE.ColorRepresentation, side: THREE.ColorRepresentation, f: { rough?: number; metal?: number; glow?: number } = {}): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  const n = flat.attributes.normal!;
  const col = new Float32Array(n.count * 3);
  const fin = new Float32Array(n.count * 3);
  const a = new THREE.Color(front);
  const b = new THREE.Color(rim);
  const c = new THREE.Color(side);
  for (let i = 0; i < n.count; i++) {
    const z = n.getZ(i);
    const k = z > 0.95 ? a : z > 0.25 ? b : c;
    k.toArray(col, i * 3);
    fin[i * 3] = f.rough ?? 0.35;
    fin[i * 3 + 1] = f.metal ?? 0;
    fin[i * 3 + 2] = f.glow ?? 0;
  }
  flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
  flat.setAttribute('finish', new THREE.BufferAttribute(fin, 3));
  flat.deleteAttribute('uv');
  return flat;
}
