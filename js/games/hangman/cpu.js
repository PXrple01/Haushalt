// Galgenmännchen – Computer-Gegner.
// Versteckt er das Wort, nimmt er eines aus dem Wortpool (Länge passend zur Stufe).
// Rät er, sieht er nur das Muster (Länge, Leerzeichen, aufgedeckte Buchstaben) und die falschen Buchstaben.
// Verspielt: rät nach Buchstaben-Häufigkeit mit Zufall. Clever und Profi: suchen im Wortpool alle Wörter, die zum
// Muster passen, und nehmen den Buchstaben, der in den meisten davon steckt. Profi löst, sobald nur eins übrig ist.
import { cleanWord } from '../../core/util.js';
import { WORDS, WORD_CATS } from '../../data/words.js';
import { isLetter, enc } from './logic.js';

const FREQ = 'ENISRATDHULCGMOBWFKZPVÜÄÖJYXQß'.split('');
let DICT = null;
const dict = () => (DICT ||= [...new Set(WORDS.map((w) => cleanWord(w.text).word).filter(Boolean))]);

// Muster aus Sicht der ratenden Person
function pattern(st) {
  return [...st.word].map((c) => (!isLetter(c) || st.guessed.includes(c) ? c : null));
}
function candidates(st) {
  const pat = pattern(st);
  const wrong = new Set(st.wrong);
  const guessed = new Set(st.guessed);
  const failed = new Set(st.solves.filter((x) => !x.ok).map((x) => x.w));
  return dict().filter((w) => {
    const cs = [...w];
    if (cs.length !== pat.length || failed.has(w)) return false;
    for (let i = 0; i < cs.length; i++) {
      const p = pat[i], c = cs[i];
      if (p != null) { if (c !== p) return false; }
      else if (!isLetter(c) || guessed.has(c) || wrong.has(c)) return false;
    }
    return true;
  });
}

export function act(st, me, { level, meta }) {
  // Wort verstecken
  if (st.phase === 'setup') {
    if (st.setter !== me) return null;
    const want = level === 'leicht' ? 'leicht' : level === 'mittel' ? 'mittel' : 'schwer';
    const pool = WORDS.filter((w) => w.level === want && cleanWord(w.text).letters >= 4);
    const w = pool[Math.floor(Math.random() * pool.length)] || WORDS[0];
    const cat = WORD_CATS.find((c) => c.id === w.cat)?.label || '';
    return { ty: 'word', d: { w: enc(cleanWord(w.text).word, meta.id), hint: '', cat }, wait: 1800 + Math.random() * 1200 };
  }
  if (st.phase !== 'play' || st.guesser !== me) return null;
  const open = FREQ.filter((l) => !st.guessed.includes(l));
  if (!open.length) return null;
  const wait = 1100 + Math.random() * 1100;

  if (level !== 'leicht') {
    const cand = candidates(st);
    if (cand.length === 1 && (level === 'schwer' || pattern(st).filter((x) => x == null).length <= 2)) {
      return { ty: 'solve', d: { w: cand[0] }, wait: wait + 500 };
    }
    if (cand.length) {
      const count = new Map();
      for (const w of cand) for (const c of new Set(w)) if (isLetter(c) && !st.guessed.includes(c)) count.set(c, (count.get(c) || 0) + 1);
      const ranked = [...count.entries()].sort((a, b) => b[1] - a[1] || FREQ.indexOf(a[0]) - FREQ.indexOf(b[0]));
      if (ranked.length) {
        const pickI = level === 'mittel' && Math.random() < .2 ? Math.min(ranked.length - 1, 1) : 0;
        return { ty: 'guess', d: { l: ranked[pickI][0] }, wait };
      }
    }
  }
  // Häufigkeit (bei Verspielt mit etwas Zufall)
  const spread = level === 'leicht' ? 6 : 2;
  const l = open[Math.floor(Math.random() * Math.min(spread, open.length))];
  return { ty: 'guess', d: { l }, wait };
}

// Stimmung nach einem Buchstaben: du findest einen in seinem Wort → er erschrickt; er rät daneben → „Mist“
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'guess' || !st.last || st.last.kind !== 'guess') return null;
  if (ev.by === cpu) return st.last.hit ? null : 'oops';
  return st.last.hit ? 'scared' : 'proud';
}
