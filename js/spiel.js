// Spielregeln ohne Oberfläche. Alles steckt in einem JSON-tauglichen Stand `z`.
import { RAETSEL } from './raetsel.js';
import { NACHBARN, EINHEITEN, umformen, loese, lies, gemischt } from './sudoku.js';
import { berechneTipp } from './tipps.js';
import { rang } from './fortschritt.js';

export const STUFEN = [null,
  { name: 'Anfänger', punkte: 10 }, { name: 'Fortgeschrittene', punkte: 20 }, { name: 'Semi-Profi', punkte: 35 },
  { name: 'Profi', punkte: 70 }, { name: 'Großmeister', punkte: 150 }];
export const AUFGABEN = ['klang', 'paare', 'sterne', 'scherben', 'steine', 'wort', 'zwilling', 'atem', 'dehnen', 'weitblick'];
export const TIPP_ABSTAND = 10 * 60000, MAX_TIPPS = 3, MAX_FEHLER = 3;
const RUHE = 5 * 60000, SPRUNG = 5000;
// Einheit je Stufe: ab Semi-Profi 3, sonst brächte diese Stufe je Minute weniger als Fortgeschrittene (simulation.mjs).
const BONUS = { einheit: [0, 2, 2, 3, 3, 3], fehlerfrei: 10, tipp: 3 }; // jeweils mal Grundpunkte

export const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export const neuerStand = () => ({
  v: 1, name: null, einstellungen: { ton: true, design: 'auto' }, gesamt: 0,
  stufen: Object.fromEntries([1, 2, 3, 4, 5].map(s => [s, { geloest: 0, fehlerfrei: 0, best: 0, zeit: 0 }])),
  folge: { 1: [], 2: [], 3: [], 4: [], 5: [] }, sammlung: new Array(30).fill(0), letzteAufgaben: [], spiel: null,
});

// Gelöste und verworfene Rätsel: Der Abgleich holt sie nicht von einem anderen Gerät zurück.
const erledige = z => { if (z.spiel?.id) z.erledigt = [...(z.erledigt || []).filter(i => i !== z.spiel.id), z.spiel.id].slice(-60); };

export function starte(z, stufe) {
  erledige(z);
  if (!z.folge[stufe].length) z.folge[stufe] = gemischt(RAETSEL[stufe].map((_, i) => i));
  const nr = z.folge[stufe].pop();
  const [start] = umformen([lies(RAETSEL[stufe][nr])]);
  z.spiel = {
    id: neueId(), stufe, nr, start, loesung: loese(start), werte: [...start], notizen: new Array(81).fill(0),
    gewertet: new Array(81).fill(false), aufgedeckt: new Array(81).fill(false), einheiten: new Array(27).fill(false),
    fehlerListe: {}, fehler: 0, fehlerGesamt: 0, punkte: 0, serie: 0,
    tipps: 1, tippUhr: TIPP_ABSTAND, tipp: null, zeit: 0, ruhe: 0,
    pause: false, aufgabe: null, verlauf: [], fertig: false, bilanz: null, stueck: null,
  };
}

export const spielbar = g => !!g && !g.pause && !g.aufgabe && !g.fertig;
export const multiplikator = g => Math.min(20, 10 + Math.max(0, g.serie)) / 10;
const stimmt = (g, c) => g.werte[c] === g.loesung[c];
export const istFalsch = (g, c) => g.werte[c] > 0 && !stimmt(g, c);
export function fehlend(g) {
  const n = new Array(10).fill(9); n[0] = 0;
  for (let c = 0; c < 81; c++) if (stimmt(g, c)) n[g.werte[c]]--;
  return n;
}
export const regung = z => { if (z.spiel) z.spiel.ruhe = 0; };

function greifbar(z) { if (!spielbar(z.spiel)) return null; regung(z); return z.spiel; }
const merke = (g, felder) => g.verlauf.push(felder.map(c => [c, g.werte[c], g.notizen[c]]));
const plus = (z, p) => { z.spiel.punkte += p; z.gesamt += p; };

// Liefert, was passiert ist: null | 'richtig' | 'falsch' | 'aufgabe' | 'fertig'
export function setze(z, c, d) {
  const g = greifbar(z);
  if (!g || g.start[c] || stimmt(g, c) || g.werte[c] === d) return null;
  return d === g.loesung[c] ? trageEin(z, c, false) : verfehle(z, c, d);
}
function verfehle(z, c, d) {
  const g = z.spiel, bit = 1 << d - 1;
  merke(g, [c]); g.werte[c] = d; g.notizen[c] = 0;
  if (g.fehlerListe[c] & bit) return 'falsch';
  g.fehlerListe[c] |= bit; g.fehler++; g.fehlerGesamt++; g.serie = 0;
  if (g.fehler < MAX_FEHLER) return 'falsch';
  g.aufgabe = { typ: waehle(z), gewechselt: false };
  return 'aufgabe';
}
function trageEin(z, c, perTipp) {
  const g = z.spiel, d = g.loesung[c], bit = 1 << d - 1, basis = STUFEN[g.stufe].punkte;
  const nachbarn = NACHBARN[c].filter(n => g.notizen[n] & bit);
  merke(g, [c, ...nachbarn]);
  for (const n of nachbarn) g.notizen[n] &= ~bit;
  g.werte[c] = d; g.notizen[c] = 0;
  if (perTipp) g.aufgedeckt[c] = true;
  const verdient = !g.gewertet[c] && !g.aufgedeckt[c];
  if (verdient) { plus(z, Math.round(basis * multiplikator(g))); g.serie++; }
  g.gewertet[c] = true;
  g.neueEinheiten = [];
  EINHEITEN.forEach((e, u) => {
    if (g.einheiten[u] || !e.includes(c) || !e.every(x => stimmt(g, x))) return;
    g.einheiten[u] = true;
    if (!g.aufgedeckt[c]) { plus(z, BONUS.einheit[g.stufe] * basis); g.neueEinheiten.push(u); }
  });
  if (g.tipp?.feld === c) g.tipp = null;
  if (!g.werte.every((_, x) => stimmt(g, x))) return 'richtig';
  beende(z); return 'fertig';
}
function beende(z) {
  const g = z.spiel, basis = STUFEN[g.stufe].punkte, s = z.stufen[g.stufe], sauber = !g.fehlerGesamt;
  const vorher = rang(z.gesamt - g.punkte).nr;
  erledige(z); g.fertig = true; g.tipp = null; g.verlauf = [];
  g.bilanz = { zahlen: g.punkte, fehlerfrei: sauber ? BONUS.fehlerfrei * basis : 0, tipps: g.tipps * BONUS.tipp * basis };
  plus(z, g.bilanz.fehlerfrei + g.bilanz.tipps);
  g.bilanz.rekord = s.geloest > 0 && g.punkte > s.best;
  g.bilanz.neuerRang = rang(z.gesamt).nr > vorher ? rang(z.gesamt).name : null;
  s.geloest++; if (sauber) s.fehlerfrei++;
  s.best = Math.max(s.best, g.punkte); s.zeit = s.zeit ? Math.min(s.zeit, g.zeit) : g.zeit;
  const regal = Array.from({ length: 6 }, (_, i) => (g.stufe - 1) * 6 + i);
  const neu = regal.find(i => !z.sammlung[i]), matt = regal.find(i => z.sammlung[i] === 1);
  const nr = neu ?? (sauber ? matt : undefined);
  if (nr !== undefined) { z.sammlung[nr] = sauber ? 2 : 1; g.stueck = { nr, neu: neu !== undefined, gold: sauber }; }
}

export function notiere(z, c, d) {
  const g = greifbar(z);
  if (!g || g.werte[c]) return false;
  merke(g, [c]); g.notizen[c] ^= 1 << d - 1; return true;
}
export function loesche(z, c) {
  const g = greifbar(z);
  if (!g || g.start[c] || !(g.werte[c] || g.notizen[c])) return false;
  merke(g, [c]); g.werte[c] = 0; g.notizen[c] = 0; return true;
}
export function zurueck(z) {
  const g = greifbar(z), alt = g?.verlauf.pop();
  if (!alt) return null;
  for (const [c, w, n] of alt) { g.werte[c] = w; g.notizen[c] = n; }
  return alt[0][0];
}
export function pause(z, an) { const g = z.spiel; if (g && !g.fertig && !g.aufgabe) { g.pause = an; g.ruhe = 0; } }

export function tipp(z) {
  const g = greifbar(z);
  if (!g) return null;
  if (g.tipp) return g.tipp;
  if (!g.tipps) return null;
  const t = berechneTipp(g.werte.map((w, c) => stimmt(g, c) ? w : 0));
  if (!t) return null;
  g.tipps--; return g.tipp = t;
}
export function deckeAuf(z) { const g = greifbar(z); return g?.tipp ? trageEin(z, g.tipp.feld, true) : null; }

function waehle(z) {
  const typ = gemischt(AUFGABEN.filter(a => !z.letzteAufgaben.includes(a)))[0];
  z.letzteAufgaben = [...z.letzteAufgaben, typ].slice(-4);
  return typ;
}
export function wechsleAufgabe(z) {
  const a = z.spiel?.aufgabe;
  if (!a || a.gewechselt) return false;
  a.typ = waehle(z); a.gewechselt = true; return true;
}
export function aufgabeGeschafft(z) { const g = z.spiel; if (g?.aufgabe) { g.aufgabe = null; g.fehler = 0; g.ruhe = 0; } }

// Aktive Spielzeit. Die Oberfläche ruft das nur bei sichtbarer App ohne offenen Dialog auf.
export function tick(z, ms) {
  const g = z.spiel;
  if (!spielbar(g)) return;
  if (g.ruhe >= RUHE) { g.pause = true; g.ruhe = 0; return; }
  ms = Math.min(ms, SPRUNG);
  g.ruhe += ms; g.zeit += ms;
  if (g.tipps >= MAX_TIPPS) { g.tippUhr = TIPP_ABSTAND; return; }
  g.tippUhr -= ms;
  if (g.tippUhr <= 0) { g.tipps++; g.tippUhr = g.tipps < MAX_TIPPS ? g.tippUhr + TIPP_ABSTAND : TIPP_ABSTAND; }
}
