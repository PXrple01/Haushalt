// Gleiches Wort – reine Spiellogik (gemeinsam, ohne Gewinner).
// Jede Runde nennt ihr gleichzeitig ein Wort. Ist es dasselbe, habt ihr es geschafft. Sonst sucht ihr in der nächsten
// Runde ein Wort, das eure beiden letzten Wörter verbindet. Kein Wort darf zweimal vorkommen.
// Nebeneinander sagt ihr die Wörter laut und tragt sie danach ein (pair), weit weg schreibt jeder heimlich (word).
// Ereignisse: setup {} · pair {r, jos, joh} · word {r, w} (w verschleiert) · judge {r} (zählt als gleich) · giveup · undo {id} · abort
import { normName, levenshtein } from '../../core/util.js';
import { dec } from '../secret.js';

export const MAXLEN = 28;

const norm = (s) => normName(s).replace(/ /g, '');

// Gleich (exakt), fast gleich (Tippfehler, Mehrzahl) oder verschieden?
export function sameWord(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return null;
  if (x === y) return 'exact';
  const n = Math.max(x.length, y.length);
  if (n >= 5 && levenshtein(x, y) <= (n >= 9 ? 2 : 1)) return 'close';
  if (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x)) && Math.abs(x.length - y.length) <= 2) return 'close';
  return null;
}

// Wort aufräumen: ein Begriff, höchstens 28 Zeichen
export function tidy(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().slice(0, MAXLEN);
}

// Wurde das Wort (oder fast dasselbe) schon gesagt?
export function used(st, w) {
  const x = norm(w);
  if (!x) return false;
  return st.rounds.some((r) => norm(r.jos) === x || norm(r.joh) === x);
}

export function reduce(meta, evs) {
  const st = {
    game: 'meld', id: meta.id, mode: meta.mode, phase: 'setup',
    rounds: [], cur: { jos: null, joh: null },
    won: false, gaveUp: false,
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const close = (round, e, how) => {
    st.rounds.push(round);
    st.cur = { jos: null, joh: null };
    st.last = { kind: 'reveal', r: st.rounds.length - 1, same: round.same, id: e.id, t: e.t };
    if (how === 'exact') { st.won = true; st.phase = 'end'; st.endedAt = e.t; }
  };
  const undone = new Set(meta.mode === 'couch' ? evs.filter((e) => e.ty === 'undo' && e.d?.id).map((e) => e.d.id) : []);
  for (const e of evs) {
    const d = e.d || {};
    if (e.ty === 'undo' || undone.has(e.id)) continue;
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup':
        if (st.phase === 'setup') st.phase = 'play';
        break;
      case 'pair': {
        if (st.phase !== 'play' || meta.mode !== 'couch' || +d.r !== st.rounds.length) break;
        const jos = tidy(d.jos), joh = tidy(d.joh);
        if (!norm(jos) || !norm(joh)) break;
        const same = sameWord(jos, joh);
        close({ jos, joh, same, ok: same === 'exact' }, e, same);
        break;
      }
      case 'word': {
        if (st.phase !== 'play' || meta.mode !== 'remote' || +d.r !== st.rounds.length) break;
        const w = tidy(dec(d.w, meta.id));
        if (!norm(w) || st.cur[e.by]) break;
        st.cur[e.by] = w;
        st.last = { kind: 'word', by: e.by, id: e.id, t: e.t };
        if (st.cur.jos && st.cur.joh) {
          const same = sameWord(st.cur.jos, st.cur.joh);
          close({ jos: st.cur.jos, joh: st.cur.joh, same, ok: same === 'exact' }, e, same);
        }
        break;
      }
      case 'judge': {
        // „Das zählt!“ – nur für die letzte aufgedeckte Runde, solange noch niemand ein neues Wort abgegeben hat
        const last = st.rounds.at(-1);
        if (st.phase !== 'play' || !last || +d.r !== st.rounds.length - 1 || st.cur.jos || st.cur.joh) break;
        last.ok = true;
        st.won = true; st.phase = 'end'; st.endedAt = e.t;
        st.last = { kind: 'judge', by: e.by, id: e.id, t: e.t };
        break;
      }
      case 'giveup':
        if (st.phase !== 'play') break;
        st.gaveUp = true; st.phase = 'end'; st.endedAt = e.t; st.giveupBy = e.by;
        break;
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.cur[p] ? null : 'Dein Wort';
  return 'Weiterspielen';
}

export function label(st) {
  const n = st.rounds.length;
  if (st.phase === 'setup') return 'Wird vorbereitet';
  if (st.phase === 'play') return `Runde ${n + 1}`;
  if (st.aborted) return 'Beendet';
  if (st.won) return `Geschafft in ${n} ${n === 1 ? 'Runde' : 'Runden'}`;
  return 'Aufgegeben';
}

export function endLine(st) {
  const n = st.rounds.length;
  return st.won ? `Ihr habt dasselbe Wort gefunden – in ${n} ${n === 1 ? 'Runde' : 'Runden'}!` : 'Diesmal kein gemeinsames Wort.';
}
