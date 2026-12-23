/** Who runs in the wheel. Buttons that were sewn on wind them up, then they help once. */
export type PetId = 'myska' | 'krecek' | 'jezek' | 'zajic' | 'kocka' | 'liska' | 'pes' | 'dino';

export interface PetDef {
  id: PetId;
  name: string;
  /** she, for "přibyla" */
  she?: boolean;
  /** what the pet does, in the album and under the wheel */
  skill: string;
  /** a short order for the button */
  call: string;
  /** buttons to wind the pet up */
  need: number;
  /** stars on the blanket that open the pet */
  stars: number;
}

export const PETS: readonly PetDef[] = [
  { id: 'myska', name: 'Myška', she: true, skill: 'Hodí tři náprstky tam, kde je to potřeba.', call: 'Tři náprstky!', need: 28, stars: 0 },
  { id: 'krecek', name: 'Křeček', skill: 'Vyndá z tváří dvě jehly.', call: 'Dvě jehly!', need: 34, stars: 7 },
  { id: 'jezek', name: 'Ježek', skill: 'Vystřelí pět špendlíků do překážek.', call: 'Pět špendlíků!', need: 40, stars: 18 },
  { id: 'zajic', name: 'Zajíc', skill: 'Zadupe, všechno zamíchá a přidá bambuli s motýlkem.', call: 'Zadupat!', need: 40, stars: 32 },
  { id: 'kocka', name: 'Kočka', she: true, skill: 'Zakutálí klubko přes celou řadu.', call: 'Klubko!', need: 38, stars: 48 },
  { id: 'liska', name: 'Liška', she: true, skill: 'Přebarví osm knoflíků na ty, které zrovna sháníš.', call: 'Přebarvit!', need: 42, stars: 66 },
  { id: 'pes', name: 'Pes', skill: 'Přinese duhové klubko. Vždycky.', call: 'Aport!', need: 54, stars: 86 },
  { id: 'dino', name: 'Dinosaurus', skill: 'Dupne. Všechny překážky to pocítí.', call: 'Dupnout!', need: 60, stars: 108 },
];
export const petOf = (id: PetId): PetDef => PETS.find((p) => p.id === id) ?? PETS[0]!;
