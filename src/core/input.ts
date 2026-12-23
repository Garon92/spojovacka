/** Keys and gamepads: a stitched square walks over the cloth, a held button of it moves to the side. */
export type Way = 'left' | 'right' | 'up' | 'down';
export type MenuAction = Way | 'press' | 'back';

const WAYS: Record<string, Way> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};
const PICK = new Set(['Space', 'Enter', 'NumpadEnter']);
const PET = new Set(['KeyE', 'KeyQ', 'KeyX', 'ShiftLeft', 'ShiftRight']);
/** seconds before a held stick starts to run, and between its steps */
const [WAIT, STEP] = [0.32, 0.11];

export class Input {
  /** somebody plays; otherwise the keys belong to the menus */
  playing = false;
  onWay: (w: Way) => void = () => {};
  onPick: () => void = () => {};
  onPet: () => void = () => {};
  /** put it back, or stop when nothing is held */
  onDrop: () => void = () => {};
  onPause: () => void = () => {};
  onMenu: (a: MenuAction) => void = () => {};
  private readonly pads: { held: boolean[]; way: Way | ''; t: number }[] = [];

  constructor(target: Window = window) {
    target.addEventListener('keydown', this.press, { capture: true });
  }

  private readonly press = (e: KeyboardEvent): void => {
    if (!this.playing || e.metaKey || e.ctrlKey || e.altKey) return;
    const way = WAYS[e.code];
    if (way) {
      e.preventDefault();
      this.onWay(way);
    } else if (PICK.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) this.onPick();
    } else if (PET.has(e.code) && !e.repeat) this.onPet();
    else if (e.code === 'KeyP' && !e.repeat) this.onPause();
  };

  /** Gamepads are asked once per frame. */
  tick(dt: number): void {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let n = 0;
    for (const p of pads) {
      if (!p?.connected || n > 1) continue;
      const was = (this.pads[n++] ??= { held: [], way: '', t: 0 });
      const b = p.buttons.map((x) => x.pressed);
      const hit = (k: number): boolean => !!b[k] && !was.held[k];
      const [x, y] = [(p.axes[0] ?? 0) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), (p.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0)];
      const far = Math.max(Math.abs(x), Math.abs(y)) > (was.way ? 0.35 : 0.55);
      const way: Way | '' = !far ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
      was.t = way === was.way ? was.t - dt : WAIT;
      const go = way && (way !== was.way || was.t <= 0) ? way : '';
      if (go && way === was.way) was.t = STEP;
      if (this.playing) {
        if (go) this.onWay(go);
        if (hit(0)) this.onPick();
        if (hit(1)) this.onDrop();
        if (hit(2) || hit(3) || hit(5) || hit(7)) this.onPet();
        if (hit(9)) this.onPause();
      } else {
        if (go) this.onMenu(go);
        if (hit(0)) this.onMenu('press');
        if (hit(1)) this.onMenu('back');
      }
      was.way = way;
      was.held = b;
    }
  }
}
