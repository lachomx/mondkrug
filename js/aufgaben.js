// Zehn Pausenaufgaben. Jede bekommt { el, geschafft, nochmal, sag, spaeter, takt, ruhig } und baut sich in `el` auf.
// data-loesung dient nur den automatischen Tests.
import { gemischt } from './sudoku.js';
import { klang } from './ton.js';
import { GEFAESSE } from './fortschritt.js';

const TOENE = [262, 330, 392, 523, 587];
const bild = (n, gold) => `<img src="bilder/${String(n).padStart(2, '0')}${gold ? 'g' : ''}.webp" alt="">`;
const zufall = l => l[Math.random() * l.length | 0];
const knopf = (html, klick, klasse = '', name = '') => {
  const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.className = klasse; if (name) b.setAttribute('aria-label', name);
  b.onclick = () => klick(b); return b;
};
const kiste = (el, klasse, ...kinder) => { const d = document.createElement('div'); d.className = klasse; d.append(...kinder); el.append(d); return d; };

function uhr(el) {
  el.innerHTML = `<div class="uhr"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/><circle cx="50" cy="50" r="48" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg><div></div></div><p class="anleitung"></p>`;
  const [ring, mitte, text] = [el.querySelector('circle:last-child'), el.querySelector('.uhr div'), el.querySelector('p')];
  return { mitte, text, stand: a => ring.setAttribute('stroke-dashoffset', 1 - Math.min(1, a)), kasten: el.firstChild };
}

export const AUFGABEN = {
  klang: { titel: 'Klangschalen', text: 'Vier Schalen leuchten nacheinander auf. Tippe sie danach in derselben Reihenfolge an. Drei Runden, jede wird um eine Schale länger.', start(a) {
    let folge = [], stelle = -1, laenge = 3;
    const schalen = [0, 3, 5, 1].map((n, i) => knopf(`<span class="nr">${i + 1}</span>${bild(n)}`, () => tippe(i), '', `Schale ${i + 1}`));
    kiste(a.el, 'gitter', ...schalen).style.gridTemplateColumns = '1fr 1fr';
    const leuchte = (i, ms) => { schalen[i].classList.add('an'); klang(TOENE[i]); a.spaeter(() => schalen[i].classList.remove('an'), ms); };
    function zeige() {
      stelle = -1; folge = Array.from({ length: laenge }, () => Math.random() * 4 | 0); a.el.dataset.loesung = ''; a.sag('Schau zu.');
      folge.forEach((s, i) => a.spaeter(() => leuchte(s, 480), 700 + i * 750));
      a.spaeter(() => { stelle = 0; a.el.dataset.loesung = folge.join(''); a.sag('Jetzt du.'); }, 700 + folge.length * 750);
    }
    function tippe(i) {
      if (stelle < 0) return;
      leuchte(i, 200);
      if (folge[stelle] !== i) return a.nochmal('Die Reihenfolge war anders.');
      if (++stelle < folge.length) return;
      if (++laenge > 5) return a.geschafft();
      stelle = -1; a.sag('Stimmt.'); a.spaeter(zeige, 700);
    }
    zeige();
  } },
  paare: { titel: 'Paare finden', text: 'Deck immer zwei Karten auf. Gleiche Gefäße bleiben offen liegen.', start(a) {
    const motive = gemischt([1, 3, 5, 8, 12, 16, 20, 22, 27, 29]).slice(0, 6), blatt = gemischt([...motive, ...motive]);
    let offen = [], fest = 0; a.el.dataset.loesung = blatt.join(',');
    const zu = k => { k.innerHTML = ''; k.classList.remove('an'); k.classList.add('zu'); k.setAttribute('aria-label', `Karte ${karten.indexOf(k) + 1}, verdeckt`); };
    const karten = blatt.map((m, i) => knopf('', k => {
      if (k.classList.contains('fest')) return;
      if (offen.length === 2) { offen.forEach(zu); offen = []; }
      if (offen.includes(k)) return;
      k.innerHTML = bild(m); k.classList.remove('zu'); k.classList.add('an'); k.setAttribute('aria-label', GEFAESSE[m]); offen.push(k);
      if (offen.length < 2) return;
      const [x, y] = offen.map(o => blatt[karten.indexOf(o)]);
      if (x === y) { offen.forEach(o => { o.classList.remove('an'); o.classList.add('fest'); }); offen = []; klang(TOENE[fest % 5]); if (++fest === 6) a.geschafft(); }
    }, 'zu', `Karte ${i + 1}, verdeckt`));
    kiste(a.el, 'gitter', ...karten).style.gridTemplateColumns = 'repeat(4, 1fr)';
  } },
  sterne: { titel: 'Sternbild', text: 'Verbinde die Sterne der Reihe nach. Es sind drei Sternbilder.', start(a) {
    const BILDER = [['Großer Wagen', [[10, 30], [27, 24], [40, 32], [54, 42], [58, 62], [84, 66], [88, 44]]],
      ['Kassiopeia', [[12, 34], [32, 64], [50, 42], [70, 70], [88, 36]]], ['Nördliche Krone', [[14, 34], [20, 56], [36, 72], [54, 76], [72, 68], [84, 50], [86, 28]]], ['Leier', [[50, 14], [62, 30], [40, 36], [34, 72], [58, 78]]]];
    const reihe = gemischt(BILDER).slice(0, 3);
    (function naechstes() {
      const [name, orte] = reihe.shift(); let n = 0;
      a.el.innerHTML = '<div class="himmel"><svg viewBox="0 0 100 100"><polyline/></svg></div>';
      orte.forEach(([x, y], i) => {
        const k = knopf(`<span>${i + 1}</span>`, () => {
          if (i !== n) { if (i > n) a.sag(`Als Nächstes kommt Stern ${n + 1}.`); return; }
          n++; k.classList.add('an'); klang(TOENE[i % 5], .6); a.el.querySelector('polyline').setAttribute('points', orte.slice(0, n).join(' '));
          if (n < orte.length) return;
          a.sag(`${name}. Schön.`); a.spaeter(reihe.length ? naechstes : a.geschafft, 1100);
        }, '', `Stern ${i + 1}`);
        k.style.left = x + '%'; k.style.top = y + '%'; a.el.firstChild.append(k);
      });
    })();
  } },
  scherben: { titel: 'Scherben', text: 'Das Bild ist durcheinander. Tippe zwei Teile an, dann tauschen sie den Platz.', start(a) {
    const motiv = zufall([29, 24, 27, 20]), n = 3; let lage, wahl = -1;
    do lage = gemischt([...Array(9).keys()]); while (lage.filter((t, i) => t === i).length > 1);
    const male = () => {
      a.el.dataset.loesung = lage.join('');
      teile.forEach((k, i) => { const t = lage[i];
        k.style.background = `url(bilder/${motiv}.webp) ${(t % 3 * 100 + 45) / 2.9}% ${((t / 3 | 0) * 100 + 80) / 2.9}% / 390% 390%, linear-gradient(135deg, var(--scherbe-hell), var(--scherbe-dunkel)) ${t % 3 * 50}% ${(t / 3 | 0) * 50}% / 300% 300%`;
        k.classList.toggle('an', i === wahl); k.setAttribute('aria-label', `Platz ${i + 1}, Teil ${t + 1}`); });
    };
    const teile = lage.map((_, i) => knopf('', () => {
      if (wahl < 0) wahl = i; else { [lage[wahl], lage[i]] = [lage[i], lage[wahl]]; wahl = -1; klang(TOENE[0], .3); }
      male(); if (lage.every((t, j) => t === j)) a.spaeter(a.geschafft, 900);
    }));
    const k = kiste(a.el, 'gitter', ...teile); k.style.gridTemplateColumns = `repeat(${n}, 1fr)`; k.style.gap = '3px'; teile.forEach(t => { t.style.borderRadius = '3px'; t.style.border = '0'; }); male();
  } },
  steine: { titel: 'Rechensteine', text: 'Wähl Steine aus, die zusammen genau die Zahl oben ergeben. Vier Runden.', start(a) {
    let runde = 0;
    (function neu() {
      const w = Array.from({ length: 6 }, () => 2 + (Math.random() * 17 | 0)), l = gemischt([0, 1, 2, 3, 4, 5]).slice(0, 3), ziel = l.reduce((s, i) => s + w[i], 0);
      a.el.innerHTML = `<p class="gross">${ziel}</p>`; a.el.dataset.loesung = l.join(''); a.sag(`Runde ${runde + 1} von 4`);
      let fertig = false;
      kiste(a.el, 'steine', ...w.map(x => knopf(x, k => {
        if (fertig) return;
        k.classList.toggle('an'); k.setAttribute('aria-pressed', k.classList.contains('an'));
        const s = [...a.el.querySelectorAll('.an')].reduce((t, e) => t + +e.textContent, 0);
        a.sag(s ? `Bisher ${s}` : 'Noch nichts gewählt');
        if (s !== ziel) return;
        fertig = true; klang(TOENE[runde]); a.sag('Passt genau.'); a.spaeter(++runde < 4 ? neu : a.geschafft, 700);
      })));
    })();
  } },
  wort: { titel: 'Wörter entwirren', text: 'Bring die Buchstaben in die richtige Reihenfolge. Drei Wörter, zu jedem gibt es einen Hinweis.', start(a) {
    const W = gemischt([['TASSE', 'Daraus trinkst du Tee'], ['WOLKE', 'Sie zieht am Himmel vorbei'], ['BLUME', 'Sie wächst im Garten'], ['SONNE', 'Sie geht morgens auf'], ['APFEL', 'Obst, oft rot oder grün'], ['BRIEF', 'Er kommt mit der Post'], ['KERZE', 'Sie leuchtet und tropft'], ['INSEL', 'Rundherum ist Wasser'], ['FEDER', 'Leicht, von einem Vogel'], ['HONIG', 'Bienen machen ihn'], ['MUSIK', 'Man kann dazu tanzen'], ['KISSEN', 'Darauf liegt dein Kopf'], ['WINTER', 'Die kalte Jahreszeit'], ['FENSTER', 'Du schaust hindurch'], ['STRAND', 'Sand am Meer'], ['KUCHEN', 'Süß, oft zum Geburtstag']]).slice(0, 3);
    let nr = 0, fest = 0, mische;
    function neu() { mische = gemischt([...W[nr][0]]); if (mische.join('') === W[nr][0]) return neu(); fest = 0; male([]); a.sag(`Wort ${nr + 1} von 3`); }
    function male(gelegt) {
      const [wort, hinweis] = W[nr]; a.el.dataset.loesung = wort; a.el.innerHTML = `<p>${hinweis}</p>`;
      if (fest && !gelegt.length) gelegt = [mische.indexOf(wort[0])];
      kiste(a.el, 'buchstaben', ...[...wort].map((_, i) => { const k = knopf(gelegt[i] === undefined ? '' : mische[gelegt[i]], () => i >= fest && male(gelegt.slice(0, i)), i < fest ? 'platz fest' : 'platz', gelegt[i] === undefined ? `Platz ${i + 1}, leer` : `${mische[gelegt[i]]}, zurücknehmen`); k.disabled = gelegt[i] === undefined || i < fest; return k; }));
      kiste(a.el, 'buchstaben vorrat', ...mische.map((b, i) => { const k = knopf(b, () => {
        const l = [...gelegt, i]; male(l);
        if (l.length < wort.length) return;
        if (l.map(x => mische[x]).join('') !== wort) { fest = 1; a.sag('Noch nicht ganz. Der erste Buchstabe steht jetzt fest.'); return a.spaeter(() => male([]), 900); }
        klang(TOENE[nr + 1]); a.sag('Richtig.'); a.spaeter(++nr < 3 ? neu : a.geschafft, 800);
      }); k.disabled = gelegt.includes(i) || gelegt.length === wort.length; return k; }));
    }
    neu();
  } },
  zwilling: { titel: 'Wer tanzt aus der Reihe?', text: 'Ein Gefäß ist anders als alle anderen: in der Form, mit Goldrand oder gespiegelt, sodass der Schatten nach links fällt. Tippe es an. Acht Runden.', start(a) {
    const FAMILIEN = [[7, 19, 29, 16], [1, 6, 12, 21, 25], [3, 9, 17, 23, 28], [2, 10, 18, 27, 14], [5, 11], [8, 20, 26]];
    const arten = gemischt(['form', 'form', 'gold', 'gold', 'gold', 'kipp', 'kipp', 'kipp']); let runde = 0;
    (function neu() {
      const art = arten[runde], [x, y] = gemischt(zufall(FAMILIEN)), wo = Math.random() * 16 | 0; let fertig = false;
      a.el.innerHTML = ''; a.el.dataset.loesung = wo; a.sag(`Runde ${runde + 1} von 8`);
      kiste(a.el, 'gitter', ...Array.from({ length: 16 }, (_, i) => { const n = i === wo && art === 'form' ? y : x; return knopf(bild(n, i === wo && art === 'gold'), k => {
        if (fertig) return; if (i !== wo) return a.sag('Das hier hat noch Geschwister. Schau weiter.');
        fertig = true; k.classList.add('an'); klang(TOENE[runde % 5]); a.spaeter(++runde < 8 ? neu : a.geschafft, 600);
      }, i === wo && art === 'kipp' ? 'kipp' : '', `Platz ${i + 1}: ${GEFAESSE[n]}${i === wo && art !== 'form' ? art === 'gold' ? ' mit Goldrand' : ' gespiegelt' : ''}`); })).style.gridTemplateColumns = 'repeat(4, 1fr)';
    })();
  } },
  atem: { titel: 'Atempause', text: 'Vier ruhige Atemzüge. Atme ein, wenn der Kreis größer wird, und aus, wenn er kleiner wird. Nimm dein eigenes Tempo, wenn es angenehmer ist.', start(a) {
    const u = uhr(a.el), kreis = document.createElement('span'); kreis.className = 'atem'; u.kasten.insertBefore(kreis, u.mitte);
    let s = 0, phase = '';
    const schritt = () => {
      const t = s % 10, ein = t < 4, neu = ein ? 'Einatmen' : 'Ausatmen';
      if (neu !== phase) { phase = neu; u.mitte.textContent = neu; kreis.style.transitionDuration = (ein ? 4 : 6) + 's'; if (!a.ruhig) kreis.style.transform = `scale(${ein ? 1 : .45})`; klang(ein ? 262 : 196, 2.5, .07); }
      u.text.textContent = `Atemzug ${Math.min(4, (s / 10 | 0) + 1)} von 4, noch ${ein ? 4 - t : 10 - t} Sekunden`; u.stand(s / 40);
      if (s++ >= 40) a.geschafft();
    };
    a.spaeter(schritt, 50); a.takt(schritt, 1000);
  } },
  dehnen: { titel: 'Dehnpause', text: 'Drei kleine Übungen im Sitzen oder Stehen, zusammen 40 Sekunden. Mach nur, was sich gut anfühlt.', start(a) {
    const U = [['Schultern', 'Zieh beide Schultern zu den Ohren, halt sie kurz und lass sie fallen. Ganz langsam, ein paar Mal.'], ['Nacken', 'Neig den Kopf langsam zur rechten Schulter, dann zur linken.'], ['Hände', 'Spreiz alle Finger weit und mach dann eine lockere Faust. Im Wechsel.'], ['Rücken', 'Streck beide Arme nach oben und mach dich lang.']];
    const u = uhr(a.el); let s = 0;
    const schritt = () => {
      if (s >= 40) return a.geschafft();
      const [name, text] = U[s / 10 | 0]; if (s % 10 === 0) { u.text.textContent = text; a.sag(name); klang(TOENE[s / 10 | 0]); }
      u.mitte.innerHTML = `${name}<br>${10 - s % 10}`; u.stand(++s / 40);
    };
    schritt(); a.takt(schritt, 1000);
  } },
  weitblick: { titel: 'Weitblick', text: 'Such dir etwas, das weit weg ist, am besten draußen vor dem Fenster. Schau 20 Sekunden dorthin, danach blinzelst du zehn Sekunden lang langsam.', start(a) {
    const u = uhr(a.el); let s = 0;
    const schritt = () => {
      if (s >= 30) return a.geschafft();
      if (s === 0) u.text.textContent = 'Schau in die Ferne. Der Kreis zählt für dich.';
      if (s === 20) { u.text.textContent = 'Jetzt langsam blinzeln, Augen kurz zulassen.'; klang(392, 1.6); }
      u.mitte.textContent = s < 20 ? 20 - s : 30 - s; u.stand(++s / 30);
    };
    schritt(); a.takt(schritt, 1000);
  } },
};
