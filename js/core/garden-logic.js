// Euer Garten, Oscars Geschenke und Oscars Laune – reine Logik ohne Browser (testbar).
//
// Garten: Jeder Tag, an dem ihr spielt, lässt eine Blume wachsen. Welche, bestimmt das erste Spiel des Tages
// (beide Handys kommen so zum selben Ergebnis). Wer an dem Tag gespielt hat, steht in w (1 = jos, 2 = joh, 3 = beide).
//   days: { 'JJJJ-MM-TT': { g: spiel, t: Zeit des ersten Spiels, l: Zeit des letzten, w: 1|2|3, n: Partien } }
// Geschenke: Für jede geschaffte Tages-Hürde (Himmelhüpfer, Kuschelblock, Glöckchenregen, Flatterherz) gibt’s etwas.
//   hurdles: { 'spiel:person:JJJJ-MM-TT': Anzahl Hürden an dem Tag }  → zusammengezählt = Anzahl Geschenke-Punkte
// Beides wird aus der Bilanz und den Partien gesammelt und bleibt gespeichert – auch wenn die Bilanz zurückgesetzt wird.
import { dayKey, isBonus } from '../games/hurdle.js';

const BIT = { jos: 1, joh: 2 };
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const HURDLE_RE = /^(jump|block|bells|flap):(jos|joh):(\d{4}-\d{2}-\d{2}):(\d{1,4})$/;
export const GARDEN_GAMES = ['hangman', 'whoami', 'number', 'mime', 'draw', 'ships', 'escape', 'krimi', 'cutepresso', 'blind', 'meld', 'wave', 'ttt', 'jump', 'block', 'bells', 'flap', 'stars', 'foto'];

export const emptyGarden = () => ({ days: {}, hurdles: {} });
export const prevDay = (day) => { const [y, m, d] = day.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1, 12)); };

// Was wurde wann von wem gespielt? (aus Bilanz-Einträgen und gespeicherten Partien)
export function activityOf(records = [], sessions = []) {
  const out = [];
  for (const r of records) {
    if (!r || !GARDEN_GAMES.includes(r.game) || !Number.isFinite(r.ts)) continue;
    // Tages-Hürden spielt man allein, alles andere zu zweit
    const w = r.mode === 'solo' ? BIT[r.winner] : 3;
    if (w) out.push({ day: dayKey(new Date(r.ts)), g: r.game, t: r.ts, w });
  }
  for (const s of sessions) {
    const m = s?.meta, evs = s?.evs || [];
    if (!m || !GARDEN_GAMES.includes(m.game) || evs.length < 2) continue; // nur angefangene Partien
    let w = 0;
    if (m.cpu) w = BIT[m.cpu === 'jos' ? 'joh' : 'jos'];         // gegen Oscar/Kiki: nur der Mensch
    else if (m.mode === 'couch') w = 3;                          // ein Handy, beide spielen
    else for (const e of evs) w |= BIT[e.by] || 0;               // weit weg: wer hat mitgemacht?
    const t = Number.isFinite(m.created) ? m.created : evs[0].t;
    const last = evs[evs.length - 1]?.t || t;
    if (w && Number.isFinite(t)) out.push({ day: dayKey(new Date(t)), g: m.game, t, l: last, w });
  }
  return out;
}

// Tätigkeiten in die Tage eintragen. Gibt true zurück, wenn sich etwas geändert hat.
export function addActivity(days, acts) {
  let ch = false;
  for (const a of acts) {
    const l = Math.max(a.t, a.l || 0);
    const e = days[a.day];
    if (!e) { days[a.day] = { g: a.g, t: a.t, l, w: a.w }; ch = true; continue; }
    if (a.t < e.t || (a.t === e.t && a.g < e.g)) { e.g = a.g; e.t = a.t; ch = true; }
    if (l > (e.l || 0)) { e.l = l; ch = true; }
    if ((e.w | a.w) !== e.w) { e.w |= a.w; ch = true; }
  }
  return ch;
}

// Hürden aus der Bilanz zählen (je Spiel, Person und Tag die höchste geschaffte)
export function addHurdles(hurdles, records = []) {
  let ch = false;
  for (const r of records) {
    const m = typeof r?.id === 'string' && r.id.match(HURDLE_RE);
    if (!m || r.winner !== m[2]) continue;
    const k = `${m[1]}:${m[2]}:${m[3]}`, n = +m[4] + 1;
    if ((hurdles[k] || 0) < n) { hurdles[k] = n; ch = true; }
  }
  return ch;
}

// Partien je Tag zählen (für Fischmünzen; n im Tag). Der höchste bekannte Stand bleibt – auch wenn alte
// Bilanz-Einträge ins Monats-Archiv wandern.
export function addCounts(days, records = []) {
  const cnt = {};
  for (const r of records) {
    if (!r || !GARDEN_GAMES.includes(r.game) || !Number.isFinite(r.ts) || isBonus(r)) continue;
    const d = dayKey(new Date(r.ts));
    cnt[d] = (cnt[d] || 0) + 1;
  }
  let ch = false;
  for (const [d, n] of Object.entries(cnt)) {
    const e = days[d];
    if (e && (e.n || 0) < n) { e.n = Math.min(n, 999); ch = true; }
  }
  return ch;
}

// Garten vom anderen Handy übernehmen (nur gültige Einträge)
export function mergeGarden(local, remote) {
  let ch = false;
  const acts = [];
  for (const [day, e] of Object.entries(remote?.days || {})) {
    if (!DAY_RE.test(day) || !e || !GARDEN_GAMES.includes(e.g) || !Number.isFinite(e.t) || ![1, 2, 3].includes(e.w)) continue;
    acts.push({ day, g: e.g, t: e.t, l: Number.isFinite(e.l) ? e.l : e.t, w: e.w });
  }
  if (addActivity(local.days, acts)) ch = true;
  for (const [day, e] of Object.entries(remote?.days || {})) {
    const mine = local.days[day];
    if (mine && Number.isInteger(e?.n) && e.n > 0 && e.n <= 999 && (mine.n || 0) < e.n) { mine.n = e.n; ch = true; }
  }
  for (const [k, n] of Object.entries(remote?.hurdles || {})) {
    if (!/^(jump|block|bells|flap):(jos|joh):\d{4}-\d{2}-\d{2}$/.test(k) || !Number.isInteger(n) || n < 1 || n > 999) continue;
    if ((local.hurdles[k] || 0) < n) { local.hurdles[k] = n; ch = true; }
  }
  return ch;
}

export const hurdleCount = (hurdles) => Object.values(hurdles || {}).reduce((a, n) => a + n, 0);
export const flowerDays = (days) => Object.keys(days || {}).sort();

// ---------- Oscars Geschenke ----------
// at = so viele Hürden insgesamt (ihr beide zusammen). slot: wo er es trägt.
export const GIFTS = [
  { id: 'schleife', at: 1, slot: 'ear', name: 'Rosa Schleifchen', e: '🎀' },
  { id: 'wolle', at: 2, slot: 'toyR', name: 'Wollknäuel', e: '🧶' },
  { id: 'fliege', at: 4, slot: 'neck', name: 'Fliege', e: '🤵' },
  { id: 'huetchen', at: 6, slot: 'head', name: 'Partyhütchen', e: '🥳' },
  { id: 'maus', at: 9, slot: 'toyL', name: 'Spielzeugmaus', e: '🐭' },
  { id: 'schal', at: 12, slot: 'neck', name: 'Kuschelschal', e: '🧣' },
  { id: 'kranz', at: 16, slot: 'head', name: 'Blumenkranz', e: '🌼' },
  { id: 'umhang', at: 20, slot: 'back', name: 'Superhelden-Umhang', e: '🦸' },
  { id: 'glitzer', at: 25, slot: 'sky', name: 'Glitzersternchen', e: '✨' },
  { id: 'zauberhut', at: 30, slot: 'head', name: 'Zauberhut', e: '🪄' },
  { id: 'medaille', at: 40, slot: 'neck', name: 'Goldmedaille', e: '🥇' },
  { id: 'krone', at: 50, slot: 'head', name: 'Krone', e: '👑' },
];
export const giftsFor = (n) => GIFTS.filter((g) => n >= g.at);
export const nextGift = (n) => GIFTS.find((g) => n < g.at) || null;
// Was er trägt: je Platz das zuletzt bekommene Geschenk
export function wornGifts(n) {
  const by = {};
  for (const g of giftsFor(n)) by[g.slot] = g.id;
  return Object.values(by);
}

// ---------- Oscars Laune ----------
// purr = ihr habt heute beide gespielt · happy = in den letzten zwei Tagen war jemand da · sulk = zu lange allein
// (ganz am Anfang, ohne jeden Eintrag, ist er einfach gut gelaunt)
export function moodOf(days, now = Date.now(), lastChat = 0) {
  const keys = flowerDays(days);
  if (!keys.length && !lastChat) return 'happy';
  const today = dayKey(new Date(now));
  if (days[today]?.w === 3) return 'purr';
  let last = lastChat || 0;
  for (const k of keys.slice(-3)) last = Math.max(last, days[k].l || days[k].t || 0);
  return now - last < 48 * 3600e3 ? 'happy' : 'sulk';
}
