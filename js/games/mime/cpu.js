// Pantomime gegen den Computer: Emoji-Pantomime.
// Oscar kann nicht reden – er spielt dir den Begriff mit „Gesten“ vor: erst die Kategorie, dann passende Emojis,
// dann wie viele Wörter und Buchstaben, dann nach und nach einzelne Buchstaben. Profi zeigt schneller und mehr.
// Bist du dran, zeigst du ihm Emojis; er sucht in seinem Emoji-Wörterbuch, welcher Begriff am besten passt, und rät.
// Ereignis „emo“ {r, k, e?, i?}: k = cat | e (Emoji) | shape | letter (i = Stelle)
import { actorOf } from '../rounds.js';
import { enc } from '../secret.js';
import { pickTerm, termItems, termCats } from '../../data/terms.js';
import { emojisFor, catEmoji } from '../../cpu/emoji.js';
import { normName } from '../../core/util.js';

const GAME = 'mime';
const PACE = { leicht: 9000, mittel: 6500, schwer: 4500 };

export const catIdOf = (game, label) => termCats(game).find((c) => c.label === label)?.id || '';

// Oscars Gesten für einen Begriff, in Reihenfolge
export function gestures(term, catLabel, level, game = GAME) {
  const out = [{ k: 'cat', e: catEmoji(catIdOf(game, catLabel)) }];
  const em = emojisFor(term);
  (level === 'leicht' ? em.slice(0, 2) : em).forEach((e) => out.push({ k: 'e', e }));
  out.push({ k: 'shape' });
  // Buchstaben: erst der erste, dann zufällig (stabil pro Begriff), höchstens gut die Hälfte
  const idx = [...term].map((c, i) => (/[a-zäöüß]/i.test(c) ? i : -1)).filter((i) => i >= 0);
  const rest = idx.slice(1).sort((a, b) => ((a * 7919 + term.length) % 13) - ((b * 7919 + term.length) % 13));
  const max = Math.ceil(idx.length * (level === 'schwer' ? .6 : .5));
  [idx[0], ...rest].slice(0, max).forEach((i) => out.push({ k: 'letter', i }));
  return out;
}

export const shownBy = (evs, r, who) => evs.filter((e) => e.ty === 'emo' && e.d?.r === r && e.by === who).map((e) => e.d);

// Welche Begriffe passen zu den gezeigten Emojis?
export function guessList(shown, pool, tried) {
  const set = new Set(shown);
  return pool.map((t) => {
    const em = emojisFor(t.text);
    let s = em.filter((e) => set.has(e)).length * 2;
    if (set.has(catEmoji(t.cat))) s += 1;
    return { t, s: s + Math.random() * .4 };
  }).filter((x) => !tried.has(normName(x.t.text))).sort((a, b) => b.s - a.s);
}

export function act(st, me, { level, meta, evs, human }, game = GAME) {
  if (st.phase !== 'play') return null;
  const r = st.r, R = st.rounds[r];
  if (actorOf(st, r) === me) {
    if (!R) {
      const used = st.rounds.map((x) => x?.term).filter(Boolean);
      const t = pickTerm(game, st.cats, st.level, used);
      return { ty: 'term', d: { r, w: enc(t.text, meta.id), cat: t.catLabel }, wait: 1400, think: false };
    }
    if (R.status === 'ready') return { ty: 'go', d: { r }, wait: 2600, think: false };
    if (R.status !== 'live') return null;
    const n = shownBy(evs, r, me).length;
    const g = gestures(R.term, R.cat, level, game)[n];
    if (!g) return null;
    const pace = PACE[level] || PACE.mittel;
    return { ty: 'emo', d: { r, ...g }, wait: n === 0 ? 1500 : pace * (.8 + Math.random() * .4), think: false };
  }
  // Du stellst dar, er rät
  if (!R || R.status !== 'live' || !human) return null;
  const shown = shownBy(evs, r, human).filter((d) => d.k === 'e').map((d) => d.e);
  if (!shown.length) return null;
  const tried = new Set(R.guesses.map((x) => normName(x.g)));
  const list = guessList(shown, termItems(game, st.cats, st.level), tried);
  if (!list.length) return null;
  const top = list.slice(0, level === 'schwer' ? 1 : level === 'mittel' ? 2 : 4);
  const pick = top[Math.floor(Math.random() * top.length)];
  const pace = PACE[level] || PACE.mittel;
  return { ty: 'guess', d: { r, g: pick.t.text }, wait: pace * .7 + Math.random() * 2500 };
}

// Stimmung: Er hat deinen Begriff erraten → stolz; du hast seinen erraten → erschrocken (so schnell?!)
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'guess' || !st.last) return null;
  if (st.last.kind === 'guess' && !st.last.ok && ev.by === cpu) return 'oops';
  return null;
}
