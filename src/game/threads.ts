/** Threads for cross-stitch: every colour of buttons sews with a few shades. */
export const THREADS: Readonly<Record<string, string>> = {
  r: '#dc3a31', R: '#93202a', p: '#f79aa9',
  b: '#3f8cdc', B: '#23477f', s: '#a9d6f2', h: '#97a5b6',
  y: '#ffc931', w: '#fff6e0',
  g: '#46a04b', G: '#23613a', l: '#a5d062',
  v: '#8d50c4', V: '#43305f', f: '#c5a5ea',
  o: '#f0802a', n: '#8c5230', e: '#e9b780',
};
/** which button sews with it: red, blue, yellow, green, purple, orange */
export const FAMILY: Readonly<Record<string, number>> = { r: 0, R: 0, p: 0, b: 1, B: 1, s: 1, h: 1, y: 2, w: 2, g: 3, G: 3, l: 3, v: 4, V: 4, f: 4, o: 5, n: 5, e: 5 };
