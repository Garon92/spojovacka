# Spojovačka – Zašij, co sežrali moli

Babička ušila deku s celým světem: louku, les, zimu, moře i noc. Jenže přes léto se do ní dali moli a zbyly díry.
Spojuj knoflíky, zašívej jednu díru po druhé a vracej na deku všechno, co na ní chybí, od slunečnice po měsíc.

**Hraj:** https://garon.cz/spojovacka/ (jde nainstalovat jako aplikace a pak běží i bez internetu)

## Co ve hře je

- **Deka s padesáti dírami** v pěti látkách: plátěná louka, flanelový les, pletená zima, džínové moře a sametová noc.
  Za každou zašitou díru se na deku vrátí hračka, která se hýbe. Pět děr hlídá velký mol.
- **Šest knoflíků**, každý jiného tvaru i materiálu, takže se poznají i bez barev.
- **Kouzelné věci** z delších řad: jehla prošije řádek, bambule bouchne, duhové klubko vezme celou barvu a motýlek
  doletí, kam je potřeba. Prohozením dvou kouzelných vznikne něco většího.
- **Zlobivé věci:** klubka vlny, zipy, špendlíky, hladoví moli a plyšáci, které je potřeba dostat dolů do kapsy.
- **Osm zvířátek** v kole. Kolo se roztáčí spojováním, a když je nabité, zvířátko pomůže, každé po svém.
- **Vyšívání:** dvacet čtyři obrázků křížkovým stehem. Každý knoflík vyšívá svou barvou a nikam se nespěchá.
- **Šicí stroj:** minuta, čtyři převody a co nejdelší pruh látky.
- **Nášivka dne:** každý den jiná, stejná pro všechny, a kalendář, kam se přišívá.
- **Hudba** ušitá z jednoho valčíku. Každá látka ho hraje po svém, místo bicích cvakají nůžky, náprstek a krabice
  s knoflíky a spojování do ní hraje melodii.

## Ovládání

| | Myš a dotyk | Klávesnice | Ovladač |
|---|---|---|---|
| Prohodit knoflíky | přetáhnout, nebo ťuknout na dva vedle sebe | šipky, `Mezerník` a směr | směrový kříž a `A` |
| Odpálit kouzelnou věc | ťuknout na ni | `Mezerník` | `A` |
| Zavolat zvířátko | tlačítko u kola | `E` | `X` nebo `Y` |
| Vrátit zvednutý knoflík | ťuknout na něj znovu | `Esc` | `B` |
| Pauza, zvuk | tlačítko nahoře | `Esc` nebo `P`, `M` | `Start` |

## Vývoj

```bash
npm install
npm run dev        # http://localhost:5177/spojovacka/
npm test           # pravidla, úrovně, režimy, zvuk a hudba
npm run typecheck
npm run build      # dist/ včetně service workeru
npm run balance    # nechá všech 50 úrovní odehrát roboty a upraví počty stehů
```

Vite a TypeScript bez frameworku, scéna v three.js (WebGL 2), vzhled a společné věci ze sdíleného kitu v `src/kit/`.
Ten se tady needituje: mění se v `g92-kit` v repu `garon` a kopíruje skriptem `g92-kit/kit/sync.sh`.

```
src/
  app.ts, play.ts     stránky a jedna hra
  game/               pravidla: prohazování, padání, kouzelné věci, moli, úrovně, výšivky, stroj (bez obrazovky)
  scene/              látky, knoflíky, hračky a deka; všechno je vymodelované a obarvené v kódu
  ui/                 stránky, panely, zip a ikonky
  audio/              nástroje, zvuky a skladby; všechno se počítá v prohlížeči, žádné nahrávky
lab/                  dílna: jednotlivé věci zblízka, úrovně, ikonky a ikona aplikace
```

- Obrázky na tlačítkách a ikonu vytiskne sama hra: `node lab/icons.mjs` a `node lab/ikona.mjs`
  (potřebují běžící `npm run dev`, adresu berou z proměnné `LAB`).
- Úroveň v dílně: `/spojovacka/lab/play.html?uroven=7`, deka po dvaceti dírách: `lab/blanket.html?hotovo=20`.
- Postup hráče je v `localStorage` pod klíči `g92:spojovacka:*`.
- V konzoli je hra pod `window.spojovacka`.

Nasazení: GitHub Actions při pushi do `main` spustí kontrolu typů, testy a build a výsledek zveřejní na GitHub Pages.

---

Součást rodiny her a appek na [garon.cz](https://garon.cz/).
