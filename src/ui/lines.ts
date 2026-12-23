/** What grandma says and other sentences of the game. */
import type { Tip } from '../game/levels';

export const PRAISE = ['Pěkně!', 'Paráda!', 'Nádhera!', 'Zlaté ručičky!'];

/** Advice under the cloth, one after another; the next one comes after two moves. */
export const TIPS: Record<Tip | 'kolo' | 'kriz' | 'stroj', readonly string[]> = {
  swap: ['Prohoď dva knoflíky tak, aby <b>tři stejné</b> byly v řadě.', 'Jde ti to! Nahoře vidíš, <b>kolik srdíček</b> ještě chybí a kolik máš stehů.'],
  pet: ['Každý přišitý knoflík <b>roztáčí kolo</b>. {zvire} se pak postará o zbytek.'],
  needle: ['Spoj <b>čtyři v řadě</b> a máš jehlu. {klepni} na ni a prošije všechno, co má v cestě.'],
  hole: ['Díra se zalátá, když <b>přišiješ knoflík přímo nad ní</b>. Velká díra chce dva.'],
  pompom: ['Spoj <b>pět do rohu nebo do T</b> a máš bambuli. Ta umí pořádnou ránu!'],
  plush: ['Plyšák chce <b>do kapsy dole</b>. Udělej mu cestu.'],
  bow: ['Spoj <b>čtyři do čtverce</b> a máš motýlka. Zaletí si, kam je zrovna potřeba.'],
  boss: ['Mol Žvejk nesnáší šití. <b>Spojuj hned vedle něj</b>, nebo na něj pošli jehly a bambule!'],
  yarn: ['Klubko se rozmotá, když <b>spojíš knoflíky hned vedle</b>.'],
  rainbow: ['Spoj <b>pět v jedné řadě</b> a máš duhové klubko. Prohoď ho s knoflíkem a posbírá všechny stejné.'],
  moth: ['Moli žerou knoflíky! <b>Spojuj vedle nich.</b> Když žádného nezaženeš, přibude další.'],
  combo: ['Zkus prohodit <b>dvě kouzelné věci</b> spolu. Dvě jehly, jehlu s bambulí…'],
  pin: ['Přišpendlený knoflík se nehne. <b>Spoj ho s ostatními</b> tam, kde je.'],
  zip: ['Zip se rozepne, když <b>spojuješ knoflíky vedle jezdce</b>.'],
  kolo: ['{zvire} má kolo roztočené naplno. <b>{klepni} na něj!</b>'],
  kriz: ['Každý knoflík vyšívá <b>svou barvou</b>. Nikam se nespěchá.', 'Obrázek můžeš kdykoli <b>odložit</b> a dodělat jindy.'],
  stroj: ['Čím rychleji spojuješ, tím <b>rychleji stroj šije</b>. Kouzelné věci přidají vteřiny.'],
};
