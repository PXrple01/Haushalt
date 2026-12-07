// Oscars Tagebuch – Verbindung zur App: sammelt die Daten (Bilanz, Garten, Schrank, Chat, Partien),
// lässt Oscar daraus schreiben und merkt sich alte Seiten.
// Oscar schreibt jeden Abend ab 18 Uhr über den Tag. Sonntags erscheint stattdessen der „Kater-Kurier“.
// Ruhige Tage: nur ein Eintrag pro ruhiger Strecke (sonst stünde 20-mal „Napf leer“ hintereinander).
import { get, set, emit } from './store.js';
import { records } from './stats.js';
import { garden } from './garden.js';
import { wardrobe } from './wardrobe.js';
import { messages } from './chat.js';
import { allSessions } from './sync.js';
import { FRESH_DAY } from './fresh.js';
import { factsOf, writeEntry, writePaper, addDays, dayKeyOf, dateLine } from './diary-logic.js';

export const WRITE_HOUR = 18;
const KEEP = 60; // so viele Tage blättert man zurück
const CACHE = 'diary';
const SEEN = 'diarySeen';
const V = 1; // Ändert sich die Form gespeicherter Seiten, hier hochzählen

// Der neueste Tag, über den Oscar schon geschrieben hat: heute ab 18 Uhr, sonst gestern
export function newestDay(now = Date.now()) {
  const d = new Date(now);
  const t = dayKeyOf(d);
  return d.getHours() >= WRITE_HOUR ? t : addDays(t, -1);
}

const src = () => ({ records: records(), days: garden().days || {}, own: wardrobe().own || {}, chat: messages(), sessions: allSessions() });

// Erster Tag mit irgendwelchen Daten (vorher gibt es nichts zu erzählen)
// (Zeiten vor 2024 zählen nicht: Oscars Startgeschenk im Schrank hat zum Beispiel die Zeit 1)
const SINCE = Date.UTC(2024, 0, 1);
const real = (t) => Number.isFinite(t) && t >= SINCE;
function firstDay(s) {
  let t = Infinity;
  for (const r of s.records) if (real(r?.ts)) t = Math.min(t, r.ts);
  for (const m of s.chat) if (real(m?.t)) t = Math.min(t, m.t);
  for (const o of Object.values(s.own)) if (real(o?.t)) t = Math.min(t, o.t);
  let day = Number.isFinite(t) ? dayKeyOf(new Date(t)) : null;
  for (const k of Object.keys(s.days)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && s.days[k]?.g && (!day || k < day)) day = k;
  // Neustart (fresh.js): Das Tagebuch beginnt frühestens am Stichtag
  return day && day < FRESH_DAY ? FRESH_DAY : day;
}

function welcome(day) {
  return {
    day, kind: 'entry', fmt: 'hallo', mood: 'happy', title: 'Mein allererster Eintrag!',
    blocks: [
      { t: 'p', s: 'Liebes Tagebuch, ich bin Oscar Jesse. Kater, Brillenträger, Hauptperson.' },
      { t: 'p', s: 'Ab heute schreibe ich jeden Abend auf, was Mama und Papa so treiben: Wer gewonnen hat, wer geschummelt hat (Papa), was im Garten wächst und wer mir Fisch schuldet (alle).' },
      { t: 'p', s: 'Manchmal als Brief, manchmal als Gedicht, manchmal als Gerichtsprotokoll. Sonntags gibt es meine eigene Zeitung: den Kater-Kurier.' },
      { t: 'p', s: 'Also spielt schön. Ich schaue zu. Ich schaue immer zu.' },
      { t: 'sig', s: 'Dein Oscar 🐾' },
    ],
  };
}

let memo = null; // { key, list }
function loadCache() {
  const c = get(CACHE, null);
  return c && c.v === V && c.e && typeof c.e === 'object' ? c : { v: V, e: {} };
}

// Alle Seiten, älteste zuerst. Jede Seite: { day, kind: 'entry'|'paper', fmt, mood, title, blocks }
export function entries(now = Date.now()) {
  const newest = newestDay(now);
  const s = src();
  const key = `${newest}|${s.records.length}|${s.chat.length}|${Object.keys(s.days).length}|${Object.keys(s.own).length}|${s.sessions.length}|${s.sessions[0]?.updated || 0}`;
  if (memo?.key === key) return memo.list;
  const first = firstDay(s);
  let list;
  if (!first || first > newest) list = [welcome(newest)];
  else {
    const cache = loadCache();
    const stable = addDays(newest, -2); // Ältere Tage ändern sich nicht mehr (der andere Handy hatte Zeit zum Abgleichen)
    const start = [first, addDays(newest, -(KEEP - 1))].sort()[1];
    const facts = new Map();
    const none = { records: [], days: {}, own: {}, chat: [], sessions: [] };
    // Tage bis zum Neustart zählen für den Kurier als ruhig
    const fx = (d) => { if (!facts.has(d)) facts.set(d, factsOf(d, d <= FRESH_DAY ? none : s)); return facts.get(d); };
    list = [];
    let prevQuiet = false;
    let lastFmt = '';
    let dirty = false;
    for (let d = start; d <= newest; d = addDays(d, 1)) {
      let e = d <= stable ? cache.e[d] : undefined;
      if (e === undefined) {
        const f = fx(d);
        if (f.wd === 0 && d !== FRESH_DAY) {
          const week = [6, 5, 4, 3, 2, 1, 0].map((k) => fx(addDays(d, -k)));
          if (week.some((w) => !w.quiet)) e = writePaper(d, week);
        }
        // Am Stichtag des Neustarts steht nur Oscars Vorstellung (was vorher am Tag war, zählt nicht)
        if (!e) e = d === FRESH_DAY || (f.quiet && prevQuiet && d !== newest) ? 0 : writeEntry(f, lastFmt ? [lastFmt] : []);
        if (d <= stable) { cache.e[d] = e; dirty = true; }
      }
      prevQuiet = e ? e.kind === 'entry' && e.mood === 'sulk' && e.fmt !== 'hallo' : true;
      if (e) lastFmt = e.fmt;
      if (e) list.push(e);
    }
    if (dirty) {
      for (const k of Object.keys(cache.e)) if (k < start) delete cache.e[k];
      set(CACHE, cache);
    }
    if (start === first) list.unshift(welcome(first)); // Das Buch beginnt immer mit Oscars Vorstellung
  }
  memo = { key, list };
  return list;
}

// Heute vor 18 Uhr: Was hat Oscar sich schon notiert?
export function notes(now = Date.now()) {
  const d = new Date(now);
  if (d.getHours() >= WRITE_HOUR) return null;
  const f = factsOf(dayKeyOf(d), src());
  const out = [];
  if (f.n) out.push(f.n === 1 ? 'eine Partie' : `${f.n} Partien`);
  if (f.hurdles.length) out.push(f.hurdles.length === 1 ? 'eine Tages-Hürde' : `${f.hurdles.length} Tages-Hürden`);
  if (f.flower) out.push('eine Blume');
  if (f.chat.n) out.push(f.chat.n === 1 ? 'eine Nachricht' : `${f.chat.n} Nachrichten`);
  if (f.items.length) out.push(f.items.length === 1 ? 'ein neues Teil' : `${f.items.length} neue Teile`);
  if (f.fotos) out.push(f.fotos === 1 ? 'ein Foto' : `${f.fotos} Fotos`);
  return { day: f.day, line: dateLine(f.day), notes: out, paper: f.wd === 0 };
}

// Ungelesen: Oscar hat etwas Neues geschrieben, das noch niemand aufgeschlagen hat
export function unread(now = Date.now()) {
  const list = entries(now);
  const last = list.at(-1)?.day || '';
  return last > (get(SEEN, '') || '');
}
export function markRead(now = Date.now()) {
  const last = entries(now).at(-1)?.day || '';
  if (last && last > (get(SEEN, '') || '')) { set(SEEN, last); emit('diary'); }
}
