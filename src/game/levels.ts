/** The blanket: five fabrics, ten things to sew back on each. */
import tuned from './balance.json';
import type { GoalDef, Rules } from './state';

/** What a level teaches. */
export type Tip = 'swap' | 'pet' | 'needle' | 'hole' | 'pompom' | 'plush' | 'bow' | 'boss' | 'yarn' | 'rainbow' | 'moth' | 'combo' | 'pin' | 'zip';

export interface Level extends Rules {
  /** 0 … 49 */
  id: number;
  world: number;
  stitches: number;
  /** points for two and for three stars */
  stars: readonly [number, number];
  tip?: Tip;
}

export type WorldId = 'louka' | 'les' | 'zima' | 'more' | 'noc';
export interface World {
  id: WorldId;
  name: string;
  /** "Vítej …" */
  where: string;
}
export const WORLDS: readonly World[] = [
  { id: 'louka', name: 'Plátěná louka', where: 'na Plátěné louce' },
  { id: 'les', name: 'Flanelový les', where: 've Flanelovém lese' },
  { id: 'zima', name: 'Pletená zima', where: 'v Pletené zimě' },
  { id: 'more', name: 'Džínové moře', where: 'v Džínovém moři' },
  { id: 'noc', name: 'Sametová noc', where: 'v Sametové noci' },
];
export const PER_WORLD = 10;

type Def = Omit<Level, 'id' | 'world' | 'stitches' | 'stars'>;

const color = (c: number, need: number): GoalDef => ({ kind: 'color', color: c, need });
const power = (family: 'needle' | 'pompom' | 'bow', need: number): GoalDef => ({ kind: 'power', family, need });
const plush = (need: number): GoalDef => ({ kind: 'plush', need });
const [HOLE, YARN, PIN, MOTH, ZIP, BOSS] = (['hole', 'yarn', 'pin', 'moth', 'zip', 'boss'] as const).map((kind): GoalDef => ({ kind })) as [GoalDef, GoalDef, GoalDef, GoalDef, GoalDef, GoalDef];
const flat = (w: number, h: number): string[] => Array<string>(h).fill('.'.repeat(w));
/** colours in the box: five of them, each fabric leaves another one out, or all six */
const [NO5, NO4, NO3, NO0, ALL] = [[0, 1, 2, 3, 4], [0, 1, 2, 3, 5], [0, 1, 2, 4, 5], [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]];

const LOUKA: Def[] = [
  { palette: NO5!, layout: flat(7, 7), goals: [color(0, 24)], tip: 'swap' },
  { palette: NO5!, layout: flat(8, 7), goals: [color(1, 28), color(2, 28)], tip: 'pet' },
  { palette: NO5!, layout: flat(8, 8), goals: [power('needle', 3), color(3, 24)], tip: 'needle' },
  { palette: NO5!, layout: ['........', '.111111.', '.122221.', '.122221.', '.122221.', '.111111.', '........'], goals: [HOLE], tip: 'hole' },
  { palette: NO5!, layout: ['#......#', '........', '........', '........', '........', '........', '#......#'], goals: [power('pompom', 1), color(4, 32)], tip: 'pompom' },
  { palette: NO5!, layout: ['#..##..#', '........', '........', '........', '#......#', '##....##', '###..###'], goals: [color(0, 36)] },
  { palette: NO5!, layout: ['...o....', '........', '........', '........', '........', '........', '........', '........'], goals: [plush(3)], toys: { total: 3, atOnce: 1, gap: 2 }, tip: 'plush' },
  { palette: NO5!, layout: ['22....22', '2......2', '........', '........', '........', '........', '2......2', '22....22'], goals: [power('bow', 2), HOLE], tip: 'bow' },
  { palette: NO5!, layout: ['..2222..', '.222222.', '222..222', '22....22', '22....22', '222..222', '.222222.', '..2222..'], goals: [HOLE] },
  { palette: NO5!, layout: ['........', '........', '...BB...', '...BB...', '........', '........', '........', '........'], goals: [BOSS], boss: 'zvejk', tip: 'boss' },
];

const LES: Def[] = [
  { palette: NO4!, layout: ['c......c', 'cC....Cc', 'cC....Cc', 'c......c', '........', '..cCCc..', '..CCCC..', '..cccc..'], goals: [YARN, color(0, 24)], tip: 'yarn' },
  { palette: NO4!, layout: ['C......C', '.C....C.', '.c....c.', '...CC...', '...CC...', '.c....c.', '.C....C.', 'C......C'], goals: [YARN, color(2, 34)] },
  { palette: ALL!, layout: flat(8, 8), goals: [color(5, 24), color(0, 24)], tip: 'rainbow' },
  { palette: NO4!, layout: ['........', '.mm..mm.', '........', '........', '........', '........', '.mm..mm.', '........'], goals: [MOTH, color(1, 40)], tip: 'moth' },
  { palette: NO4!, layout: ['........', '#......#', '##....##', '###..###', '##....##', '#......#', '........', '........'], goals: [color(3, 26), color(1, 22)] },
  { palette: NO4!, layout: ['C......C', '.222222.', '.2C22C2.', '.222222.', '.222222.', '.2C22C2.', '.222222.', 'C......C'], goals: [HOLE, YARN] },
  { palette: NO4!, layout: ['..o..o..', '........', 'cc....cc', '........', '...CC...', '........', '........', '........'], goals: [plush(4), YARN], toys: { total: 4, atOnce: 2, gap: 3 } },
  { palette: NO4!, layout: ['C......C', '........', '........', '...CC...', '...CC...', '........', '........', 'C......C'], goals: [power('needle', 4), YARN], tip: 'combo' },
  { palette: ALL!, layout: ['........', '.1m..m1.', '.111111.', '.112211.', '.112211.', '.111111.', '.1m..m1.', '........'], goals: [MOTH, HOLE] },
  { palette: NO4!, layout: ['........', '........', '...BB...', '...BB...', '........', '.c....c.', '........', '........'], goals: [BOSS], boss: 'molchomurka' },
];

const ZIMA: Def[] = [
  { palette: NO3!, layout: ['........', 'llllllll', '........', '.l.ll.l.', '.l.ll.l.', '........', 'llllllll', '........'], goals: [PIN, color(5, 24)], tip: 'pin' },
  { palette: NO3!, layout: ['2..11..2', '.2.22.2.', '..2..2..', '12....21', '12....21', '..2..2..', '.2.22.2.', '2..11..2'], goals: [HOLE] },
  { palette: ALL!, layout: ['........', '.LLLLLL.', '.1....1.', '.1....1.', '.1....1.', '.1....1.', '.LLLLLL.', '........'], goals: [PIN, HOLE] },
  { palette: ALL!, layout: ['#.#..#.#', '........', '#......#', '..2222..', '..2222..', '#......#', '........', '#.#..#.#'], goals: [HOLE, color(1, 24)] },
  { palette: NO3!, layout: flat(8, 8), goals: [power('pompom', 2), power('needle', 3)] },
  { palette: NO3!, layout: ['..o..o..', '........', 'll.ll.ll', '........', '........', '.l.ll.l.', '........', '........'], goals: [plush(4), PIN], toys: { total: 4, atOnce: 2, gap: 3 } },
  { palette: ALL!, layout: ['.........', '..11111..', '.1222221.', '.1222221.', '.1222221.', '.1222221.', '.1222221.', '..11111..', '.........'], goals: [HOLE] },
  { palette: NO3!, layout: ['cC....Cc', 'C.llll.C', '..l..l..', '..l..l..', '..l..l..', '..l..l..', 'C.llll.C', 'cC....Cc'], goals: [PIN, YARN] },
  { palette: NO3!, layout: ['l......l', '.mm..mm.', '........', '..llll..', '..llll..', '........', '.mm..mm.', 'l......l'], goals: [MOTH, PIN, color(4, 34)] },
  { palette: NO3!, layout: ['........', '........', '........', '...BB...', '...BB...', '........', '........', '........'], goals: [BOSS], boss: 'mrazimol' },
];

const MORE: Def[] = [
  { palette: NO0!, layout: flat(8, 8), zips: [[1, 4, 1, 0, 6]], goals: [ZIP, color(1, 30)], tip: 'zip' },
  { palette: NO0!, layout: ['........', '...22...', '...22...', '...22...', '...22...', '...22...', '...22...', '........'], zips: [[2, 1, 0, 1, 6], [5, 6, 0, -1, 6]], goals: [ZIP, HOLE] },
  { palette: ALL!, layout: flat(9, 9), goals: [color(1, 30), color(2, 30), color(3, 30)] },
  { palette: NO0!, layout: ['..o..o..', '........', '........', '........', '........', '........', '........', '........'], zips: [[0, 4, 1, 0, 8]], goals: [ZIP, plush(3)], toys: { total: 3, atOnce: 2, gap: 4 } },
  { palette: ALL!, layout: ['C......C', '........', '........', '........', '........', '........', '........', 'C......C'], zips: [[1, 2, 1, 0, 6], [6, 5, -1, 0, 6]], goals: [ZIP, YARN] },
  { palette: ALL!, layout: ['........', '........', '........', '........', '........', '..m..m..', '........', '........'], zips: [[7, 4, -1, 0, 8]], goals: [ZIP, MOTH] },
  { palette: NO0!, layout: ['.........', '.###.###.', '.#22222#.', '.#22222#.', '222222222', '.#22222#.', '.#22222#.', '.###.###.', '.........'], goals: [HOLE] },
  { palette: ALL!, layout: ['........', '.l....l.', '.l....l.', '..l..l..', '..l..l..', '.l....l.', '.l....l.', '........'], zips: [[3, 1, 0, 1, 6], [4, 6, 0, -1, 6]], goals: [ZIP, PIN] },
  { palette: NO0!, layout: ['C..mm..C', '........', '........', '.222222.', '.222222.', '........', '........', 'C..mm..C'], zips: [[1, 2, 1, 0, 6]], goals: [MOTH, HOLE, ZIP, YARN] },
  { palette: NO0!, layout: ['........', '........', '...BB...', '...BB...', '........', '........', '........', '........'], zips: [[1, 5, 1, 0, 6]], goals: [BOSS], boss: 'molo' },
];

const NOC: Def[] = [
  { palette: NO5!, layout: ['####.####', '###.2.###', '#.22222.#', '.2222222.', '2222.2222', '.2222222.', '#.22222.#', '###.2.###', '####.####'], goals: [HOLE] },
  { palette: ALL!, layout: ['.........', '.C..m..C.', '.........', '..m...m..', '...KKK...', '..m...m..', '.........', '.C..m..C.', '.........'], goals: [MOTH, YARN] },
  { palette: NO5!, layout: ['..o...o..', '.........', '.KK...KK.', '.........', '...KKK...', '.........', '.........', '.........'], goals: [plush(4), YARN], toys: { total: 4, atOnce: 2, gap: 4 } },
  { palette: ALL!, layout: ['.........', '.2222222.', '.2.....2.', '.2.222.2.', '.2.2.2.2.', '.2.222.2.', '.2.....2.', '.2222222.', '.........'], goals: [HOLE] },
  { palette: ALL!, layout: flat(9, 9), goals: [color(0, 32), color(4, 32), color(5, 32)] },
  { palette: ALL!, layout: ['.........', '.........', '.........', '..mm.mm..', '.........', '..mm.mm..', '.........', '.........', '.........'], zips: [[1, 1, 1, 0, 7], [7, 7, -1, 0, 7]], goals: [ZIP, MOTH] },
  { palette: ALL!, layout: ['.........', '.l.lLl.l.', '.1.....1.', '.lLl.lLl.', '.1.....1.', '.lLl.lLl.', '.1.....1.', '.l.lLl.l.', '.........'], goals: [PIN, HOLE] },
  { palette: NO5!, layout: ['.o..o..o.', '.........', '.........', '..C...C..', '.........', '....K....', '.........', '.........', '.........'], goals: [plush(5), YARN], toys: { total: 5, atOnce: 3, gap: 3 } },
  { palette: ALL!, layout: ['...o.o...', '.........', 'c.l2.2l.c', '.........', '..L...L..', '....m....', 'c.l2.2l.c', '.........', '.........'], goals: [plush(3), PIN, HOLE, YARN, MOTH], toys: { total: 3, atOnce: 2, gap: 5 } },
  { palette: NO5!, layout: ['#......#', '........', '........', '...BB...', '...BB...', '........', '........', '........', '#......#'], goals: [BOSS], boss: 'kosmol' },
];

const numbers = tuned as unknown as Record<string, { stitches: number; stars: [number, number] }>;
export const LEVELS: readonly Level[] = [LOUKA, LES, ZIMA, MORE, NOC].flatMap((list, world) =>
  list.map((d, i): Level => {
    const id = world * PER_WORLD + i;
    return { ...d, id, world, stitches: 25, stars: [3000, 5000], ...numbers[id] };
  }),
);
export const isBoss = (id: number): boolean => id % PER_WORLD === PER_WORLD - 1;
