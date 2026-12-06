// Super-Tic-Tac-Toe – Computer-Gegner.
// Verspielt: meist zufällig, nimmt aber offensichtliche Gewinne mit. Clever: schaut zwei Züge voraus.
// Profi: Alpha-Beta-Suche (bis zu vier Züge tief) mit einer Bewertung für großes und kleine Felder.
import { LINES } from './logic.js';

const W = [1.2, 1, 1.2, 1, 1.5, 1, 1.2, 1, 1.2]; // Wert eines Feldes (Mitte und Ecken sind mehr wert)

// kompakter Spielstand: c = 81 Kästchen (0 frei, 1 ich, 2 du), b = 9 Felder (0 offen, 1, 2, 3 = voll), f = Pflichtfeld
function fromState(st, me) {
  const enc = (v) => (v == null ? 0 : v === me ? 1 : v === 'draw' ? 3 : 2);
  const c = new Int8Array(81);
  for (let b = 0; b < 9; b++) for (let i = 0; i < 9; i++) c[b * 9 + i] = enc(st.cells[b][i]);
  const bs = new Int8Array(9);
  for (let b = 0; b < 9; b++) bs[b] = enc(st.boards[b]);
  return { c, b: bs, f: st.force == null ? -1 : st.force };
}

function moves(s) {
  const out = [];
  for (let b = 0; b < 9; b++) {
    if (s.b[b] || (s.f >= 0 && s.f !== b)) continue;
    for (let i = 0; i < 9; i++) if (!s.c[b * 9 + i]) out.push(b * 9 + i);
  }
  return out;
}

const lineWon = (arr, off, who) => LINES.some(([x, y, z]) => arr[off + x] === who && arr[off + y] === who && arr[off + z] === who);

// Zug ausführen, gibt Rückgängig-Info zurück
function play(s, m, who) {
  const b = (m / 9) | 0, i = m % 9;
  const undo = { m, b, prevB: s.b[b], prevF: s.f };
  s.c[m] = who;
  if (lineWon(s.c, b * 9, who)) s.b[b] = who;
  else { let full = true; for (let k = 0; k < 9; k++) if (!s.c[b * 9 + k]) { full = false; break; } if (full) s.b[b] = 3; }
  s.f = s.b[i] ? -1 : i;
  return undo;
}
function unplay(s, u) { s.c[u.m] = 0; s.b[u.b] = u.prevB; s.f = u.prevF; }

// Ende? 1 = ich gewinne, 2 = du gewinnst, 3 = unentschieden/Zählung, 0 = läuft
function result(s) {
  if (lineWon(s.b, 0, 1)) return 1;
  if (lineWon(s.b, 0, 2)) return 2;
  for (let k = 0; k < 9; k++) if (!s.b[k]) return 0;
  let a = 0, o = 0;
  for (let k = 0; k < 9; k++) { if (s.b[k] === 1) a++; else if (s.b[k] === 2) o++; }
  return a > o ? 1 : o > a ? 2 : 3;
}

function evalLine3(a, b, c, me, you) {
  let m = 0, y = 0;
  for (const v of [a, b, c]) { if (v === me) m++; else if (v === you) y++; else if (v === 3) return 0; }
  if (m && y) return 0;
  return m === 2 ? 1 : m === 1 ? .2 : y === 2 ? -1 : y === 1 ? -.2 : 0;
}

// Bewertung aus Sicht von „ich“ (1)
function evaluate(s) {
  let v = 0;
  for (const [x, y, z] of LINES) v += 12 * evalLine3(s.b[x], s.b[y], s.b[z], 1, 2);
  for (let b = 0; b < 9; b++) {
    if (s.b[b] === 1) { v += 5 * W[b]; continue; }
    if (s.b[b] === 2) { v -= 5 * W[b]; continue; }
    if (s.b[b]) continue;
    let local = 0;
    for (const [x, y, z] of LINES) local += evalLine3(s.c[b * 9 + x], s.c[b * 9 + y], s.c[b * 9 + z], 1, 2);
    local += s.c[b * 9 + 4] === 1 ? .3 : s.c[b * 9 + 4] === 2 ? -.3 : 0;
    v += local * W[b];
  }
  return v;
}

// Negamax mit Alpha-Beta. who: wer ist am Zug (1 = ich, 2 = du)
function search(s, depth, alpha, beta, who, deadline) {
  const r = result(s);
  if (r) return r === 3 ? 0 : (r === who ? 1000 + depth : -1000 - depth);
  if (depth === 0 || performance.now() > deadline) { const e = evaluate(s); return who === 1 ? e : -e; }
  const ms = moves(s);
  if (!ms.length) return 0;
  order(s, ms, who);
  let best = -Infinity;
  for (const m of ms) {
    const u = play(s, m, who);
    const v = -search(s, depth - 1, -beta, -alpha, who === 1 ? 2 : 1, deadline);
    unplay(s, u);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

// Vielversprechende Züge zuerst (gewinnt/blockt ein kleines Feld, Mitte)
function order(s, ms, who) {
  const you = who === 1 ? 2 : 1;
  const score = (m) => {
    const b = (m / 9) | 0, i = m % 9;
    let k = 0;
    s.c[m] = who; if (lineWon(s.c, b * 9, who)) k += 10; s.c[m] = you; if (lineWon(s.c, b * 9, you)) k += 6; s.c[m] = 0;
    if (i === 4) k += 1;
    if (s.b[i]) k -= 3; // schickt den anderen in ein freies Wahl-Feld
    return k;
  };
  const sc = new Map(ms.map((m) => [m, score(m)]));
  ms.sort((a, b) => sc.get(b) - sc.get(a));
}

function bestMove(s, depth, ms) {
  const deadline = performance.now() + 450;
  order(s, ms, 1);
  let best = ms[0], bestV = -Infinity;
  for (const m of ms) {
    const u = play(s, m, 1);
    const v = -search(s, depth - 1, -Infinity, -bestV, 2, deadline) + Math.random() * .05;
    unplay(s, u);
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
}

export function act(st, me, { level }) {
  if (st.phase !== 'play' || st.turn !== me) return null;
  const s = fromState(st, me);
  const ms = moves(s);
  if (!ms.length) return null;
  let m;
  if (level === 'leicht') {
    // offensichtlichen Gewinn eines kleinen Feldes meist mitnehmen, sonst zufällig
    const win = ms.filter((x) => { const u = play(s, x, 1); const ok = s.b[(x / 9) | 0] === 1; unplay(s, u); return ok; });
    m = win.length && Math.random() < .6 ? win[0] : ms[Math.floor(Math.random() * ms.length)];
  } else if (level === 'mittel') {
    m = Math.random() < .12 ? ms[Math.floor(Math.random() * ms.length)] : bestMove(s, 2, ms);
  } else {
    m = bestMove(s, ms.length > 24 ? 3 : 4, ms);
  }
  const think = level === 'schwer' ? 1100 : 800;
  return { ty: 'move', d: { b: (m / 9) | 0, c: m % 9 }, wait: think + Math.random() * 900 };
}

// Stimmung: Wer ein kleines Feld gewinnt, bringt ihn zum Erschrecken (du) oder macht ihn stolz (er)
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'move' || !prev) return null;
  const by = ev.by;
  if ((st.won[by] || 0) <= (prev.won[by] || 0)) return null;
  return by === cpu ? 'proud' : 'scared';
}
