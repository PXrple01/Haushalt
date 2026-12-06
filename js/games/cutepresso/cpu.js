// Cutepresso – Computer-Gegner. Er rät dieselbe Redewendung gleichzeitig mit dir und sieht nur die Farben seiner
// eigenen Versuche. Er kennt die Redewendungen der App und behält nur die, die zu Wortlängen und Farben passen.
// Weil bei Gleichstand die Zeit zählt, bestimmt die Stufe vor allem sein Tempo:
// Verspielt tippt gemütlich und rät manchmal daneben, Clever ist flott, Profi wählt den Versuch, der am meisten verrät.
import { PHRASES } from '../../data/redewendungen.js';
import { wordsOf, score, splitLike } from './logic.js';

let BY_SHAPE = null;
function byShape() {
  if (BY_SHAPE) return BY_SHAPE;
  BY_SHAPE = new Map();
  for (const ph of PHRASES) {
    const w = wordsOf(ph.p);
    const k = w.map((x) => x.length).join('-');
    if (!BY_SHAPE.has(k)) BY_SHAPE.set(k, []);
    const flat = w.join('');
    if (!BY_SHAPE.get(k).some((x) => x.flat === flat)) BY_SHAPE.get(k).push({ flat, words: w });
  }
  return BY_SHAPE;
}
const sig = (rows) => rows.map((w) => w.join('')).join('|');

function candidates(ans, pr) {
  const all = byShape().get(ans.map((x) => x.length).join('-')) || [];
  return all.filter((c) => pr.guesses.every((g, i) => sig(score(splitLike(g, c.words), c.words)) === sig(pr.rows[i])));
}

// Profi: Versuch mit den kleinsten zu erwartenden Resten
function bestGuess(cand) {
  if (cand.length <= 2) return cand[0];
  let best = cand[0], bestE = Infinity;
  for (const g of cand.slice(0, 80)) {
    const parts = new Map();
    for (const c of cand) { const k = sig(score(splitLike(g.flat, c.words), c.words)); parts.set(k, (parts.get(k) || 0) + 1); }
    let e = 0;
    for (const n of parts.values()) e += n * n;
    if (e < bestE) { bestE = e; best = g; }
  }
  return best;
}

const PACE = { leicht: [26000, 16000], mittel: [16000, 9000], schwer: [9000, 6000] }; // Grundzeit + Zufall je Versuch

export function act(st, me, { level, human }) {
  if (st.phase !== 'play') return null;
  const r = st.cur[me];
  if (r >= st.rounds) return null;
  const pr = st.pl[me][r];
  const [base, spread] = PACE[level] || PACE.mittel;
  if (pr.status === 'idle') {
    // er fängt eine Runde an, sobald du sie anfängst (oder schon weiter bist)
    const hr = human && st.pl[human]?.[r];
    if (hr && st.cur[human] <= r && hr.status === 'idle') return null;
    return { ty: 'start', d: { p: me, r }, wait: 600, think: false };
  }
  if (pr.status !== 'playing') return null;
  const ans = st.list[r].words;
  const shape = byShape().get(ans.map((x) => x.length).join('-')) || [];
  let cand = candidates(ans, pr);
  if (!cand.length) cand = shape;
  let g;
  if (level === 'leicht' && Math.random() < .3 && shape.length > 1) g = shape[Math.floor(Math.random() * shape.length)];
  else if (level === 'schwer') g = bestGuess(cand);
  else g = cand[Math.floor(Math.random() * cand.length)];
  if (!g) return { ty: 'giveup', d: { p: me, r }, wait: base };
  // der erste Versuch dauert etwas länger (lesen, überlegen); Tippen braucht Zeit je Buchstabe
  const wait = (pr.guesses.length ? base : base * 1.3) + Math.random() * spread + g.flat.length * 120;
  return { ty: 'guess', d: { p: me, r, g: g.flat }, wait, think: false };
}
