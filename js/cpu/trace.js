// Oscar malt: Er „paust“ ein Emoji ab. Das Emoji wird klein auf eine unsichtbare Leinwand gemalt, dann werden die
// Ränder (außen und zwischen Farbflächen) zu Strichen verbunden – wie mit dem Stift nachgezogen. Ergebnis: Striche im
// Format des Kritzelspiels ({c, s, p: [x, y, x, y, …]} auf 0..1000). Ohne Browser (Tests) gibt es ein einfaches Gekritzel.
const N = 72;
const cache = new Map();

const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

function fallback(box) {
  // Ein Kringel mit Strahlen – Oscars „abstrakte Phase“
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2, r = Math.min(box.w, box.h) * .3;
  const circle = [];
  for (let a = 0; a <= 360; a += 12) circle.push(cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r);
  const rays = [0, 60, 120, 180, 240, 300].map((a) => {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    return { c: '#FFC21A', s: 10, p: [cx + c * r * 1.2, cy + s * r * 1.2, cx + c * r * 1.6, cy + s * r * 1.6] };
  });
  return [{ c: '#3B1F2E', s: 12, p: circle }, ...rays];
}

export function traceEmoji(emoji, box = { x: 120, y: 120, w: 760, h: 760 }, max = 26) {
  const key = emoji + JSON.stringify(box) + max;
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') { const f = fallback(box); cache.set(key, f); return f; }
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(N * .82)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.fillText(emoji, N / 2, N / 2 + N * .05);
  const d = g.getImageData(0, 0, N, N).data;
  const A = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : d[(y * N + x) * 4 + 3]);
  // Farbe grob einteilen (4 Stufen je Kanal), damit Ränder zwischen Farbflächen auffallen
  const Q = (x, y) => {
    if (A(x, y) < 110) return -1;
    const i = (y * N + x) * 4;
    return (d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6);
  };
  const edge = new Map(); // key → { outer }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const q = Q(x, y);
    if (q < 0) continue;
    let outer = false, inner = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = Q(x + dx, y + dy);
      if (o < 0) outer = true; else if (o !== q && o > q) inner = true;
    }
    if (outer || inner) edge.set(y * N + x, { outer });
  }
  if (edge.size < 12) { const f = fallback(box); cache.set(key, f); return f; } // kein Emoji-Font
  // Randpunkte zu Linien verbinden (immer zum nächsten freien Nachbarn)
  const left = new Set(edge.keys());
  const strokes = [];
  const NB = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  while (left.size) {
    let k = left.values().next().value;
    const pts = [];
    let outer = 0, cr = 0, cg = 0, cb = 0;
    while (k != null) {
      left.delete(k);
      const x = k % N, y = (k / N) | 0;
      pts.push(x, y);
      if (edge.get(k).outer) outer++;
      const i = k * 4; cr += d[i]; cg += d[i + 1]; cb += d[i + 2];
      let next = null;
      for (const [dx, dy] of NB) { const nk = (y + dy) * N + (x + dx); if (x + dx >= 0 && x + dx < N && left.has(nk)) { next = nk; break; } }
      k = next;
    }
    const n = pts.length / 2;
    if (n < 4) continue;
    const isOuter = outer / n > .5;
    const c = isOuter ? '#3B1F2E' : hex(cr / n * .8, cg / n * .8, cb / n * .8);
    strokes.push({ n, c, s: isOuter ? 11 : 7, outer: isOuter, pts });
  }
  // Außenlinien zuerst, dann die längsten Innenlinien
  strokes.sort((a, b) => (b.outer - a.outer) || (b.n - a.n));
  const sx = box.w / N, sy = box.h / N;
  const out = strokes.slice(0, max).map((s) => {
    const p = [];
    for (let i = 0; i < s.pts.length; i += 2) if (i % 4 === 0 || i === s.pts.length - 2) p.push(Math.round(box.x + s.pts[i] * sx), Math.round(box.y + s.pts[i + 1] * sy));
    return { c: s.c, s: s.s, p: p.slice(0, 600) };
  });
  cache.set(key, out);
  return out;
}

// Alle Striche für einen Begriff: ein Emoji groß in der Mitte oder zwei nebeneinander
export function drawingFor(emojis, max = 26) {
  if (emojis.length >= 2) {
    return [
      ...traceEmoji(emojis[0], { x: 40, y: 220, w: 460, h: 460 }, Math.ceil(max / 2)),
      ...traceEmoji(emojis[1], { x: 500, y: 220, w: 460, h: 460 }, Math.floor(max / 2)),
    ];
  }
  return traceEmoji(emojis[0] || '✨', undefined, max);
}
