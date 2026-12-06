// Blind-Rangliste – Computer-Gegner. Er sortiert gleichzeitig mit dir, in seinem eigenen Tempo.
// Zahlen: Er legt jede Zahl dorthin, wo sie im freien Abschnitt anteilig hingehört (eine 30 zwischen 10 und 90
// kommt ins erste Drittel der Lücke). Verspielt legt oft irgendwohin, Clever wackelt ein bisschen, Profi rechnet genau.
// Themen: Bei „Wertung“ schätzt er die Wertung (je nach Stufe ungenauer), bei „Geschmack“ hat er seinen eigenen
// (zufällig, aber pro Begriff gleich) – und beim Erraten tippt er nach der Wertung oder nach Gefühl.
import { validSlots } from './logic.js';

// Stabiler „Geschmack“ des Computers: Zahl 0..1 aus dem Begriff
function taste(t) {
  let h = 2166136261;
  for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10007) / 10007;
}
const noise = (level) => (level === 'schwer' ? .04 : level === 'mittel' ? .12 : .3);

function placeNumber(st, me, level) {
  const P = st.P[me];
  const n = st.seqs[P.r][P.k];
  const ok = validSlots(P.board, n);
  if (!ok.length) return null;
  if (level === 'leicht' && Math.random() < .45) return ok[Math.floor(Math.random() * ok.length)];
  // freier Abschnitt: von ok[0] bis ok.at(-1); Grenzwerte = Nachbarn
  const i = ok[0], j = ok.at(-1);
  let lo = 0, hi = 101;
  for (let k = i - 1; k >= 0; k--) if (P.board[k] != null) { lo = P.board[k]; break; }
  for (let k = j + 1; k < P.board.length; k++) if (P.board[k] != null) { hi = P.board[k]; break; }
  let f = (n - lo) / (hi - lo);
  if (level !== 'schwer') f += (Math.random() - .5) * (level === 'mittel' ? .25 : .5);
  f = Math.min(.999, Math.max(0, f));
  return ok[Math.min(ok.length - 1, Math.floor(f * ok.length))];
}

function placeTopic(st, me, level) {
  const P = st.P[me];
  const set = st.sets[P.r];
  const items = set.items;
  const it = items[P.k];
  // Wert 0 (oben) .. 1 (unten)
  let f;
  if (Number.isFinite(it.v) && st.kind !== 'taste') {
    const vs = items.map((x) => x.v).filter(Number.isFinite);
    const max = Math.max(...vs), min = Math.min(...vs);
    f = max === min ? .5 : (max - it.v) / (max - min);
    f += (Math.random() - .5) * 2 * noise(level);
  } else f = taste(it.t + me) + (Math.random() - .5) * .1;
  f = Math.min(.999, Math.max(0, f));
  const want = Math.floor(f * st.slots);
  // nächster freier Platz
  let best = -1, bd = Infinity;
  P.board.forEach((x, slot) => { if (x == null && Math.abs(slot - want) < bd) { bd = Math.abs(slot - want); best = slot; } });
  return best < 0 ? null : best;
}

export function act(st, me, { level }) {
  if (st.phase !== 'play') return null;
  const P = st.P[me];
  if (!P || P.finished) return null;
  const slot = st.topic ? placeTopic(st, me, level) : placeNumber(st, me, level);
  if (slot == null) return null;
  // eine neue Runde fängt er mit einer kleinen Pause an
  const wait = (P.k === 0 ? 2200 : 900) + Math.random() * (st.topic ? 2200 : 1400);
  return { ty: 'place', d: { p: me, r: P.r, k: P.k, slot }, wait, think: false };
}
