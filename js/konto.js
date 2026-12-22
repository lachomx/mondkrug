// Anmeldung und Abgleich über das Konto der App „Lernen“ (Karteikarten). Ohne Anmeldung geht hier nichts ins Netz.
// Der Schlüssel unten ist öffentlich gedacht. Den Schutz macht die Datenbank: Jede Person sieht nur ihre eigenen Zeilen.
import { bereite, beitrag, vereine, VORSATZ } from './abgleich.js';

const SERVER = 'https://pjearscszkvvbxipgrkm.supabase.co', OEFFENTLICH = 'sb_publishable_KcXfeuzOgTd4HpSuHsF5EA_QgDJMV8H';
const ABLAGE = 'mondkrug.konto';
const NETZ = 'Gerade keine Verbindung. Versuch es später noch mal.';

const lies = () => { try { return JSON.parse(localStorage.getItem(ABLAGE)); } catch { return null; } };
const merke = k => { try { k ? localStorage.setItem(ABLAGE, JSON.stringify(k)) : localStorage.removeItem(ABLAGE); } catch { /* Speicher gesperrt */ } };

let app = null, laeuft = null, nochmal = false, uhr = 0, gesendet = '';
export const lage = { zuletzt: 0, fehler: '', abgelaufen: false };
export const konto = () => lies()?.mail ?? null;

async function rufe(pfad, { schluessel, ...o } = {}) {
  let r;
  try {
    r = await fetch(SERVER + pfad, { ...o, cache: 'no-store', signal: o.keepalive ? undefined : AbortSignal.timeout(15000),
      headers: { apikey: OEFFENTLICH, 'content-type': 'application/json', ...(schluessel && { authorization: `Bearer ${schluessel}` }), ...o.headers } });
  } catch { throw Object.assign(new Error(NETZ), { netz: true }); }
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch { /* keine JSON-Antwort */ }
  if (!r.ok) throw Object.assign(new Error(d?.msg || d?.error_description || d?.message || `Fehler ${r.status}`), { status: r.status, code: d?.error_code || d?.error });
  return d;
}
const ausweis = d => ({ uid: d.user.id, mail: d.user.email, zugang: d.access_token, erneuern: d.refresh_token, bis: Date.now() + d.expires_in * 1000 });

export async function melde(mail, passwort) {
  let d;
  try { d = await rufe('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: mail, password: passwort }) }); } catch (e) {
    if (e.netz) throw e;
    if (e.status === 429) throw new Error('Zu viele Versuche. Warte kurz und probier es dann noch mal.');
    if (e.code === 'email_not_confirmed') throw new Error('Bestätige zuerst deine E-Mail-Adresse über den Link in der Mail.');
    if (e.status === 400) throw new Error('E-Mail oder Passwort stimmt nicht.');
    throw new Error('Die Anmeldung klappt gerade nicht. Versuch es später noch mal.');
  }
  merke(ausweis(d)); gesendet = ''; lage.abgelaufen = false; lage.fehler = '';
  await gleicheAb();
}
export function trenne() {
  const k = lies(); merke(null); clearTimeout(uhr); gesendet = ''; lage.abgelaufen = false; lage.fehler = ''; lage.zuletzt = 0;
  if (k) rufe('/auth/v1/logout?scope=local', { method: 'POST', schluessel: k.zugang }).catch(() => {});
}
async function gueltigesKonto() {
  const k = lies();
  if (!k || k.bis > Date.now() + 60000) return k;
  try { const neu = ausweis(await rufe('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: k.erneuern }) }));
    if (lies()?.uid !== k.uid) return null;
    merke(neu); return neu; } catch (e) {
    if (e.status !== 400 && e.status !== 401 && e.status !== 403) throw e;
    const jetzt = lies(); if (jetzt && jetzt.erneuern !== k.erneuern) return jetzt; // ein anderes Fenster war schneller
    merke(null); lage.abgelaufen = true; return null;
  }
}
async function sende(k, keepalive = false) {
  const z = app.stand(), data = beitrag(z), text = k.uid + JSON.stringify(data);
  if (text === gesendet) return;
  await rufe('/rest/v1/items?on_conflict=user_id,kind,id', { method: 'POST', schluessel: k.zugang, keepalive, headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: k.uid, kind: 'meta', id: VORSATZ + z.abgleich.geraet, data, deleted: false, updated_at: Date.now() }) });
  gesendet = text;
}
export function gleicheAb() {
  if (laeuft) { nochmal = true; return laeuft; }
  if (!app || !lies()) return Promise.resolve();
  clearTimeout(uhr);
  return laeuft = (async () => {
    try {
      const k = await gueltigesKonto(); if (!k) return;
      const zeilen = await rufe(`/rest/v1/items?select=id,data&kind=eq.meta&deleted=eq.false&id=like.${encodeURIComponent(VORSATZ)}*`, { schluessel: k.zugang });
      if (lies()?.uid !== k.uid) return; // inzwischen abgemeldet
      app.nimm(vereine(app.stand(), zeilen, { konto: k.uid, mitSpiel: app.frei() }));
      await sende(k);
      lage.zuletzt = Date.now(); lage.fehler = '';
    } catch (e) { lage.fehler = e.netz ? NETZ : 'Der Abgleich klappt gerade nicht. Dein Spielstand ist auf diesem Gerät sicher.'; } finally {
      laeuft = null; app.melde();
      if (nochmal) { nochmal = false; plane(1000); }
    }
  })();
}
export function plane(ms = 3000) { if (!app || !lies()) return; clearTimeout(uhr); uhr = setTimeout(gleicheAb, ms); }

// a: { stand(), nimm(getauscht), frei(), melde() }
export function verbinde(a) {
  app = a; bereite(app.stand());
  addEventListener('online', () => plane(200));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return plane(0);
    const k = lies(); // Beim Weglegen sofort senden, das Gerät kann gleich schlafen
    if (k && k.uid === app.stand().abgleich.konto && k.bis > Date.now()) sende(k, true).catch(() => {});
  });
  setInterval(() => { if (!document.hidden) plane(0); }, 60000);
  plane(0);
}
