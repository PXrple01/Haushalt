// Chat zwischen den beiden Handys („Weit weg“). Nachrichten liegen nur auf euren zwei Geräten (localStorage) –
// es gibt keinen Server, der sie speichert. Neue Nachrichten gehen sofort über den gemeinsamen Raum (net.js).
// Ist das andere Handy gerade nicht da, wartet die Nachricht und wird beim nächsten Wiedersehen abgeglichen
// (die letzten SYNC_N Nachrichten). „Angekommen“ = das andere Handy hat sie (chatAck), „Gesehen“ = Chat dort offen (chatRead).
import { get, set, emit, on, me } from './store.js';
import { uid, PIDS } from './util.js';
import { send, onMsg } from './net.js';

export const MAX_LEN = 600;
const MAX = 400;      // so viele Nachrichten bleiben auf dem Gerät
const SYNC_N = 60;    // so viele werden beim Wiedersehen abgeglichen

const valid = (m) => m && typeof m.id === 'string' && /^[a-z0-9]{6,16}$/.test(m.id) && PIDS.includes(m.by)
  && Number.isFinite(m.t) && typeof m.x === 'string' && m.x.trim().length > 0 && m.x.length <= MAX_LEN;
const cmp = (a, b) => a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

let list = (get('chat', []) || []).filter(valid).sort(cmp);
let read = get('chatRead', {}) || {};   // { p: Zeit } bis wohin Person p die Nachrichten der anderen gelesen hat
let seen = get('chatSeen', {}) || {};   // { p: Zeit } bis wohin Person p meine Nachrichten gesehen hat (von dort gemeldet)

function save() {
  if (list.length > MAX) list = list.slice(-MAX);
  set('chat', list);
}

export const messages = () => list.slice();
export const seenBy = (p) => seen[p] || 0;
export const readUpTo = (p = me.get()) => read[p] || 0;
// Ungelesene Nachrichten der anderen Person
export function unread(p = me.get()) {
  const r = read[p] || 0;
  let n = 0;
  for (const m of list) if (m.by !== p && m.t > r) n++;
  return n;
}

// Alles gelesen (Chat ist offen und zu sehen) → dem anderen Handy „gesehen“ melden
export function markRead() {
  const p = me.get();
  if (!p) return;
  const last = list.reduce((a, m) => (m.by !== p ? Math.max(a, m.t) : a), 0);
  if (last <= (read[p] || 0)) return;
  read = { ...read, [p]: last };
  set('chatRead', read);
  send('chatRead', { t: last });
  emit('chat', { kind: 'read' });
}

// Eigene Nachricht
export function say(text) {
  const p = me.get();
  const x = String(text || '').replace(/\r/g, '').trim().slice(0, MAX_LEN);
  if (!p || !x) return null;
  const m = { id: uid(10), by: p, t: Math.max(Date.now(), (list.at(-1)?.t || 0) + 1), x };
  list.push(m);
  save();
  send('chat', { m: { id: m.id, by: m.by, t: m.t, x: m.x } });
  emit('chat', { kind: 'new', m, mine: true });
  return m;
}

// Fremde Nachrichten übernehmen (Vereinigung über die ID). Gibt die neuen zurück.
function merge(ms) {
  if (!Array.isArray(ms)) return [];
  const have = new Set(list.map((m) => m.id));
  const added = [];
  for (const m of ms.slice(-SYNC_N * 2)) {
    if (!valid(m) || have.has(m.id)) continue;
    const c = { id: m.id, by: m.by, t: m.t, x: m.x.trim() };
    list.push(c);
    have.add(c.id);
    added.push(c);
  }
  if (added.length) { list.sort(cmp); save(); }
  return added;
}
function announceNew(added) {
  const p = me.get();
  for (const m of added) emit('chat', { kind: 'new', m, mine: m.by === p });
}
// Nachrichten der anderen Person bestätigen („angekommen“)
function ack(ms, from) {
  const ids = (Array.isArray(ms) ? ms : []).filter((m) => m && m.by === from && typeof m.id === 'string').map((m) => m.id).slice(-SYNC_N * 2);
  if (ids.length) send('chatAck', { ids });
}

onMsg('chat', (msg) => {
  const m = msg.d?.m;
  if (!valid(m) || m.by !== msg.from) return;
  announceNew(merge([m]));
  ack([m], msg.from);
});
onMsg('chatSync', (msg) => {
  const d = msg.d || {};
  const ms = Array.isArray(d.ms) ? d.ms.filter((m) => valid(m)) : [];
  announceNew(merge(ms));
  ack(ms, msg.from);
  if (PIDS.includes(msg.from) && Number.isFinite(d.read) && d.read > (seen[msg.from] || 0)) {
    seen = { ...seen, [msg.from]: d.read };
    set('chatSeen', seen);
    emit('chat', { kind: 'seen' });
  }
});
onMsg('chatAck', (msg) => {
  const ids = new Set(Array.isArray(msg.d?.ids) ? msg.d.ids : []);
  let n = 0;
  for (const m of list) if (ids.has(m.id) && m.by === me.get() && !m.ok) { m.ok = 1; n++; }
  if (n) { save(); emit('chat', { kind: 'ack' }); }
});
onMsg('chatRead', (msg) => {
  const t = msg.d?.t;
  if (!PIDS.includes(msg.from) || !Number.isFinite(t) || t <= (seen[msg.from] || 0)) return;
  seen = { ...seen, [msg.from]: t };
  set('chatSeen', seen);
  // Wer gelesen hat, hat die Nachrichten auch bekommen
  let n = 0;
  for (const m of list) if (m.by === me.get() && m.t <= t && !m.ok) { m.ok = 1; n++; }
  if (n) save();
  emit('chat', { kind: 'seen' });
});
onMsg('chatTyping', (msg) => { if (PIDS.includes(msg.from) && msg.from !== me.get()) emit('chat-typing', { from: msg.from }); });

// „tippt …“ – höchstens alle 2,5 s
let lastTyping = 0;
export function typing() {
  const now = Date.now();
  if (now - lastTyping < 2500) return;
  lastTyping = now;
  send('chatTyping', {});
}

// Beim (Wieder-)Verbinden und wenn das andere Handy auftaucht: die letzten Nachrichten abgleichen
function hello() {
  const p = me.get();
  if (!p) return;
  send('chatSync', { ms: list.slice(-SYNC_N).map(({ id, by, t, x }) => ({ id, by, t, x })), read: read[p] || 0 });
}
on('net-online', hello);
on('partner-join', hello);
