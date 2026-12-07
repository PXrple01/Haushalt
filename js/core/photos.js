// Fotos (Fotojagd): aufnehmen, verkleinern, auf dem Handy speichern und zum anderen Handy schicken.
// - Aufnehmen über ein verstecktes <input type="file" capture> – öffnet auf Handys direkt die Kamera.
// - Verkleinert auf höchstens MAX Pixel (JPEG), damit Speicher und Übertragung klein bleiben (~60–150 KB).
// - Gespeichert in IndexedDB („kk-photos“, je Speicherbereich), nicht im localStorage (der ist zu klein).
//   Es bleiben die neuesten KEEP Fotos, ältere werden gelöscht.
// - Übertragung nur von Handy zu Handy über den Live-Kanal, in Häppchen (CHUNK Zeichen); nichts landet in einer Cloud-Datenbank.
//   Fehlt ein Foto (Häppchen verloren, Handy war offline), fragt das Handy nach („photoReq“) – wer es hat, schickt es nochmal.
import { NS, emit, on } from './store.js';
import { send, onMsg } from './net.js';

const MAX = 1024;
const QUALITY = 0.74;
const KEEP = 150;
const CHUNK = 48000;
const PID_RE = /^[a-z0-9]{6,16}$/;
const DB = 'kk-photos' + (NS ? '-' + NS : '');

// ---------- Speicher ----------
let dbp = null;
const mem = new Map(); // pid → { data, w, h, sid, by, t }
function db() {
  if (!dbp) {
    dbp = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => { const s = req.result.createObjectStore('p', { keyPath: 'pid' }); s.createIndex('t', 't'); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  return dbp;
}
function tx(mode, fn) {
  return db().then((d) => new Promise((resolve) => {
    if (!d) { resolve(null); return; }
    try {
      const t = d.transaction('p', mode);
      const out = fn(t.objectStore('p'));
      // (Anfrage → ihr Ergebnis; fehlt der Eintrag, ist das Ergebnis undefined → null, nicht die Anfrage selbst)
      t.oncomplete = () => resolve(out instanceof IDBRequest ? (out.result ?? null) : (out ?? null));
      t.onerror = t.onabort = () => resolve(null);
    } catch { resolve(null); }
  }));
}

export async function savePhoto(pid, o) {
  if (!PID_RE.test(pid) || typeof o?.data !== 'string') return false;
  const rec = { pid, data: o.data, w: o.w | 0, h: o.h | 0, sid: String(o.sid || ''), by: String(o.by || ''), t: o.t || Date.now() };
  mem.set(pid, rec);
  await tx('readwrite', (s) => s.put(rec));
  prune();
  emit('photo', { pid });
  return true;
}

export async function getPhoto(pid) {
  if (mem.has(pid)) return mem.get(pid);
  const rec = await tx('readonly', (s) => s.get(pid));
  if (!rec || typeof rec.data !== 'string') return null;
  mem.set(pid, rec);
  return rec;
}
export const hasPhoto = async (pid) => !!(await getPhoto(pid));

let pruneT = 0;
function prune() {
  clearTimeout(pruneT);
  pruneT = setTimeout(() => {
    tx('readwrite', (s) => {
      const req = s.index('t').openKeyCursor();
      const all = [];
      req.onsuccess = () => {
        const c = req.result;
        if (c) { all.push(c.primaryKey); c.continue(); return; }
        // Cursor ist nach Zeit sortiert (alt → neu): die ältesten über KEEP löschen
        for (const k of all.slice(0, Math.max(0, all.length - KEEP))) { s.delete(k); mem.delete(k); }
      };
    });
  }, 1500);
}

// ---------- Aufnehmen ----------
// Öffnet die Kamera (camera = false: auch Galerie). Ergebnis: { data, w, h, canvas } oder null (abgebrochen)
export function takePhoto({ camera = true } = {}) {
  return new Promise((resolve) => {
    document.querySelectorAll('input.ph-input').forEach((x) => x.remove());
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.className = 'ph-input';
    inp.tabIndex = -1;
    inp.setAttribute('aria-hidden', 'true');
    if (camera) inp.setAttribute('capture', 'environment');
    let done = false;
    const finish = (v) => { if (done) return; done = true; inp.remove(); resolve(v); };
    inp.addEventListener('change', async () => {
      const f = inp.files?.[0];
      if (!f) { finish(null); return; }
      try { finish(await shrink(f)); } catch { finish(null); }
    });
    inp.addEventListener('cancel', () => finish(null));
    document.body.append(inp);
    inp.click();
  });
}

// Bild laden (Drehung aus den Kamera-Daten übernimmt der Browser), verkleinern, als JPEG
export async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return { data: canvas.toDataURL('image/jpeg', QUALITY), w, h, canvas, taken: file.lastModified || Date.now() };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- Übertragen ----------
// Foto in Häppchen ans andere Handy schicken
export async function sharePhoto(pid) {
  const rec = await getPhoto(pid);
  if (!rec) return false;
  const n = Math.ceil(rec.data.length / CHUNK);
  let ok = true;
  for (let i = 0; i < n; i++) {
    ok = send('photo', { pid, i, n, w: rec.w, h: rec.h, sid: rec.sid, by: rec.by, t: rec.t, d: rec.data.slice(i * CHUNK, (i + 1) * CHUNK) }) && ok;
  }
  return ok;
}

const parts = new Map(); // pid → { n, got: [], at, meta }
onMsg('photo', async (m) => {
  const d = m.d || {};
  const pid = String(d.pid || '');
  if (!PID_RE.test(pid) || !Number.isInteger(d.n) || d.n < 1 || d.n > 60 || !Number.isInteger(d.i) || d.i < 0 || d.i >= d.n || typeof d.d !== 'string' || d.d.length > CHUNK) return;
  if (mem.has(pid)) return;
  let p = parts.get(pid);
  if (!p || p.n !== d.n) { p = { n: d.n, got: new Array(d.n), at: Date.now(), meta: d }; parts.set(pid, p); }
  p.got[d.i] = d.d;
  p.at = Date.now();
  if (p.got.filter((x) => typeof x === 'string').length < p.n) return;
  parts.delete(pid);
  const data = p.got.join('');
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data) || data.length > 60 * CHUNK) return;
  await savePhoto(pid, { data, w: d.w, h: d.h, sid: d.sid, by: d.by, t: d.t });
});

// Fehlende Fotos beim anderen Handy anfragen (pro Foto höchstens alle 4 Sekunden)
const asked = new Map();
export async function wantPhotos(pids) {
  const miss = [];
  for (const pid of pids) {
    if (!PID_RE.test(pid) || mem.has(pid)) continue;
    if (await getPhoto(pid)) continue;
    const p = parts.get(pid);
    if (p && Date.now() - p.at < 4000) continue; // kommt gerade an
    if (Date.now() - (asked.get(pid) || 0) < 4000) continue;
    asked.set(pid, Date.now());
    miss.push(pid);
  }
  if (miss.length) send('photoReq', { pids: miss.slice(0, 20) });
  return miss.length;
}
onMsg('photoReq', async (m) => {
  const pids = Array.isArray(m.d?.pids) ? m.d.pids.slice(0, 20) : [];
  for (const pid of pids) if (PID_RE.test(String(pid))) await sharePhoto(String(pid));
});

// Angefangene Übertragungen, die hängen geblieben sind, nach einer Weile neu anfragen
setInterval(() => {
  const stale = [...parts.entries()].filter(([, p]) => Date.now() - p.at > 6000).map(([pid]) => pid);
  for (const pid of stale) parts.delete(pid);
  if (stale.length) wantPhotos(stale);
}, 3000);
on('partner-join', () => emit('photo-check'));
on('net-online', () => emit('photo-check'));
