// Cutepresso – Redewendungen erraten (reine Spiellogik).
// Beide raten dieselbe Redewendung in höchstens 6 Versuchen. Farben nach jedem Versuch:
//   g = grün (richtige Stelle) · y = gelb (im selben Wort, andere Stelle) · p = lila (steckt in einem anderen Wort) · x = kommt nicht (mehr) vor
// Wer löst und schneller ist, gewinnt die Runde (gleich schnell → weniger Versuche).
// Ereignisse: setup {seed, rounds, level, day, first} · start {p, r} · guess {p, r, g} · giveup {p, r} · abort
import { nameOf, other } from '../../core/util.js';
import { makeRng } from '../escape/rng.js';
import { PHRASES } from '../../data/redewendungen.js';

export const MAX = 6;
export const LEVELS = [
  { id: 'leicht', label: 'Leicht' },
  { id: 'mittel', label: 'Mittel' },
  { id: 'schwer', label: 'Schwer' },
  { id: 'alle', label: 'Bunt' },
];

// Großbuchstaben, ß → SS, nur Buchstaben und Leerzeichen
export const norm = (s) => String(s || '').toUpperCase().replace(/ß/g, 'SS').replace(/[^A-ZÄÖÜ ]/g, '');
export const wordsOf = (phrase) => norm(phrase).split(/\s+/).filter(Boolean);
export const lettersOf = (phrase) => wordsOf(phrase).join('').length;
export function levelOf(phrase) {
  const n = lettersOf(phrase);
  return n <= 16 ? 'leicht' : n <= 21 ? 'mittel' : 'schwer';
}

// Bewertung eines Versuchs (Wörter-Listen gleicher Längen)
export function score(guessWords, ansWords) {
  const res = guessWords.map((w) => Array(w.length).fill('x'));
  const remain = ansWords.map(() => ({}));
  ansWords.forEach((w, i) => [...w].forEach((c, j) => {
    if (guessWords[i][j] === c) res[i][j] = 'g'; else remain[i][c] = (remain[i][c] || 0) + 1;
  }));
  guessWords.forEach((w, i) => [...w].forEach((c, j) => {
    if (res[i][j] === 'g') return;
    if (remain[i][c] > 0) { res[i][j] = 'y'; remain[i][c]--; }
  }));
  const pool = {};
  remain.forEach((o) => { for (const k in o) pool[k] = (pool[k] || 0) + o[k]; });
  guessWords.forEach((w, i) => [...w].forEach((c, j) => {
    if (res[i][j] !== 'x') return;
    if (pool[c] > 0) { res[i][j] = 'p'; pool[c]--; }
  }));
  return res;
}

// Buchstabenkette → Wörter nach dem Muster der Lösung
export function splitLike(letters, ansWords) {
  const out = [];
  let i = 0;
  for (const w of ansWords) { out.push([...letters.slice(i, i + w.length)]); i += w.length; }
  return out;
}

// Tag als Schlüssel (Ortszeit) und als fortlaufende Nummer
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const dayNum = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const permCache = {};
// Redewendung des Tages: jede Runde durch die Liste ist neu gemischt, nichts wiederholt sich vorher
export function dailyIndex(key) {
  const N = PHRASES.length, i = dayNum(key);
  const cycle = Math.floor(i / N), pos = ((i % N) + N) % N;
  if (!permCache[cycle]) permCache[cycle] = makeRng('cutepresso-' + cycle).shuffle([...Array(N).keys()]);
  return permCache[cycle][pos];
}

// Die Redewendungen einer Partie
export function phrasesFor(d) {
  if (d.day) return [dailyIndex(String(d.day))];
  const rounds = [1, 3, 5].includes(d.rounds) ? d.rounds : 3;
  const all = [...PHRASES.keys()];
  const lv = LEVELS.some((l) => l.id === d.level) ? d.level : 'mittel';
  let pool = lv === 'alle' ? all : all.filter((i) => levelOf(PHRASES[i].p) === lv);
  if (pool.length < rounds) pool = all;
  return makeRng(String(d.seed || 'x')).shuffle(pool).slice(0, rounds);
}

const blank = () => ({ guesses: [], rows: [], status: 'idle', start: 0, end: 0 });
const finished = (r) => r.status === 'won' || r.status === 'lost';

// Reihenfolge im Nebeneinander-Modus: abwechselnd fängt jemand anderes an
export const orderOf = (st, r) => (r % 2 === 0 ? [st.first, other(st.first)] : [other(st.first), st.first]);

export function reduce(meta, evs) {
  const st = {
    game: 'cutepresso', id: meta.id, mode: meta.mode, phase: 'play',
    first: 'jos', day: null, level: 'mittel', list: [], rounds: 0,
    pl: { jos: [], joh: [] }, cur: { jos: 0, joh: 0 },
    results: [], wins: { jos: 0, joh: 0 },
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const roundDone = (r) => finished(st.pl.jos[r]) && finished(st.pl.joh[r]);
  const judge = (r) => {
    const a = st.pl.jos[r], b = st.pl.joh[r];
    let w = 'draw';
    if (a.status === 'won' && b.status !== 'won') w = 'jos';
    else if (b.status === 'won' && a.status !== 'won') w = 'joh';
    else if (a.status === 'won') {
      const ta = a.end - a.start, tb = b.end - b.start;
      if (Math.abs(ta - tb) >= 1000) w = ta < tb ? 'jos' : 'joh';
      else if (a.guesses.length !== b.guesses.length) w = a.guesses.length < b.guesses.length ? 'jos' : 'joh';
    }
    st.results[r] = w;
    if (w !== 'draw') st.wins[w]++;
  };
  const advance = (p, r, e) => {
    st.cur[p] = r + 1;
    if (roundDone(r)) judge(r);
    if (st.results.filter(Boolean).length === st.rounds) {
      st.phase = 'end'; st.endedAt = e.t;
      st.winner = st.wins.jos > st.wins.joh ? 'jos' : st.wins.joh > st.wins.jos ? 'joh' : 'draw';
    }
  };
  const who = (e, d) => (meta.mode === 'remote' ? e.by : d.p === 'joh' ? 'joh' : 'jos');

  for (const e of evs) {
    const d = e.d || {};
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup': {
        if (st.rounds) break;
        st.first = d.first === 'joh' ? 'joh' : 'jos';
        st.day = d.day ? String(d.day).slice(0, 10) : null;
        st.level = d.level || 'mittel';
        st.list = phrasesFor(d).map((i) => ({ i, ...PHRASES[i], words: wordsOf(PHRASES[i].p) }));
        st.rounds = st.list.length;
        st.pl = { jos: st.list.map(blank), joh: st.list.map(blank) };
        break;
      }
      case 'start': {
        const p = who(e, d), r = d.r;
        if (r !== st.cur[p] || !st.pl[p][r] || st.pl[p][r].status !== 'idle') break;
        Object.assign(st.pl[p][r], { status: 'playing', start: e.t });
        st.last = { kind: 'start', by: p, r, id: e.id };
        break;
      }
      case 'guess': {
        const p = who(e, d), r = d.r;
        const me = st.pl[p][r];
        if (r !== st.cur[p] || !me || me.status !== 'playing') break;
        const ans = st.list[r].words;
        const g = norm(d.g).replace(/ /g, '');
        if (g.length !== ans.join('').length) break;
        const row = score(splitLike(g, ans), ans);
        me.guesses.push(g); me.rows.push(row);
        const won = row.every((w) => w.every((c) => c === 'g'));
        st.last = { kind: 'guess', by: p, r, won, id: e.id };
        if (won || me.guesses.length >= MAX) {
          me.status = won ? 'won' : 'lost'; me.end = e.t;
          advance(p, r, e);
        }
        break;
      }
      case 'giveup': {
        const p = who(e, d), r = d.r;
        const me = st.pl[p][r];
        if (r !== st.cur[p] || !me || finished(me)) break;
        if (!me.start) me.start = e.t;
        me.status = 'lost'; me.end = e.t; me.gaveUp = true;
        st.last = { kind: 'giveup', by: p, r, id: e.id };
        advance(p, r, e);
        break;
      }
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

// Wer ist im Nebeneinander-Modus gerade dran? (null = Runde fertig)
export function couchTurn(st) {
  const r = Math.min(st.cur.jos, st.cur.joh);
  if (r >= st.rounds) return null;
  const [a, b] = orderOf(st, r);
  return { r, p: st.cur[a] <= r ? a : b };
}

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.cur[p] < st.rounds ? 'Redewendung raten' : null;
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'play') {
    const r = Math.min(st.cur.jos, st.cur.joh);
    return st.day ? 'Redewendung des Tages' : `Runde ${Math.min(r + 1, st.rounds)} von ${st.rounds}`;
  }
  if (st.aborted) return 'Beendet';
  return st.winner === 'draw' ? 'Unentschieden' : `${nameOf(st.winner)} hat gewonnen`;
}

// Schon sicher bekannte (grüne) Buchstaben: Stelle → Buchstabe (leer = unbekannt)
export function knownGreens(pr, n) {
  const out = Array(n).fill('');
  pr.guesses.forEach((g, i) => pr.rows[i].flat().forEach((c, j) => { if (c === 'g') out[j] = g[j]; }));
  return out;
}

// Bester bekannter Zustand jedes Buchstabens (für die Tastatur-Farben)
const RANK = { x: 1, p: 2, y: 3, g: 4 };
export function keyColors(pr) {
  const k = {};
  pr.guesses.forEach((g, i) => {
    const flat = pr.rows[i].flat();
    [...g].forEach((c, j) => { if (!k[c] || RANK[flat[j]] > RANK[k[c]]) k[c] = flat[j]; });
  });
  return k;
}
