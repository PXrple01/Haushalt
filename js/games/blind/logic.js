// Blind-Rangliste – reine Spiellogik.
// Zahlen von 1 bis 100 kommen eine nach der anderen. Jede muss sofort auf einen freien Platz der Leiter,
// sodass die Leiter von oben (klein) nach unten (groß) sortiert bleibt. Passt eine Zahl nirgends mehr hin, ist die Runde vorbei.
// Beide bekommen dieselben Zahlen in derselben Reihenfolge. Wer über alle Runden mehr Zahlen unterbringt, gewinnt.
// Nebeneinander legt ihr abwechselnd dieselbe Zahl auf eure eigene Leiter, weit weg spielt jeder in seinem Tempo.
// Themen-Modus (setup mit topic): statt Zahlen kommen Begriffe, Filme, Serien … Jeder Platz ist erlaubt.
//   kind 'taste': beide sortieren nach Geschmack, am Ende wird verglichen (gemeinsam, ohne Sieger)
//   kind 'guess': einer sortiert nach Geschmack, der andere errät dessen Reihenfolge (gemeinsam, Rollen wechseln)
//   kind 'score': beide sortieren nach Wertung (IMDb/AniList), wer näher an der echten Reihenfolge liegt, gewinnt
// Ereignisse: setup {slots, rounds, seed, first} bzw. {topic, kind, slots, rounds, first, sets:[{name, top, bot, items:[{t, s?, v?}]}]}
//   · place {p, r, k, slot} · undo {id} (nur Nebeneinander) · abort
import { nameOf, other, PIDS } from '../../core/util.js';
import { makeRng } from '../escape/rng.js';

// Einzelmodus: setup {solo: 'jos'|'joh'} – nur auf einem Handy (Nebeneinander). Der andere gilt als fertig.
const soloOf = (meta, d) => (meta.mode === 'couch' && (d.solo === 'jos' || d.solo === 'joh') ? d.solo : null);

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
  const su = evs.find((e) => e.ty === 'setup');
  if (su?.d?.topic && su.d.topic !== 'zahlen') return reduceTopic(meta, evs);
  return reduceNumbers(meta, evs);
}

function reduceNumbers(meta, evs) {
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
        st.solo = soloOf(meta, d);
        if (st.solo) st.P[other(st.solo)].finished = true;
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
          st.winner = st.solo ? null : a > b ? 'jos' : b > a ? 'joh' : 'draw';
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
    st.round = st.solo ? st.P[st.solo].r : Math.min(st.P.jos.r, st.P.joh.r);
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
  if (st.mode === 'remote') return st.P[p].finished ? null : st.topic ? 'Weitersortieren' : 'Zahlen einsortieren';
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'setup') return 'Wird vorbereitet';
  if (st.topic) return topicLabel(st);
  if (st.solo) return st.phase === 'play' ? `Allein · Runde ${st.round + 1} von ${st.rounds}` : st.aborted ? 'Beendet' : `Allein: ${st.P[st.solo].total} von ${st.slots * st.rounds}`;
  if (st.phase === 'play') {
    if (st.mode === 'couch') return `Runde ${st.round + 1} von ${st.rounds} – ${nameOf(st.turn)} legt`;
    return `${nameOf('jos')} ${st.P.jos.total} : ${st.P.joh.total} ${nameOf('joh')}`;
  }
  if (st.aborted) return 'Beendet';
  return st.winner === 'draw' ? 'Unentschieden' : `${nameOf(st.winner)} hat gewonnen`;
}

export function endLine(st) {
  if (st.solo) {
    if (!st.topic) return `${st.P[st.solo].total} von ${st.slots * st.rounds} Zahlen einsortiert!`;
    return st.kind === 'score' ? `${st.acc[st.solo]} % richtig geschätzt!` : 'Deine Rangliste steht!';
  }
  if (st.topic) {
    if (st.kind === 'score') return st.winner === 'draw' ? `Unentschieden, ${st.acc.jos} % : ${st.acc.joh} %!` : `${nameOf(st.winner)} schätzt besser: ${st.acc[st.winner]} % : ${st.acc[other(st.winner)]} %!`;
    return `${st.sim} % – ${simTitle(st.kind, st.sim)}`;
  }
  if (st.winner === 'draw') return `Unentschieden, ${st.P.jos.total} : ${st.P.joh.total}!`;
  return `${nameOf(st.winner)} gewinnt ${st.P[st.winner].total} : ${st.P[other(st.winner)].total}!`;
}

// ======================================================================
// Themen-Modus
export const KINDS = ['taste', 'guess', 'score'];
const str = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Wie ähnlich sind zwei Reihenfolgen? 100 = gleich, 0 = genau umgekehrt (Summe der Platz-Abstände)
export const maxDist = (n) => Math.floor((n * n) / 2);
export function similarity(a, b) {
  const n = a.length;
  const pa = [], pb = [];
  a.forEach((it, i) => { pa[it] = i; });
  b.forEach((it, i) => { pb[it] = i; });
  let d = 0, same = 0;
  for (let it = 0; it < n; it++) { d += Math.abs(pa[it] - pb[it]); if (pa[it] === pb[it]) same++; }
  return { pct: Math.round(100 * (1 - d / maxDist(n))), same };
}
// Echte Reihenfolge nach Wertung: pro Eintrag der Bereich der richtigen Plätze (bei gleicher Wertung mehrere)
export function truthRanges(items) {
  return items.map((x) => {
    const lo = items.filter((y) => y.v > x.v).length;
    return { lo, hi: lo + items.filter((y) => y.v === x.v).length - 1 };
  });
}
export function scoreBoard(board, items) {
  const T = truthRanges(items);
  let err = 0, hits = 0;
  board.forEach((it, slot) => {
    const { lo, hi } = T[it];
    const e = slot < lo ? lo - slot : slot > hi ? slot - hi : 0;
    err += e; if (!e) hits++;
  });
  return { pct: Math.round(100 * (1 - err / maxDist(items.length))), hits };
}
export function simTitle(kind, pct) {
  const T = kind === 'guess'
    ? [[90, 'Gedankenleser!'], [75, 'Ihr kennt euch genau'], [60, 'Gut geraten'], [45, 'Da geht noch was'], [0, 'Wer bist du nochmal?']]
    : [[90, 'Seelenverwandt!'], [75, 'Ein Herz und eine Seele'], [60, 'Ziemlich ähnlich'], [45, 'Mal so, mal so'], [30, 'Gegensätze ziehen sich an'], [0, 'Komplett verschieden!']];
  return T.find(([m]) => pct >= m)[1];
}
// Wer sortiert in Runde r zuerst? (bei „Erraten“: wer nach Geschmack sortiert)
export const firstOf = (st, r) => (r % 2 === 0 ? st.first : other(st.first));

function reduceTopic(meta, evs) {
  const st = {
    game: 'blind', id: meta.id, mode: meta.mode, phase: 'setup', topic: true,
    topicId: '', kind: 'taste', slots: 7, rounds: 3, first: 'jos', sets: [],
    P: {}, turn: null, round: 0, res: [], sim: 0, acc: { jos: 0, joh: 0 }, hits: { jos: 0, joh: 0 },
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const fresh = () => ({ r: 0, k: 0, board: Array(st.slots).fill(null), hist: [], finished: false });
  const couchTurn = () => {
    const act = PIDS.filter((q) => !st.P[q].finished);
    if (!act.length) return null;
    const R = Math.min(...act.map((q) => st.P[q].r));
    const f = firstOf(st, R);
    return !st.P[f].finished && st.P[f].r === R ? f : other(f);
  };
  const result = (r) => {
    if (st.solo) {
      const a = st.P[st.solo].hist[r];
      if (a && !st.res[r]) st.res[r] = st.kind === 'score' ? { [st.solo]: scoreBoard(a, st.sets[r].items) } : { own: true };
      return;
    }
    const a = st.P.jos.hist[r], b = st.P.joh.hist[r];
    if (!a || !b || st.res[r]) return;
    if (st.kind === 'score') {
      const items = st.sets[r].items;
      st.res[r] = { jos: scoreBoard(a, items), joh: scoreBoard(b, items) };
    } else {
      st.res[r] = { ...similarity(a, b), ranker: st.kind === 'guess' ? firstOf(st, r) : null };
    }
  };
  const undone = new Set(meta.mode === 'couch' ? evs.filter((e) => e.ty === 'undo' && e.d?.id).map((e) => e.d.id) : []);
  for (const e of evs) {
    const d = e.d || {};
    if (e.ty === 'undo' || undone.has(e.id)) continue;
    if (st.phase === 'end') break;
    if (e.ty === 'setup') {
      if (st.phase !== 'setup') continue;
      st.slots = SLOTS.includes(+d.slots) ? +d.slots : 7;
      st.rounds = ROUNDS.includes(+d.rounds) ? +d.rounds : 3;
      st.first = d.first === 'joh' ? 'joh' : 'jos';
      st.kind = KINDS.includes(d.kind) ? d.kind : 'taste';
      st.topicId = str(d.topic, 24);
      const sets = Array.isArray(d.sets) ? d.sets.slice(0, st.rounds) : [];
      st.sets = sets.map((x) => ({
        name: str(x?.name, 40) || 'Thema', top: str(x?.top, 30) || 'Am liebsten', bot: str(x?.bot, 30) || 'Am wenigsten',
        items: (Array.isArray(x?.items) ? x.items : []).slice(0, st.slots).map((it) => ({
          t: str(it?.t, 80) || '?', ...(it?.s ? { s: str(it.s, 24) } : {}), ...(Number.isFinite(+it?.v) && it?.v != null ? { v: +it.v } : {}),
        })),
      }));
      if (st.sets.length !== st.rounds || st.sets.some((x) => x.items.length !== st.slots)) { st.phase = 'end'; st.aborted = true; st.broken = true; break; }
      if (st.kind === 'score' && st.sets.some((x) => x.items.some((it) => !Number.isFinite(it.v)))) st.kind = 'taste';
      st.P = { jos: fresh(), joh: fresh() };
      st.solo = soloOf(meta, d);
      if (st.solo) { st.P[other(st.solo)].finished = true; if (st.kind === 'guess') st.kind = 'taste'; }
      st.phase = 'play';
    } else if (e.ty === 'place') {
      if (st.phase !== 'play') continue;
      const q = meta.mode === 'remote' ? e.by : (d.p === 'joh' ? 'joh' : 'jos');
      const P = st.P[q];
      if (!P || P.finished || +d.r !== P.r || +d.k !== P.k) continue;
      if (meta.mode === 'couch' && couchTurn() !== q) continue;
      const slot = +d.slot;
      if (!(slot >= 0 && slot < st.slots) || P.board[slot] != null) continue;
      P.board[slot] = P.k;
      st.last = { kind: 'place', by: q, r: P.r, k: P.k, slot, id: e.id, t: e.t };
      P.k++;
      if (P.k >= st.slots) {
        P.hist.push(P.board.slice());
        st.last.done = true;
        P.r++; P.k = 0;
        if (P.r >= st.rounds) { P.finished = true; P.board = P.hist.at(-1).slice(); }
        else P.board = Array(st.slots).fill(null);
        result(P.r - 1);
      }
      if (st.P.jos.finished && st.P.joh.finished) { st.phase = 'end'; st.endedAt = e.t; }
    } else if (e.ty === 'abort') {
      st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
    }
  }
  const done = st.res.filter(Boolean);
  if (done.length) {
    if (st.kind === 'score') {
      for (const q of st.solo ? [st.solo] : PIDS) {
        st.acc[q] = Math.round(done.reduce((a, x) => a + x[q].pct, 0) / done.length);
        st.hits[q] = done.reduce((a, x) => a + x[q].hits, 0);
      }
    } else if (!st.solo) st.sim = Math.round(done.reduce((a, x) => a + x.pct, 0) / done.length);
  }
  if (st.phase === 'end' && !st.aborted && st.kind === 'score' && !st.solo) {
    const a = st.acc.jos, b = st.acc.joh;
    st.winner = a > b ? 'jos' : b > a ? 'joh' : st.hits.jos > st.hits.joh ? 'jos' : st.hits.joh > st.hits.jos ? 'joh' : 'draw';
  }
  if (st.phase === 'play' && meta.mode === 'couch') {
    st.turn = couchTurn();
    st.round = st.solo ? st.P[st.solo].r : Math.min(st.P.jos.r, st.P.joh.r);
  }
  return st;
}

function topicLabel(st) {
  if (st.phase === 'play') {
    const R = st.mode === 'couch' ? st.round : Math.min(st.P.jos.r, st.P.joh.r, st.rounds - 1);
    const name = st.sets[Math.min(R, st.rounds - 1)]?.name || 'Thema';
    if (st.solo) return `${name} – allein, Runde ${R + 1} von ${st.rounds}`;
    return st.mode === 'couch' ? `${name} – ${nameOf(st.turn)} sortiert` : `${name} – Runde ${R + 1} von ${st.rounds}`;
  }
  if (st.aborted) return 'Beendet';
  if (st.solo) return endLine(st);
  if (st.kind === 'score') return st.winner === 'draw' ? 'Unentschieden' : `${nameOf(st.winner)} hat gewonnen`;
  return `${st.sim} % – ${simTitle(st.kind, st.sim)}`;
}
