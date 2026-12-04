// Super-Tic-Tac-Toe – reine Spiellogik.
// Neun kleine Tic-Tac-Toe-Felder bilden ein großes. Das Kästchen, in das du setzt, schickt den anderen
// in das passende kleine Feld (oben rechts → oben rechts). Ist das schon entschieden, darf er frei wählen.
// Drei gewonnene kleine Felder in einer Reihe gewinnen. Geht nichts mehr, gewinnt, wer mehr kleine Felder hat.
// Ereignisse: setup {first} · move {b, c} · undo {id} (nur Nebeneinander) · giveup {p} · abort
import { nameOf, other } from '../../core/util.js';

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function lineOf(cells, p) {
  const i = LINES.findIndex((l) => l.every((c) => cells[c] === p));
  return i < 0 ? null : i;
}

export function reduce(meta, evs) {
  const st = {
    game: 'ttt', id: meta.id, mode: meta.mode, phase: 'setup',
    first: 'jos', turn: 'jos', force: null,
    cells: Array.from({ length: 9 }, () => Array(9).fill(null)),
    boards: Array(9).fill(null),       // null | 'jos' | 'joh' | 'draw'
    lines: Array(9).fill(null),        // Gewinnlinie im kleinen Feld
    line: null, moves: 0, won: { jos: 0, joh: 0 },
    winner: null, aborted: false, endedAt: 0, last: null, byCount: false,
  };
  const undone = new Set(meta.mode === 'couch' ? evs.filter((e) => e.ty === 'undo' && e.d?.id).map((e) => e.d.id) : []);
  for (const e of evs) {
    const d = e.d || {};
    if (e.ty === 'undo' || undone.has(e.id)) continue;
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup':
        if (st.phase !== 'setup') break;
        st.first = st.turn = d.first === 'joh' ? 'joh' : 'jos';
        st.phase = 'play';
        break;
      case 'move': {
        if (st.phase !== 'play' || (meta.mode === 'remote' && e.by !== st.turn)) break;
        const b = +d.b, c = +d.c;
        if (!(b >= 0 && b < 9 && c >= 0 && c < 9)) break;
        if (st.boards[b] || st.cells[b][c] || (st.force != null && st.force !== b)) break;
        const p = st.turn;
        st.cells[b][c] = p;
        st.moves++;
        const ln = lineOf(st.cells[b], p);
        let decided = null;
        if (ln != null) { st.boards[b] = p; st.lines[b] = ln; st.won[p]++; decided = p; }
        else if (st.cells[b].every(Boolean)) { st.boards[b] = 'draw'; decided = 'draw'; }
        st.force = st.boards[c] ? null : c;
        st.last = { kind: 'move', by: p, b, c, decided, id: e.id, t: e.t };
        const big = lineOf(st.boards, p);
        if (big != null) {
          st.line = big; st.winner = p; st.phase = 'end'; st.endedAt = e.t;
        } else if (st.boards.every(Boolean)) {
          st.byCount = true;
          st.winner = st.won.jos > st.won.joh ? 'jos' : st.won.joh > st.won.jos ? 'joh' : 'draw';
          st.phase = 'end'; st.endedAt = e.t;
        } else st.turn = other(p);
        break;
      }
      case 'giveup': {
        const p = meta.mode === 'couch' && (d.p === 'jos' || d.p === 'joh') ? d.p : e.by;
        if (st.phase !== 'play') break;
        st.winner = other(p); st.gaveUp = p; st.phase = 'end'; st.endedAt = e.t;
        break;
      }
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

// Darf in Feld b, Kästchen c gesetzt werden?
export const legal = (st, b, c) => st.phase === 'play' && !st.boards[b] && !st.cells[b][c] && (st.force == null || st.force === b);

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.turn === p ? 'Dein Zug' : null;
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'setup') return 'Wird vorbereitet';
  if (st.phase === 'play') return `${nameOf(st.turn)} ist dran – ${st.won.jos} : ${st.won.joh}`;
  if (st.aborted) return 'Beendet';
  return st.winner === 'draw' ? 'Unentschieden' : `${nameOf(st.winner)} hat gewonnen`;
}
