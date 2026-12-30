// Oscars Kleiderschrank im Browser: Sammlung, Outfit, Fischmünzen, Pakete, Brieftaube, Geheimnisse.
// Gespeichert: „wardrobe“ (gemeinsam, wird mit dem anderen Handy abgeglichen) und „wardLocal“ (nur dieses Handy:
// ungeöffnete Pakete, Zähler für Geheimnisse, Brieftauben heute). Die Regeln stehen in wardrobe-logic.js.
import { get, set, on, emit, me, prefs } from './store.js';
import { send, onMsg, netState } from './net.js';
import { allSessions } from './sync.js';
import { messages } from './chat.js';
import { isSolo } from './solo.js';
import { garden, giftPoints } from './garden.js';
import { wornGifts, flowerDays } from './garden-logic.js';
import { dayKey, isBonus } from '../games/hurdle.js';
import { reduce as starsReduce, CIDS } from '../games/stars/logic.js';
import { FRESH_T, FRESH_DAY, freshDays, freshHurdles } from './fresh.js';
import {
  ITEM, SECRET, SHINY_CHANCE, emptyWard, validWard, wardSince, mergeWard, fitIds, initWard, newMilestones, secretsMet, recordFacts,
  streakOf, flameTier, coinsEarned, spent, shopFor, rollDrop, pigeonChance, PIGEON, setOf, SLOT_IDS,
} from './wardrobe-logic.js';

const PIDS = ['jos', 'joh'];
const today = () => dayKey();

// ---------- Laden / Speichern ----------
function loadLocal() {
  const v = get('wardLocal');
  const L = v && typeof v === 'object' ? v : {};
  return {
    pend: Array.isArray(L.pend) ? L.pend.filter((x) => x && (ITEM[x.id] || (x.id === 'coins' && Number.isInteger(x.coins)))) : [],
    pokes: Number.isInteger(L.pokes) ? L.pokes : 0,
    cst: Array.isArray(L.cst) ? L.cst.filter((c) => CIDS.includes(c)) : [],
    pig: L.pig && typeof L.pig === 'object' ? L.pig : { d: '', n: 0 },
    seen: Array.isArray(L.seen) ? L.seen : [], // Pakete, deren Taube schon geflogen ist
  };
}
let W = validWard(get('wardrobe'));
let L = loadLocal();
if (!W) {
  // Erster Start mit Schrank: bisherige Geschenke übernehmen (so angezogen wie vorher), dazu das Halbe Herz als Paket
  const pts = giftPoints();
  W = initWard(pts, wornGifts(pts));
  W.own.herz = { t: 1, src: 'start' };
  L.pend.push({ id: 'herz', src: 'start', t: Date.now() });
  set('wardrobe', W);
  set('wardLocal', L);
  set('wardFresh', FRESH_T);
}
// Neustart (fresh.js): einmal alles vor dem Stichtag wegräumen – nur das Halbe Herz bleibt
if (get('wardFresh', 0) !== FRESH_T) {
  W = { ...emptyWard(), ...wardSince(W, FRESH_T, FRESH_DAY) };
  if (!W.own.herz) W.own.herz = { t: 1, src: 'start' };
  if (!W.fit.hals) W.fit.hals = { id: 'herz', t: FRESH_T || 1 };
  L = { ...L, pend: [], pokes: 0, cst: [], seen: [] };
  set('wardrobe', W);
  set('wardLocal', L);
  set('wardFresh', FRESH_T);
}
const freshG = () => { const g = garden(); return { days: freshDays(g.days), hurdles: freshHurdles(g.hurdles) }; };

let shareT = 0;
function share() {
  clearTimeout(shareT);
  shareT = setTimeout(() => send('wardrobe', W), 500);
}
function saveW() { set('wardrobe', W); emit('ward'); share(); }
function saveL() { set('wardLocal', L); emit('ward'); }

// Neues Paket für dieses Handy (src: ms | drop | shop | secret | start; by: wer es bekommen/gekauft hat)
function addPend(o) {
  if (L.pend.some((x) => x.id === o.id && !!x.up === !!o.up)) return;
  L.pend.push({ id: o.id, s: o.s ? 1 : 0, src: o.src, ...(o.by ? { by: o.by } : {}), ...(o.up ? { up: 1 } : {}), ...(o.pig ? { pig: 1 } : {}), t: Date.now() });
}
// Teil in die gemeinsame Sammlung (mit Paket hier); schillernd mit 1:40, wenn nicht anders gesagt
function grant(id, src, o = {}) {
  if (!ITEM[id] || W.own[id]) return false;
  const s = o.s ?? Math.random() < SHINY_CHANCE;
  W.own[id] = { t: Date.now(), src, by: me.get() || undefined, ...(s ? { s: 1 } : {}) };
  addPend({ id, s, src, by: me.get(), pig: o.pig });
  return true;
}

// ---------- Was alles freigespielt ist ----------
let checkT = 0;
function check() {
  clearTimeout(checkT);
  checkT = setTimeout(checkNow, 350);
}
function checkNow() {
  let ch = false;
  for (const id of newMilestones(W, giftPoints())) if (grant(id, 'ms')) ch = true;
  const p = me.get();
  if (PIDS.includes(p)) {
    const recs = (get('stats', []) || []).filter((r) => r && r.ts >= FRESH_T && (r.mode !== 'solo' || r.winner === p));
    const c = {
      ...recordFacts(recs, p),
      pokes: L.pokes,
      chat: messages().filter((m) => m && m.t >= FRESH_T).length,
      flowers: flowerDays(freshG().days).length,
      stars: L.cst.length,
    };
    for (const id of secretsMet(c)) if (grant(id, 'secret', {})) ch = true;
  }
  if (ch) { saveW(); saveL(); }
}

// Sternbilder, die ihr fertig verbunden habt (für ein Geheimnis)
function scanStars() {
  let ch = false;
  for (const s of allSessions()) {
    if (s?.meta?.game !== 'stars' || !(s.meta.created >= FRESH_T)) continue;
    const st = starsReduce(s.meta, s.evs || []);
    if (st.phase === 'end' && !st.aborted && !L.cst.includes(st.c)) { L.cst.push(st.c); ch = true; }
  }
  if (ch) { saveL(); check(); }
}

// ---------- Brieftaube ----------
// Nach jeder Partie/Hürde, an der ich beteiligt war: mit etwas Glück (Glückssträhne hilft) ein Paket. Höchstens 2 am Tag.
function pigeon(r) {
  const p = me.get();
  if (!r || isBonus(r) || !PIDS.includes(p) || (r.mode === 'solo' && r.winner !== p)) return;
  const d = today();
  if (L.pig.d !== d) L.pig = { d, n: 0 };
  if (L.pig.n >= PIGEON.perDay) return;
  if (Math.random() >= pigeonChance(streak())) return;
  L.pig.n++;
  const res = rollDrop(Math.random, W.own, streak());
  if (res.coins) {
    W.bonus[`dup-${d}-${L.pig.n}-${p}`] = res.coins;
    L.pend.push({ id: 'coins', coins: res.coins, src: 'drop', pig: 1, t: Date.now() });
  } else if (res.up) {
    W.own[res.id].s = 1;
    addPend({ id: res.id, s: 1, src: 'drop', by: p, up: 1, pig: 1 });
  } else {
    grant(res.id, 'drop', { s: res.s, pig: 1 });
  }
  saveW(); saveL();
}

// ---------- Vom anderen Handy ----------
onMsg('wardrobe', (m) => {
  // Fehlt dem anderen Handy etwas, das wir haben? Dann schicken wir unseren Stand zurück.
  // So werden beide gleich, auch wenn eine Nachricht kam, bevor dieser Teil der App geladen war.
  const theirs = emptyWard();
  mergeWard(theirs, wardSince(m.d, FRESH_T, FRESH_DAY));
  const d = wardSince(m.d, FRESH_T, FRESH_DAY); // Altes vom anderen Handy (vor dem Neustart) nicht übernehmen
  const { ch, added } = mergeWard(W, d);
  if (mergeWard(theirs, W).ch) share();
  if (!ch) return;
  for (const a of added) addPend({ ...a, by: a.by || (PIDS.includes(m.from) ? m.from : undefined) });
  set('wardrobe', W);
  saveL();
});

on('stats-add', (r) => pigeon(r));
on('stats', check);
on('garden', check);
on('chat', (e) => { if (e?.kind === 'new') check(); });
on('session', () => { clearTimeout(scanT); scanT = setTimeout(scanStars, 400); });
let scanT = 0;
on('partner-join', () => { share(); emit('ward'); });
on('partner-leave', () => emit('ward'));
on('net-online', share);
on('prefs', (e) => { if (e?.k === 'mode' || e?.k === 'play') emit('ward'); });
// Erst jetzt geladen, aber das andere Handy ist schon da: gleich abgleichen
if (netState().partner) share();
scanStars();
check();

// ---------- Für die Bildschirme ----------
export const wardrobe = () => W;
export const owned = (id) => !!W.own[id];
export const isShiny = (id) => !!W.own[id]?.s;
export const streak = () => streakOf(freshG().days, today());
export const coins = () => coinsEarned(freshG(), W.bonus) - spent(W.buy);
export const shop = () => shopFor(today(), W.own);
export const worn = () => fitIds(W);
export const wornIn = (slot) => { const id = W.fit[slot]?.id; return id && W.own[id] ? id : null; };
export const pending = () => L.pend.slice();
export const newIds = () => new Set(L.pend.map((x) => x.id));

// Sind gerade beide da? (nebeneinander auf einem Handy oder weit weg und das andere Handy ist online)
export function together() {
  if (isSolo()) return false;
  return prefs.get('mode') === 'couch' || !!netState().partner;
}

// So sieht Oscar gerade aus (für mascot(..., { look }))
export function look(o = {}) {
  const ids = fitIds(W);
  const shiny = {};
  for (const id of ids) if (W.own[id].s) shiny[id] = 1;
  return { ids, shiny, me: me.get(), joined: together(), flame: flameTier(streak()), set: setOf(ids)?.id || null, live: !!o.live };
}
// Kurzer Schlüssel: hat sich Oscars Aussehen geändert?
export const lookKey = () => { const l = look(); return `${l.ids.join()}|${Object.keys(l.shiny).join()}|${l.joined}|${l.flame}|${l.me}`; };

export function equip(id) {
  const x = ITEM[id];
  if (!x || !W.own[id]) return false;
  W.fit[x.slot] = { id, t: Date.now() };
  saveW();
  return true;
}
export function unequip(slot) {
  if (!SLOT_IDS.includes(slot) || !W.fit[slot]?.id) return false;
  W.fit[slot] = { id: null, t: Date.now() };
  saveW();
  return true;
}
// Ein ganzes Set anziehen (alles, was ihr davon habt)
export function equipAll(ids) {
  const t = Date.now();
  for (const id of ids) if (W.own[id]) W.fit[ITEM[id].slot] = { id, t };
  saveW();
}

// Im Laden kaufen: gibt das neue Paket zurück (oder null, wenn's nicht geht)
export function buy(id) {
  const offer = shop().find((o) => o.id === id);
  if (!offer || W.own[id] || coins() < offer.price) return null;
  W.buy[id] = { c: offer.price, t: Date.now() };
  grant(id, 'shop');
  saveW(); saveL();
  return L.pend.find((x) => x.id === id) || null;
}

// Oscar angestupst (Lobby, Garten, Schrank) – zählt für ein Geheimnis
export function poke() {
  L.pokes++;
  set('wardLocal', L);
  if (L.pokes >= 50) check();
}

// Pakete auspacken: das erste (oder ein bestimmtes) nehmen und aus der Liste streichen
export function takePackage(id) {
  const i = id ? L.pend.findIndex((x) => x.id === id) : 0;
  if (i < 0 || !L.pend[i]) return null;
  const [x] = L.pend.splice(i, 1);
  saveL();
  return x;
}
// Taube schon gezeigt? (bringt jedes Paket einmal in die Lobby)
export function pigeonDue() {
  const x = L.pend.find((p) => !L.seen.includes(p.t));
  return x || null;
}
export function pigeonShown(x) {
  if (!x) return;
  L.seen = [...L.seen.slice(-20), x.t];
  set('wardLocal', L);
}

// Geheimnis-Hinweis für ein Teil (Rätsel)
export const secretHint = (id) => SECRET[id]?.hint || '';

// Nur für Tests im Browser (?dev): Paket sofort, Münzen dazu
export const __dev = {
  give: (id, s = false) => { if (grant(id, 'drop', { s, pig: 1 })) { saveW(); saveL(); } },
  coins: (n) => { W.bonus[`dev-${Date.now()}`] = n; saveW(); },
  pigeon: (shiny = false) => {
    L.pig = { d: '', n: 0 };
    const seq = [0, shiny ? 0 : 0.9, 0.3, 0.5];
    let i = 0;
    const r = Math.random;
    Math.random = () => seq[i++ % seq.length];
    try { pigeon({ mode: 'couch', winner: 'draw' }); } finally { Math.random = r; }
  },
};
