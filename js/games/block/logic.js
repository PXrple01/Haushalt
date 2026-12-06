// Kuschelblock – die Spielregeln. Rein und ohne Browser (testbar und im Node-Test nachspielbar).
// 8×8-Sofa, drei Kissen-Teile zur Auswahl. Volle Reihen oder Spalten verschwinden und bringen Punkte.
// Combo: Wer innerhalb von 3 Zügen wieder etwas abräumt, steigert den Multiplikator (×2, ×3 …).
// Fisch-Kissen 🐟: Räumst du eins ab, gibt es eine Überraschung (Leckerli, doppelte Punkte oder Oscar räumt auf).
// Oscars Gespür (deal): Er probiert viele Dreier-Sets durch, spielt jedes im Kopf zu Ende (planTray) und gibt dir
// meistens eins, mit dem alle drei passen und Reihen verschwinden – am liebsten mehrere auf einmal oder das ganze Sofa.
// Mitleids-Zähler: je länger nichts abgeräumt wurde, desto sicherer kommt das perfekte Set. Je länger ein Lauf,
// desto öfter ein kniffliges Set dazwischen (Spannung, und jeder Lauf endet irgendwann). Mindestens ein Teil passt immer.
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
      const h = Math.max(...c.map((x) => x[0])) + 1, wd = Math.max(...c.map((x) => x[1])) + 1;
      out.push({
        key: keyOf(c), cells: c, h, w: wd, n: c.length, weight: w / rots.length,
        rc: Array.from({ length: h }, (_, r) => c.filter((x) => x[0] === r).length), // Kissen je Zeile der Form
        cc: Array.from({ length: wd }, (_, k) => c.filter((x) => x[1] === k).length), // Kissen je Spalte der Form
      });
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

// ---------- Oscars Gespür: ein Dreier-Set im Kopf zu Ende spielen ----------
// Strahlsuche über alle Reihenfolgen und Plätze (je Schritt die `beam` besten Zwischenstände).
// Ergebnis: wie viele Teile passen, wie viele Reihen verschwinden, größter Abräumer auf einmal, Züge mit Abräumen,
// ob das Sofa leer wird, und wie das Sofa danach aussieht (Löcher, Füllung).
// Teil legen und volle Reihen leeren – schnell: nur Reihen/Spalten prüfen, die das Teil berührt
function placeClear(b, s, r, c) {
  const nb = b.slice();
  for (const [dr, dc] of s.cells) nb[idx(r + dr, c + dc)] = 1;
  const rows = [], cols = [];
  for (let R = r; R < r + s.h; R++) { let f = true; for (let C = 0; C < SIZE && f; C++) if (!nb[R * SIZE + C]) f = false; if (f) rows.push(R); }
  for (let C = c; C < c + s.w; C++) { let f = true; for (let R = 0; R < SIZE && f; R++) if (!nb[R * SIZE + C]) f = false; if (f) cols.push(C); }
  let gone = 0;
  if (rows.length || cols.length) for (const k of lineCells(rows, cols)) { gone++; nb[k] = 0; }
  return { nb, L: rows.length + cols.length, gone };
}
// Belegte Kissen je Reihe und je Spalte (einmal zählen, dann ist „räumt das etwas ab?“ ganz billig)
function lineCounts(b) {
  const rn = new Uint8Array(SIZE), cn = new Uint8Array(SIZE);
  for (let R = 0; R < SIZE; R++) for (let C = 0; C < SIZE; C++) if (b[R * SIZE + C]) { rn[R]++; cn[C]++; }
  return { rn, cn };
}
// Würde das Teil bei (r, c) etwas abräumen?
function clearsAt(lc, s, r, c) {
  for (let k = 0; k < s.h; k++) if (lc.rn[r + k] + s.rc[k] === SIZE) return true;
  for (let k = 0; k < s.w; k++) if (lc.cn[c + k] + s.cc[k] === SIZE) return true;
  return false;
}
// Wie dicht schmiegt sich ein Teil an (Nachbarn, die schon belegt sind, oder der Rand) – billiges Maß für „passt genau“
function snug(b, s, r, c) {
  let n = 0;
  for (const [dr, dc] of s.cells) {
    const R = r + dr, C = c + dc;
    if (R === 0 || b[idx(R - 1, C)]) n++;
    if (R === SIZE - 1 || b[idx(R + 1, C)]) n++;
    if (C === 0 || b[idx(R, C - 1)]) n++;
    if (C === SIZE - 1 || b[idx(R, C + 1)]) n++;
  }
  return n;
}
export function planTray(board, shapes, beam = 5) {
  const b0 = Uint8Array.from(board, (v) => (v ? 1 : 0));
  let states = [{ b: b0, f: filled(b0), left: shapes.map((_, i) => i), placed: 0, lines: 0, best: 0, hits: 0, v: 0 }];
  for (let step = 0; step < shapes.length; step++) {
    // Nur die `beam` besten Zwischenstände behalten (laufend einsortiert, ohne alles zu sortieren)
    const top = [];
    for (const st of states) {
      const tried = new Set();
      const lc = lineCounts(st.b);
      for (const i of st.left) {
        const s = shapes[i];
        if (tried.has(s.key)) continue; // gleiche Form zweimal: nur einmal ausprobieren
        tried.add(s.key);
        for (const [r, c] of spots(st.b, s)) {
          // Sofa nur kopieren, wenn etwas abgeräumt wird – sonst erst, wenn der Zwischenstand behalten wird
          const pc = clearsAt(lc, s, r, c) ? placeClear(st.b, s, r, c) : null;
          const L = pc ? pc.L : 0;
          const lines = st.lines + L, best = Math.max(st.best, L), hits = st.hits + (L ? 1 : 0), f = st.f + s.n - (pc ? pc.gone : 0);
          const v = lines * 40 + best * best * 25 + hits * 20 + snug(st.b, s, r, c) * 1.5 - f * 1.2;
          if (top.length === beam && v <= top[beam - 1].v) continue;
          const n = { b: pc && pc.nb, from: st, i, s, r, c, f, placed: st.placed + 1, lines, best, hits, v };
          let k = top.length;
          while (k > 0 && top[k - 1].v < v) k--;
          top.splice(k, 0, n);
          if (top.length > beam) top.pop();
        }
      }
    }
    if (!top.length) break;
    for (const n of top) {
      n.left = n.from.left.filter((x) => x !== n.i);
      if (!n.b) { n.b = n.from.b.slice(); for (const [dr, dc] of n.s.cells) n.b[idx(n.r + dr, n.c + dc)] = 1; }
      n.from = null;
    }
    states = top;
  }
  let top = null;
  for (const st of states) {
    const hl = holes(st.b), f = st.f;
    const out = { placed: st.placed, lines: st.lines, best: st.best, hits: st.hits, allClear: st.placed > 0 && f === 0, holes: hl, filled: f };
    out.v = trayValue(out, shapes.length);
    if (!top || out.v > top.v) top = out;
  }
  return top;
}
// Wie viel Freude verspricht ein Set? Alle drei unterbringen ist Pflicht, Abräumen (besonders mehrere auf einmal) Kür.
export function trayValue(p, n = 3) {
  return (p.placed === n ? 500 : p.placed * 80 - 500)
    + p.lines * 45 + Math.max(0, p.best - 1) * 110 + p.hits * 35 + (p.allClear ? 700 : 0)
    - p.holes * 9 - p.filled * 1.6;
}

// So gründlich überlegt Oscar: zufällige Sets, Sets mit Glückskissen, Strahlbreite beim Durchspielen
const CAND = { rnd: 12, help: 10, beam: 4 };

// ---------- Ein Lauf ----------
// makeGame(seed) → Spielstand mit place(i, r, c), rescue(), stuck(). Alle Zufälle kommen aus dem Startwert.
export function makeGame(seed = 'x', { gespuer = true } = {}) {
  const rng = makeRng(`kuschel:${seed}`);
  const g = {
    board: new Array(CELLS).fill(0), tray: [null, null, null],
    score: 0, combo: 0, miss: 0, moves: 0, lines: 0, bestCombo: 0, fish: 0, rescued: false, over: false, deals: 0,
    dry: 0, // Züge seit dem letzten Abräumen (Mitleids-Zähler)
    luck: '', // wie das letzte Set ausgesucht wurde: 'gut' | 'normal' (für Tests)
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
    const b = Uint8Array.from(board, (v) => (v ? 1 : 0));
    const lc = lineCounts(b);
    return SHAPES.filter((s) => spots(b, s).some(([r, c]) => clearsAt(lc, s, r, c)));
  }
  // Wie wahrscheinlich gibt Oscar das beste Set? Grundsätzlich meistens; nach Durststrecken fast sicher;
  // in langen Läufen etwas seltener (Spannung). Gerettete Läufe bekommen keinen Bonus mehr.
  const T = { base: 0.8, pity: 0.08, start: 6, len: 30, drop: 0.7, floor: 0.2 }; // eingestellt mit Probe-Läufen
  function luckChance() {
    const late = Math.min(1, Math.max(0, (g.deals - T.start) / T.len));
    return Math.min(0.97, Math.max(T.floor, T.base + g.dry * T.pity - late * T.drop));
  }
  // Oscars Gespür: viele Sets ausprobieren, im Kopf zu Ende spielen, meistens eins der besten geben
  function dealSmart() {
    const fill = filled(g.board) / CELLS;
    const pool = SHAPES.map((s) => ({ s, w: s.weight * (s.n <= 3 ? 1 + fill * 2.2 : s.n >= 6 ? Math.max(0.15, 1 - fill * 1.6) : 1) }));
    const hs = helpers(g.board);
    const pick = (a) => a[Math.floor(rng() * a.length)];
    const cands = [];
    for (let k = 0; k < CAND.rnd; k++) cands.push([weighted(pool), weighted(pool), weighted(pool)]);
    if (hs.length) {
      for (let k = 0; k < CAND.help; k++) {
        const t = [pick(hs), weighted(pool), weighted(pool)];
        if (k % 3 === 0) t[1] = pick(hs);
        const j = Math.floor(rng() * 3); [t[0], t[j]] = [t[j], t[0]]; // Glückskissen nicht immer vorne
        cands.push(t);
      }
    }
    if (rng() >= luckChance()) {
      // Normale Runde: Zufall wie früher – das erste zufällige Set, von dem mindestens ein Teil passt
      g.luck = 'normal';
      return cands.slice(0, CAND.rnd).find((t) => t.some((x) => fitsAnywhere(g.board, x))) || null;
    }
    g.luck = 'gut';
    const seen = new Set();
    const uniq = cands.filter((t) => { const k = t.map((x) => x.key).sort().join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
    const rated = uniq.map((t) => ({ t, p: planTray(g.board, t, CAND.beam) }))
      .filter((x) => x.p && x.p.placed > 0)
      .map((x) => ({ ...x, v: x.p.v + rng() * 40 })) // ein bisschen Zufall, damit es nicht berechenbar wird
      .sort((a, b) => b.v - a.v);
    return rated.length ? pick(rated.slice(0, 2)).t : null;
  }
  // Drei neue Teile. Gnädig: je voller das Sofa, desto kleinere Teile; mindestens eins passt immer.
  function deal() {
    const smart = gespuer ? dealSmart() : null;
    if (smart) { g.tray = smart.map(makePiece); g.deals++; return; }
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
      g.dry = 0;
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
    } else {
      g.dry++;
      if (g.combo) {
        g.miss++;
        if (g.miss >= COMBO_KEEP) { ev.broke = g.combo >= 2; g.combo = 0; g.miss = 0; }
      }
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
