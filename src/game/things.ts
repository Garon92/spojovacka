/** Names of what the moths ate, and what each of them does as soon as it is back. Same order as the levels. */
export interface Thing {
  name: string;
  /** "Vrať na deku …" */
  whom: string;
  /** "jsou zpátky" instead of "je zpátky" */
  many: boolean;
  line: string;
}
const t = (name: string, whom: string, line: string, many = false): Thing => ({ name, whom, many, line });

export const THINGS: readonly Thing[] = [
  t('Slunečnice', 'slunečnici', 'Pořád se otáčí, jestli už vyšlo sluníčko.'),
  t('Beruška', 'berušku', 'Počítá si tečky. Jsou všechny.'),
  t('Úl', 'úl', 'Bzučí od rána do večera.'),
  t('Ovečka', 'ovečku', 'Moli jí snědli i vlnu. Už zase dorostla.'),
  t('Domeček', 'domeček', 'Z komína se zase kouří.'),
  t('Jabloň', 'jabloň', 'Jedno jablko je pro tebe.'),
  t('Kačenka', 'kačenku', 'Kač! To znamená děkuju.'),
  t('Traktor', 'traktor', 'Chytil na první pokus.'),
  t('Mlýn', 'mlýn', 'Mele mouku na buchty.'),
  t('Sluníčko', 'sluníčko', 'Na louce je zase světlo!'),
  t('Muchomůrka', 'muchomůrku', 'Krásná, ale do polévky ne.'),
  t('Smrk', 'smrk', 'Zase to tu voní jehličím.'),
  t('Šnek', 'šneka', 'Vyrazil na cestu. Dorazí zítra.'),
  t('Veverka', 'veverku', 'Hledá oříšek. Kam ho jen dala?'),
  t('Sova', 'sovu', 'Hú! Ve dne by radši spala.'),
  t('Stan', 'stan', 'Kdo v něm asi chrápe?'),
  t('Houpačka', 'houpačku', 'Houpe se, i když nefouká.'),
  t('Medvěd', 'medvěda', 'Slyšel, že na louce mají med.'),
  t('Most', 'most', 'Přes potok zase suchou nohou.'),
  t('Jelen', 'jelena', 'Parohy mu drží na dvojitý steh.'),
  t('Rukavice', 'rukavice', 'Obě! To se povede málokdy.', true),
  t('Sněhulák', 'sněhuláka', 'Mrkev mu moli nechali. Zeleninu nejí.'),
  t('Sáňky', 'sáňky', 'Z kopce jedou samy. Do kopce ne.', true),
  t('Ptačí budka', 'ptačí budku', 'Sýkorka už se nastěhovala.'),
  t('Stromeček', 'stromeček', 'Svítí. Kdy už budou Vánoce?'),
  t('Kakao', 'kakao', 'Ještě se z něj kouří. Foukej!'),
  t('Brusle', 'brusle', 'Na ledě umí osmičku.', true),
  t('Tučňák', 'tučňáka', 'Klouže se po břiše. Schválně.'),
  t('Chaloupka', 'chaloupku', 'Uvnitř se topí a peče vánočka.'),
  t('Lední medvěd', 'ledního medvěda', 'Je mu tu tak akorát.'),
  t('Loďka', 'loďku', 'Pluje, kam fouká.'),
  t('Rybka', 'rybku', 'Nic neříká, ale má radost.'),
  t('Krab', 'kraba', 'Chodí bokem a vůbec mu to nevadí.'),
  t('Maják', 'maják', 'Bliká, aby nikdo nezabloudil.'),
  t('Mušle', 'mušli', 'Schovává perlu. Nikomu to neříkej.'),
  t('Chobotnice', 'chobotnici', 'Umí zamávat osmkrát najednou.'),
  t('Ostrov', 'ostrov', 'Palma, písek a klid.'),
  t('Ponorka', 'ponorku', 'Vynořila se přesně nad dírou.'),
  t('Mořský koník', 'mořského koníka', 'Osedlat se nedá. Už to někdo zkoušel.'),
  t('Velryba', 'velrybu', 'Je tak velká, že na ni padla celá cívka.'),
  t('Hvězdička', 'hvězdičku', 'Něco si přej!'),
  t('Netopýr', 'netopýra', 'Spí hlavou dolů a nepadá.'),
  t('Raketa', 'raketu', 'Tři, dva, jedna…'),
  t('Balon', 'balon', 'Letí potichu, aby nikoho nevzbudil.'),
  t('Planeta', 'planetu', 'Prstenec jí drží na poutku.'),
  t('Ufo', 'ufo', 'Přiletělo se zeptat, kde je tady zip.'),
  t('Lucerna', 'lucernu', 'Svítí na cestu do postele.'),
  t('Vláček', 'vláček', 'Poslední spoj. Příští stanice polštář.'),
  t('Drak', 'draka', 'Oheň nechrlí. Je přece z látky.'),
  t('Měsíc', 'měsíc', 'Nasadil si čepici. Dobrou noc.'),
];
export const isBack = (id: number): string => `${THINGS[id]!.name} ${THINGS[id]!.many ? 'jsou' : 'je'} zpátky!`;
