// Duell-Bilanz: Liste der beendeten Partien. Im Fern-Modus führen beide Geräte ihre Listen zusammen.
//
// Damit die Bilanz nichts vergisst und der Speicher trotzdem klein bleibt, gibt es zwei Teile:
// - stats:     die einzelnen Einträge der letzten Wochen (vollständig, mit Zeitpunkt)
// - statsArch: ältere Monate, kompakt – { 'JJJJ-MM': { <Prüfnummer der ID>: 'spiel:<j|h|d><1|2>' } }
//   (j = jos, h = joh, d = unentschieden; 1/2 = Gewicht, 2 am „Spiel des Tages“)
// Ein Monat wandert ins Archiv, wenn er seit KEEP_DAYS Tagen vorbei ist. Abgleich: Beide Handys schicken je Monat
// eine Prüfsumme (Anzahl + Summe der Prüfnummern); weicht sie ab, kommt der ganze Monat – Vereinigung über die ID,
// darum geht nie etwas doppelt oder verloren.
import { get, set, emit } from './store.js';
import { isDaily } from './daily.js';

const LIST = 'stats', ARCH = 'statsArch';
const KEEP_DAYS = 40;
const WIN = { j: 'jos', h: 'joh', d: 'draw' };
const W1 = { jos: 'j', joh: 'h', draw: 'd' };
const CHUNK = 150; // Einträge pro Abgleich-Nachricht

// Eintrag: { id, game, winner: 'jos' | 'joh' | 'draw', ts, mode, x2? }
// x2: am „Spiel des Tages“ entstanden – zählt in der Bilanz doppelt (wird beim Eintragen festgehalten)

// ---------- Hilfen ----------
// cyrb53: schnelle 53-Bit-Prüfnummer für eine ID (gleich auf allen Geräten)
function cyrb53(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
export const hid = (id) => cyrb53(String(id)).toString(36);
export const monthOf = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const monthEnd = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 1).getTime(); }; // Beginn des Folgemonats
const archivable = (m, now) => monthEnd(m) + KEEP_DAYS * 864e5 < now;
const code = (r) => `${r.game}:${W1[r.winner]}${r.x2 ? 2 : 1}`;
const validRec = (r) => r && typeof r.id === 'string' && r.id.length <= 64 && typeof r.game === 'string' && /^[a-z]{1,16}$/.test(r.game)
  && ['jos', 'joh', 'draw'].includes(r.winner) && Number.isFinite(r.ts);
const validKey = (k) => /^[0-9a-z]{1,12}$/.test(k);
const validCode = (c) => typeof c === 'string' && /^[a-z]{1,16}:[jhd][12]$/.test(c);
const validMonth = (m) => typeof m === 'string' && /^\d{4}-\d{2}$/.test(m);

const resetAt = () => get('statsReset', 0) || 0;
const loadList = () => get(LIST, []) || [];
const loadArch = () => get(ARCH, {}) || {};

// Einen Eintrag einsortieren (alte Monate direkt ins Archiv). true = neu
function put(list, ids, arch, r, now, rs) {
  const m = monthOf(r.ts);
  if (archivable(m, now)) {
    if (r.ts < rs) return false;
    const a = (arch[m] ||= {});
    const k = hid(r.id);
    if (a[k]) return false;
    a[k] = code(r);
    return true;
  }
  if (ids.has(r.id) || arch[m]?.[hid(r.id)]) return false;
  list.push(r);
  ids.add(r.id);
  return true;
}

// Abgelaufene Monate ins Archiv verschieben (Einträge vor dem letzten Zurücksetzen fallen dabei weg)
function compact(list, arch, now, rs) {
  let moved = false;
  const keep = [];
  for (const r of list) {
    const m = monthOf(r.ts);
    if (!archivable(m, now)) { keep.push(r); continue; }
    moved = true;
    if (r.ts >= rs) (arch[m] ||= {})[hid(r.id)] ||= code(r);
  }
  return moved ? keep : list;
}

function save(list, arch) {
  list.sort((a, b) => a.ts - b.ts);
  set(LIST, list);
  set(ARCH, arch);
}

// Beim Start einmal aufräumen (vorher wurde nach 600 Einträgen abgeschnitten – jetzt wandert Altes ins Archiv)
{
  const list = loadList(), arch = loadArch();
  const next = compact(list, arch, Date.now(), resetAt());
  if (next !== list) save(next, arch);
}

// ---------- Lesen ----------
// Einzelne Einträge (nur die letzten Wochen – für „heute“, „zuletzt gespielt“ usw.)
export function records() {
  const rs = resetAt();
  return loadList().filter((r) => r.ts >= rs);
}

// Gesamtbilanz: Archiv + einzelne Einträge (doppelte – z. B. vom anderen Handy schon archiviert – zählen einmal)
export function tally() {
  const t = { jos: 0, joh: 0, draw: 0, games: {} };
  const add = (game, winner, w) => {
    t[winner] += w;
    const g = (t.games[game] ||= { jos: 0, joh: 0, draw: 0 });
    g[winner] += w;
  };
  const rs = resetAt(), arch = loadArch();
  for (const [m, a] of Object.entries(arch)) {
    if (monthEnd(m) <= rs) continue;
    for (const c of Object.values(a)) add(c.slice(0, -3), WIN[c.at(-2)], +c.at(-1));
  }
  for (const r of records()) {
    if (arch[monthOf(r.ts)]?.[hid(r.id)]) continue;
    add(r.game, r.winner, r.x2 ? 2 : 1); // Spiel des Tages: doppelt
  }
  return t;
}

// ---------- Schreiben ----------
export function addRecord(r) {
  const list = loadList();
  if (list.some((x) => x.id === r.id)) return false;
  if (r.winner !== 'draw' && isDaily(r.game, r.ts)) r = { ...r, x2: 1 };
  const arch = loadArch();
  if (!put(list, new Set(list.map((x) => x.id)), arch, r, Date.now(), resetAt())) return false;
  save(list, arch);
  emit('stats');
  emit('stats-add', r); // nur hier entstanden (nicht vom anderen Handy) – z. B. für Oscars Brieftaube
  return true;
}

// Neuerer Zeitpunkt des Zurücksetzens: Archiv-Monate davor löschen
function applyReset(remoteResetAt, arch) {
  if (!(remoteResetAt > resetAt())) return false;
  set('statsReset', remoteResetAt);
  for (const m of Object.keys(arch)) if (monthEnd(m) <= remoteResetAt) delete arch[m];
  return true;
}

// Zusammenführen (Vereinigung über die ID) – auch der Zeitpunkt des letzten Zurücksetzens wird abgeglichen
export function mergeRecords(remote = [], remoteResetAt = 0) {
  const list = loadList(), arch = loadArch();
  let changed = applyReset(remoteResetAt, arch);
  const ids = new Set(list.map((r) => r.id));
  const now = Date.now(), rs = resetAt();
  for (const r of Array.isArray(remote) ? remote : []) {
    if (validRec(r) && put(list, ids, arch, { id: r.id, game: r.game, winner: r.winner, ts: r.ts, mode: r.mode, ...(r.x2 ? { x2: 1 } : {}) }, now, rs)) changed = true;
  }
  if (changed) { save(compact(list, arch, now, rs), arch); emit('stats'); }
  return changed;
}

// Partie wieder offen (z. B. nach „Rückgängig“) → Eintrag entfernen
export function removeRecord(id) {
  const list = loadList();
  const next = list.filter((r) => r.id !== id);
  if (next.length !== list.length) { set(LIST, next); emit('stats'); }
}

export function resetStats() {
  set('statsReset', Date.now());
  set(ARCH, {}); // alles im Archiv liegt vor dem Zurücksetzen
  emit('stats');
}

// ---------- Abgleich ----------
// Prüfsumme je Monat über alle zählenden Einträge: 'Anzahl.Summe'
export function digest() {
  const rs = resetAt(), arch = loadArch();
  const sets = {};
  for (const [m, a] of Object.entries(arch)) {
    if (monthEnd(m) <= rs) continue;
    const s = (sets[m] ||= new Set());
    for (const k of Object.keys(a)) s.add(k);
  }
  for (const r of records()) (sets[monthOf(r.ts)] ||= new Set()).add(hid(r.id));
  const out = {};
  for (const [m, s] of Object.entries(sets)) {
    let sum = 0;
    for (const k of s) sum = (sum + (parseInt(k, 36) % 4294967296)) % 4294967296;
    out[m] = `${s.size}.${sum.toString(36)}`;
  }
  return out;
}

// Monate, in denen dieses Handy etwas hat, das beim anderen anders aussieht
export function diffMonths(theirs) {
  if (!theirs || typeof theirs !== 'object') return [];
  const mine = digest();
  return Object.keys(mine).filter((m) => mine[m] !== theirs[m]);
}

// Einen Monat in Häppchen verpacken
export function monthMessages(m) {
  const rs = resetAt();
  const raw = records().filter((r) => monthOf(r.ts) === m).map((r) => ({ id: r.id, game: r.game, winner: r.winner, ts: r.ts, mode: r.mode, ...(r.x2 ? { x2: 1 } : {}) }));
  const arch = Object.entries(monthEnd(m) > rs ? loadArch()[m] || {} : {});
  const out = [];
  for (let i = 0; i < raw.length; i += CHUNK) out.push({ m, raw: raw.slice(i, i + CHUNK), resetAt: rs });
  for (let i = 0; i < arch.length; i += CHUNK * 3) out.push({ m, arch: Object.fromEntries(arch.slice(i, i + CHUNK * 3)), resetAt: rs });
  return out;
}

// Häppchen vom anderen Handy übernehmen
export function mergeMonth(d) {
  if (!d || !validMonth(d.m)) return false;
  const list = loadList(), arch = loadArch();
  let changed = applyReset(d.resetAt || 0, arch);
  const now = Date.now(), rs = resetAt();
  if (monthEnd(d.m) > rs) {
    const ids = new Set(list.map((r) => r.id));
    for (const r of Array.isArray(d.raw) ? d.raw : []) {
      if (validRec(r) && monthOf(r.ts) === d.m && put(list, ids, arch, { id: r.id, game: r.game, winner: r.winner, ts: r.ts, mode: r.mode, ...(r.x2 ? { x2: 1 } : {}) }, now, rs)) changed = true;
    }
    if (d.arch && typeof d.arch === 'object') {
      for (const [k, c] of Object.entries(d.arch)) {
        if (!validKey(k) || !validCode(c)) continue;
        const a = (arch[d.m] ||= {});
        if (!a[k]) { a[k] = c; changed = true; }
      }
    }
  }
  if (changed) { save(compact(list, arch, now, rs), arch); emit('stats'); }
  return changed;
}

export function statsPayload() {
  return { records: records().slice(-200), resetAt: resetAt(), dig: digest() };
}
