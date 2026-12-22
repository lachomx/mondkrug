// Stände mehrerer Geräte zusammenführen, ohne Netz und ohne Oberfläche.
// `z` zeigt immer die Summe aller Geräte. Der eigene Anteil ist z minus das, was in z.abgleich.fremd steht.
import { gueltigesSpiel } from './speicher.js';
import { neueId } from './spiel.js';

const STUFEN = [1, 2, 3, 4, 5], ZAEHLER = ['geloest', 'fehlerfrei'];
export const VORSATZ = 'mondkrug|';
const punkt = n => Number.isFinite(n) && n >= 0 ? n : 0;
const richtige = g => g.werte.filter((w, c) => w && w === g.loesung[c]).length;
const kuerzer = (a, b) => a && b ? Math.min(a, b) : a || b;
const lebt = (g, weg) => !!g && !g.fertig && !weg.has(g.id);

export function bereite(z) {
  z.abgleich ??= { geraet: neueId(), konto: null, fremd: {}, spielAm: 0 };
  if (z.spiel) z.spiel.id ??= neueId();
  z.erledigt ??= [];
  return z.abgleich;
}
const eigen = (z, lies) => Object.values(z.abgleich.fremd).reduce((s, f) => s - lies(f), lies(z));

// Woran man merkt, dass wirklich gespielt wurde. Uhr und Pause zählen nicht.
export const spur = ({ spiel: g }) => g ? JSON.stringify([g.id, g.werte, g.notizen, g.tipps, g.fehlerGesamt, g.aufgabe, g.fertig]) : '';

export function beitrag(z) {
  const a = bereite(z);
  return {
    v: 1, gesamt: eigen(z, x => x.gesamt),
    stufen: Object.fromEntries(STUFEN.map(s => [s, { ...Object.fromEntries(ZAEHLER.map(k => [k, eigen(z, x => x.stufen[s][k])])), best: z.stufen[s].best, zeit: z.stufen[s].zeit }])),
    sammlung: [...z.sammlung], erledigt: [...z.erledigt], spielAm: a.spielAm, spiel: z.spiel && !z.spiel.fertig ? structuredClone(z.spiel) : null,
  };
}

const lesbar = d => d?.v === 1 && Number.isFinite(d.gesamt) && STUFEN.every(s => d.stufen?.[s]) && Array.isArray(d.sammlung) && d.sammlung.length === 30;

// Arbeitet die Zeilen des Kontos in z ein. Liefert true, wenn das laufende Rätsel getauscht wurde.
export function vereine(z, zeilen, { konto, mitSpiel = true }) {
  const a = bereite(z), gut = zeilen.filter(r => typeof r?.id === 'string' && r.id.startsWith(VORSATZ) && lesbar(r.data)).map(r => ({ geraet: r.id.slice(VORSATZ.length), d: r.data }));
  const zaehle = lies => {
    const selbst = gut.find(r => r.geraet === a.geraet);
    return Math.max(eigen(z, lies), selbst ? punkt(lies(selbst.d)) : 0);
  };
  const meins = { gesamt: zaehle(x => x.gesamt), stufen: Object.fromEntries(STUFEN.map(s => [s, Object.fromEntries(ZAEHLER.map(k => [k, zaehle(x => x.stufen[s][k])]))])) };
  if (a.konto !== konto) { a.fremd = {}; a.konto = konto; }
  for (const { geraet, d } of gut) {
    for (const s of STUFEN) { const t = z.stufen[s], n = d.stufen[s]; t.best = Math.max(t.best, punkt(n.best)); t.zeit = kuerzer(t.zeit, punkt(n.zeit)); }
    z.sammlung = z.sammlung.map((h, i) => Math.max(h, [0, 1, 2].includes(d.sammlung[i]) ? d.sammlung[i] : 0));
    if (Array.isArray(d.erledigt)) z.erledigt = [...new Set([...d.erledigt.filter(i => typeof i === 'string'), ...z.erledigt])].slice(-60);
    if (geraet === a.geraet) continue;
    const alt = a.fremd[geraet];
    a.fremd[geraet] = {
      gesamt: Math.max(punkt(d.gesamt), alt?.gesamt || 0),
      stufen: Object.fromEntries(STUFEN.map(s => [s, Object.fromEntries(ZAEHLER.map(k => [k, Math.max(punkt(d.stufen[s][k]), alt?.stufen[s][k] || 0)]))])),
    };
  }
  const summe = lies => Object.values(a.fremd).reduce((n, f) => n + lies(f), lies(meins));
  z.gesamt = summe(x => x.gesamt);
  for (const s of STUFEN) for (const k of ZAEHLER) z.stufen[s][k] = summe(x => x.stufen[s][k]);
  return mitSpiel && waehleSpiel(z, gut);
}

function waehleSpiel(z, gut) {
  const a = z.abgleich, weg = new Set(z.erledigt);
  let best = lebt(z.spiel, weg) ? { g: z.spiel, am: a.spielAm } : null;
  for (const { geraet, d } of gut) {
    const g = d.spiel;
    if (geraet === a.geraet || typeof g?.id !== 'string' || !gueltigesSpiel(g) || !lebt(g, weg)) continue;
    const am = punkt(d.spielAm), mehr = best?.g.id === g.id ? richtige(g) - richtige(best.g) : 0;
    if (!best || mehr > 0 || mehr === 0 && am > best.am) best = { g, am };
  }
  if (best?.g === z.spiel) return false;
  if (!best) { if (!z.spiel || z.spiel.fertig) return false; z.spiel = null; return true; }
  z.spiel = structuredClone(best.g); a.spielAm = best.am;
  if (!z.spiel.aufgabe) z.spiel.pause = true;
  return true;
}
