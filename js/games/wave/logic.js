// Gleiche Welle – reine Spiellogik (gemeinsam, ohne Gewinner).
// Jede Runde sieht einer (Hellseher) heimlich, wo auf einer Skala zwischen zwei Gegensätzen das Ziel liegt,
// und gibt einen Hinweis. Der andere stellt den Zeiger ein. Je näher, desto mehr Punkte (4, 3 oder 2).
// Die Rollen wechseln jede Runde. Am Ende zählt eure gemeinsame Punktzahl.
// Ereignisse: setup {rounds, seed, first} · card {r} (andere Karte) · clue {r, text} · guess {r, v} · abort
import { nameOf, other } from '../../core/util.js';
import { makeRng } from '../escape/rng.js';
import { PAIRS } from './cards.js';

export const ROUNDS = [4, 6, 8];
export const REROLLS = 2;          // so oft darf der Hellseher pro Runde eine andere Karte ziehen
export const BANDS = [3, 10, 17];  // Abstand bis … → 4, 3, 2 Punkte

export const points = (target, v) => {
  const d = Math.abs(target - v);
  return d <= BANDS[0] ? 4 : d <= BANDS[1] ? 3 : d <= BANDS[2] ? 2 : 0;
};

// Kartenstapel und Ziele kommen aus dem Startwert – beide Handys rechnen dasselbe aus
export function deckOf(seed) { return makeRng(`wave:${seed}:deck`).shuffle(PAIRS.map((_, i) => i)); }
export function targetOf(seed, r, n = 0) { return makeRng(`wave:${seed}:t${r}:${n}`).int(2, 98); }

// Gegensatz-Paar mit Namen
export const pairText = (i) => (PAIRS[i] || PAIRS[0]).map((s) => s.replace('{jos}', nameOf('jos')).replace('{joh}', nameOf('joh')));

export function reduce(meta, evs) {
  const st = {
    game: 'wave', id: meta.id, mode: meta.mode, phase: 'setup',
    rounds: 6, seed: '', first: 'jos', deck: [], ptr: 0,
    r: 0, card: 0, target: 50, rerolls: 0, clue: null, psychic: 'jos', guesser: 'joh',
    results: [], total: 0, max: 0,
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const startRound = () => {
    st.psychic = st.r % 2 === 0 ? st.first : other(st.first);
    st.guesser = other(st.psychic);
    st.card = st.deck[st.ptr % st.deck.length];
    st.target = targetOf(st.seed, st.r, st.rerolls);
    st.clue = null;
  };
  for (const e of evs) {
    const d = e.d || {};
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup': {
        if (st.phase !== 'setup') break;
        st.rounds = ROUNDS.includes(+d.rounds) ? +d.rounds : 6;
        st.seed = String(d.seed || meta.id).slice(0, 24);
        st.first = d.first === 'joh' ? 'joh' : 'jos';
        st.deck = deckOf(st.seed);
        st.max = st.rounds * 4;
        st.phase = 'play';
        startRound();
        break;
      }
      case 'card': {
        if (st.phase !== 'play' || +d.r !== st.r || st.clue != null || st.rerolls >= REROLLS) break;
        if (meta.mode === 'remote' && e.by !== st.psychic) break;
        st.ptr++; st.rerolls++;
        startRound();
        break;
      }
      case 'clue': {
        if (st.phase !== 'play' || +d.r !== st.r || st.clue != null) break;
        if (meta.mode === 'remote' && e.by !== st.psychic) break;
        const text = String(d.text || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        if (meta.mode === 'remote' && !text) break;
        st.clue = text;
        st.last = { kind: 'clue', by: st.psychic, id: e.id, t: e.t };
        break;
      }
      case 'guess': {
        if (st.phase !== 'play' || +d.r !== st.r || st.clue == null) break;
        if (meta.mode === 'remote' && e.by !== st.guesser) break;
        const v = Math.round(+d.v);
        if (!(v >= 0 && v <= 100)) break;
        const pts = points(st.target, v);
        st.results.push({ r: st.r, card: st.card, target: st.target, clue: st.clue, guess: v, pts, psychic: st.psychic });
        st.total += pts;
        st.last = { kind: 'guess', by: st.guesser, r: st.r, pts, id: e.id, t: e.t };
        st.r++; st.ptr++; st.rerolls = 0;
        if (st.r >= st.rounds) { st.phase = 'end'; st.endedAt = e.t; }
        else startRound();
        break;
      }
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

// Bewertung der gemeinsamen Punktzahl
export function rating(total, max) {
  const q = max ? total / max : 0;
  if (q >= .8) return { title: 'Gedankenleser!', line: 'Ihr seid komplett auf einer Welle.' };
  if (q >= .6) return { title: 'Auf einer Welle', line: 'Ihr versteht euch fast ohne Worte.' };
  if (q >= .4) return { title: 'Guter Empfang', line: 'Meistens kommt an, was gemeint ist.' };
  if (q >= .2) return { title: 'Etwas Rauschen', line: 'Ab und zu ein Wackelkontakt – nochmal?' };
  return { title: 'Funkstille', line: 'Heute sendet ihr auf verschiedenen Kanälen.' };
}

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') {
    if (st.clue == null) return st.psychic === p ? 'Hinweis geben' : null;
    return st.guesser === p ? 'Zeiger einstellen' : null;
  }
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'setup') return 'Wird vorbereitet';
  if (st.phase === 'play') return `Runde ${st.r + 1} von ${st.rounds} – ${st.total} Punkte`;
  if (st.aborted) return 'Beendet';
  return `${st.total} von ${st.max} Punkten`;
}

export function endLine(st) {
  return `${st.total} von ${st.max} Punkten – ${rating(st.total, st.max).title}`;
}
