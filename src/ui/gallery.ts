/** A wall full of embroidery: finished pictures, those that wait and those whose thing is still a hole. */
import { openPatterns, PATTERNS, Work } from '../game/embroidery';
import { THINGS } from '../game/things';
import type { Save } from '../core/storage';
import { h } from '../kit/dom';
import { plural } from '../kit/cz';
import { icon } from './icons';
import { head, stitched } from './parts';

export interface GalleryHooks {
  open: (i: number) => void;
  locked: (thing: number) => void;
  back: () => void;
}

export class GalleryPage {
  private readonly wall = h('div', { class: 'wall' });
  private readonly count = h('span', { class: 'map__count' }, icon('krizek'), h('b'));
  readonly el: HTMLElement;

  constructor(private readonly o: GalleryHooks) {
    this.el = h('section', { class: 'page page--linen', 'aria-label': 'Vyšívání' }, head('Vyšívání', o.back, this.count), h('div', { class: 'page__in' }, this.wall));
  }

  show(save: Save): void {
    const open = new Set(openPatterns(save.stars));
    const done = PATTERNS.filter((_, i) => save.picture(i)).length;
    this.count.querySelector('b')!.textContent = `${done}/${PATTERNS.length}`;
    let first = true;
    this.wall.replaceChildren(
      ...PATTERNS.map((p, i) => {
        const t = THINGS[p.thing]!;
        if (!open.has(i))
          return h('button', { type: 'button', class: 'frame is-locked', 'data-sound': 'none', 'aria-label': `${t.name}: nejdřív na deku`, onclick: () => this.o.locked(p.thing) }, h('span', { class: 'frame__cloth' }, icon(`v${p.thing}`)), h('b', null, t.name), h('small', null, 'nejdřív na deku'));
        const moves = save.picture(i);
        const work = new Work(p, save.work(i));
        const k = 1 - work.missing / work.total;
        const focus = first && !moves;
        if (focus) first = false;
        return h(
          'button',
          { type: 'button', class: `frame ${moves ? 'is-done' : ''}`, 'data-sound': 'open', 'data-focus': focus, onclick: () => this.o.open(i) },
          h('span', { class: 'frame__cloth' }, stitched(p, work, moves > 0 && k === 0)),
          h('b', null, t.name),
          k > 0 && k < 1 ? h('span', { class: 'frame__bar', style: `--k:${k}`, role: 'img', 'aria-label': `hotovo ${Math.round(k * 100)} %` }) : h('small', null, moves ? `${moves} ${plural(moves, 'tah', 'tahy', 'tahů')}` : `${work.total} křížků`),
        );
      }),
    );
  }
}
