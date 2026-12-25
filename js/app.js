import * as S from './spiel.js';
import { lade, sichere, SCHLUESSEL } from './speicher.js';
import { rang, GEFAESSE } from './fortschritt.js';
import { NACHBARN, EINHEITEN, zeile, spalte } from './sudoku.js';
import { AUFGABEN } from './aufgaben.js';
import { klang, schalte } from './ton.js';
import { welle, plus as zeigePlus, finale, aufraeumen } from './feier.js';
import { bereite, spur } from './abgleich.js';
import { verbinde, melde, trenne, gleicheAb, plane, konto, lage } from './konto.js';

const $ = s => document.querySelector(s);
const el = Object.fromEntries([...document.querySelectorAll('[id]')].map(e => [e.id, e]));
const zahl = n => n.toLocaleString('de-DE');
const dauer = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
const lang = ms => { const m = Math.round(ms / 60000); return m < 1 ? 'unter 1 Minute' : m === 1 ? '1 Minute' : `${m} Minuten`; };
const bild = (nr, gold) => `bilder/${String(nr).padStart(2, '0')}${gold ? 'g' : ''}.webp`;
const sicher = t => { const d = document.createElement('i'); d.textContent = t; return d.innerHTML; };
const INFO = [null, 'Zum Reinkommen', 'Genauer hinschauen', 'Paare und Ausschluss', 'Drillinge, X-Wing und Flügel', 'Lange Ketten, viel Geduld'];

let z = lade(), ansicht = 'start', wahl = 40, notizmodus = false, schritt = 0, stopp = null, nachklang = false;
bereite(z); let letzteSpur = spur(z);

function speichern() {
  const neu = spur(z);
  if (neu !== letzteSpur) { letzteSpur = neu; z.abgleich.spielAm = Date.now(); plane(); }
  el.warnung.hidden = sichere(z); el.warnung.textContent = 'Dein Spielstand lässt sich gerade nicht speichern. Vielleicht ist der Speicher voll oder das Fenster ist privat.';
}
const sag = t => { el.ansage.textContent = ''; requestAnimationFrame(() => el.ansage.textContent = t); };

// ---------- Ansichten
function zeige(neu) {
  if (ansicht === 'spiel' && neu !== 'spiel') { S.pause(z, true); beendeAufgabe(); }
  ansicht = neu; aufraeumen();
  for (const a of ['start', 'spiel', 'sammlung']) el[a].hidden = a !== neu;
  ({ start: maleStart, spiel: maleSpiel, sammlung: maleSammlung })[neu]();
  scrollTo(0, 0); speichern();
}
function design() {
  const d = z.einstellungen.design, dunkel = d === 'dunkel' || d === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.design = dunkel ? 'dunkel' : 'hell';
  $('meta[name=theme-color]').content = dunkel ? '#11191A' : '#F1F4F3';
  schalte(z.einstellungen.ton);
}
const laeuft = () => z.spiel && !z.spiel.fertig;

function maleStart() {
  el.gruss.textContent = z.name ? `Schön, dass du da bist, ${z.name}.` : 'Schön, dass du da bist.';
  el.hinweis.hidden = !lage.abgelaufen;
  el.weiter.hidden = !laeuft();
  if (laeuft()) el.weiter.textContent = `${S.STUFEN[z.spiel.stufe].name} weiterspielen`;
  el.stufen.innerHTML = [1, 2, 3, 4, 5].map(s => { const t = z.stufen[s];
    return `<li><button class="reihe" data-stufe="${s}"><span><b>${S.STUFEN[s].name}</b><small>${INFO[s]}</small></span><small>${t.geloest ? `${t.geloest} gelöst<br>Bestwert ${zahl(t.best)}` : ''}</small></button></li>`; }).join('');
  const r = rang(z.gesamt);
  el.rangname.textContent = r.name;
  el.rangtext.textContent = `${zahl(z.gesamt)} Punkte, ${z.sammlung.filter(Boolean).length} von 30 Gefäßen`;
  $('#zurSammlung .balken i').style.transform = `scaleX(${r.naechster ? r.naechster.anteil : 1})`;
}
async function neuesRaetsel(stufe) {
  if (laeuft() && !await frage('Neues Rätsel anfangen?', 'Dein angefangenes Rätsel geht dabei verloren. Die Punkte behältst du.', 'Neu anfangen')) return;
  beendeAufgabe(); S.starte(z, stufe); wahl = z.spiel.start.indexOf(0); notizmodus = false; zeige('spiel');
}

// ---------- Spielfeld
const felder = Array.from({ length: 81 }, (_, c) => {
  const b = document.createElement('button'); b.dataset.c = c; b.tabIndex = -1; return b;
});
felder.forEach((b, c) => { b.id = 'f' + c; el.feld.append(b); });
for (let d = 1; d <= 9; d++) el.ziffern.insertAdjacentHTML('beforeend', `<button data-d="${d}">${d}<small></small></button>`);
el.ziffern.insertAdjacentHTML('beforeend', `<button id="loeschen" aria-label="Löschen"><svg><use href="#i-weg"/></svg></button>`);
el.loeschen = $('#loeschen');

function maleSpiel() {
  const g = z.spiel; if (!g) return zeige('start');
  const verdeckt = g.pause || !!g.aufgabe, w = verdeckt ? 0 : g.werte[wahl], t = verdeckt ? null : g.tipp, zuTipp = el.tipp.dataset.zu === '1';
  schritt = Math.min(schritt, t ? t.schritte.length - 1 : 0);
  const s = zuTipp ? null : t?.schritte[schritt], letzter = t && schritt === t.schritte.length - 1;
  el.stufenname.textContent = S.STUFEN[g.stufe].name;
  el.punkte.textContent = zahl(g.punkte);
  el.mal.textContent = `×${S.multiplikator(g).toLocaleString('de-DE', { minimumFractionDigits: 1 })}`;
  [...el.fehler.querySelectorAll('i')].forEach((p, i) => p.classList.toggle('voll', i < g.fehler));
  el.fehler.querySelector('u').textContent = `${g.fehler} von 3`;
  felder.forEach((b, c) => {
    const v = verdeckt ? 0 : g.werte[c], falsch = !verdeckt && S.istFalsch(g, c), n = verdeckt || v ? 0 : g.notizen[c];
    const k = [];
    if (v) k.push('voll'); if (!verdeckt && g.start[c]) k.push('vorgabe'); if (falsch) k.push('falsch');
    if (!verdeckt) {
      const teil = s && !letzter && s.felder.includes(c);
      if (teil) k.push('stelle');
      if (t && c === t.feld) k.push('ziel'); else if (teil) ;
      else if (w && v === w && c !== wahl) k.push('gleich'); else if (NACHBARN[wahl].includes(c) || c === wahl) k.push('umfeld');
      if (c === wahl) k.push('gewaehlt');
    }
    if (b.classList.contains('glanz')) k.push('glanz');
    b.className = k.join(' ');
    b.innerHTML = v || (n ? `<span class="notizen">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<span${n >> d - 1 & 1 && d === w ? ' class="gleiche"' : ''}>${n >> d - 1 & 1 ? d : ''}</span>`).join('')}</span>` : '');
    const raus = s?.streicht?.filter(x => x[0] === c).map(x => x[1] === t.zahl ? '★' : x[1]);
    if (raus?.length) b.innerHTML = `<span class="raus">${raus.join(' ')}</span>`;
    b.dataset.marke = s?.marken?.[s.felder.indexOf(c)] || '';
    b.tabIndex = c === wahl ? 0 : -1; b.disabled = verdeckt;
    b.setAttribute('aria-label', `Zeile ${zeile(c) + 1}, Spalte ${spalte(c) + 1}, ${v ? v + (falsch ? ', falsch' : g.start[c] ? ', vorgegeben' : '') : n ? 'Notizen ' + [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => n >> d - 1 & 1).join(' ') : 'leer'}${t && c === t.feld ? ', Tipp' : ''}`);
  });
  const offen = S.fehlend(g);
  el.ziffern.querySelectorAll('[data-d]').forEach(b => { const n = offen[b.dataset.d]; b.classList.toggle('leer', !n); b.disabled = verdeckt || !n;
    b.lastChild.innerHTML = verdeckt ? '&nbsp;' : n || '<svg><use href="#i-haken"/></svg>'; b.setAttribute('aria-label', `${b.dataset.d}, ${n ? `fehlt noch ${n}-mal` : 'vollständig'}`); });
  el.loeschen.disabled = verdeckt; el.notizen.disabled = verdeckt; el.undo.disabled = verdeckt || !g.verlauf.length;
  el.notizen.setAttribute('aria-pressed', notizmodus); el.tasten.classList.toggle('notizmodus', notizmodus);
  el.pause.disabled = g.fertig || !!g.aufgabe; el.decke.hidden = !g.pause;
  maleTippknopf();
  el.tipp.hidden = !t || zuTipp;
  el.spiel.classList.toggle('tippoffen', !el.tipp.hidden);
  if (t && !el.tipp.hidden) {
    el.tipp.querySelector('h2').textContent = s.titel;
    el.tipp.querySelector('.zaehler').textContent = t.schritte.length > 1 ? `Schritt ${schritt + 1} von ${t.schritte.length}, ★ ist die gesuchte Zahl` : '';
    el.tipp.querySelector('.text').textContent = s.text;
    el.tippschritt.hidden = t.schritte.length < 2; el.tippschritt.textContent = letzter ? 'Von vorn' : 'Nächster Schritt';
  }
  if (g.aufgabe && !stopp && !nachklang) zeigeAufgabe();
  if (g.fertig) maleEnde(); else el.ende.hidden = true;
}
function maleTippknopf() {
  const g = z.spiel, steht = !S.spielbar(g);
  const n = g.tipps === 1 ? '1 Tipp' : `${g.tipps || 'Keine'} Tipps`;
  el.tipptext.innerHTML = `${g.tipp ? 'Tipp ansehen' : n}<small>${g.tipps >= S.MAX_TIPPS ? 'Vorrat voll' : `nächster in ${dauer(g.tippUhr)}`}</small>`;
  el.tippknopf.disabled = steht || !g.tipps && !g.tipp;
}
const waehle = c => { wahl = c; maleSpiel(); if (S.spielbar(z.spiel)) felder[c].focus({ preventScroll: true }); };

function gib(d) {
  if (!S.spielbar(z.spiel)) return;
  if (notizmodus) { S.notiere(z, wahl, d); return nach(); }
  const g = z.spiel, vorher = g.punkte, was = S.setze(z, wahl, d), plus = g.punkte - vorher;
  if (!was) return;
  if (was === 'richtig' || was === 'fertig') { sag(plus ? `Richtig, ${plus} Punkte` : 'Richtig'); klang(523, .35, .06); feiere(plus); }
  else { sag(`${d} passt hier nicht. ${was === 'aufgabe' ? 'Zeit für eine kurze Pause.' : `Noch ${3 - g.fehler} frei.`}`); klang(170, .3, .1); }
  nach();
}
// Je mehr auf einmal fertig wird, desto größer die Feier: Zahl vollständig < Reihe oder Block < mehrere < ganzes Rätsel.
function feiere(punkte) {
  const g = z.spiel, neu = g.neueEinheiten || [], d = g.werte[wahl], weit = c => Math.max(Math.abs(zeile(c) - zeile(wahl)), Math.abs(spalte(c) - spalte(wahl)));
  delete g.neueEinheiten;
  if (g.fertig) { finale(); [523, 659, 784, 1047].forEach((hz, i) => klang(hz, 1.8, .13, i * .13)); return; }
  if (neu.length) {
    welle([...new Set(neu.flatMap(u => EINHEITEN[u]))].map(c => [felder[c], weit(c)]), neu.length > 1 ? 10 : 7);
    zeigePlus(felder[wahl], punkte);
    [523, 659, 784, 988, 1175].slice(0, 2 + neu.length).forEach((hz, i) => klang(hz, .9, .1, .06 + i * .09));
  } else if (!S.fehlend(g)[d]) {
    welle(g.werte.flatMap((w, c) => w === d ? [[felder[c], weit(c)]] : []), 2);
    klang(659, .7, .08, .08);
  }
}
function nach() { maleSpiel(); speichern(); }
const setzeNotizmodus = () => { if (S.spielbar(z.spiel)) { notizmodus = !notizmodus; maleSpiel(); } };
const loesche = () => { if (S.loesche(z, wahl)) nach(); };
const zurueck = () => { const c = S.zurueck(z); if (c !== null) { wahl = c; nach(); } };
const pausiere = an => { S.pause(z, an); nach(); if (an) el.weiterspielen.focus(); else felder[wahl].focus({ preventScroll: true }); };
function tipp() {
  const neu = !z.spiel.tipp, t = S.tipp(z); if (!t) return;
  if (neu) schritt = 0;
  el.tipp.dataset.zu = ''; wahl = t.feld; nach(); sag(`${t.schritte[schritt].titel}. ${t.schritte[schritt].text}`);
}

// ---------- Pausenaufgabe
function beendeAufgabe() { stopp?.(); stopp = null; el.auszeit.hidden = true; }
function zeigeAufgabe() {
  const g = z.spiel, art = AUFGABEN[g.aufgabe.typ], m = el.auszeit.firstElementChild;
  beendeAufgabe(); el.auszeit.hidden = false; stopp = () => {};
  m.innerHTML = `<p class="leise">Drei Zahlen haben nicht gepasst. Mach eine kurze Pause, dann hast du wieder drei frei.</p>
    <h2 id="aufgabentitel" tabindex="-1">${art.titel}</h2><p>${art.text}</p>
    <div class="knoepfe"><button class="haupt" id="los">Los geht’s</button>${wechselknopf(g)}</div>`;
  m.querySelector('#los').onclick = () => starteAufgabe(art); verdrahte(m); m.querySelector('#los').focus();
}
const wechselknopf = g => g.aufgabe.gewechselt ? '' : '<button class="neben" id="andere">Andere Aufgabe</button>';
const verdrahte = m => m.querySelector('#andere')?.addEventListener('click', () => { S.wechsleAufgabe(z); speichern(); zeigeAufgabe(); });
function starteAufgabe(art) {
  const m = el.auszeit.firstElementChild, uhren = new Set(); let vorbei = false;
  stopp?.(); stopp = () => { vorbei = true; uhren.forEach(clearInterval); };
  m.innerHTML = `<h2 id="aufgabentitel">${art.titel}</h2><p id="meldung" role="status"></p><div id="buehne" data-typ="${z.spiel.aufgabe.typ}"></div><div class="knoepfe" id="unten">${wechselknopf(z.spiel)}</div>`;
  verdrahte(m); el.auszeit.scrollTop = 0;
  const melde = t => m.querySelector('#meldung').textContent = t;
  const wache = f => () => { if (!vorbei) f(); };
  art.start({
    el: m.querySelector('#buehne'), sag: melde, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches,
    spaeter: (f, ms) => uhren.add(setTimeout(wache(f), ms)),
    takt: (f, ms) => uhren.add(setInterval(wache(() => { if (!document.hidden) f(); }), ms)),
    nochmal: t => { if (vorbei) return; stopp(); melde(`${t} Macht nichts, probier es einfach noch mal.`);
      const b = document.createElement('button'); b.className = 'haupt'; b.id = 'nochmal'; b.textContent = 'Noch einmal'; b.onclick = () => starteAufgabe(art); m.querySelector('#unten').prepend(b); m.querySelector('#buehne').inert = true; b.focus(); },
    geschafft: () => { if (vorbei) return; stopp(); nachklang = true; S.aufgabeGeschafft(z); speichern(); klang(523, 1.2); klang(659, 1.4);
      m.innerHTML = `<h2 id="aufgabentitel">Geschafft</h2><p>Du hast wieder drei Fehler frei.</p><div class="knoepfe"><button class="haupt" id="zurueckInsSpiel">Weiterspielen</button></div>`;
      const b = m.querySelector('button'); b.onclick = () => { nachklang = false; beendeAufgabe(); maleSpiel(); felder[wahl].focus({ preventScroll: true }); }; b.focus(); maleSpiel(); },
  });
}

// ---------- Ende
function maleEnde() {
  if (!el.ende.hidden) return;
  const g = z.spiel, b = g.bilanz, s = g.stueck, m = el.ende.firstElementChild; el.ende.hidden = false;
  const zeilen = [['Zahlen und Reihen', b.zahlen], ['Fehlerfrei', b.fehlerfrei], ['Übrige Tipps', b.tipps]].filter(x => x[1]);
  m.innerHTML = `<img src="${bild(s ? s.nr : 29, s?.gold)}" width="360" height="360" alt="">
    <h2 tabindex="-1">${s ? GEFAESSE[s.nr] : 'Gelöst'}</h2>
    <p>${s ? s.neu ? s.gold ? 'Neu in deiner Sammlung, mit Goldrand für ein fehlerfreies Rätsel.' : 'Neu in deiner Sammlung.' : 'Dieses Gefäß hat jetzt einen Goldrand.' : 'Das Regal dieser Stufe ist schon voll.'}</p>
    ${b.neuerRang ? `<p><b>Neuer Rang: ${b.neuerRang}</b></p>` : ''}
    <table class="bilanz">${zeilen.map(([t, p]) => `<tr><td>${t}</td><td>${zahl(p)}</td></tr>`).join('')}<tr><td>${b.rekord ? 'Neuer Bestwert' : 'Zusammen'}</td><td>${zahl(g.punkte)}</td></tr></table>
    <p class="leise">Spielzeit: ${lang(g.zeit)}</p>
    <div class="knoepfe"><button class="haupt" id="naechstes">Nächstes Rätsel</button><button class="neben" id="zurSammlung2">Zur Sammlung</button><button class="neben" id="heim2">Übersicht</button></div>`;
  $('#naechstes').onclick = () => neuesRaetsel(g.stufe); $('#zurSammlung2').onclick = () => zeige('sammlung'); $('#heim2').onclick = () => zeige('start');
  $('#naechstes').focus();
}

// ---------- Sammlung
function maleSammlung() {
  const r = rang(z.gesamt);
  el.sammlung.innerHTML = `<header><button class="rund" id="heim3" aria-label="Zur Übersicht"><svg><use href="#i-links"/></svg></button><h1>Deine Sammlung</h1></header>
    <div class="rangzeile"><b>${r.name}</b><span class="balken"><i style="transform:scaleX(${r.naechster ? r.naechster.anteil : 1})"></i></span><small>${zahl(z.gesamt)} Punkte${r.naechster ? `, noch ${zahl(r.naechster.fehlt)} bis ${r.naechster.name}` : ', höchster Rang'}</small></div>` +
    [1, 2, 3, 4, 5].map(s => { const t = z.stufen[s];
      return `<section class="regal"><h2>${S.STUFEN[s].name}</h2><small>${t.geloest ? `${t.geloest} gelöst, ${t.fehlerfrei} fehlerfrei. Bestwert ${zahl(t.best)}, kürzeste Zeit ${lang(t.zeit)}` : 'Noch kein Rätsel gelöst'}</small><ul>${[0, 1, 2, 3, 4, 5].map(i => { const n = (s - 1) * 6 + i, h = z.sammlung[n];
        return `<li class="${h ? '' : 'offen'}"><img loading="lazy" src="${bild(n, h === 2)}" width="360" height="360" alt="${h ? '' : 'Noch nicht gesammelt'}">${h ? GEFAESSE[n] + (h === 2 ? '<br><small>mit Goldrand</small>' : '') : ''}</li>`; }).join('')}</ul></section>`; }).join('');
  $('#heim3').onclick = () => zeige('start');
}

// ---------- Dialoge
// Das close-Ereignis kommt verspätet. Ist dann schon der nächste Dialog offen, gilt es nicht für ihn.
let schluss = null;
el.dialog.addEventListener('close', () => { if (!el.dialog.open) schluss?.(); });
function oeffne(html) {
  schluss?.();
  el.dialog.innerHTML = `<form method="dialog">${html}</form>`; el.dialog.returnValue = ''; el.dialog.showModal();
  // Nebenknöpfe schließen selbst. So löst die Eingabetaste immer den Hauptknopf aus.
  for (const b of el.dialog.querySelectorAll('.neben')) { b.type = 'button'; b.onclick = () => el.dialog.close(b.value); }
  return new Promise(ok => { schluss = () => { schluss = null; ok(el.dialog.returnValue); }; });
}
const frage = async (titel, text, ja) => await oeffne(`<h2>${titel}</h2><p>${text}</p><div class="knoepfe"><button class="neben" value="">Abbrechen</button><button class="haupt" value="ja">${ja}</button></div>`) === 'ja';
async function einstellungen() {
  const e = z.einstellungen;
  const p = oeffne(`<h2>Einstellungen</h2><label>Dein Name<input type="text" id="name" maxlength="30" autocomplete="off" value="${sicher(z.name || '').replace(/"/g, '&quot;')}"></label>
    <label>Darstellung<select id="design"><option value="auto">Wie das Gerät</option><option value="hell">Hell</option><option value="dunkel">Dunkel</option></select></label>
    <label class="schalter">Töne<input type="checkbox" id="ton" ${e.ton ? 'checked' : ''}></label>
    <p><small>Am Mac: Pfeiltasten bewegen, 1 bis 9 setzen, Rücktaste löscht. N schaltet Notizen, Z nimmt zurück, P macht Pause, T zeigt einen Tipp.</small></p>
    <div class="konto"><b>Mehrere Geräte</b><small>${konto() ? `Verbunden mit ${sicher(konto())}. ${sicher(lage.fehler || (lage.zuletzt ? `Zuletzt abgeglichen um ${new Date(lage.zuletzt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.` : 'Noch nicht abgeglichen.'))}` : 'Dein Spielstand liegt nur auf diesem Gerät.'}</small>
      <button class="neben" value="${konto() ? 'trennen' : 'konto'}">${konto() ? 'Dieses Gerät trennen' : 'Geräte verbinden'}</button></div>
    <div class="knoepfe"><button class="haupt" value="ja">Fertig</button></div>`);
  $('#design').value = e.design;
  $('#design').onchange = x => { e.design = x.target.value; design(); }; $('#ton').onchange = x => { e.ton = x.target.checked; design(); }; $('#name').oninput = x => { z.name = x.target.value.trim(); };
  const wahl = await p; speichern(); maleStart();
  if (wahl === 'konto') return anmelden();
  if (wahl === 'trennen' && await frage('Gerät trennen?', 'Deine Punkte und Gefäße bleiben auf diesem Gerät. Neues wird nicht mehr abgeglichen.', 'Trennen')) trenne();
}
async function anmelden() {
  const p = oeffne(`<h2>Geräte verbinden</h2><p>Melde dich auf jedem Gerät mit deinem Konto aus der Karteikarten-App „Lernen“ an. Dann sind Punkte, Gefäße und dein angefangenes Rätsel überall gleich.</p>
    <p><small>Sind zwei Rätsel angefangen, bleibt das zuletzt gespielte. Dein Name bleibt auf diesem Gerät.</small></p>
    <label>E-Mail<input type="email" id="mail" autocomplete="username" required></label><label>Passwort<input type="password" id="passwort" autocomplete="current-password" required></label>
    <p id="meldefehler" role="alert"></p><div class="knoepfe"><button class="neben" value="">Abbrechen</button><button class="haupt" id="verbinden" value="ja">Verbinden</button></div>`);
  $('#dialog form').onsubmit = async e => {
    e.preventDefault(); const b = $('#verbinden'), m = $('#meldefehler'); if (b.disabled) return;
    b.disabled = true; b.textContent = 'Verbinde …'; m.textContent = '';
    try { await melde($('#mail').value.trim(), $('#passwort').value); if (b.isConnected) el.dialog.close('ja'); } catch (f) { m.textContent = f.message; b.disabled = false; b.textContent = 'Verbinden'; }
  };
  $('#mail').focus();
  if (await p === 'ja') { await oeffne(`<h2>${lage.fehler ? 'Fast fertig' : 'Verbunden'}</h2><p>${lage.fehler || 'Dieses Gerät gleicht jetzt automatisch ab, sobald du Internet hast.'}</p><div class="knoepfe"><button class="haupt" value="ja">Gut</button></div>`); gleicheAb(); }
}
async function begruesse() {
  const p = oeffne(`<h2>Hallo! Wie heißt du?</h2><label><span class="nurlesen">Dein Name</span><input type="text" id="name" maxlength="30" autocomplete="off"></label><p><small>Dein Name bleibt auf diesem Gerät. Du kannst das Feld auch leer lassen.</small></p><div class="knoepfe"><button class="haupt" value="ja">Los geht’s</button></div>`);
  $('#name').oninput = x => { z.name = x.target.value.trim(); };
  await p; z.name ??= ''; speichern(); maleStart();
}

// ---------- Eingaben
el.start.addEventListener('click', e => { const b = e.target.closest('[data-stufe]'); if (b) neuesRaetsel(+b.dataset.stufe); });
el.weiter.onclick = () => { S.pause(z, false); zeige('spiel'); };
el.zurSammlung.onclick = () => zeige('sammlung'); el.einstellungen.onclick = einstellungen; el.heim.onclick = () => zeige('start');
el.feld.addEventListener('click', e => { const b = e.target.closest('button'); if (b) waehle(+b.dataset.c); });
el.ziffern.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) gib(+b.dataset.d); });
el.loeschen.onclick = loesche; el.undo.onclick = zurueck; el.notizen.onclick = setzeNotizmodus;
el.pause.onclick = () => pausiere(!z.spiel.pause); el.weiterspielen.onclick = () => pausiere(false);
el.tippknopf.onclick = tipp; el.tippzu.onclick = () => { el.tipp.dataset.zu = '1'; maleSpiel(); };
el.tippschritt.onclick = () => { schritt = (schritt + 1) % z.spiel.tipp.schritte.length; maleSpiel(); };
el.aufdecken.onclick = () => { const was = S.deckeAuf(z); klang(440, .5, .08); if (was === 'fertig') feiere(0); nach(); };
document.addEventListener('keydown', e => {
  if (ansicht !== 'spiel' || el.dialog.open || !z.spiel || z.spiel.aufgabe || z.spiel.fertig || !el.auszeit.hidden) return;
  const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (cmd ? k !== 'z' : e.altKey) return;
  if (k === 'p') { e.preventDefault(); return pausiere(!z.spiel.pause); }
  if (z.spiel.pause) return;
  const PFEIL = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }[k], d = /^(?:Digit|Numpad)([0-9])$/.exec(e.code)?.[1] ?? (/^[0-9]$/.test(k) ? k : null);
  if (PFEIL) waehle((zeile(wahl) + PFEIL[0] + 9) % 9 * 9 + (spalte(wahl) + PFEIL[1] + 9) % 9);
  else if (k === 'z') zurueck();
  else if (k === 'backspace' || k === 'delete' || d === '0') loesche();
  else if (d) gib(+d);
  else if (k === 'n') setzeNotizmodus();
  else if (k === 't') tipp();
  else if (k === 'escape' && !el.tipp.hidden) el.tippzu.click();
  else return;
  e.preventDefault();
});
for (const art of ['pointerdown', 'keydown']) document.addEventListener(art, () => S.regung(z), true);

// ---------- Abgleich mit anderen Geräten
const gleichStart = () => { if (ansicht === 'start') maleStart(); };
const abgleich = {
  stand: () => z,
  // Aufgabe, Dialog und Schlussansicht nicht unterbrechen
  frei: () => !el.dialog.open && (ansicht !== 'spiel' || el.auszeit.hidden && el.ende.hidden),
  nimm(getauscht) {
    letzteSpur = spur(z); speichern();
    if (!getauscht) return ansicht === 'spiel' ? undefined : zeigeNurAnsicht();
    notizmodus = false; schritt = 0; wahl = z.spiel ? Math.max(0, z.spiel.werte.indexOf(0)) : 40;
    if (ansicht === 'spiel' && !z.spiel) { ansicht = 'start'; zeige('start'); } else zeigeNurAnsicht();
    if (ansicht === 'spiel') sag('Stand vom anderen Gerät übernommen.');
  },
  melde: gleichStart,
};

// ---------- Uhr und Sichern
let zuletzt = performance.now(), takte = 0;
setInterval(() => {
  const jetzt = performance.now(), ms = jetzt - zuletzt; zuletzt = jetzt;
  if (document.hidden || ansicht !== 'spiel' || el.dialog.open || !el.auszeit.hidden || !S.spielbar(z.spiel)) return;
  S.tick(z, ms);
  if (z.spiel.pause) return nach();
  maleTippknopf(); if (++takte % 5 === 0) speichern();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) speichern(); });
addEventListener('storage', e => { if (e.key === SCHLUESSEL && e.newValue) { z = lade(); bereite(z); letzteSpur = spur(z); beendeAufgabe(); nachklang = false; design(); if (ansicht === 'spiel' && z.spiel) S.pause(z, true); zeigeNurAnsicht(); } });
function zeigeNurAnsicht() { ({ start: maleStart, spiel: maleSpiel, sammlung: maleSammlung })[ansicht](); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', design);

// ---------- Los
design();
if (laeuft()) { S.pause(z, true); wahl = Math.max(0, z.spiel.werte.indexOf(0)); zeige('spiel'); } else zeige('start');
if (z.name === null) begruesse();
verbinde(abgleich);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js');
