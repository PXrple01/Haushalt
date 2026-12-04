// Blind-Rangliste – reine Spiellogik.
// Zahlen von 1 bis 100 kommen eine nach der anderen. Jede muss sofort auf einen freien Platz der Leiter,
// sodass die Leiter von oben (klein) nach unten (groß) sortiert bleibt. Passt eine Zahl nirgends mehr hin, ist die Runde vorbei.
// Beide bekommen dieselben Zahlen in derselben Reihenfolge. Wer über alle Runden mehr Zahlen unterbringt, gewinnt.
// Nebeneinander legt ihr abwechselnd dieselbe Zahl auf eure eigene Leiter, weit weg spielt jeder in seinem Tempo.
// Ereignisse: setup {slots, rounds, seed, first} · place {p, r, k, slot} · undo {id} (nur Nebeneinander) · abort
import { nameOf, other, PIDS } from '../../core/util.js';
import { makeRng } from '../escape/rng.js';

export const SLOTS = [5, 7, 10];
export const ROUNDS = [1, 3];
export const MAXN = 100;

// Die Zahlen einer Runde: für beide gleich (gleicher Startwert), ohne Wiederholung
export function sequence(seed, r, n) {
  const rng = makeRng(`blind:${seed}:${r}`);
  return rng.sample(Array.from({ length: MAXN }, (_, i) => i + 1), n);
}

// Freie Plätze, auf denen die Zahl n die Sortierung nicht kaputt macht
export function validSlots(board, n) {
  const out = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] != null) continue;
    let ok = true;
    for (let j = 0; j < i && ok; j++) if (board[j] != null && board[j] > n) ok = false;
    for (let j = i + 1; j < board.length && ok; j++) if (board[j] != null && board[j] < n) ok = false;
    if (ok) out.push(i);
  }
  return out;
}

export function reduce(meta, evs) {
  const st = {
    game: 'blind', id: meta.id, mode: meta.mode, phase: 'setup',
    slots: 7, rounds: 3, seed: '', first: 'jos',
    seqs: [], P: {}, turn: null, round: 0,
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const fresh = () => ({ r: 0, k: 0, board: Array(st.slots).fill(null), hist: [], total: 0, finished: false });
  // Nächste Zahl prüfen: passt sie nirgends hin (oder ist die Leiter voll), endet die Runde dieses Spielers
  const settle = (q, t) => {
    const P = st.P[q];
    while (!P.finished) {
      const full = P.k >= st.slots;
      const n = full ? null : st.seqs[P.r][P.k];
      if (!full && validSlots(P.board, n).length) return;
      P.hist.push({ placed: P.k, board: P.board.slice(), stuckOn: n, full });
      P.total += P.k;
      st.last = { kind: full ? 'full' : 'stuck', by: q, r: P.r, n, t };
      P.r++;
      if (P.r >= st.rounds) { P.finished = true; P.board = P.hist.at(-1).board.slice(); return; }
      P.k = 0;
      P.board = Array(st.slots).fill(null);
    }
  };
  // Nebeneinander: wer ist dran? Erst wer in Runde/Zahl zurückliegt, bei Gleichstand wechselt der Anfang mit jeder Zahl.
  const couchTurn = () => {
    const act = PIDS.filter((q) => !st.P[q].finished);
    if (!act.length) return null;
    act.sort((a, b) => st.P[a].r - st.P[b].r || st.P[a].k - st.P[b].k);
    const A = st.P[act[0]];
    const tied = act.filter((q) => st.P[q].r === A.r && st.P[q].k === A.k);
    if (tied.length === 1) return tied[0];
    return (A.r + A.k) % 2 === 0 ? st.first : other(st.first);
  };
  const undone = new Set(meta.mode === 'couch' ? evs.filter((e) => e.ty === 'undo' && e.d?.id).map((e) => e.d.id) : []);
  for (const e of evs) {
    const d = e.d || {};
    if (e.ty === 'undo' || undone.has(e.id)) continue;
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup': {
        if (st.phase !== 'setup') break;
        st.slots = SLOTS.includes(+d.slots) ? +d.slots : 7;
        st.rounds = ROUNDS.includes(+d.rounds) ? +d.rounds : 3;
        st.seed = String(d.seed || meta.id).slice(0, 24);
        st.first = d.first === 'joh' ? 'joh' : 'jos';
        st.seqs = Array.from({ length: st.rounds }, (_, r) => sequence(st.seed, r, st.slots));
        st.P = { jos: fresh(), joh: fresh() };
        st.phase = 'play';
        break;
      }
      case 'place': {
        if (st.phase !== 'play') break;
        const q = meta.mode === 'remote' ? e.by : (d.p === 'joh' ? 'joh' : 'jos');
        const P = st.P[q];
        if (!P || P.finished || +d.r !== P.r || +d.k !== P.k) break;
        if (meta.mode === 'couch' && couchTurn() !== q) break;
        const n = st.seqs[P.r][P.k];
        const slot = +d.slot;
        if (!validSlots(P.board, n).includes(slot)) break;
        P.board[slot] = n;
        P.k++;
        st.last = { kind: 'place', by: q, r: P.r, n, slot, id: e.id, t: e.t };
        settle(q, e.t);
        if (st.P.jos.finished && st.P.joh.finished) {
          st.phase = 'end'; st.endedAt = e.t;
          const a = st.P.jos.total, b = st.P.joh.total;
          st.winner = a > b ? 'jos' : b > a ? 'joh' : 'draw';
        }
        break;
      }
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  if (st.phase === 'play' && meta.mode === 'couch') {
    st.turn = couchTurn();
    st.round = Math.min(st.P.jos.r, st.P.joh.r);
  }
  return st;
}

// Die Zahl, die Spieler q gerade legen muss (oder null)
export const current = (st, q) => {
  const P = st.P?.[q];
  return P && !P.finished && st.seqs[P.r] ? st.seqs[P.r][P.k] : null;
};

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.P[p].finished ? null : 'Zahlen einsortieren';
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'setup') return 'Wird vorbereitet';
  if (st.phase === 'play') {
    if (st.mode === 'couch') return `Runde ${st.round + 1} von ${st.rounds} – ${nameOf(st.turn)} legt`;
    return `${nameOf('jos')} ${st.P.jos.total} : ${st.P.joh.total} ${nameOf('joh')}`;
  }
  if (st.aborted) return 'Beendet';
  return st.winner === 'draw' ? 'Unentschieden' : `${nameOf(st.winner)} hat gewonnen`;
}

export function endLine(st) {
  if (st.winner === 'draw') return `Unentschieden, ${st.P.jos.total} : ${st.P.joh.total}!`;
  return `${nameOf(st.winner)} gewinnt ${st.P[st.winner].total} : ${st.P[other(st.winner)].total}!`;
}
