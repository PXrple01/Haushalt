// Kuschelblock – die Spielregeln. Rein und ohne Browser (testbar und im Node-Test nachspielbar).
// 8×8-Sofa, drei Kissen-Teile zur Auswahl. Volle Reihen oder Spalten verschwinden und bringen Punkte.
// Combo: Wer innerhalb von 3 Zügen wieder etwas abräumt, steigert den Multiplikator (×2, ×3 …).
// Fisch-Kissen 🐟: Räumst du eins ab, gibt es eine Überraschung (Leckerli, doppelte Punkte oder Oscar räumt auf).
// Gerecht verteilt: Unter den drei neuen Teilen passt immer mindestens eins. Je voller das Sofa, desto kleiner die Teile.
import { makeRng } from '../escape/rng.js';

export const SIZE = 8;
export const CELLS = SIZE * SIZE;
export const COLORS = 6;           // Kissenfarben 1 … 6
export const FISH = 8;             // Bit im Feldwert: Fisch-Kissen
export const COMBO_KEEP = 3;       // so viele Züge ohne Abräumen hält die Combo
export const COMBO_MAX = 5;        // höchster Multiplikator (die Combo zählt weiter, die Punkte nicht)
export const ALL_CLEAR = 2000;     // Sofa komplett leer
export const TREAT = 250;          // Leckerli aus dem Fisch-Kissen
export const linePoints = (L) => 100 * L * (L + 1) / 2; // 1 → 100, 2 → 300, 3 → 600, 4 → 1000 …

// Formen als kleine Bilder („/“ = neue Zeile). Gewicht = wie oft sie vorkommt (auf alle Drehungen verteilt)
const ART = [
  ['1', 1.2], ['11', 2.4], ['111', 2.6], ['1111', 2], ['11111', 1.1],
  ['11/11', 2.6], ['111/111/111', 0.9], ['111/111', 1.4],
  ['10/11', 2.8], ['100/100/111', 1.4],
  ['100/111', 2], ['001/111', 2], ['111/010', 2],
  ['011/110', 1.2], ['110/011', 1.2],
];

const norm = (cells) => {
  const r0 = Math.min(...cells.map((x) => x[0])), c0 = Math.min(...cells.map((x) => x[1]));
  return cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const keyOf = (cells) => cells.map((x) => x.join(',')).join(';');
const rot = (cells) => norm(cells.map(([r, c]) => [c, -r]));

// Alle Formen mit allen Drehungen (doppelte entfernt)
export const SHAPES = (() => {
  const out = [];
  for (const [art, w] of ART) {
    let cells = norm(art.split('/').flatMap((row, r) => [...row].map((ch, c) => (ch === '1' ? [r, c] : null)).filter(Boolean)));
    const seen = new Set();
    const rots = [];
    for (let i = 0; i < 4; i++) {
      const k = keyOf(cells);
      if (!seen.has(k)) { seen.add(k); rots.push(cells); }
      cells = rot(cells);
    }
    for (const c of rots) {
      out.push({ key: keyOf(c), cells: c, h: Math.max(...c.map((x) => x[0])) + 1, w: Math.max(...c.map((x) => x[1])) + 1, n: c.length, weight: w / rots.length });
    }
  }
  return out;
})();

export const idx = (r, c) => r * SIZE + c;
export const filled = (board) => board.reduce((a, v) => a + (v ? 1 : 0), 0);

export function fits(board, piece, r, c) {
  if (r < 0 || c < 0 || r + piece.h > SIZE || c + piece.w > SIZE) return false;
  for (const [dr, dc] of piece.cells) if (board[idx(r + dr, c + dc)]) return false;
  return true;
}
export function spots(board, piece) {
  const out = [];
  for (let r = 0; r <= SIZE - piece.h; r++) for (let c = 0; c <= SIZE - piece.w; c++) if (fits(board, piece, r, c)) out.push([r, c]);
  return out;
}
export const fitsAnywhere = (board, piece) => {
  for (let r = 0; r <= SIZE - piece.h; r++) for (let c = 0; c <= SIZE - piece.w; c++) if (fits(board, piece, r, c)) return true;
  return false;
};

// Welche Reihen/Spalten wären voll, wenn das Teil bei (r, c) liegt? (für die Vorschau beim Ziehen)
export function wouldClear(board, piece, r, c) {
  const b = board.slice();
  for (const [dr, dc] of piece.cells) b[idx(r + dr, c + dc)] = 1;
  return fullLines(b);
}
export function fullLines(b) {
  const rows = [], cols = [];
  for (let i = 0; i < SIZE; i++) {
    let rf = true, cf = true;
    for (let j = 0; j < SIZE; j++) { if (!b[idx(i, j)]) rf = false; if (!b[idx(j, i)]) cf = false; }
    if (rf) rows.push(i);
    if (cf) cols.push(i);
  }
  return { rows, cols };
}
export const lineCells = (rows, cols) => {
  const s = new Set();
  for (const r of rows) for (let c = 0; c < SIZE; c++) s.add(idx(r, c));
  for (const c of cols) for (let r = 0; r < SIZE; r++) s.add(idx(r, c));
  return [...s];
};
// Die vollste noch nicht volle Reihe oder Spalte (für „Oscar räumt auf“)
function fullestLine(b) {
  let best = null;
  for (let i = 0; i < SIZE; i++) {
    let rn = 0, cn = 0;
    for (let j = 0; j < SIZE; j++) { if (b[idx(i, j)]) rn++; if (b[idx(j, i)]) cn++; }
    if (rn && (!best || rn > best.n)) best = { kind: 'row', i, n: rn };
    if (cn && (!best || cn > best.n)) best = { kind: 'col', i, n: cn };
  }
  return best;
}

// ---------- Ein Lauf ----------
// makeGame(seed) → Spielstand mit place(i, r, c), rescue(), stuck(). Alle Zufälle kommen aus dem Startwert.
export function makeGame(seed = 'x') {
  const rng = makeRng(`kuschel:${seed}`);
  const g = {
    board: new Array(CELLS).fill(0), tray: [null, null, null],
    score: 0, combo: 0, miss: 0, moves: 0, lines: 0, bestCombo: 0, fish: 0, rescued: false, over: false, deals: 0,
  };
  let pid = 0;

  function makePiece(shape) {
    const fish = rng() < 0.2 ? Math.floor(rng() * shape.n) : -1;
    return { id: ++pid, ...shape, color: 1 + Math.floor(rng() * COLORS), fish };
  }
  function weighted(list) {
    let sum = 0;
    for (const x of list) sum += x.w;
    let t = rng() * sum;
    for (const x of list) { t -= x.w; if (t <= 0) return x.s; }
    return list[list.length - 1].s;
  }
  // Teile, die gerade eine Reihe/Spalte vollmachen würden („Glückskissen“)
  function helpers(board) {
    return SHAPES.filter((s) => spots(board, s).some(([r, c]) => { const L = wouldClear(board, s, r, c); return L.rows.length + L.cols.length > 0; }));
  }
  // Drei neue Teile. Gnädig: je voller das Sofa, desto kleinere Teile; mindestens eins passt immer.
  function deal() {
    const fill = filled(g.board) / CELLS;
    const pool = SHAPES.map((s) => ({ s, w: s.weight * (s.n <= 3 ? 1 + fill * 2.2 : s.n >= 6 ? Math.max(0.15, 1 - fill * 1.6) : 1) }));
    let tray = null;
    for (let tries = 0; tries < 24 && !tray; tries++) {
      const t = [weighted(pool), weighted(pool), weighted(pool)];
      // Manchmal ist ein Glückskissen dabei – öfter, wenn es eng wird
      if (rng() < 0.22 + fill * 0.35) {
        const hs = helpers(g.board);
        if (hs.length) t[Math.floor(rng() * 3)] = hs[Math.floor(rng() * hs.length)];
      }
      if (t.some((s) => fitsAnywhere(g.board, s))) tray = t;
    }
    if (!tray) tray = [SHAPES.find((s) => s.n === 1), weighted(pool), weighted(pool)];
    g.tray = tray.map(makePiece);
    g.deals++;
  }

  const anyFits = () => g.tray.some((p) => p && fitsAnywhere(g.board, p));
  g.stuck = () => !anyFits();

  // Teil i bei (r, c) ablegen. Gibt alles zurück, was passiert ist (für Animationen und Töne), sonst null.
  g.place = (i, r, c) => {
    const pc = g.tray[i];
    if (g.over || !pc || !fits(g.board, pc, r, c)) return null;
    const cells = pc.cells.map(([dr, dc]) => idx(r + dr, c + dc));
    cells.forEach((k, j) => { g.board[k] = pc.color | (j === pc.fish ? FISH : 0); });
    const ev = { piece: pc, at: [r, c], cells, rows: [], cols: [], cleared: [], extra: [], gain: cells.length, place: cells.length, linePts: 0, mult: 1, bonus: [], comboBefore: g.combo, combo: g.combo, broke: false, allClear: false };
    g.score += cells.length;
    const { rows, cols } = fullLines(g.board);
    const L = rows.length + cols.length;
    if (L) {
      g.combo++;
      g.miss = 0;
      ev.rows = rows; ev.cols = cols;
      ev.cleared = lineCells(rows, cols);
      let mult = Math.min(g.combo, COMBO_MAX);
      let oscar = 0;
      for (const k of ev.cleared) {
        if (!(g.board[k] & FISH)) continue;
        g.fish++;
        const x = rng();
        if (x < 0.45) { ev.bonus.push({ kind: 'treat', pts: TREAT, at: k }); }
        else if (x < 0.8) { ev.bonus.push({ kind: 'double', at: k }); mult *= 2; }
        else { ev.bonus.push({ kind: 'oscar', at: k }); oscar++; }
      }
      ev.mult = mult;
      ev.linePts = linePoints(L) * mult;
      for (const k of ev.cleared) g.board[k] = 0;
      // Oscar wälzt sich über die vollste Reihe/Spalte – sie wird leer
      for (let o = 0; o < oscar; o++) {
        const f = fullestLine(g.board);
        if (!f) break;
        const ks = f.kind === 'row' ? lineCells([f.i], []) : lineCells([], [f.i]);
        ev.extra.push({ ...f, cells: ks.filter((k) => g.board[k]) });
        for (const k of ks) g.board[k] = 0;
      }
      const treats = ev.bonus.reduce((a, b) => a + (b.pts || 0), 0);
      const oscarPts = ev.extra.reduce((a, e) => a + e.cells.length * 20 * Math.min(g.combo, COMBO_MAX), 0);
      ev.gain += ev.linePts + treats + oscarPts;
      g.score += ev.linePts + treats + oscarPts;
      g.lines += L;
      if (filled(g.board) === 0) { ev.allClear = true; ev.gain += ALL_CLEAR; g.score += ALL_CLEAR; }
      g.bestCombo = Math.max(g.bestCombo, g.combo);
    } else if (g.combo) {
      g.miss++;
      if (g.miss >= COMBO_KEEP) { ev.broke = g.combo >= 2; g.combo = 0; g.miss = 0; }
    }
    ev.combo = g.combo;
    ev.keep = g.combo ? COMBO_KEEP - g.miss : 0;
    g.tray[i] = null;
    g.moves++;
    if (g.tray.every((x) => !x)) { deal(); ev.dealt = true; }
    g.over = !anyFits();
    ev.over = g.over;
    return ev;
  };

  // Einmal pro Lauf: Oscar macht Platz (die drei vollsten Reihen/Spalten) und bringt neue Teile, die passen
  g.rescue = () => {
    if (g.rescued || !g.over) return null;
    g.rescued = true;
    const lines = [];
    for (let n = 0; n < 3; n++) {
      const f = fullestLine(g.board);
      if (!f) break;
      const ks = f.kind === 'row' ? lineCells([f.i], []) : lineCells([], [f.i]);
      lines.push({ ...f, cells: ks.filter((k) => g.board[k]) });
      for (const k of ks) g.board[k] = 0;
    }
    deal();
    g.over = !anyFits();
    return { lines };
  };

  deal();
  return g;
}

// ---------- Ein einfacher Spieler (für Tests und um die Hürden einzustellen) ----------
// Bewertet jede mögliche Ablage: abgeräumte Reihen gut, Lücken und Inselchen schlecht.
export function holes(b) {
  let h = 0;
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (b[idx(r, c)]) continue;
    let free = 0;
    if (r > 0 && !b[idx(r - 1, c)]) free++;
    if (r < SIZE - 1 && !b[idx(r + 1, c)]) free++;
    if (c > 0 && !b[idx(r, c - 1)]) free++;
    if (c < SIZE - 1 && !b[idx(r, c + 1)]) free++;
    if (free === 0) h += 2; else if (free === 1) h += 0.5;
  }
  return h;
}
export function botMove(g, skill = 1, rnd = Math.random) {
  let best = null;
  g.tray.forEach((pc, i) => {
    if (!pc) return;
    for (const [r, c] of spots(g.board, pc)) {
      const b = g.board.slice();
      for (const [dr, dc] of pc.cells) b[idx(r + dr, c + dc)] = 1;
      const { rows, cols } = fullLines(b);
      for (const k of lineCells(rows, cols)) b[k] = 0;
      const score = (rows.length + cols.length) * 10 - holes(b) * 3 - filled(b) * 0.4 + pc.n * 0.6 + (rnd() - 0.5) * (1 - skill) * 30;
      if (!best || score > best.score) best = { i, r, c, score };
    }
  });
  return best;
}
