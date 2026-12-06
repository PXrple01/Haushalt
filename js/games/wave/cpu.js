// Gleiche Welle – der Computer spielt mit (gemeinsam, ohne Gewinner).
// Als Hellseher gibt er einen „Pfoten-Hinweis“: wie weit Richtung welcher Seite („ziemlich heiß“, „genau in der
// Mitte“). Verspielt verrutscht dabei gern mal um eine Stufe, Profi sagt es ganz genau.
// Als Rater liest er deinen Hinweis: Er versteht die beiden Seiten-Wörter (auch mit „nicht“), Stärke-Wörter wie
// „sehr“, „ziemlich“, „eher“, „Mitte“ – und Zahlen („70“, „7 von 10“). Alles andere rät er nach Bauchgefühl.
import { pairText } from './logic.js';
import { normName } from '../../core/util.js';

// Stufen von links (0) nach rechts (100): Mitte des Bereichs und Text
const BANDS = [
  [3, (l) => `Mega „${l}“ – mehr geht nicht!`],
  [12, (l) => `Sehr „${l}“`],
  [23, (l) => `Ziemlich „${l}“`],
  [35, (l) => `Eher „${l}“`],
  [44, (l) => `Ein kleines bisschen „${l}“`],
  [50, () => 'Genau in der Mitte'],
];
const bandsFor = (L, R) => [
  ...BANDS.map(([c, f]) => ({ c, text: f(L) })),
  ...BANDS.slice(0, 5).reverse().map(([c, f]) => ({ c: 100 - c, text: f(R) })),
];

export function clueFor(st, level, target = st.target) {
  const [L, R] = pairText(st.card);
  const bands = bandsFor(L, R);
  let i = 0;
  bands.forEach((b, k) => { if (Math.abs(b.c - target) < Math.abs(bands[i].c - target)) i = k; });
  // Verspielt verrutscht öfter um eine Stufe, Clever selten, Profi nie
  const slip = level === 'leicht' ? .4 : level === 'mittel' ? .12 : 0;
  if (Math.random() < slip) i = Math.max(0, Math.min(bands.length - 1, i + (Math.random() < .5 ? -1 : 1)));
  let text = bands[i].text;
  // Profi verrät noch, ob es eher zur Mitte oder zum Rand geht
  if (level === 'schwer' && bands[i].c !== 50) {
    const d = target - bands[i].c;
    if (Math.abs(d) >= 3) text += (d < 0) === (bands[i].c < 50) ? ' (eher Richtung Rand)' : ' (eher Richtung Mitte)';
  }
  return text.slice(0, 60);
}

// ---------- Hinweis der Person lesen ----------
const STRONG = [
  [/\b(mega|extrem|total|absolut|ultra|maximal|komplett|unfassbar|am meisten|voll und ganz|100)\b/, .95],
  [/\b(sehr|richtig|echt|voll|krass|besonders|super|wahnsinnig|mega)\b/, .78],
  [/\b(ziemlich|recht|ganz schon|deutlich|ordentlich|ganz)\b/, .58],
  [/\b(eher|etwas|bisschen|leicht|tendenziell|wenig|minimal|kaum|knapp)\b/, .3],
];
const MID = /\b(mitte|mittel|neutral|dazwischen|halb halb|halbe|egal|weder)\b/;
const stem = (w) => normName(w).split(' ').filter((x) => x.length > 2).map((x) => x.slice(0, Math.max(4, Math.min(6, x.length - 1))));

export function readClue(clue, card) {
  const t = ' ' + normName(clue) + ' ';
  // Zahlen: „70“, „7 von 10“, „70 %“
  const of10 = t.match(/\b(\d{1,2}) von 10\b/);
  if (of10) return { v: Math.max(0, Math.min(100, +of10[1] * 10)), sure: true };
  const num = t.match(/\b(\d{1,3})\b/);
  if (num && +num[1] <= 100 && !/\b(\d{1,3}) (jahre|euro|cm|kg|grad|uhr|mal)\b/.test(t)) return { v: +num[1], sure: true };
  const [L, R] = pairText(card);
  const sl = stem(L), sr = stem(R);
  const has = (ss, other) => ss.filter((x) => !other.includes(x)).some((x) => t.includes(' ' + x));
  let side = 0;
  const l = has(sl, sr), r = has(sr, sl);
  if (l && !r) side = -1; else if (r && !l) side = 1;
  // „nicht heiß“ → eher kalt
  let k = STRONG.find(([re]) => re.test(t))?.[1];
  if (side && /\b(nicht|kein|keine|un)\b/.test(t)) { side = -side; k = Math.min(k ?? .4, .4); }
  if (!side) return MID.test(t) ? { v: 50, sure: true } : { v: null, sure: false };
  return { v: Math.round(50 + side * 50 * (k ?? .6)), sure: true };
}

const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
const NOISE = { leicht: 14, mittel: 6, schwer: 2 };

export function act(st, me, { level }) {
  if (st.phase !== 'play') return null;
  if (st.clue == null) {
    if (st.psychic !== me) return null;
    return { ty: 'clue', d: { r: st.r, text: clueFor(st, level) }, wait: 2200 + Math.random() * 1500 };
  }
  if (st.guesser !== me) return null;
  const read = readClue(st.clue, st.card);
  // Bauchgefühl: irgendwo um die Mitte
  const v = read.v == null ? 50 + (Math.random() - .5) * 60 : read.v + (Math.random() - .5) * 2 * (NOISE[level] || 6);
  return { ty: 'guess', d: { r: st.r, v: clamp(v) }, wait: 2600 + Math.random() * 1800 };
}

// Stimmung: sehr nah dran → stolz; daneben → „Mist“
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'guess' || !st.last || st.last.kind !== 'guess') return null;
  if (st.last.pts >= 4) return 'proud';
  if (st.last.pts === 0) return 'oops';
  return null;
}
