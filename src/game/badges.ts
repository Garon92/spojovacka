/** Patches for the denim jacket: things worth doing besides the blanket. */
import type { Counts } from './state';
import { PETS } from './pets';
import { ALL, sum, worldDone, type Stars } from './progress';

export interface Badge {
  id: string;
  name: string;
  text: string;
  /** picture from the sheet of icons */
  icon: string;
  color: string;
  /** how far it is, 0 … 1; 1 = earned */
  at: (s: Sum) => number;
}
export interface Sum {
  stars: Stars;
  /** everything ever sewn */
  total: Counts;
  /** the last game, if it was won */
  game: { counts: Counts; left: number | null; helped: boolean } | null;
  pictures: number;
  metres: number;
  streak: number;
  patches: number;
}
const share = (n: number, of: number): number => Math.min(1, n / of);
const yes = (b: boolean): number => (b ? 1 : 0);
const world = (w: number) => (s: Sum): number => share(s.stars.slice(w * 10, w * 10 + 10).filter((n) => n > 0).length, 10);

export const BADGES: readonly Badge[] = [
  { id: 'steh', name: 'První steh', text: 'Zašij první díru.', icon: 'jehla', color: '#d9483f', at: (s) => yes(s.stars.some((n) => n > 0)) },
  { id: 'louka', name: 'Louka vcelku', text: 'Zašij celou Plátěnou louku.', icon: 'v9', color: '#7fae52', at: world(0) },
  { id: 'les', name: 'Les vcelku', text: 'Zašij celý Flanelový les.', icon: 'v19', color: '#4f6b3d', at: world(1) },
  { id: 'zima', name: 'Zima vcelku', text: 'Zašij celou Pletenou zimu.', icon: 'v29', color: '#6fa3c6', at: world(2) },
  { id: 'more', name: 'Moře vcelku', text: 'Zašij celé Džínové moře.', icon: 'v39', color: '#3f618d', at: world(3) },
  { id: 'noc', name: 'Noc vcelku', text: 'Zašij celou Sametovou noc.', icon: 'v49', color: '#54488e', at: world(4) },
  { id: 'duha', name: 'Celá duha', text: 'Smotej duhové klubko.', icon: 'duha', color: '#e88aa4', at: (s) => yes(s.total.made.rainbow > 0) },
  { id: 'dveduhy', name: 'Dvě duhy', text: 'Spoj dvě duhová klubka.', icon: 'duha', color: '#8a55c8', at: (s) => yes(s.total.whole > 0) },
  { id: 'dvojka', name: 'Kombinace', text: 'Padesátkrát spoj dvě kouzelné věci.', icon: 'bambule', color: '#2f8f8a', at: (s) => share(s.total.combos, 50) },
  { id: 'retez', name: 'Jedním tahem', text: 'Jedním tahem spusť osm spojení za sebou.', icon: 'civka', color: '#e87f2e', at: (s) => share(s.total.chain, 8) },
  { id: 'moli', name: 'Kšá!', text: 'Zažeň sto molů.', icon: 'mol', color: '#b98452', at: (s) => share(s.total.moths, 100) },
  { id: 'chuva', name: 'Všichni v kapse', text: 'Dostaň do kapsy padesát plyšáků.', icon: 'plysak', color: '#4a72a8', at: (s) => share(s.total.toys, 50) },
  { id: 'posledni', name: 'O chlup', text: 'Dokonči díru úplně posledním stehem.', icon: 'hodinky', color: '#c94a4f', at: (s) => yes(!!s.game && s.game.left === 0 && !s.game.helped) },
  { id: 'rezerva', name: 'Zbylo i na knoflík', text: 'Dokonči díru a nech si aspoň dvanáct stehů.', icon: 'kosik', color: '#3f9457', at: (s) => yes(!!s.game && (s.game.left ?? 0) >= 12) },
  { id: 'zverinec', name: 'Zvěřinec', text: 'Získej všech osm zvířátek.', icon: 'p-dino', color: '#e0a24a', at: (s) => share(sum(s.stars), PETS.at(-1)!.stars) },
  { id: 'galerie', name: 'Vernisáž', text: 'Vyšij šest obrázků.', icon: 'krizek', color: '#d8648f', at: (s) => share(s.pictures, 6) },
  { id: 'muzeum', name: 'Muzeum', text: 'Vyšij všech čtyřiadvacet obrázků.', icon: 'krizek', color: '#7d4fb8', at: (s) => share(s.pictures, 24) },
  { id: 'stroj', name: 'Na plný plyn', text: 'Ušij na stroji čtyřicet metrů naráz.', icon: 'stroj', color: '#2f8f8a', at: (s) => share(s.metres, 40) },
  { id: 'tyden', name: 'Celý týden', text: 'Přišij nášivku sedm dní po sobě.', icon: 'kalendar', color: '#f2b632', at: (s) => share(s.streak, 7) },
  { id: 'nasivky', name: 'Už není kam', text: 'Nasbírej třicet denních nášivek.', icon: 'kalendar', color: '#d9483f', at: (s) => share(s.patches, 30) },
  { id: 'nit', name: 'Kilometr nitě', text: 'Přišij deset tisíc knoflíků.', icon: 'civka', color: '#33527c', at: (s) => share(s.total.sewn, 10000) },
  { id: 'hvezdy', name: 'Hvězdná deka', text: 'Získej všech sto padesát hvězd.', icon: 'hvezda', color: '#43307a', at: (s) => share(sum(s.stars), ALL) },
];
export const badge = (id: string): Badge | undefined => BADGES.find((b) => b.id === id);
export const earned = (s: Sum): string[] => BADGES.filter((b) => b.at(s) >= 1).map((b) => b.id);
export { worldDone };
