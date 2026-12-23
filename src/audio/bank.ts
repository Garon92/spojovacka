/** Everything that is heard. BASE is made behind the title, the players of a fabric when somebody comes to sew there. */
import type { Bank } from '../kit/game/audio/bank.ts';
import { bird, crickets, lapping, owl, paper, sparkle, tinkle, wind, woodpecker } from '../kit/game/audio/fx.ts';
import { accordion, bassoon, celesta, choir, clarinet, flute, glockenspiel, harp, kalimba, marimba, musicBox, nylonGuitar, piano, pizzicato, space, steelDrum, strings, tuba, ukulele, uprightBass, vibraphone, xylophone } from '../kit/game/audio/instruments.ts';
import { bassDrum, bongoHi, cajon, castanets, clap, conga, sleighBells, woodblock } from '../kit/game/audio/percussion.ts';
import * as fx from './fx.ts';
import type { WorldId } from './songs/index.ts';

export type PackId = WorldId | 'mol' | 'stroj' | 'vysivani';

/** one recording per note is enough for players who only keep the others company */
const ONE = [0.7];

export const BASE: Bank = [
  // felt, cloth and zips: heard first
  fx.felt(), fx.unfold(), fx.zipPage('zapnout', 0.56, true), fx.zipPage('rozepnout', 0.64, false), paper('papir', { dur: 0.3 }), fx.hop(),
  // the sewing box and its band; the tin says that everybody is here
  space('studio'), musicBox({ from: 72, to: 93, layers: ONE }), pizzicato({ from: 57, to: 84, layers: ONE }), uprightBass({ from: 28, to: 49, layers: [0.8] }), glockenspiel({ from: 77, to: 98, layers: ONE }), accordion({ from: 59, to: 77 }), clarinet({ from: 66, to: 87 }),
  fx.scissors(), fx.thimble(), fx.rattle(),
  // buttons on cloth
  fx.land(), fx.pick(), fx.swap(), fx.nope(), fx.step(), fx.stuck(), fx.thread(), fx.needle(), fx.pompom(), fx.bow(), fx.everything(), fx.made(), sparkle('duha', { dur: 0.7, count: 16 }), sparkle('trpyt', { dur: 0.6, count: 9, target: 0.07 }), sparkle('smutek', { dur: 0.7, count: 6, down: true, target: 0.06 }),
  fx.darn(), fx.patch(), fx.wool(), fx.unwind(), fx.wind(), fx.clasp(), fx.pin(), fx.mothOff(), fx.munch(), fx.zipTooth(), fx.zipOff(),
  fx.toy(), fx.pocket(), fx.tin(), fx.coin(), fx.roll(), fx.stomp(), fx.wheel(),
  ...fx.PET_VOICES(), fx.tape(), fx.grow(), fx.swarm(), fx.clock(),
];

export const PACKS: Record<PackId, Bank> = {
  louka: [space('meadow'), ukulele({ from: 60, to: 75, layers: ONE }), flute({ from: 72, to: 87 }), cajon(false), clap(), wind('vanek', { low: 200, high: 620, whistle: 0 }), bird('sykorka', 'tit'), bird('kos', 'blackbird'), bird('skrivan', 'lark', 0.05)],
  les: [space('meadow'), bassoon({ from: 49, to: 67 }), marimba({ from: 54, to: 72, layers: ONE }), flute({ from: 76, to: 88 }), woodblock(), wind('listi', { low: 320, high: 1300, whistle: 0 }), woodpecker(), bird('penkava', 'finch'), bird('kukacka', 'cuckoo')],
  zima: [space('hall'), celesta({ from: 73, to: 94, layers: ONE }), strings({ from: 57, to: 86 }), flute({ from: 73, to: 91 }), sleighBells(), wind('meluzina', { low: 260, high: 1000, whistle: 1 }), tinkle('rampouch', { hz: 2300, count: 3, target: 0.05 })],
  more: [space('meadow'), steelDrum({ from: 70, to: 88, layers: ONE }), nylonGuitar({ from: 53, to: 74, layers: ONE }), conga(), bongoHi(), lapping('vlnky'), bird('racek', 'gull', 0.05)],
  noc: [space('hall'), vibraphone({ from: 68, to: 86, layers: ONE }), harp({ from: 47, to: 71, layers: ONE }), choir({ from: 54, to: 72 }), celesta({ from: 79, to: 94, layers: ONE }), crickets('cvrcci'), owl('sova')],
  mol: [space('studio'), tuba({ from: 29, to: 50 }), bassDrum(), castanets(), clap(), fx.bossIn(), fx.bossTurn(), fx.bossHurt(), fx.bossOff()],
  stroj: [space('room'), piano({ from: 36, to: 93, layers: ONE }), xylophone({ from: 72, to: 93, layers: ONE }), fx.machine(), clap(), fx.gear()],
  vysivani: [space('room'), kalimba({ from: 74, to: 92, layers: ONE }), nylonGuitar({ from: 49, to: 67, layers: ONE }), choir({ from: 60, to: 78 })],
};
