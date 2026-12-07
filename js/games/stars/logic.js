// Sterne verbinden – das Gute-Nacht-Spiel (reine Logik, ohne Browser testbar).
// Ihr tippt abwechselnd den nächsten Stern an. Jeder richtige Stern zieht eine Linie, bis das Sternbild leuchtet:
// ein Herz, Oscar, ein Fisch … Falsche Sterne funkeln nur kurz – es gibt keine Fehler und keinen Gewinner.
// Ereignisse: setup {c, seed, first} · tap {i} (Index des Sterns) · abort
// Sterne und Lage hängen nur von Sternbild und seed ab → beide Handys sehen denselben Himmel.
import { nameOf, other } from '../../core/util.js';

// Koordinaten 0–100. path = Reihenfolge der Sterne (Indizes in pts), ein Stern darf mehrmals vorkommen.
export const CONSTELLATIONS = {
  herz: { name: 'Ein Herz', e: '💗', pts: [[50, 34], [35, 21], [18, 30], [21, 51], [50, 82], [79, 51], [82, 30], [65, 21]], path: [0, 1, 2, 3, 4, 5, 6, 7, 0] },
  oscar: { name: 'Oscar', e: '🐱', pts: [[27, 15], [42, 33], [58, 33], [73, 15], [83, 52], [50, 80], [17, 52]], path: [0, 1, 2, 3, 4, 5, 6, 0], eyes: [[38, 51], [62, 51]] },
  fisch: { name: 'Ein Fisch für Oscar', e: '🐟', pts: [[13, 50], [38, 31], [63, 45], [87, 28], [87, 72], [63, 55], [38, 69]], path: [0, 1, 2, 3, 4, 5, 6, 0] },
  krone: { name: 'Eine Krone', e: '👑', pts: [[19, 74], [13, 30], [33, 51], [50, 16], [67, 51], [87, 30], [81, 74]], path: [0, 1, 2, 3, 4, 5, 6, 0] },
  mond: { name: 'Der Mond', e: '🌙', pts: [[62, 12], [36, 21], [23, 50], [36, 79], [62, 88], [47, 70], [41, 50], [47, 30]], path: [0, 1, 2, 3, 4, 5, 6, 7, 0] },
  haus: { name: 'Das Haus vom Nikolaus', e: '🏠', pts: [[22, 84], [22, 47], [78, 47], [78, 84], [50, 17]], path: [0, 1, 2, 0, 3, 2, 4, 1, 3] },
  stern: { name: 'Ein Stern', e: '⭐', pts: [[50, 14], [85, 41], [72, 82], [28, 82], [15, 41]], path: [0, 2, 4, 1, 3, 0] },
};
export const CIDS = Object.keys(CONSTELLATIONS);

export const NIGHT_LINES = [
  'Schlaft gut, ihr zwei.',
  'Oscar träumt heute von euch.',
  'Gute Nacht, ihr Sternchen.',
  'Im Traum seid ihr nebeneinander.',
  'Süße Träume – bis morgen.',
  'Die Sterne passen heute auf euch auf.',
  'Kuschelt euch ein, der Himmel hält Wache.',
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

// Himmel: erst die Sterne des Sternbilds (Indizes wie in pts), dann Füllsterne, die weit genug weg liegen
export function sky(c, seed, decoys = 12) {
  const C = CONSTELLATIONS[c] || CONSTELLATIONS.herz;
  const r = rng(seed * 7919 + 17);
  const stars = C.pts.map(([x, y]) => ({ x, y, k: 'c' }));
  const segs = C.path.slice(1).map((j, i) => [C.pts[C.path[i]], C.pts[j]]);
  for (let tries = 0; tries < 600 && stars.length < C.pts.length + decoys; tries++) {
    const p = [6 + r() * 88, 6 + r() * 88];
    if (stars.some((s) => dist(p, [s.x, s.y]) < 13)) continue;
    if (segs.some(([a, b]) => segDist(p, a, b) < 7)) continue;
    stars.push({ x: +p[0].toFixed(1), y: +p[1].toFixed(1), k: 'd' });
  }
  return stars;
}

export const nightLine = (seed) => NIGHT_LINES[Math.abs(seed | 0) % NIGHT_LINES.length];

export function reduce(meta, evs) {
  const st = {
    game: 'stars', id: meta.id, mode: meta.mode, phase: 'setup',
    c: 'herz', seed: 1, first: 'jos', turn: 'jos', step: 0, by: [],
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  for (const e of evs) {
    const d = e.d || {};
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup':
        if (st.phase !== 'setup') break;
        st.c = CONSTELLATIONS[d.c] ? d.c : 'herz';
        st.seed = Number.isInteger(d.seed) ? d.seed : 1;
        st.first = st.turn = d.first === 'joh' ? 'joh' : 'jos';
        st.phase = 'play';
        break;
      case 'tap': {
        if (st.phase !== 'play' || (meta.mode === 'remote' && e.by !== st.turn)) break;
        const path = CONSTELLATIONS[st.c].path;
        if (+d.i !== path[st.step + 1]) break;
        st.step++;
        st.by.push(st.turn);
        st.last = { i: +d.i, by: st.turn, id: e.id, t: e.t };
        if (st.step >= path.length - 1) { st.phase = 'end'; st.endedAt = e.t; }
        else st.turn = other(st.turn);
        break;
      }
      case 'abort':
        if (st.phase === 'setup') break;
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

// Welcher Stern ist als Nächstes dran? (Index in sky())
export const nextStar = (st) => (st.phase === 'play' ? CONSTELLATIONS[st.c].path[st.step + 1] : null);
export const linesTotal = (st) => CONSTELLATIONS[st.c].path.length - 1;

export function todo(st, p) {
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.turn === p ? 'Dein Stern' : null;
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'setup') return 'Wird vorbereitet';
  if (st.phase === 'play') return `${nameOf(st.turn)} ist dran – ${st.step} von ${linesTotal(st)} Linien`;
  if (st.aborted) return 'Beendet';
  return `${CONSTELLATIONS[st.c].name} leuchtet`;
}
