/** One cloth with everything that can lie on it: ?svet=louka&uroven=8 */
import { lay, type Power } from '../src/game/board';
import { LEVELS, type WorldId } from '../src/game/levels';
import { start } from '../src/game/state';
import { QUILTS } from '../src/scene/looks';
import { Pieces, look, type Look } from '../src/scene/pieces';
import { Quilt, spot } from '../src/scene/quilt';
import { ripple } from '../src/scene/ripple';
import { bench } from './bench';

const q = new URLSearchParams(location.search);
const world = (q.get('svet') ?? 'louka') as WorldId;
const level = q.get('uroven') ? LEVELS[Number(q.get('uroven')) - 1]! : null;
const board = level ? start(level, 5).board : lay(['.......', '.......', '.......', '..11...', '..22#..', '.....#.']).board;
const zoom = Number(q.get('zoom') ?? 1);
const { scene, each } = bench({
  background: q.get('pozadi') ?? '#bfd6c4',
  look: (camera) => {
    const k = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, 0, (Math.max((board.h + 1) / 2 / k, (board.w + 1) / 2 / k / camera.aspect) + 0.6) / zoom);
  },
});
each((dt, t) => {
  ripple.advance(dt);
  quilt.update(dt);
  for (const l of list) l.z = ripple.at(l.x, l.y) + 0.1;
  pieces.draw(list, t);
});
const quilt = new Quilt(board, QUILTS[world], 3);
const pieces = new Pieces();
scene.add(quilt.group, pieces.group);
const POWERS: Power[] = ['none', 'needleH', 'needleV', 'pompom', 'bow'];
const list: Look[] = [];
board.cells.forEach((c, i) => {
  if (!c.cloth) return;
  const [x, y] = [i % board.w, Math.floor(i / board.w)];
  const [px, py] = spot(board, x, y);
  if (level) {
    if (c.piece?.kind === 'button') list.push(look(c.piece.color, c.piece.power, px, py));
    return;
  }
  if (x === 6) list.push(look(-1, 'rainbow', px, py));
  else if (y < 5) list.push(look(x, POWERS[y]!, px, py));
  else list.push(look(x, 'none', px, py));
});
if (!level) list[0]!.picked = 1;
