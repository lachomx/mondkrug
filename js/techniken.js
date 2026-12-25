// Löser, der wie ein Mensch vorgeht: immer die leichteste Technik zuerst, nie raten.
// Jede Technik liefert { felder, setzt:[c,d] } oder { felder, streicht:[[c,d]…] } und in
// `braucht`, welche Kandidaten dafür fehlen müssen. Daraus baut der Tipp seine Begründung.
import { EINHEITEN, NACHBARN, zeile, spalte, block, anzahl } from './sudoku.js';

const bit = d => 1 << d - 1;
export const ziffern = m => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => m & bit(d));
const sieht = (a, b) => NACHBARN[a].includes(b);

export function neuerZustand(werte) {
  const kand = werte.map((w, c) => {
    if (w) return 0;
    let m = 511;
    for (const n of NACHBARN[c]) if (werte[n]) m &= ~bit(werte[n]);
    return m;
  });
  return { werte: [...werte], kand };
}
const leere = (K, u) => EINHEITEN[u].filter(c => !K.werte[c]);
const stellen = (K, u, d) => EINHEITEN[u].filter(c => K.kand[c] & bit(d));
const ohne = (felder, d) => felder.map(c => [c, d]);
const nichtAusser = (c, m) => ziffern(511 & ~m).map(e => [c, e]);

function* wahl(liste, n, ab = 0) {
  if (!n) { yield []; return; }
  for (let i = ab; i <= liste.length - n; i++) for (const rest of wahl(liste, n - 1, i + 1)) yield [liste[i], ...rest];
}
const lebend = (K, paare) => paare.filter(([c, d]) => K.kand[c] & bit(d));

function letztes(K) {
  for (let u = 0; u < 27; u++) {
    const l = leere(K, u);
    if (l.length === 1 && anzahl(K.kand[l[0]]) === 1) return { u, felder: l, setzt: [l[0], ziffern(K.kand[l[0]])[0]], braucht: [] };
  }
}
const einzigeStelle = einheiten => K => {
  for (const u of einheiten) for (let d = 1; d <= 9; d++) {
    const s = stellen(K, u, d);
    if (s.length === 1) return { u, felder: s, setzt: [s[0], d], braucht: ohne(leere(K, u).filter(c => c !== s[0]), d) };
  }
};
function einzigeZahl(K) {
  for (let c = 0; c < 81; c++) if (!K.werte[c] && anzahl(K.kand[c]) === 1)
    return { felder: [c], setzt: [c, ziffern(K.kand[c])[0]], braucht: nichtAusser(c, K.kand[c]) };
}
function blockLinie(K) {
  for (let d = 1; d <= 9; d++) for (let u = 0; u < 27; u++) {
    const s = stellen(K, u, d);
    if (s.length < 2 || s.length > 3) continue;
    for (const fn of u >= 18 ? [zeile, c => 9 + spalte(c)] : [c => 18 + block(c)]) {
      const v = fn(s[0]);
      if (!s.every(c => fn(c) === v)) continue;
      const streicht = ohne(stellen(K, v, d).filter(c => !s.includes(c)), d);
      if (streicht.length) return { u, v, zahlen: [d], felder: s, streicht, braucht: ohne(leere(K, u).filter(c => !s.includes(c)), d) };
    }
  }
}
const nackt = n => K => {
  for (let u = 0; u < 27; u++) {
    const l = leere(K, u);
    if (l.length <= n) continue;
    for (const felder of wahl(l.filter(c => anzahl(K.kand[c]) <= n), n)) {
      const m = felder.reduce((a, c) => a | K.kand[c], 0);
      if (anzahl(m) !== n) continue;
      const zahlen = ziffern(m);
      const streicht = lebend(K, l.filter(c => !felder.includes(c)).flatMap(c => zahlen.map(d => [c, d])));
      if (streicht.length) return { u, zahlen, felder, streicht, braucht: felder.flatMap(c => nichtAusser(c, m)) };
    }
  }
};
const versteckt = n => K => {
  for (let u = 0; u < 27; u++) {
    const l = leere(K, u);
    if (l.length <= n) continue;
    const moeglich = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => { const k = stellen(K, u, d).length; return k > 0 && k <= n; });
    for (const zahlen of wahl(moeglich, n)) {
      const felder = l.filter(c => zahlen.some(d => K.kand[c] & bit(d)));
      if (felder.length !== n) continue;
      const streicht = lebend(K, felder.flatMap(c => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !zahlen.includes(d)).map(d => [c, d])));
      if (streicht.length) return { u, zahlen, felder, streicht, braucht: l.filter(c => !felder.includes(c)).flatMap(c => zahlen.map(d => [c, d])) };
    }
  }
};
const fisch = n => K => {
  for (let d = 1; d <= 9; d++) for (const [basis, quer, ab] of [[0, spalte, 9], [9, zeile, 0]]) {
    const linien = Array.from({ length: 9 }, (_, i) => basis + i).filter(u => { const k = stellen(K, u, d).length; return k > 1 && k <= n; });
    for (const us of wahl(linien, n)) {
      const felder = us.flatMap(u => stellen(K, u, d));
      const qs = [...new Set(felder.map(quer))].sort();
      if (qs.length !== n) continue;
      const streicht = ohne(qs.flatMap(q => stellen(K, ab + q, d)).filter(c => !felder.includes(c)), d);
      if (streicht.length) return { us, vs: qs.map(q => ab + q), zahlen: [d], felder, streicht,
        braucht: us.flatMap(u => ohne(leere(K, u).filter(c => !felder.includes(c)), d)) };
    }
  }
};
// Zwei Einheiten, in denen d nur zwei Stellen hat, über ein sich sehendes Paar verbunden:
// an einem der beiden freien Enden muss d stehen.
function kette(K) {
  for (let d = 1; d <= 9; d++) {
    const paare = [];
    for (let u = 0; u < 27; u++) { const s = stellen(K, u, d); if (s.length === 2) paare.push([u, s]); }
    for (const [[u, a], [v, b]] of wahl(paare, 2)) for (const [a1, a2] of [a, [a[1], a[0]]]) for (const [b1, b2] of [b, [b[1], b[0]]]) {
      if (new Set([a1, a2, b1, b2]).size < 4 || !sieht(a2, b1)) continue;
      const streicht = ohne(NACHBARN[a1].filter(c => c !== a2 && c !== b1 && c !== b2 && sieht(c, b2) && K.kand[c] & bit(d)), d);
      if (streicht.length) return { us: [u, v], zahlen: [d], felder: [a1, a2, b1, b2], streicht,
        braucht: [[u, a], [v, b]].flatMap(([w, s]) => ohne(leere(K, w).filter(c => !s.includes(c)), d)) };
    }
  }
}
const fluegel = n => K => {
  for (let p = 0; p < 81; p++) {
    if (anzahl(K.kand[p]) !== n) continue;
    const z2 = NACHBARN[p].filter(c => anzahl(K.kand[c]) === 2);
    for (const [a, b] of wahl(z2, 2)) {
      const g = K.kand[a] & K.kand[b];
      if (K.kand[a] === K.kand[b] || anzahl(g) !== 1) continue;
      if (n === 2 ? (g & K.kand[p]) || (K.kand[a] | K.kand[b]) !== (g | K.kand[p]) : (K.kand[a] | K.kand[b]) !== K.kand[p]) continue;
      const d = ziffern(g)[0];
      const streicht = ohne(NACHBARN[a].filter(c => c !== p && sieht(c, b) && (n === 2 || sieht(c, p)) && K.kand[c] & g), d);
      if (streicht.length) return { zahlen: [d], felder: [p, a, b], streicht, braucht: [p, a, b].flatMap(c => nichtAusser(c, K.kand[c])) };
    }
  }
};

// Lange Kette: „Stimmt der Anfang nicht, muss das Ende stimmen.“ Abwechselnd starke Verbindungen
// (nur zwei Plätze in einer Einheit oder nur zwei Zahlen im Feld) und schwache (beides zugleich geht nicht).
// Knoten = Feld * 10 + Zahl. Gesucht wird die kürzeste Kette mit höchstens KETTE_MAX starken Verbindungen.
const KETTE_MAX = 6;
function langeKette(K) {
  const stark = new Map(), schwach = new Map(), hat = (c, d) => K.kand[c] & bit(d);
  for (let c = 0; c < 81; c++) for (const d of ziffern(K.kand[c])) {
    const st = new Map(), n = anzahl(K.kand[c]);
    if (n === 2) st.set(c * 10 + ziffern(K.kand[c] & ~bit(d))[0], nichtAusser(c, K.kand[c]));
    for (const u of [zeile(c), 9 + spalte(c), 18 + block(c)]) {
      const s = stellen(K, u, d);
      if (s.length === 2) { const x = s[0] === c ? s[1] : s[0]; if (!st.has(x * 10 + d)) st.set(x * 10 + d, ohne(leere(K, u).filter(y => !s.includes(y)), d)); }
    }
    stark.set(c * 10 + d, st);
    schwach.set(c * 10 + d, [...NACHBARN[c].filter(x => hat(x, d)).map(x => x * 10 + d), ...ziffern(K.kand[c] & ~bit(d)).map(e => c * 10 + e)]);
  }
  const folgerung = (a, b) => {
    const [ca, da, cb, db] = [a / 10 | 0, a % 10, b / 10 | 0, b % 10];
    if (ca === cb) return da === db ? [] : ohneZahlen(K, ca, da, db);
    if (da === db) return ohne(NACHBARN[ca].filter(c => c !== cb && sieht(c, cb) && hat(c, da)), da);
    return sieht(ca, cb) ? lebend(K, [[ca, db], [cb, da]]) : [];
  };
  let best = null, grenze = KETTE_MAX;
  for (const a of stark.keys()) {
    // von: wahrer Knoten -> [falscher Knoten davor, wahrer Knoten davor]
    const von = new Map(), falsch = new Set([a]);
    let rand = [[a, null]];
    for (let tiefe = 1; tiefe <= grenze && rand.length; tiefe++) {
      const wahr = [];
      for (const [f, v] of rand) for (const w of stark.get(f).keys()) if (!von.has(w)) { von.set(w, [f, v]); wahr.push(w); }
      if (tiefe > 1) for (const w of wahr) {
        const streicht = folgerung(a, w);
        if (!streicht.length) continue;
        const glieder = []; for (let x = w; x !== null; x = von.get(x)[1]) glieder.unshift([von.get(x)[0], x]);
        if (new Set(glieder.flat()).size < glieder.length * 2) continue;
        best = { glieder, streicht }; grenze = tiefe - 1; break;
      }
      rand = [];
      for (const w of wahr) for (const f of schwach.get(w)) if (!falsch.has(f)) { falsch.add(f); rand.push([f, w]); }
    }
  }
  if (!best) return;
  const { glieder, streicht } = best;
  // Immer paarweise: hier nicht, also dort.
  return { kette: glieder.flat().map(k => k / 10 | 0), zahlen: glieder.flat().map(k => k % 10),
    felder: [...new Set(glieder.flat().map(k => k / 10 | 0))], streicht, braucht: glieder.flatMap(([f, w]) => stark.get(f).get(w)) };
}
const ohneZahlen = (K, c, ...ds) => ziffern(K.kand[c]).filter(d => !ds.includes(d)).map(d => [c, d]);

const reihe = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
export const TECHNIKEN = [
  { id: 'letztes', stufe: 1, finde: letztes },
  { id: 'stelleBlock', stufe: 1, finde: einzigeStelle(reihe(18, 27)) },
  { id: 'stelleLinie', stufe: 2, finde: einzigeStelle(reihe(0, 18)) },
  { id: 'einzigeZahl', stufe: 2, finde: einzigeZahl },
  { id: 'blockLinie', stufe: 3, finde: blockLinie },
  { id: 'nacktesPaar', stufe: 3, finde: nackt(2) },
  { id: 'verstecktesPaar', stufe: 3, finde: versteckt(2) },
  { id: 'nackterDrilling', stufe: 4, finde: nackt(3) },
  { id: 'versteckterDrilling', stufe: 4, finde: versteckt(3) },
  { id: 'xWing', stufe: 4, finde: fisch(2) },
  { id: 'nacktesQuartett', stufe: 4, finde: nackt(4) },
  { id: 'kette', stufe: 4, finde: kette },
  { id: 'xyWing', stufe: 4, finde: fluegel(2) },
  { id: 'xyzWing', stufe: 4, finde: fluegel(3) },
  { id: 'swordfish', stufe: 4, finde: fisch(3) },
  { id: 'langeKette', stufe: 5, finde: langeKette },
];

export function naechsterSchritt(K, bisStufe = 5) {
  for (const t of TECHNIKEN) {
    if (t.stufe > bisStufe) return null;
    const s = t.finde(K);
    if (s) return { technik: t.id, stufe: t.stufe, ...s };
  }
  return null;
}
export function wendeAn(K, s) {
  if (s.setzt) {
    const [c, d] = s.setzt;
    K.werte[c] = d; K.kand[c] = 0;
    for (const n of NACHBARN[c]) K.kand[n] &= ~bit(d);
  } else for (const [c, d] of s.streicht) K.kand[c] &= ~bit(d);
}
export function loeseMenschlich(gitter, bisStufe = 5) {
  const K = neuerZustand(gitter), schritte = [];
  let stufe = 0;
  while (K.werte.includes(0)) {
    const s = naechsterSchritt(K, bisStufe);
    if (!s) return { geloest: false, stufe, schritte, werte: K.werte };
    stufe = Math.max(stufe, s.stufe); schritte.push(s); wendeAn(K, s);
  }
  return { geloest: true, stufe, schritte, werte: K.werte };
}
export function stufeVon(gitter) { const r = loeseMenschlich(gitter); return r.geloest ? r.stufe : 0; }
