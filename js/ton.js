// Leise Töne über Web Audio. „ambient“ lässt laufende Musik auf dem iPhone weiterspielen.
let ctx = null, an = true;
export const schalte = x => { an = x; };
export function klang(hz, dauer = .9, laut = .16, ab = 0) { // ab: Sekunden Verzögerung
  if (!an) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + ab;
    for (const [f, l] of [[1, 1], [2.76, .22]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz * f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut * l, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dauer);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dauer);
    }
  } catch { /* ohne Ton geht alles genauso */ }
}
