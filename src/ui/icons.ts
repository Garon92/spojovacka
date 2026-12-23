/** Pictures printed from the models of the game into one sheet (see lab/icons.ts). */
import { h } from '../kit/dom';
import { COLS, ROWS, SHEET, type IconId } from './sheet';

export type { IconId } from './sheet';

export function icon(id: IconId | (string & {}), cls = ''): HTMLElement {
  const i = Math.max(0, SHEET.indexOf(id as IconId));
  return h('i', { class: `ico ${cls}`, 'aria-hidden': 'true', style: `background-position:${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%` });
}
