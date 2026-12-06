// Zahl erraten – Computer-Gegner. Er denkt sich eine Zahl, beantwortet Frage-Karten ehrlich (über deren Regel)
// und fragt selbst mit Karten. Er merkt sich, welche Zahlen nach seinen Fragen noch möglich sind.
// Verspielt: nimmt irgendeine nützliche Karte und tippt früh. Clever: eine der drei besten Karten.
// Profi: immer die Karte, die die übrigen Zahlen am gleichmäßigsten teilt, und tippt erst, wenn es sich lohnt.
import { MIN, MAX } from './logic.js';
import { CARDS, cardById } from '../../data/questions.js';
import { enc } from '../secret.js';

function possible(st, me) {
  let c = [];
  for (let n = MIN; n <= MAX; n++) c.push(n);
  for (const e of st.log) {
    if (e.by !== me) continue;
    if (e.guess != null) { c = c.filter((n) => n !== e.guess); continue; }
    const card = e.card && cardById(e.card);
    if (!card?.test || (e.a !== 'ja' && e.a !== 'nein')) continue;
    c = c.filter((n) => card.test(n) === (e.a === 'ja'));
  }
  return c;
}

export function act(st, me, { level, meta }) {
  if (st.phase === 'setup') {
    if (st.secrets[me] != null) return null;
    const n = MIN + Math.floor(Math.random() * (MAX - MIN + 1));
    return { ty: 'secret', d: { p: me, n: enc(String(n), meta.id) }, wait: 1400 + Math.random() * 900 };
  }
  if (st.phase !== 'play') return null;
  // Frage des Menschen beantworten
  if (st.pending && st.pending.by !== me) {
    const card = st.pending.card && cardById(st.pending.card);
    const a = card?.test ? (card.test(st.secrets[me]) ? 'ja' : 'nein') : 'weissnicht';
    return { ty: 'answer', d: { a }, wait: 1000 + Math.random() * 800 };
  }
  if (st.turn !== me || st.pending || st.done[me]) return null;
  const cand = possible(st, me);
  const wait = 1300 + Math.random() * 1200;
  const guessAt = level === 'leicht' ? 4 : level === 'mittel' ? 2 : 2;
  if (cand.length <= guessAt || (level === 'leicht' && Math.random() < .08)) {
    return { ty: 'guess', d: { n: cand[Math.floor(Math.random() * cand.length)] || 50 }, wait };
  }
  const asked = new Set(st.log.filter((e) => e.by === me && e.card).map((e) => e.card));
  const scored = CARDS.filter((c) => c.test && !asked.has(c.id)).map((c) => {
    const yes = cand.filter((n) => c.test(n)).length;
    return { c, yes, score: Math.min(yes, cand.length - yes) / cand.length };
  }).filter((x) => x.yes > 0 && x.yes < cand.length).sort((a, b) => b.score - a.score);
  if (!scored.length) return { ty: 'guess', d: { n: cand[Math.floor(Math.random() * cand.length)] }, wait };
  // Profi: lohnt sich ein Tipp mehr als die beste Karte? (bei 3 Zahlen trifft ein Tipp zu einem Drittel)
  if (level === 'schwer' && cand.length === 3 && scored[0].score < .34) return { ty: 'guess', d: { n: cand[0] }, wait };
  const top = level === 'schwer' ? scored.slice(0, 1) : level === 'mittel' ? scored.slice(0, 3) : scored.filter((x) => x.score > .08);
  const pick = (top.length ? top : scored)[Math.floor(Math.random() * (top.length || 1))];
  return { ty: 'ask', d: { q: pick.c.q, card: pick.c.id }, wait };
}

// Stimmung nach einem Tipp: er liegt daneben → „Mist“; du liegst daneben → stolz
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'guess' || !st.last || st.last.kind !== 'guess' || st.last.ok) return null;
  return st.last.by === cpu ? 'oops' : 'proud';
}
