// Blind-Rangliste – eure gesehenen Titel aus Soulwatch (pxrple01.github.io/soulwatch12, gleiche Seite wie die Kicherkiste).
// Woher die Daten kommen, in dieser Reihenfolge:
//  1. Haushalts-Code: der von Soulwatch auf diesem Gerät (wl-code) oder einer, den ihr hier einmal eingebt.
//     Damit wird der aktuelle Stand aus der Watchlist-Cloud gelesen (nur lesen, nichts wird geändert).
//  2. Sonst der Speicherstand von Soulwatch auf diesem Gerät (localStorage derselben Seite).
// Der Code bleibt nur auf diesem Gerät. Er wird nirgends hingeschickt außer an die Watchlist-Cloud.
// Titel zu den IDs: data/soulwatch-titel.json (erzeugt mit tests/blind-daten.mjs). Fehlt eine ID dort,
// wird der aktuelle Katalog von Soulwatch geladen.
import { CLOUD } from '../../core/net.js';
import { get, set, del } from '../../core/store.js';
import { watched } from './swlist.js';

const KEYS = { film: 'film-watchlist-v1', serie: 'serie-watchlist-v1', anime: 'anime-watchlist-v3' };
export const SECS = Object.keys(KEYS);
const local = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// Der Haushalts-Code: erst der eigene (hier eingegeben), dann der von Soulwatch auf diesem Gerät
export const savedCode = () => get('swcode', '') || local('wl-code') || '';
export const ownCode = () => get('swcode', '');
export const forgetCode = () => del('swcode');

async function cloud(code) {
  const res = await fetch(`${CLOUD.url.replace(/\/+$/, '')}/rest/v1/rpc/wl_get`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CLOUD.key },
    body: JSON.stringify({ p_code: code }),
  });
  const text = await res.text();
  if (!res.ok) {
    const e = new Error(/invalid_code/.test(text) ? 'code' : `HTTP ${res.status}`);
    e.code = /invalid_code/.test(text) ? 'code' : 'net';
    throw e;
  }
  const rows = text ? JSON.parse(text) : [];
  const out = {};
  for (const r of rows || []) if (KEYS[r.section] && r.data) out[r.section] = r.data;
  return out;
}

function fromDevice() {
  const out = {};
  for (const [k, key] of Object.entries(KEYS)) {
    try { const v = JSON.parse(local(key)); if (v) out[k] = v; } catch { /* kaputt: weglassen */ }
  }
  return out;
}

// ---------- Titel zu IDs ----------
let snap = null;
async function snapshot() {
  if (snap) return snap;
  const res = await fetch(new URL('../../../data/soulwatch-titel.json', import.meta.url));
  if (!res.ok) throw new Error('titel');
  const j = await res.json();
  snap = new Map();
  for (const k of SECS) for (const line of j[k] || []) { const [id, t, y, v] = line.split('|'); snap.set(id, { t, y, v: v ? +v : NaN }); }
  return snap;
}
// Aktueller Soulwatch-Katalog (nur wenn Titel fehlen): Zeilen wie "tt123|Titel|Original|Jahr|Wertung|…" bzw. "123|Titel|Jahr|Wertung|…"
let live = null;
async function liveCatalog() {
  if (live) return live;
  live = new Map();
  try {
    const res = await fetch(new URL('/soulwatch12/katalog.js', location.origin));
    if (!res.ok) return live;
    const src = await res.text();
    for (const m of src.matchAll(/"(tt\d+)\|([^|"]*)\|[^|"]*\|(\d{4})?\|([\d.]*)\|/g)) live.set(m[1], { t: m[2], y: m[3] || '', v: +m[4] || NaN });
    for (const m of src.matchAll(/"(\d+)\|([^|"]*)\|(\d{4})?\|([\d.]*)\|/g)) live.set('al' + m[1], { t: m[2], y: m[3] || '', v: +m[4] || NaN });
  } catch { /* offline: dann eben ohne */ }
  return live;
}

// Alles laden. Ergebnis: { src: 'cloud'|'device', film: [...], serie: [...], anime: [...] } mit Einträgen {t, s, v, tog, sec}
// Fehler: e.code = 'none' (keine Daten, kein Code), 'code' (Code falsch), 'net' (keine Verbindung)
export async function loadSoulwatch(code = savedCode()) {
  let states, src;
  if (code) {
    try { states = await cloud(code); src = 'cloud'; }
    catch (e) {
      // offline: dann eben der Stand von Soulwatch auf diesem Gerät (falls vorhanden)
      const dev = e.code !== 'code' ? fromDevice() : {};
      if (!Object.keys(dev).length) throw e;
      states = dev; src = 'device';
    }
  } else {
    states = fromDevice(); src = 'device';
    if (!Object.keys(states).length) { const e = new Error('none'); e.code = 'none'; throw e; }
  }
  const S = await snapshot().catch(() => new Map());
  const out = { src };
  const missing = [];
  const lists = {};
  for (const k of SECS) {
    lists[k] = watched(states[k]);
    for (const w of lists[k]) if (!S.has(w.id) && !states[k]?.custom?.[w.id] && !states[k]?.auto?.[w.id]) missing.push(w.id);
  }
  const L = missing.length ? await liveCatalog() : new Map();
  for (const k of SECS) {
    const own = { ...(states[k]?.auto || {}), ...(states[k]?.custom || {}) };
    out[k] = [];
    const titles = new Set();
    for (const w of lists[k]) {
      const c = own[w.id];
      const m = S.get(w.id) || L.get(w.id) || (c && { t: c.name, y: c.y, v: +c.r });
      if (!m?.t || titles.has(m.t)) continue;
      titles.add(m.t);
      out[k].push({ t: String(m.t).slice(0, 80), s: String(m.y || '').slice(0, 4), v: Number.isFinite(+m.v) && +m.v > 0 ? +m.v : undefined, tog: w.tog, sec: k });
    }
  }
  if (code && code !== local('wl-code')) set('swcode', code);
  return out;
}
