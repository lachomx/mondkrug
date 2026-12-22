export const RAENGE = [
  { ab: 0, name: 'Roher Ton' }, { ab: 1500, name: 'Erste Schale' }, { ab: 8000, name: 'Ruhige Hand' },
  { ab: 22000, name: 'Klare Glasur' }, { ab: 50000, name: 'Heißer Ofen' }, { ab: 100000, name: 'Seladon' },
  { ab: 180000, name: 'Weißes Porzellan' }, { ab: 300000, name: 'Mondkrug' },
];
export function rang(punkte) {
  const nr = RAENGE.findLastIndex(r => punkte >= r.ab), n = RAENGE[nr + 1];
  return { nr, name: RAENGE[nr].name, naechster: n ? { name: n.name, fehlt: n.ab - punkte, anteil: (punkte - RAENGE[nr].ab) / (n.ab - RAENGE[nr].ab) } : null };
}
// Sechs Gefäße je Stufe, in der Reihenfolge der Bilder in bilder/00.webp …
export const GEFAESSE = [
  'Reisschale', 'Teebecher', 'Flacher Teller', 'Nachtblaue Schale', 'Becher mit Band', 'Kaki-Schale',
  'Milchkrug', 'Kleine Vase', 'Honigtopf', 'Tuschefläschchen', 'Teedose', 'Ölflasche',
  'Seladonvase', 'Zweifarbige Vase', 'Kieselkrug', 'Waldvase', 'Weiße Dose', 'Regenvase',
  'Eisvase', 'Doppelte Vase', 'Kastanienkrug', 'Langer Hals', 'Abendrot', 'Wintermeer',
  'Weiße Schultervase', 'Kranichvase', 'Trompetenvase', 'Schneeseladon', 'Tiefe Nacht', 'Mondkrug',
];
