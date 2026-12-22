// Gitter: 81 Zahlen, 0 = leer. Einheiten 0–8 Zeilen, 9–17 Spalten, 18–26 Blöcke.
export const zeile = c => c / 9 | 0;
export const spalte = c => c % 9;
export const block = c => (c / 27 | 0) * 3 + (c % 9 / 3 | 0);

export const EINHEITEN = Array.from({ length: 27 }, (_, u) =>
  Array.from({ length: 81 }, (_, c) => c).filter(c => [zeile(c), 9 + spalte(c), 18 + block(c)][u / 9 | 0] === u));
export const NACHBARN = Array.from({ length: 81 }, (_, c) =>
  Array.from({ length: 81 }, (_, x) => x).filter(x => x !== c && (zeile(x) === zeile(c) || spalte(x) === spalte(c) || block(x) === block(c))));

export const lies = text => [...text].map(z => +z || 0);
export const anzahl = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

// Rückverfolgung über Bitmasken, immer am engsten Feld; bricht bei `grenze` Lösungen ab.
function suche(gitter, grenze, mischen) {
  const w = [...gitter], z = new Array(9).fill(0), s = new Array(9).fill(0), b = new Array(9).fill(0);
  for (let c = 0; c < 81; c++) if (w[c]) {
    const m = 1 << w[c] - 1;
    if ((z[zeile(c)] | s[spalte(c)] | b[block(c)]) & m) return { n: 0, erste: null };
    z[zeile(c)] |= m; s[spalte(c)] |= m; b[block(c)] |= m;
  }
  let n = 0, erste = null;
  (function rek() {
    let best = -1, maske = 0, wenig = 10;
    for (let c = 0; c < 81; c++) if (!w[c]) {
      const m = 511 & ~(z[zeile(c)] | s[spalte(c)] | b[block(c)]), k = anzahl(m);
      if (k < wenig) { best = c; maske = m; wenig = k; if (k < 2) break; }
    }
    if (best < 0) { n++; erste ??= [...w]; return; }
    let ziffern = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => maske & 1 << d - 1);
    if (mischen) ziffern = gemischt(ziffern);
    for (const d of ziffern) {
      const m = 1 << d - 1;
      w[best] = d; z[zeile(best)] |= m; s[spalte(best)] |= m; b[block(best)] |= m;
      rek();
      w[best] = 0; z[zeile(best)] ^= m; s[spalte(best)] ^= m; b[block(best)] ^= m;
      if (n >= grenze) return;
    }
  })();
  return { n, erste };
}
export const zaehle = (gitter, grenze = 2) => suche(gitter, grenze).n;
export const loese = gitter => suche(gitter, 1).erste;
export const zufallsLoesung = () => suche(new Array(81).fill(0), 1, true).erste;

export function gemischt(liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// Umformungen, die Eindeutigkeit, Stufe und die Punktsymmetrie der Vorgaben erhalten.
export function umformen(gitter) {
  const ziffer = [0, ...gemischt([1, 2, 3, 4, 5, 6, 7, 8, 9])];
  const reihenfolge = () => {
    const oben = gemischt([0, 1, 2]), mitte = Math.random() < .5 ? [3, 4, 5] : [5, 4, 3];
    const tausch = Math.random() < .5;
    const a = oben.map(i => tausch ? 6 + i : i), c = [...a].reverse().map(i => 8 - i);
    return [...a, ...mitte, ...c];
  };
  const zs = reihenfolge(), ss = reihenfolge(), kippen = Math.random() < .5;
  return gitter.map(g => Array.from({ length: 81 }, (_, c) => {
    const z = zs[zeile(c)], s = ss[spalte(c)];
    return ziffer[g[kippen ? s * 9 + z : z * 9 + s]];
  }));
}
