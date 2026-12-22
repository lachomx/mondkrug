import { neuerStand } from './spiel.js';
export const SCHLUESSEL = 'mondkrug.v1';

const liste = (l, n) => Array.isArray(l) && l.length === n;
export const gueltigesSpiel = g => ['start', 'loesung', 'werte', 'notizen', 'gewertet', 'aufgedeckt'].every(k => liste(g?.[k], 81)) && liste(g.einheiten, 27) && Array.isArray(g.verlauf);
const gueltig = z => z && z.v === 1 && Number.isFinite(z.gesamt) && z.stufen?.[5] && z.folge?.[5] && z.einstellungen && liste(z.sammlung, 30) && Array.isArray(z.letzteAufgaben) &&
  (z.spiel === null || gueltigesSpiel(z.spiel));

export function lade(ablage = globalThis.localStorage) {
  let text = null;
  try {
    text = ablage.getItem(SCHLUESSEL);
    if (text === null) return neuerStand();
    const z = JSON.parse(text);
    if (gueltig(z)) return z;
  } catch { /* unten: frischer Start */ }
  try { if (text !== null) ablage.setItem(SCHLUESSEL + '.kaputt', text); } catch { /* Speicher gesperrt */ }
  return neuerStand();
}
export function sichere(z, ablage = globalThis.localStorage) {
  try { ablage.setItem(SCHLUESSEL, JSON.stringify(z)); return true; } catch { return false; }
}
