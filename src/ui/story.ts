/** How it all started and how it ends, told over the blanket itself. */
import { LEVELS, PER_WORLD, WORLDS } from '../game/levels';
import { inOut, Script } from '../core/script';
import { h } from '../kit/dom';
import { LONG, placeOf, type Blanket } from '../scene/blanket';
import { felt, replay } from './parts';
import granny from './babicka.webp';

export type StoryId = 'zacatek' | 'konec';
type Sounds = (name: string) => void;
interface Line {
  at: number;
  text: string;
  who?: 'babicka';
}
const TEXT: Record<StoryId, readonly Line[]> = {
  zacatek: [
    { at: 0.4, text: 'Babička ušila deku a na ni <b>celý svět</b>.' },
    { at: 4.4, text: 'Noc, moře, zimu, les i louku. Každá věc měla svoje místo.' },
    { at: 8.6, text: 'Jenže pak přiletěli <b>moli</b>…' },
    { at: 13.4, text: '…a snědli úplně všechno. Zbyly <b>jenom díry</b>.' },
    { at: 17.2, who: 'babicka', text: 'Neplač, zašijeme to! Mám jehlu, nit a plnou krabici knoflíků. <b>Pomůžeš mi?</b>' },
  ],
  konec: [
    { at: 0.4, text: 'A je to. Deka je <b>zase celá</b>.' },
    { at: 4.8, text: 'Slunečnice, sova, tučňák i velryba. Nikdo nechybí.' },
    { at: 10, text: 'A moli? Dostali <b>vlastní šálu</b>. Mají co žvýkat celou zimu.' },
    { at: 15, who: 'babicka', text: 'Ty máš ale <b>zlaté ručičky</b>. Děkuju. A teď honem pod deku, dobrou noc!' },
  ],
};
/** the swarm: how far behind the first one, how far aside */
const SWARM = Array.from({ length: 13 }, (_, i) => ({ lag: 0.4 + i * 0.23, side: ((i * 37) % 13) / 6.5 - 1, high: 0.5 + ((i * 53) % 9) / 11, turn: i * 1.7 }));

export class StoryPage {
  private readonly text = h('p', { class: 'tale__text' });
  private readonly face = h('img', { class: 'tale__face', src: granny, alt: 'Babička', width: 120, height: 120 });
  private readonly go: HTMLButtonElement;
  private readonly box: HTMLElement;
  readonly el: HTMLElement;
  private script = new Script();
  private end: () => void = () => {};
  private blanket: Blanket | null = null;
  private u = 0;
  private moths = -1;
  private t = 0;
  id: StoryId = 'zacatek';

  constructor(private readonly sound: Sounds) {
    this.go = felt('Pomůžu!', () => this.finish(), { cls: 'tale__go', color: 'var(--red)', sound: 'go', focus: true });
    this.box = h('div', { class: 'panel tale__box' }, this.face, this.text, this.go);
    this.el = h('section', { class: 'tale', 'aria-label': 'Příběh' }, h('button', { type: 'button', class: 'tale__skip', 'data-sound': 'back', onclick: () => this.finish() }, 'Přeskočit'), this.box);
  }

  show(id: StoryId, b: Blanket, end: () => void): void {
    this.id = id;
    this.end = end;
    this.blanket = b;
    this.moths = -1;
    this.t = 0;
    const s = (this.script = new Script());
    this.go.hidden = true;
    this.go.textContent = id === 'zacatek' ? 'Pomůžu!' : 'Dobrou noc';
    this.box.classList.remove('is-on');
    b.set(LEVELS.map(() => 3));
    const all = LONG * WORLDS.length;
    const [a, z] = id === 'zacatek' ? [all, 0] : [0, all];
    this.u = a;
    b.look(this.keep(a), 0, 0, true);
    const lines = TEXT[id];
    for (const l of lines) s.at(l.at, () => this.say(l));
    s.tween(0.3, id === 'zacatek' ? 8 : 14, (k) => (this.u = a + (z - a) * k), inOut);
    if (id === 'zacatek') {
      s.at(8.2, () => this.sound('moths'));
      s.tween(8.2, 5.4, (k) => (this.moths = k));
      // everything on the first fabric disappears in front of the reader, the rest of it at once
      Array.from({ length: PER_WORLD }, (_, i) => i)
        .sort((p, q) => placeOf(q)[0] - placeOf(p)[0])
        .forEach((i, k) => s.at(9.5 + k * 0.33, () => {
          b.eat(i);
          this.sound('munch');
        }));
      s.at(13.4, () => LEVELS.forEach((l) => l.world > 0 && b.eat(l.id)));
    }
    s.at(lines.at(-1)!.at + 0.7, () => {
      this.go.hidden = false;
      replay(this.go, 'is-in');
    });
  }
  private keep(u: number): number {
    const b = this.blanket!;
    return Math.max(b.from, Math.min(b.to, u));
  }
  private say(l: Line): void {
    this.box.classList.toggle('is-granny', l.who === 'babicka');
    this.text.innerHTML = l.text;
    this.box.classList.add('is-on');
    replay(this.box, 'is-new');
    this.sound(l.who === 'babicka' ? 'granny' : 'page');
  }

  update(dt: number): void {
    const b = this.blanket;
    if (!b) return;
    this.t += dt;
    this.script.advance(dt);
    b.look(this.keep(this.u), 0, 0, true);
    if (this.moths < 0) return;
    // over the first fabric from the right to the left, like a cloud
    const k = this.moths * 5.4;
    b.visit(k >= 5.3 ? [] : SWARM.map((m) => {
      const p = (k - m.lag * 0.45) / 4;
      const u = LONG + 3 - p * (LONG + 7);
      return { u, v: m.side * 2.2 + Math.sin(this.t * 3.1 + m.turn) * 0.5, y: 0.6 + m.high + Math.sin(this.t * 5 + m.turn) * 0.22, size: 0.62, turn: Math.sin(this.t * 7 + m.turn) * 0.25 };
    }));
  }
  private finish(): void {
    if (!this.blanket) return;
    this.blanket.visit([]);
    this.blanket = null;
    this.end();
  }
  leave(): void {
    this.blanket = null;
  }
}
