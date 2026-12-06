// „Wer bin ich?“ – Computer-Gegner mit eigenem Figuren-Wissen (kb.js).
// Er sucht dir eine Figur aus, beantwortet deine Fragen ehrlich nach seinem Wissen und prüft deine Tipps.
// Selbst fragt er sich durch seine Figurenliste: Profi nimmt die Frage, die die übrigen Figuren am besten halbiert,
// Clever eine der besten drei, Verspielt irgendeine, die etwas bringt. Passt eine Antwort nicht zu seinem Wissen,
// behält er die Figuren mit den wenigsten Widersprüchen.
import { nameMatch } from '../../core/util.js';
import { CHAR_CATS } from '../../data/characters.js';
import { KB, CPU_QUESTIONS, truth, questionOf, kbEntry } from './kb.js';
import { enc } from '../secret.js';

function myInfo(st, me) {
  const asked = new Map(); // Kürzel → Antwort
  const wrong = new Set();
  for (const e of st.log) {
    if (e.by !== me) continue;
    if (e.solve) { if (e.a !== 'richtig') wrong.add(String(e.q).replace(/^Bin ich /, '').replace(/\?$/, '').toLowerCase()); continue; }
    const q = questionOf(e.q);
    if (q) asked.set(q.k, e.a);
  }
  return { asked, wrong };
}

function candidates(asked, wrong) {
  let best = [], min = Infinity;
  for (const x of KB) {
    if (wrong.has(x.name.toLowerCase())) continue;
    let mis = 0;
    for (const [k, a] of asked) {
      if (a !== 'ja' && a !== 'nein') continue;
      const t = truth(x, k);
      if (t !== 'vielleicht' && t !== a) mis++;
    }
    if (mis < min) { min = mis; best = [x]; } else if (mis === min) best.push(x);
  }
  return best;
}

export function act(st, me, { level, meta, human }) {
  if (st.phase === 'setup') {
    // Figur für die Person aussuchen (die Figur, die sie erraten muss)
    const forP = human || (me === 'jos' ? 'joh' : 'jos');
    if (st.chars[forP]) return null;
    const pool = level === 'leicht' ? KB.filter((x) => ['disney', 'tiere', 'maerchen', 'gaming'].includes(x.cat)) : KB;
    const x = pool[Math.floor(Math.random() * pool.length)];
    return { ty: 'char', d: { for: forP, name: enc(x.name, meta.id), cat: level === 'leicht' ? CHAR_CATS.find((c) => c.id === x.cat)?.label || '' : '' }, wait: 1800 + Math.random() * 1200 };
  }
  if (st.phase !== 'play') return null;
  const wait = 1200 + Math.random() * 1400;
  // Tipp der Person prüfen (fast richtig geschrieben zählt)
  if (st.pendingSolve && st.pendingSolve.by !== me) {
    const ok = nameMatch(st.pendingSolve.g, st.chars[st.pendingSolve.by]?.name) !== 'no';
    return { ty: 'judge', d: { ok }, wait };
  }
  // Frage der Person beantworten
  if (st.pending && st.pending.by !== me) {
    const q = questionOf(st.pending.q);
    const x = kbEntry(st.chars[st.pending.by]?.name);
    return { ty: 'answer', d: { a: q && x ? truth(x, q.k) : 'vielleicht' }, wait };
  }
  if (st.turn !== me || st.pending || st.pendingSolve || st.done[me]) return null;
  const { asked, wrong } = myInfo(st, me);
  if (st.counts[me] >= 26 || wrong.size >= 3) return { ty: 'giveup', d: {}, wait };
  const cand = candidates(asked, wrong);
  const solve = (x) => ({ ty: 'solve', d: { g: x.name }, wait: wait + 600 });
  if (cand.length === 1) return solve(cand[0]);
  if (level === 'leicht' && cand.length <= 3 && Math.random() < .6) return solve(cand[Math.floor(Math.random() * cand.length)]);
  const scored = CPU_QUESTIONS.filter((q) => !asked.has(q.k)).map((q) => {
    let y = 0, n = 0;
    for (const x of cand) { const t = truth(x, q.k); if (t === 'ja') y++; else if (t === 'nein') n++; else { y += .5; n += .5; } }
    return { q, score: Math.min(y, n) };
  }).filter((s) => s.score >= 1).sort((a, b) => b.score - a.score);
  if (!scored.length) return solve(cand[Math.floor(Math.random() * cand.length)]);
  const top = level === 'schwer' ? scored.slice(0, 1) : level === 'mittel' ? scored.slice(0, 3) : scored;
  const pick = top[Math.floor(Math.random() * top.length)];
  return { ty: 'ask', d: { q: pick.q.q }, wait };
}

// Stimmung nach einem Tipp: sein Tipp war falsch → „Mist“; dein Tipp war falsch → stolz
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'judge' || !st.last || st.last.kind !== 'judge') return null;
  return st.last.by === cpu ? 'oops' : 'proud';
}
