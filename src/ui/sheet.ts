/** Which picture sits where in src/ui/ikony.webp (lab/icons.ts prints them from the models of the game). */
export const COLS = 10;
type Thing = `v${number}`;
const THINGS = Array.from({ length: 50 }, (_, i): Thing => `v${i}`);
const REST = [
  'p-myska', 'p-krecek', 'p-jezek', 'p-zajic', 'p-kocka', 'p-liska', 'p-pes', 'p-dino', 'babicka', 'deka',
  'k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'jehla', 'bambule', 'motylek', 'duha',
  'plysak', 'dira', 'klubko', 'spendlik', 'mol', 'zip', 'b-zvejk', 'b-molchomurka', 'b-mrazimol', 'b-molo',
  'b-kosmol', 'hvezda', 'civka', 'nuzky', 'metr', 'kosik', 'krizek', 'stroj', 'kalendar', 'bunda',
  'hodinky', 'naprstek', 'caj', 'bryle', 'polstarek',
] as const;
export type IconId = Thing | (typeof REST)[number];
export const SHEET: readonly IconId[] = [...THINGS, ...REST];
export const ROWS = Math.ceil(SHEET.length / COLS);
