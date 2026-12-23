/**
 * Buttons fall in ticks, one cell in each at most: straight down first (also through places where the cloth is
 * gone), new ones come from above, and only when nothing moves they slide sideways under yarn, pins and moths.
 */
import { isOpen, tops, type Board, type Piece, type Pos } from './board';
import type { Fall, FallStep } from './steps';

export function drop(b: Board, make: (x: number) => Piece): FallStep {
  const { w, h, cells } = b;
  const top = tops(b);
  const current = new Map<number, Fall>();
  const last = new Map<number, number>();
  const ended: Fall[] = [];
  const fresh: FallStep['fresh'] = [];
  const first = new Set<Fall>();

  const note = (id: number, from: Pos, to: Pos, tick: number): void => {
    const f = current.get(id);
    if (f && last.get(id) === tick - 1) f.path.push(to);
    else {
      if (f && !first.has(f)) ended.push(f);
      current.set(id, { id, start: tick, from, path: [to] });
    }
    last.set(id, tick);
  };
  const empty = (i: number): boolean => isOpen(cells[i]) && !cells[i]!.piece;

  let tick = 0;
  for (; tick < 1000; tick++) {
    let changed = false;
    const moved = new Set<number>();
    const go = (from: number, to: number): void => {
      const p = cells[from]!.piece!;
      cells[from]!.piece = null;
      cells[to]!.piece = p;
      moved.add(p.id);
      note(p.id, { x: from % w, y: Math.floor(from / w) }, { x: to % w, y: Math.floor(to / w) }, tick);
      changed = true;
    };
    for (let y = h - 1; y >= 0; y--) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!empty(i)) continue;
        let sy = y - 1;
        while (sy >= 0 && !cells[sy * w + x]!.cloth) sy--;
        const src = sy < 0 ? undefined : cells[sy * w + x];
        if (isOpen(src) && src.piece && !src.pin && !moved.has(src.piece.id)) go(sy * w + x, i);
      }
    }
    for (let x = 0; x < w; x++) {
      const y = top[x]!;
      if (y < 0 || !empty(y * w + x)) continue;
      const piece = make(x);
      cells[y * w + x]!.piece = piece;
      moved.add(piece.id);
      const fall: Fall = { id: piece.id, start: tick, from: { x, y: y - 1 }, path: [{ x, y }] };
      current.set(piece.id, fall);
      last.set(piece.id, tick);
      first.add(fall);
      fresh.push({ piece: { ...piece }, fall });
      changed = true;
    }
    if (!changed) {
      for (let y = h - 1; y >= 1; y--) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!empty(i)) continue;
          for (const dx of (x + y + tick) % 2 ? [1, -1] : [-1, 1]) {
            const sx = x + dx;
            if (sx < 0 || sx >= w) continue;
            const src = cells[(y - 1) * w + sx];
            // it slides only when it cannot fall straight down
            if (!isOpen(src) || src.pin || !src.piece || moved.has(src.piece.id) || empty(y * w + sx)) continue;
            go((y - 1) * w + sx, i);
            break;
          }
        }
      }
    }
    if (!changed) break;
  }
  return { do: 'fall', moves: [...ended, ...[...current.values()].filter((f) => !first.has(f))], fresh, ticks: tick };
}
