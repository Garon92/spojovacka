/** A patch for every day of the month. */
import { dateOf, keyOf, month, patchOf, streak } from '../game/daily';
import { THINGS } from '../game/things';
import type { Save } from '../core/storage';
import { h } from '../kit/dom';
import { plural } from '../kit/cz';
import { ICON } from '../kit/game/ui';
import { dayPatch, felt, head, replay, round, starRow } from './parts';

export interface CalendarHooks {
  play: (key: string) => void;
  back: () => void;
}
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const DAYS = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'];
/** patches started here */
const FIRST = [2026, 11] as const;

export class CalendarPage {
  private readonly title = h('b', { class: 'month__name' });
  private readonly grid = h('div', { class: 'month__grid' });
  private readonly today = h('div', { class: 'today' });
  private readonly prev: HTMLButtonElement;
  private readonly next: HTMLButtonElement;
  readonly el: HTMLElement;
  private at: [number, number] = [2026, 11];
  private picked = '';
  private save: Save | null = null;

  constructor(private readonly o: CalendarHooks) {
    this.prev = round(ICON.back, 'Předchozí měsíc', () => this.turn(-1), '', 'slide');
    this.next = round(ICON.next, 'Další měsíc', () => this.turn(1), '', 'slide');
    this.el = h(
      'section',
      { class: 'page page--check', 'aria-label': 'Nášivka dne' },
      head('Nášivka dne', o.back),
      h('div', { class: 'page__in page__in--day' }, this.today, h('div', { class: 'panel month' }, h('div', { class: 'month__head' }, this.prev, this.title, this.next), h('div', { class: 'month__days', 'aria-hidden': 'true' }, ...DAYS.map((d) => h('span', null, d))), this.grid)),
    );
  }

  /** `fresh` was sewn on right now. */
  show(save: Save, key?: string, fresh = false): void {
    this.save = save;
    const day = key ?? keyOf(new Date());
    const d = dateOf(day);
    this.at = [d.getFullYear(), d.getMonth()];
    this.pick(day);
    if (fresh) {
      const el = this.grid.querySelector<HTMLElement>(`[data-day="${day}"] .patch`);
      if (el) replay(el, 'is-fresh');
    }
  }
  private turn(by: number): void {
    const d = new Date(this.at[0], this.at[1] + by, 1);
    this.at = [d.getFullYear(), d.getMonth()];
    this.draw();
  }
  private pick(key: string): void {
    this.picked = key;
    this.draw();
    const save = this.save!;
    const now = keyOf(new Date());
    const got = save.data.days[key] ?? 0;
    const p = patchOf(key);
    const row = streak((k) => save.data.onTime.includes(k), now);
    const d = dateOf(key);
    this.today.replaceChildren(
      dayPatch(p, got > 0, 'today__patch'),
      h(
        'div',
        { class: 'today__text' },
        h('p', { class: 'today__when' }, key === now ? 'Dnes' : `${d.getDate()}. ${d.getMonth() + 1}.`),
        h('h3', null, THINGS[p.thing]!.name),
        got ? starRow(got) : h('p', null, key === now ? 'Zítra už bude jiná.' : 'Dá se dodělat i teď.'),
        felt(got ? 'Znovu' : 'Šít!', () => this.o.play(key), { color: got ? 'var(--teal)' : 'var(--red)', cls: 'today__go', sound: 'go', focus: true }),
        row > 1 && key === now ? h('p', { class: 'today__row' }, `${row} ${plural(row, 'den', 'dny', 'dní')} po sobě`) : null,
      ),
    );
  }
  private draw(): void {
    const { save } = this;
    if (!save) return;
    const [y, m] = this.at;
    const now = keyOf(new Date());
    const t = dateOf(now);
    this.title.textContent = `${MONTHS[m]} ${y}`;
    this.prev.disabled = y * 12 + m <= FIRST[0] * 12 + FIRST[1];
    this.next.disabled = y * 12 + m >= t.getFullYear() * 12 + t.getMonth();
    this.grid.replaceChildren(
      ...month(y, m).map((key) => {
        if (!key) return h('span');
        const n = dateOf(key).getDate();
        const late = key > now;
        const got = save.data.days[key] ?? 0;
        return h(
          'button',
          { type: 'button', class: `day ${key === now ? 'is-today' : ''} ${key === this.picked ? 'is-on' : ''} ${got ? 'is-done' : ''}`, 'data-day': key, disabled: late, 'aria-label': `${n}. ${m + 1}.${got ? ', přišitá' : ''}`, 'data-sound': 'tap', onclick: () => this.pick(key) },
          late ? null : got ? dayPatch(patchOf(key), true) : h('i', { class: 'day__empty' }),
          h('small', null, String(n)),
        );
      }),
    );
  }
}
