// Kritzelspiel gegen den Computer.
// Oscar malt (er hat im Katzengarten fleißig geübt): Er paust das Emoji zum Begriff ab – Strich für Strich, erst die
// Umrisse, dann die Details. Profi malt schneller und genauer, Verspielt lässt Striche weg.
// Kritzelst du, rät er mit Katzen-Intuition: Je mehr du malst, desto eher kommt er drauf – vorher tippt er auf
// andere Begriffe aus derselben Kategorie.
import { actorOf } from '../rounds.js';
import { enc } from '../secret.js';
import { pickTerm, termItems } from '../../data/terms.js';
import { emojisFor, catEmoji } from '../../cpu/emoji.js';
import { drawingFor } from '../../cpu/trace.js';
import { catIdOf } from '../mime/cpu.js';
import { normName } from '../../core/util.js';

const GAME = 'draw';
const PACE = { leicht: 1700, mittel: 1150, schwer: 750 };
const MAXS = { leicht: 12, mittel: 20, schwer: 28 };

// Länge der Striche (in Punkten auf 0..1000)
const inkOf = (R) => R.strokes.reduce((a, s) => {
  let l = 0;
  for (let i = 2; i < s.p.length; i += 2) l += Math.hypot(s.p[i] - s.p[i - 2], s.p[i + 1] - s.p[i - 1]);
  return a + l;
}, 0);

export function act(st, me, { level, meta, human }) {
  if (st.phase !== 'play') return null;
  const r = st.r, R = st.rounds[r];
  if (actorOf(st, r) === me) {
    if (!R) {
      const used = st.rounds.map((x) => x?.term).filter(Boolean);
      // lieber Begriffe, die er malen kann (mit Emoji)
      let t = pickTerm(GAME, st.cats, st.level, used);
      for (let i = 0; i < 12 && !emojisFor(t.text).length; i++) t = pickTerm(GAME, st.cats, st.level, used);
      return { ty: 'term', d: { r, w: enc(t.text, meta.id), cat: t.catLabel }, wait: 1400, think: false };
    }
    if (R.status === 'ready') return { ty: 'go', d: { r }, wait: 2600, think: false };
    if (R.status !== 'live') return null;
    const em = emojisFor(R.term);
    const all = drawingFor(em.length ? em : [catEmoji(catIdOf(GAME, R.cat))], MAXS[level] || 20);
    const s = all[R.strokes.length];
    if (!s) return null;
    const pace = PACE[level] || PACE.mittel;
    return { ty: 'stroke', d: { r, c: s.c, s: s.s, p: s.p }, wait: (R.strokes.length ? pace : 1600) * (.7 + Math.random() * .6), think: false };
  }
  // Du kritzelst, er rät
  if (!R || R.status !== 'live' || !human || !R.strokes.length) return null;
  const wrong = R.guesses.filter((g) => !g.ok).length;
  const f = level === 'schwer' ? 1.15 : level === 'leicht' ? .6 : .85;
  const p = Math.min(.85, (inkOf(R) / 9000) * f + wrong * .05);
  let g = R.term;
  if (Math.random() > p) {
    const tried = new Set(R.guesses.map((x) => normName(x.g)));
    const pool = termItems(GAME, [catIdOf(GAME, R.cat) || 'all'], 'alle').filter((x) => !tried.has(normName(x.text)) && normName(x.text) !== normName(R.term));
    if (pool.length) g = pool[Math.floor(Math.random() * pool.length)].text;
  }
  return { ty: 'guess', d: { r, g }, wait: 4200 + Math.random() * 3800 };
}

export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'guess' || ev.by !== cpu || !st.last || st.last.kind !== 'guess' || st.last.ok) return null;
  return Math.random() < .5 ? 'oops' : null;
}
