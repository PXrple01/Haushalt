// Himmelhüpfer – reine Spiellogik. Ein Hüpf-Duell, das man allein spielt und das trotzdem fürs Duell zählt:
// Beide hüpfen denselben Himmel hoch (gleicher Startwert = gleiche Wolken, Fische und Staubsauger).
// Jeder hat 3 Versuche, der höchste zählt. Wer am Ende höher gekommen ist, holt den Punkt für die Duell-Bilanz.
// Der beste Versuch wird als „Geist“ mitgeschickt: Der andere sieht dich als durchsichtige Herzhälfte mithüpfen.
// Ereignisse: setup {seed, first} · run {p?, h, fish, g?} · done {p?} · abort
import { nameOf, other } from '../../core/util.js';

export const TRIES = 3;
export const PIDS = ['jos', 'joh'];
export const MAX_H = 99999;

export function reduce(meta, evs) {
  const st = {
    game: 'jump', id: meta.id, mode: meta.mode, phase: 'play',
    seed: String(meta.id), first: 'jos',
    runs: { jos: [], joh: [] },     // je Versuch: { h, fish, t }
    best: { jos: null, joh: null }, // { h, fish, g, n }
    done: { jos: false, joh: false },
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const remote = meta.mode === 'remote';
  const who = (e, d) => (remote ? e.by : PIDS.includes(d.p) ? d.p : e.by);
  const finish = (e) => {
    if (!(st.done.jos && st.done.joh)) return;
    st.phase = 'end';
    st.endedAt = e.t;
    const a = st.best.jos?.h ?? -1, b = st.best.joh?.h ?? -1;
    st.winner = a > b ? 'jos' : b > a ? 'joh' : 'draw';
  };
  for (const e of evs) {
    const d = e.d || {};
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup':
        st.seed = String(d.seed || meta.id).slice(0, 24);
        st.first = d.first === 'joh' ? 'joh' : 'jos';
        break;
      case 'run': {
        const p = who(e, d);
        if (!PIDS.includes(p) || st.done[p] || st.runs[p].length >= TRIES) break;
        const hgt = Math.round(Number(d.h));
        if (!Number.isFinite(hgt) || hgt < 0 || hgt > MAX_H) break;
        const fish = Math.max(0, Math.min(999, Math.round(Number(d.fish) || 0)));
        st.runs[p].push({ h: hgt, fish, t: e.t });
        const n = st.runs[p].length;
        const record = !st.best[p] || hgt > st.best[p].h;
        if (record) st.best[p] = { h: hgt, fish, g: typeof d.g === 'string' ? d.g.slice(0, 3600) : '', n };
        st.last = { kind: 'run', by: p, h: hgt, n, record, id: e.id };
        if (n >= TRIES) st.done[p] = true;
        finish(e);
        break;
      }
      case 'done': {
        const p = who(e, d);
        if (!PIDS.includes(p) || st.done[p] || !st.runs[p].length) break;
        st.done[p] = true;
        st.last = { kind: 'done', by: p, id: e.id };
        finish(e);
        break;
      }
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

// Wer ist (im Nebeneinander-Modus) gerade dran? Erst alle Versuche des ersten, dann der andere.
export function activeOf(st) {
  if (st.phase === 'end') return null;
  if (!st.done[st.first]) return st.first;
  return other(st.first);
}
export const triesLeft = (st, p) => (st.done[p] ? 0 : TRIES - st.runs[p].length);

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.done[p] ? null : st.runs[p].length ? 'Weiterhüpfen' : 'Hüpfen';
  return 'Weiterhüpfen';
}

const m = (x) => (x?.h != null ? `${x.h} m` : '–');
export function label(st) {
  if (st.aborted) return 'Beendet';
  if (st.phase === 'end') return st.winner === 'draw' ? `Gleich hoch: ${m(st.best.jos)}` : `${nameOf(st.winner)} hüpft höher (${m(st.best[st.winner])})`;
  return `${nameOf('jos')} ${m(st.best.jos)} · ${nameOf('joh')} ${m(st.best.joh)}`;
}
export function endLine(st) {
  if (st.winner === 'draw') return `Gleich hoch – ${m(st.best.jos)}!`;
  return `${nameOf(st.winner)} hüpft höher: ${m(st.best[st.winner])} gegen ${m(st.best[other(st.winner)])}!`;
}

// ---------- Geist: Spur eines Versuchs, kompakt als Text (3 Zeichen je Viertelsekunde) ----------
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const GHOST_HZ = 4;
// pts: [[x 0..100, y in Metern], …] im Abstand von 1/GHOST_HZ Sekunden
export function encodeGhost(pts) {
  let s = '';
  for (const [x, y] of pts.slice(0, 1200)) {
    const xi = Math.max(0, Math.min(63, Math.round(x / 100 * 63)));
    const yi = Math.max(0, Math.min(4095, Math.round(y * 2)));
    s += ABC[xi] + ABC[yi >> 6] + ABC[yi & 63];
  }
  return s;
}
export function decodeGhost(s) {
  const out = [];
  if (typeof s !== 'string') return out;
  for (let i = 0; i + 2 < s.length; i += 3) {
    const xi = ABC.indexOf(s[i]), hi = ABC.indexOf(s[i + 1]), lo = ABC.indexOf(s[i + 2]);
    if (xi < 0 || hi < 0 || lo < 0) break;
    out.push([xi / 63 * 100, ((hi << 6) | lo) / 2]);
  }
  return out;
}
