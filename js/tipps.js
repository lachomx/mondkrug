// Macht aus den Schritten des Lösers eine Erklärung. Die gesuchte Zahl heißt im Text ★.
import { NACHBARN } from './sudoku.js';
import { neuerZustand, naechsterSchritt, wendeAn } from './techniken.js';

const LAGE = ['oben links', 'oben in der Mitte', 'oben rechts', 'links in der Mitte', 'ganz in der Mitte', 'rechts in der Mitte', 'unten links', 'unten in der Mitte', 'unten rechts'];
const ort = u => u < 9 ? `Zeile ${u + 1}` : u < 18 ? `Spalte ${u - 8}` : `im Block ${LAGE[u - 18]}`;
const inOrt = u => u < 18 ? `In ${ort(u)}` : 'I' + ort(u).slice(1);
const orte = us => (us[0] < 9 ? 'Zeilen ' : 'Spalten ') + liste(us.map(u => u % 9 + 1));
const liste = l => l.length < 2 ? `${l[0]}` : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`;
const WORT = { 2: 'zwei', 3: 'drei', 4: 'vier' };

const nackt = (s, z) => `${inOrt(s.u)} haben die ${WORT[s.felder.length]} markierten Felder zusammen nur ${WORT[s.felder.length]} Möglichkeiten: ${liste(z)}. Damit sind diese Felder belegt, und in den übrigen Feldern ${s.u < 9 ? 'der Zeile' : s.u < 18 ? 'der Spalte' : 'des Blocks'} fallen die Zahlen weg.`;
const versteckt = (s, z) => `${inOrt(s.u)} passen ${liste(z)} nur noch in die ${WORT[s.felder.length]} markierten Felder. Für andere Zahlen ist dort kein Platz mehr.`;
const fisch = (s, z) => `In den ${orte(s.us)} kann ${z[0]} nur in den ${orte(s.vs)} stehen. Egal, wie es ausgeht: Diese ${s.vs[0] < 9 ? 'Zeilen' : 'Spalten'} bekommen ihre ${z[0]} von dort. In ihren übrigen Feldern fällt ${z[0]} weg.`;

const TEXTE = {
  letztes: ['Letztes freies Feld', s => `${inOrt(s.u)} fehlt nur noch dieses eine Feld. Welche Zahl fehlt dort?`],
  stelleBlock: ['Nur ein Platz im Block', (s, z, mehr) => `${inOrt(s.u)} gibt es eine Zahl, die nur noch hier hinpasst. In allen anderen freien Feldern des Blocks scheidet sie aus${mehr ? ', auch durch die Schritte davor' : ', weil sie dort schon in der Zeile oder Spalte steht'}.`],
  stelleLinie: ['Nur ein Platz in der Reihe', (s, z, mehr) => `${inOrt(s.u)} gibt es eine Zahl, die nur noch hier hinpasst. In allen anderen freien Feldern dort scheidet sie aus${mehr ? ', auch durch die Schritte davor' : '. Schau in die Blöcke und die kreuzenden Reihen'}.`],
  einzigeZahl: ['Nur eine Zahl möglich', (s, z, mehr) => `Geh für dieses Feld alle Zahlen durch. Was schon in der Zeile, der Spalte oder dem Block steht, fällt weg${mehr ? ', dazu alles aus den Schritten davor' : ''}. Eine einzige bleibt übrig.`],
  blockLinie: ['Block und Reihe', (s, z) => `${inOrt(s.u)} kann ${z[0]} nur in den markierten Feldern stehen. Die liegen alle ${s.v < 18 ? 'in ' : ''}${ort(s.v)}. Also fällt ${z[0]} dort in den übrigen Feldern weg.`],
  nacktesPaar: ['Paar', nackt], nackterDrilling: ['Drilling', nackt], nacktesQuartett: ['Vierling', nackt],
  verstecktesPaar: ['Verstecktes Paar', versteckt], versteckterDrilling: ['Versteckter Drilling', versteckt],
  xWing: ['X-Wing', fisch], swordfish: ['Swordfish', fisch],
  kette: ['Kette aus vier Feldern', (s, z) => `${inOrt(s.us[0])} und ${ort(s.us[1]).replace(/^(Z|S)/, 'in $1')} gibt es für ${z[0]} jeweils nur zwei Plätze. Die zwei markierten Felder ohne Buchstaben liegen in derselben Reihe oder im selben Block, also ist höchstens eines davon ${z[0]}. Darum steht ${z[0]} in A oder in B. Felder, die mit A und mit B eine Reihe oder einen Block teilen, scheiden aus.`],
  langeKette: ['Lange Kette', langeKette],
  xyWing: ['XY-Wing', (s, z) => `In A, B und C sind je zwei Zahlen möglich. Egal, welche in A stimmt: B oder C wird dann ${z[0]}. Felder, die mit B und mit C eine Reihe oder einen Block teilen, können also nicht ${z[0]} sein.`],
  xyzWing: ['XYZ-Wing', (s, z) => `In A sind drei Zahlen möglich, in B und C je zwei davon, ${z[0]} ist immer dabei. Ist A nicht ${z[0]}, bleibt in B oder in C nur ${z[0]} übrig. Ein Feld, das mit allen dreien eine Reihe oder einen Block teilt, kann also nicht ${z[0]} sein.`],
};

// Die Glieder der langen Kette heißen A, B, C … in der Reihenfolge, in der der Text sie nennt.
const buchstaben = s => { const f = [...new Set(s.kette)]; return s.kette.map(c => 'ABCDEFGHIJ'[f.indexOf(c)]); };
function langeKette(s, z) {
  const b = buchstaben(s), n = s.kette.length - 1, [a, e] = [b[0], b[n]];
  const glied = i => s.kette[i] === s.kette[i + 1] ? `steht dort ${z[i + 1]}` : `steht ${z[i + 1]} in ${b[i + 1]}`;
  let start = `Angenommen, in ${a} steht nicht ${z[0]}. Dann ${glied(0)}. `;
  for (let i = 2; i < n; i += 2) start += `Dadurch geht in ${b[i]} keine ${z[i]}, also ${glied(i)}. `;
  if (a === e) return start + `In ${a} steht also auf jeden Fall ${z[0]} oder ${z[n]}. Alles andere fällt dort weg.`;
  if (s.zahlen[0] === s.zahlen[n]) return start + `Also steht ${z[0]} in ${a} oder in ${e}. Felder, die mit ${a} und mit ${e} eine Reihe oder einen Block teilen, scheiden für ${z[0]} aus.`;
  const weg = s.streicht.map(([c]) => c === s.kette[0] ? `${z[n]} in ${a}` : `${z[0]} in ${e}`);
  return start + `Also steht ${z[0]} in ${a} oder ${z[n]} in ${e}. ${a} und ${e} teilen eine Reihe oder einen Block. Darum ${weg.length > 1 ? 'fallen' : 'fällt'} ${liste(weg)} weg: Sonst ginge keins von beiden.`;
}

// Felder, die der Text beim Buchstaben nennt.
const MARKEN = { kette: ['A', '', '', 'B'], xyWing: ['A', 'B', 'C'], xyzWing: ['A', 'B', 'C'] };

// `werte` darf nur richtige Zahlen enthalten (0 = leer oder falsch).
export function berechneTipp(werte) {
  const K = neuerZustand(werte), schritte = [], grund = new Map();
  let s;
  while ((s = naechsterSchritt(K)) && !s.setzt) {
    for (const [c, d] of s.streicht) grund.set(c * 10 + d, schritte.length);
    schritte.push(s); wendeAn(K, s);
  }
  if (!s) return null;
  // Rückwärts nur die Streichungen behalten, auf denen die Lösung wirklich beruht.
  const noetig = new Set();
  (function verfolge(x) {
    for (const [c, d] of x.braucht) {
      if (werte[c] || NACHBARN[c].some(n => werte[n] === d)) continue;
      const i = grund.get(c * 10 + d);
      if (i !== undefined && !noetig.has(i)) { noetig.add(i); verfolge(schritte[i]); }
    }
  })(s);
  const [feld, zahl] = s.setzt;
  const kette = [...[...noetig].sort((a, b) => a - b).map(i => schritte[i]), s];
  return { feld, zahl, schritte: kette.map((x, i) => {
    const [titel, text] = TEXTE[x.technik];
    return { technik: x.technik, titel, felder: x.felder, streicht: x.streicht, noetig: true, marken: x.kette ? x.felder.map(c => buchstaben(x)[x.kette.indexOf(c)] || '') : MARKEN[x.technik],
      text: text(x, (x.zahlen || []).map(d => d === zahl ? '★' : d), i > 0) };
  }) };
}
