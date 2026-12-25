// Belohnung: Eine Welle läuft über die fertigen Felder, dazu Konfetti aus Glasursplittern.
// Alles liegt über der App und fängt keine Eingaben ab. Bei „Bewegung reduzieren“ passiert nichts.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const FARBEN = ['--seladon', '--stern', '--glasur', '--gold', '--gold'];
export const WELLE = 900, SCHRITT = 55; // ms je Feld, ms Abstand zum nächsten

const flaeche = document.createElement('canvas'); flaeche.id = 'konfetti'; flaeche.setAttribute('aria-hidden', 'true'); flaeche.hidden = true;
document.body.append(flaeche);
const stift = flaeche.getContext('2d');
let teile = [], bild = 0, zuletzt = 0, uhren = new Set();

function male(jetzt) {
  const dt = Math.min(40, jetzt - zuletzt) / 1000; zuletzt = jetzt;
  stift.clearRect(0, 0, innerWidth, innerHeight);
  teile = teile.filter(t => (t.alter += dt) < t.dauer && t.y < innerHeight + 30);
  for (const t of teile) {
    t.vy += 900 * dt; const brems = Math.exp(-t.luft * dt); t.vx *= brems; t.vy *= brems;
    t.x += (t.vx + Math.sin(t.alter * 5 + t.phase) * 22) * dt; t.y += t.vy * dt; t.w += t.dreh * dt;
    stift.save(); stift.translate(t.x, t.y); stift.rotate(t.w); stift.scale(1, Math.cos(t.alter * t.kipp + t.phase));
    stift.globalAlpha = Math.min(1, (t.dauer - t.alter) / .45); stift.fillStyle = t.farbe;
    stift.beginPath(); t.form.forEach(([x, y], i) => stift[i ? 'lineTo' : 'moveTo'](x * t.g, y * t.g)); stift.fill(); stift.restore();
  }
  if (teile.length) bild = requestAnimationFrame(male); else { bild = 0; flaeche.hidden = !uhren.size; }
}
const zwischen = (a, b) => a + Math.random() * (b - a);
// Splitter wie von einer Schale: unregelmäßige Drei- und Vierecke
const splitter = () => { const n = Math.random() < .4 ? 3 : 4, a = zwischen(0, 6); return Array.from({ length: n }, (_, i) => { const w = a + (i + zwischen(-.2, .2)) / n * 2 * Math.PI, r = zwischen(.6, 1); return [Math.cos(w) * r, Math.sin(w) * r * .75]; }); };
function wirf(x, y, zahl, { richtung = -90, streuung = 70, kraft = [220, 520], dauer = [1.1, 1.9], groesse = [4, 8] } = {}) {
  const stil = getComputedStyle(document.documentElement), farben = FARBEN.map(f => stil.getPropertyValue(f).trim());
  for (let i = 0; i < zahl; i++) {
    const w = (richtung + zwischen(-streuung, streuung)) * Math.PI / 180, v = zwischen(...kraft);
    teile.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, luft: zwischen(1.2, 2.2), w: zwischen(0, 6), dreh: zwischen(-7, 7), kipp: zwischen(4, 10), phase: zwischen(0, 6), alter: 0, dauer: zwischen(...dauer), g: zwischen(...groesse), farbe: farben[Math.random() * farben.length | 0], form: splitter() });
  }
  if (bild) return;
  const f = Math.min(2, devicePixelRatio || 1);
  flaeche.width = innerWidth * f; flaeche.height = innerHeight * f; stift.setTransform(f, 0, 0, f, 0, 0);
  flaeche.hidden = false; zuletzt = performance.now(); bild = requestAnimationFrame(male);
}
const spaeter = (f, ms) => { const u = setTimeout(() => { uhren.delete(u); f(); }, ms); uhren.add(u); };
const wellen = new WeakMap();

// felder: [[Element, Abstand vom gesetzten Feld]…]. konfetti: Splitter je Feld, 0 = nur die Welle.
export function welle(felder, konfetti = 0) {
  if (ruhig.matches) return;
  for (const [b, weit] of felder) {
    clearTimeout(wellen.get(b)); b.style.setProperty('--warten', weit * SCHRITT + 'ms'); b.classList.add('glanz');
    wellen.set(b, setTimeout(() => b.classList.remove('glanz'), weit * SCHRITT + WELLE + 20));
    if (konfetti) spaeter(() => { const r = b.getBoundingClientRect(); wirf(r.x + r.width / 2, r.y + r.height / 2, konfetti, { groesse: [r.width / 9, r.width / 5], kraft: [r.width * 5, r.width * 12] }); }, weit * SCHRITT);
  }
}
export function plus(b, punkte) {
  if (ruhig.matches || !punkte) return;
  const r = b.getBoundingClientRect(), p = document.createElement('span'); p.className = 'plus'; p.setAttribute('aria-hidden', 'true'); p.textContent = `+${punkte.toLocaleString('de-DE')}`;
  document.body.append(p); const halb = p.offsetWidth / 2 + 12;
  p.style.left = Math.min(innerWidth - halb, Math.max(halb, r.x + r.width / 2)) + 'px'; p.style.top = Math.max(70, r.y) + 'px'; spaeter(() => p.remove(), 1400);
}
// Rätsel gelöst: Salven aus beiden unteren Ecken, danach Regen von oben. Insgesamt gut vier Sekunden.
export function finale() {
  if (ruhig.matches) return;
  const b = innerWidth, h = innerHeight, k = Math.sqrt(h) * 48, gross = { dauer: [2.2, 3.4], groesse: [5, 10], streuung: 22, kraft: [k * .55, k] };
  for (const [ms, n] of [[0, 55], [450, 40], [950, 40]]) spaeter(() => { wirf(0, h, n, { ...gross, richtung: -65 }); wirf(b, h, n, { ...gross, richtung: -115 }); }, ms);
  for (let i = 0; i < 14; i++) spaeter(() => wirf(zwischen(0, b), -10, 4, { ...gross, richtung: 90, streuung: 60, kraft: [40, 160] }), 700 + i * 110);
}
export function aufraeumen() {
  uhren.forEach(clearTimeout); uhren.clear(); cancelAnimationFrame(bild); bild = 0; teile = []; flaeche.hidden = true;
  document.querySelectorAll('.plus').forEach(p => p.remove());
}
