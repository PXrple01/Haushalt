// Glöckchenregen – Regeln und Physik. Rein und ohne Browser (testbar, im Node-Test nachspielbar).
// Oscar sitzt oben und wirft Wollknäuel. Alle rosa Glöckchen läuten = Level geschafft. Endlos viele kurze Level, die immer
// schwerer werden (mehr rosa, dicke rosa mit zwei Treffern, Steine, wandernde Glöckchen, kleineres Körbchen, kürzere Ziellinie,
// weniger neue Knäuel). Nach jedem 2. Level: Truhe (1 von 3 Fähigkeiten, abilities.js) oder Oscars Laden (mit Fischen bezahlen).
// Alle 10 Level wechselt die Welt, jedes 10. Level ist ein Boss (worlds.js); beide bringen eine eigene Regel mit.
// Punkte füllen die Punkte-Leiste: Leiste voll = 1 Knäuel, jedes Mal dauert es länger.
// Alles kommt aus dem Startwert: gleicher Startwert + gleiche Würfe = gleiches Ergebnis. So lässt sich ein Lauf speichern.
// Koordinaten: x 0 … 100, y 0 … 150 (nach unten), Zeit in Sekunden.
import { makeRng } from '../escape/rng.js';
import { ALL, BY, LATER, MAX_STACK, NEEDS, CLASH, PAIR } from './abilities.js';
import { worldOf, bossOf, BOSS } from './worlds.js';

export const W = 100, H = 150;
export const R = 1.8;           // Wollknäuel
export const HALF_R = 1.6;      // eine Hälfte
export const BR = 2.5;          // Glöckchen
export const G = 72;            // Schwerkraft
export const V0 = 78;           // Wurfgeschwindigkeit
export const LAUNCH = { x: 50, y: 9 };
export const START_BALLS = 10;
export const BASKET = { y: 145, w: 20 };
export const BUCKETS = [500, 1000, 2500, 1000, 500]; // Fieber-Körbchen nach dem letzten rosa Glöckchen (wachsen mit dem Level)
export const CHEST_EVERY = 2, BIG_EVERY = 10;        // Truhe alle 2 Level, große Truhe alle 10
export const WHEEL_AT = 15;      // nach so vielen geschafften Leveln: einmal Oscars Glücksrad
export const WHEEL = [1, 4, 2, 6, 3, 5]; // Felder im Uhrzeigersinn, alle gleich wahrscheinlich
export const PTS = { n: 10, p: 100, g: 500, b: 50 };
export const MAX_BALLS = 24;     // so viele Knäuel dürfen höchstens gleichzeitig fliegen
export const STASH = 30;         // mehr Knäuel passen nicht in Oscars Vorrat (sonst wäre ein starker Lauf unendlich)
const REST = 0.72;               // Abprall an Glöckchen
const WALL = 0.82;
const DT = 1 / 240;
// Fische: das Geld im Lauf. Preise im Laden: Fähigkeiten nach Seltenheit, 3 Knäuel, Fluch lösen, neue Ware
export const FISH = { level: 3, boss: 10, gold: 2, combo: 1 };
export const PRICE = { ab: [10, 18, 32], wool: 8, curse: 15, roll: 3 };
export const CLOCK = 90, VET = 4, BERG = 25; // Wecker: Sekunden, Tierarzt: Knäuel, Wollberg: Treffer ab Level 30 (vorher weniger, danach mehr)
const BLINK = 4.6, GONE = 0.34;              // Geisterschloss: Sekunden pro Runde, davon dieser Teil unsichtbar

// Multiplikator nach Anteil der schon geläuteten rosa Glöckchen
export function multFor(hit, total) {
  const f = total ? hit / total : 0;
  return f >= 0.9 ? 10 : f >= 0.75 ? 5 : f >= 0.6 ? 3 : f >= 0.4 ? 2 : 1;
}
// Punkte-Leiste: so viele Punkte kostet das n-te geschenkte Knäuel (n ab 0)
export const barNeed = (n) => Math.round(2500 + 800 * n + 40 * n * n + 3 * n ** 3);
export const aimVec = (a) => ({ x: Math.cos(a), y: Math.sin(a) }); // a: 0 = rechts, π/2 = gerade runter
export const clampAim = (a) => Math.max(0.14, Math.min(Math.PI - 0.14, a));
export const bucketPts = (i, level) => Math.round(BUCKETS[i] * (1 + level * 0.08) / 100) * 100;

// ---------- Schwierigkeit: steigt mit jedem Level, ohne Ende ----------
export function levelSpec(L) {
  return {
    pink: Math.min(24, 3 + Math.round(L * 0.35)),              // rosa Glöckchen
    fat: L < 10 ? 0 : Math.min(1, 0.05 + (L - 9) * 0.025),     // Anteil dicker rosa Glöckchen …
    back: L <= 10 ? 4 : L <= 30 ? 3 : L <= 50 ? 2 : L <= 90 ? 1 : 0, // so oft gibt das Körbchen pro Level ein Knäuel zurück
    gifts: L <= 20 ? 6 : L <= 35 ? 4 : L <= 50 ? 3 : L <= 70 ? 2 : L <= 90 ? 1 : 0, // so viele Knäuel schenken Fähigkeiten und Leiste pro Level
    hp: 2 + Math.floor(Math.max(0, L - 25) / 10) + Math.floor(Math.max(0, L - 60) / 5),              // … so viele Treffer brauchen sie
    stones: L < 5 ? 0 : Math.min(14, 1 + Math.floor((L - 5) / 3)),
    move: L < 12 ? 0 : Math.min(0.7, (L - 9) * 0.03),          // Anteil der Reihen, die hin und her wandern
    speed: 0.7 + Math.min(1.1, L * 0.02),
    bw: Math.max(9, 20 - L * 0.28),                            // Körbchen: Breite und Tempo
    bv: Math.min(1.9, 0.85 + L * 0.02),
    line: Math.max(9, Math.round(70 - L * 1.6)),               // Punkte der Ziellinie
    balls: L <= 15 ? 3 : L <= 30 ? 2 : L <= 50 ? 1 : 0,        // Knäuel nach dem Level
  };
}

// ---------- Level-Formen ----------
const PATTERNS = ['rows', 'heart', 'rings', 'waves', 'spiral', 'arcs', 'star', 'flower', 'zigzag', 'diamond', 'cat', 'glass'];
const TAU = Math.PI * 2;
function shapePoints(kind, rng) {
  const pts = [];
  const X0 = 9, X1 = 91, Y0 = 34, Y1 = 128;
  const ring = (cx, cy, rx, n, ry = rx, a0 = 0) => { for (let i = 0; i < n; i++) { const t = a0 + (i / n) * TAU; pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); } };
  const line = (x0, y0, x1, y1, n) => { for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
  if (kind === 'rows') {
    for (let y = Y0, row = 0; y <= Y1; y += 11, row++) for (let x = X0 + (row % 2 ? 6.5 : 0); x <= X1; x += 13) pts.push([x, y]);
  } else if (kind === 'heart') {
    // Herz aus zwei Ringen (außen und innen), dazu Glöckchen unten links und rechts
    for (const [s, n] of [[1, 34], [0.55, 18]]) for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU;
      const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([50 + hx * 2.5 * s, 78 - hy * 2.6 * s]);
    }
    for (let i = 0; i < 4; i++) { pts.push([14 + i * 6, 112 + i * 4]); pts.push([86 - i * 6, 112 + i * 4]); }
  } else if (kind === 'rings') {
    for (const [cx, cy, r, n] of [[30, 62, 17, 12], [70, 62, 17, 12], [50, 104, 21, 16], [50, 104, 8, 6]]) ring(cx, cy, r, n, r, rng() * 0.6);
  } else if (kind === 'waves') {
    const ph = rng() * 6;
    for (let row = 0; row < 7; row++) for (let x = X0; x <= X1; x += 10.5) pts.push([x, Y0 + row * 14 + Math.sin(x / 12 + ph + row) * 5]);
  } else if (kind === 'spiral') {
    for (let i = 0; i < 70; i++) {
      const t = i * 0.42, r = 4 + t * 3.1;
      if (r > 44) break;
      pts.push([50 + Math.cos(t) * r, 82 + Math.sin(t) * r * 1.05]);
    }
    line(X0, 128, X1, 128, 7);
  } else if (kind === 'star') { // Stern mit fünf Zacken
    const p = (i, r) => [50 + Math.cos(i * TAU / 10 - Math.PI / 2) * r, 80 + Math.sin(i * TAU / 10 - Math.PI / 2) * r * 1.08];
    for (let i = 0; i < 10; i++) { const a = p(i, i % 2 ? 19 : 42), b = p(i + 1, i % 2 ? 42 : 19); line(...a, ...b, 3); }
    ring(50, 80, 9, 6);
    line(12, 122, 32, 128, 2); line(88, 122, 68, 128, 2); line(12, 40, 30, 36, 2); line(88, 40, 70, 36, 2);
  } else if (kind === 'flower') { // Blüte mit sechs Blättern
    ring(50, 78, 8, 6);
    for (let i = 0; i < 6; i++) { const t = i * TAU / 6 + 0.5; ring(50 + Math.cos(t) * 28, 78 + Math.sin(t) * 28, 11, 8); }
    line(X0, 126, X1, 126, 7);
  } else if (kind === 'zigzag') {
    for (let a = 0; a < 5; a++) for (let i = 0; i <= 8; i++) pts.push([X0 + i * (X1 - X0) / 8, Y0 + 4 + a * 20 + (i % 2 ? 9 : 0)]);
  } else if (kind === 'diamond') { // Rauten ineinander
    for (const [r, n] of [[42, 5], [28, 3], [14, 2]]) { line(50, 80 - r * 1.1, 50 + r, 80, n); line(50 + r, 80, 50, 80 + r * 1.1, n); line(50, 80 + r * 1.1, 50 - r, 80, n); line(50 - r, 80, 50, 80 - r * 1.1, n); }
    pts.push([50, 80], [13, 42], [87, 42], [13, 118], [87, 118], [24, 36], [76, 36], [24, 124], [76, 124]);
  } else if (kind === 'cat') { // Katzengesicht
    ring(50, 86, 38, 24, 34);
    line(16, 72, 20, 38, 3); line(20, 38, 40, 52, 2); line(84, 72, 80, 38, 3); line(80, 38, 60, 52, 2);
    ring(36, 80, 6.5, 5); ring(64, 80, 6.5, 5);
    pts.push([50, 93], [42, 102], [58, 102], [50, 106], [22, 128], [78, 128], [50, 128]);
  } else if (kind === 'glass') { // Sanduhr
    for (let row = 0; row < 9; row++) { const w = 8 + Math.abs(row - 4) * 8.5, n = Math.max(1, Math.round(w * 2 / 11)); line(50 - w, Y0 + row * 11.6, 50 + w, Y0 + row * 11.6, n); }
    line(10, 68, 18, 92, 2); line(90, 68, 82, 92, 2);
  } else { // Bögen
    for (let a = 0; a < 5; a++) for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([X0 + t * (X1 - X0), Y0 + a * 20 + Math.sin(t * Math.PI) * (a % 2 ? -9 : 9)]);
    }
  }
  return pts;
}

// Uhrwerk: Zahnräder [Mitte x, y, Radius], sie greifen nicht ineinander
const GEARS = [
  [[29, 58, 15], [71, 58, 15], [50, 98, 19]],
  [[50, 66, 24], [50, 66, 12], [22, 112, 12], [78, 112, 12]],
  [[24, 50, 12], [76, 50, 12], [50, 76, 13], [24, 104, 12], [76, 104, 12]],
];
// o: blue = zusätzliche blaue, bombs = Bomben-Glöckchen, pink = zusätzliche rosa, world/boss = Welt und Boss (worlds.js)
export function makeLevel(seed, level, o = {}) {
  const rng = makeRng(`bells:${seed}:${level}`), spec = levelSpec(level);
  const wr = makeRng(`welt:${seed}:${level}`), { world = 'wohn', boss = null } = o; // eigener Zufall: das Grundmuster bleibt gleich
  const kind = level === 1 ? 'rows' : level === 2 ? 'heart' : PATTERNS[Math.floor(rng() * PATTERNS.length)];
  const bells = [];
  const free = (x, y) => !bells.some((b) => (b.x - x) ** 2 + (b.y - y) ** 2 < 8.6 ** 2); // Platz für das Knäuel
  const put = (x, y, more) => bells.push({ id: bells.length, x, y, kind: 'n', r: BR, lit: false, alive: true, ...more });
  const holes = []; // hier ist kein Platz für das Grundmuster: [x, y, Abstand]
  if (boss === 'berg') { const hp = Math.round(BERG + (level - 30) * (level < 30 ? 0.65 : 1)); put(50, 82, { kind: 'p', r: 15, hp, max: hp, giant: true }); holes.push([50, 82, 25], [50, 48, 14]); } // (Bahn darüber bleibt frei)
  if (world === 'uhr') {
    for (const [cx, cy, rad] of boss === 'berg' ? [[17, 58, 9], [83, 58, 9], [17, 106, 9], [83, 106, 9]] : wr.pick(GEARS)) {
      const m = Math.floor(TAU * rad / 8.8), a0 = wr() * TAU, w = (wr() < 0.5 ? -1 : 1) * (0.22 + 0.5 * spec.speed / rad * 4) * (0.8 + wr() * 0.4);
      for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU; put(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, { o: [cx, cy, rad, a, w] }); }
      holes.push([cx, cy, rad + 8.8]);
    }
  }
  const hole = (x, y) => holes.some(([hx, hy, d]) => (hx - x) ** 2 + (hy - y) ** 2 < d * d);
  for (const [x0, y0] of shapePoints(kind, rng)) {
    const x = Math.max(6, Math.min(94, x0 + (rng() - 0.5) * 1.2));
    const y = Math.max(30, Math.min(130, y0 + (rng() - 0.5) * 1.2));
    if (free(x, y) && !hole(x, y)) put(x, y);
  }
  for (let i = 0, n = 0; i < 300 && n < (o.blue || 0); i++) {
    const x = 6 + rng() * 88, y = 30 + rng() * 100;
    if (free(x, y) && !hole(x, y)) { put(x, y); n++; }
  }
  const order = bells.filter((b) => !b.giant).map((b) => [rng(), b.id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const pinkN = boss === 'berg' ? 0 : Math.max(3, Math.min(bells.length - 12, Math.round(spec.pink * (BOSS.get(boss)?.pink ?? 1)) + (o.pink || 0)));
  order.splice(0, pinkN).forEach((id, i) => { const b = bells[id]; b.kind = 'p'; if (i < Math.floor(pinkN * spec.fat + 0.5)) { b.hp = spec.hp; b.r = BR * 1.18; } });
  order.splice(0, Math.min(order.length - 4, o.bombs || 0)).forEach((id) => { bells[id].kind = 'b'; });
  order.splice(0, Math.max(0, Math.min(order.length - 6, spec.stones))).forEach((id) => { bells[id].kind = 's'; });
  // wandernde Reihen: alles auf einer Höhe bewegt sich gemeinsam
  for (let band = 0; band < 10; band++) {
    if (rng() >= spec.move) continue;
    const w = spec.speed * (rng() < 0.5 ? -1 : 1), p = rng() * TAU;
    for (const b of bells) if (!holes.length && Math.floor((b.y - 30) / 10.5) === band) b.m = [b.x, 4.5, w, p];
  }
  // Besonderheiten der Welt
  for (const b of bells) {
    if (b.kind === 's' || b.giant) continue;
    const x = wr(), pink = b.kind === 'p';
    if (world === 'markt' && x < (pink ? 0.3 : 0.4)) { b.ice = true; b.hp = (b.hp || 1) + 1; }
    if (world === 'candy' && x < 0.5) b.z = x < 0.26 ? 'sirup' : 'pudding';
    if (world === 'geist' && x < (pink ? 0.35 : 0.5)) b.gh = wr();
  }
  return { kind, bells, pinkTotal: pinkN + (boss === 'berg' ? 1 : 0) };
}

// ---------- Ein Lauf ----------
// Das gehört zum gespeicherten Spielstand (alles andere wird daraus neu berechnet)
const KEEP = ['v', 'seed', 'level', 'levels', 'kindName', 'bells', 'pinkTotal', 'pinkHit', 'balls', 'score', 'phase', 'aim', 't', 'bph', 'bx', 'fever', 'mercy', 'second',
  'shots', 'lvShots', 'backs', 'gifts', 'hits', 'bestShot', 'bestN', 'wheelDone', 'wheelAt', 'have', 'got', 'temp', 'bar', 'barN', 'chest', 'chests', 'queue', 'golds', 'noGold', 'bone', 'blues', 'pinks', 'letter',
  'use', 'fass', 'streak', 'good', 'nine', 'glass', 'boden', 'boost', 'soul', 'over10', 'pending',
  'world', 'boss', 'fish', 'shop', 'clock', 'held', 'stolen', 'dot', 'beaten'];

// Halsband: so viele verschiedene Fähigkeiten kann Oscar tragen
export const SLOTS = 12;
const NOSLOT = new Set(['Extra-Wolle']);

export function makeRun(seed = 'x', o = {}) {
  if (o.from) seed = o.from.seed; // geladener Lauf: mit seinem eigenen Startwert weiter
  const S = {
    v: 2, seed, level: 0, levels: 0, kindName: '', bells: [], pinkTotal: 0, pinkHit: 0, balls: o.balls ?? START_BALLS, score: 0,
    phase: 'aim', aim: Math.PI / 2, t: 0, bph: 0, bx: 50, flying: [], shot: null, fever: false, mercy: false, second: false,
    shots: 0, lvShots: 0, backs: 0, gifts: 0, hits: 0, bestShot: 0, bestN: 0, wheelDone: false, wheelAt: o.wheelAt ?? WHEEL_AT,
    have: {}, got: [], use: {}, temp: null, bar: 0, barN: 0, chest: null, chests: 0, queue: [],
    golds: 0, noGold: 0, bone: false, blues: 0, pinks: 0, letter: true, fass: 0, streak: 0, good: 0, nine: false, glass: false, boden: 0, boost: false,
    soul: null, over10: 0, pending: null, aimT: 0,
    // Welt und Boss (alte Spielstände kennen sie noch nicht: Dort geht es damit ab dem nächsten Level los)
    world: 'wohn', boss: null, fish: 0, shop: null, clock: 0, held: 0, stolen: false, dot: -1, beaten: [],
  };
  let rng = makeRng(`${seed}:start`);
  const born = []; // im laufenden Schritt entstandene Knäuel
  const ev = [];
  const emit = (k, d = {}) => ev.push({ k, ...d });
  const n = (name) => (S.have[name] || 0) + (S.temp === name ? 1 : 0);
  S.n = n;

  // Werte, die von Level und Fähigkeiten abhängen (nur neu gerechnet, wenn sich etwas ändert)
  let C = {};
  function recalc() {
    const s = levelSpec(Math.max(1, S.level)), blind = n('Blindflug'), w = S.world, boss = S.boss;
    const wg = w === 'mond' ? 0.5 : w === 'meer' ? 0.55 : 1; // Schwerkraft der Welt
    C = {
      v0: V0 * (w === 'mond' ? 0.8 : w === 'meer' ? 0.74 : 1), jump: Math.sqrt(wg),
      breeze: w === 'dach', bubbles: w === 'meer', suck: boss === 'sauger', scare: boss === 'gurke', clock: boss === 'wecker', dot: boss === 'punkt',
      g: G * wg * 0.9 ** n('Federleicht') * (n('Schwere Wolle') ? 1.35 : 1),
      rest: Math.min(0.94, REST * (1 + 0.1 * n('Flummi'))),
      r: R * (1 + 0.15 * n('Dicke Wolle')), giant: 1.9, half: HALF_R * (1 + 0.2 * n('Große Hälften')),
      bw: n('Kein Körbchen') || boss === 'wasser' ? 0 : s.bw * (1 + 0.15 * n('Breites Körbchen')) * (n('Gierige Pfoten') ? 0.5 : 1),
      bv: s.bv * 0.85 ** n('Gemütliches Körbchen'), two: n('Zwei Körbchen'), smart: n('Mitdenkendes Körbchen'), magnet: n('Magnetkorb'),
      line: blind ? 0 : s.line, bounces: n('Langer Faden'), blind,
      wrap: n('Durch die Wand'), wind: n('Sturmwarnung'), up: n('Windkanal'), free: n('Schwerelos'), flip: n('Kopfüber'),
      area: n('Schwere Wolle') ? 8 : 0, boom: 12 * (1 + 0.2 * n('Mehr Wumms')), chain: n('Kettenreaktion'),
      goldPull: n('Angelschnur'), halfPull: n('Magnet-Hälften'), join: n('Wieder vereint'), hurry: n('Eiliger Kater'), mirror: n('Spiegelwelt') || boss === 'spiegel',
      // Punkte-Faktoren, die immer gelten
      fs: [['Gierige Pfoten', 2], ['Alles oder nichts', 4], ['Letzter Faden', 3]].filter(([x]) => n(x)),
    };
    S.C = C;
  }
  S.windAt = (t = S.t) => (C.wind ? Math.sin(t * 0.55) * 26 : 0) + (C.breeze ? Math.sin(t * 0.42 + S.level) * 17 : 0);
  // Staubsauger: −1 links, 1 rechts, nach jedem Wurf auf der anderen Seite
  S.suckSide = () => ((S.lvShots - (S.phase === 'fly' ? 1 : 0)) % 2 ? 1 : -1);
  // Unterwasser: zwei Blasen-Säulen, die an- und ausgehen; lift = 0 (aus) bis 1
  S.bubbles = () => (C.bubbles ? [0, 1].map((i) => ({ x: (i ? 72 : 28) + Math.sin(S.level * 2.4 + i * 1.9) * 14, w: 6, lift: Math.max(0, Math.min(1, 0.6 + Math.sin(S.t * 0.8 + i * 2.6) * 1.6)) })) : []);
  // Geisterschloss: 1 = da, 0 = weg; dazwischen blendet es (treffen kann man es nur, wenn es da ist)
  S.seen = (b) => { if (b.gh == null || b.lit) return 1; const k = (S.t / BLINK + b.gh) % 1; return k < GONE ? Math.max(0, 1 - k * 16) : Math.min(1, (k - GONE) * 12 + 0.3); };
  const gone = (b) => b.gh != null && !b.lit && (S.t / BLINK + b.gh) % 1 < GONE;

  // ---------- Punkte, Knäuel, Multiplikator ----------
  function give(k, why = '', at = null) {
    if (S.phase === 'fly' && !['basket', 'level', 'mercy', 'Neun Leben'].includes(why)) { // pro Level nur begrenzt viele Geschenke
      const room = Math.max(0, levelSpec(S.level).gifts - S.gifts);
      if (k > room) { k = room; if (why !== 'bar') credit(why, { p: add(300) }); } // Rest wird zu Punkten
      S.gifts += k;
    }
    k = Math.min(k, (n('Letzter Faden') ? 5 : STASH) - S.balls);
    if (k <= 0) return 0;
    S.balls += k;
    credit(why, { b: k });
    emit('ball', { n: k, why, x: at?.x, y: at?.y });
    return k;
  }
  // Fische für Oscars Laden („Fischvorrat“: 20 % mehr)
  function earn(k, at = null) {
    const more = k * 0.2 * n('Fischvorrat'), before = Math.floor(S.fish);
    S.fish = Math.round((S.fish + k + more) * 10) / 10;
    if (more) credit('Fischvorrat', { f: Math.round(more * 10) / 10 });
    emit('fish', { n: Math.floor(S.fish) - before, x: at?.x, y: at?.y });
  }
  function add(v) {
    v = Math.round(v);
    S.score += v; S.bar += v;
    if (S.shot) S.shot.pts += v;
    while (S.bar >= barNeed(S.barN)) { S.bar -= barNeed(S.barN); S.barN++; give(1, 'bar'); emit('bar', { n: S.barN }); }
    return v;
  }
  S.barFrac = () => S.bar / barNeed(S.barN);
  S.backsLeft = () => Math.max(0, levelSpec(S.level).back - S.backs); // so oft gibt das Körbchen noch ein Knäuel zurück
  S.pinkLeft = () => S.pinkTotal - S.pinkHit;
  S.mult = () => {
    let m = multFor(S.pinkHit, S.pinkTotal);
    if (m < 2 && n('Schnelles Herz')) m = 2;
    if (m === 10 && n('Volle Punktzahl')) m = Math.min(15, 10 + S.over10);
    if (S.shot && S.shot.n > 10 && n('Unendliche Melodie')) m += S.shot.n - 10;
    return m;
  };
  // Punkte-Faktoren der Fähigkeiten: [Name, Faktor]
  function parts(ball) {
    const sh = S.shot, l = C.fs.slice();
    if (S.fass && n('Fass ohne Boden')) l.push(['Fass ohne Boden', 1 + S.fass]);
    if (n('Wollvorrat')) l.push(['Wollvorrat', 1 + 0.1 * n('Wollvorrat') * Math.floor(S.balls / 5)]);
    if (n('Glasknäuel')) l.push(['Glasknäuel', S.glass ? 0.5 : 5]);
    if (sh?.last) l.push(['Alles auf eins', 3]);
    if (sh?.boost > 1) l.push(['Fanglaune', sh.boost]);
    if (sh?.n >= 15 && n('Kombo-Fieber')) l.push(['Kombo-Fieber', 2]);
    if (ball?.half && n('Halbe Sachen')) l.push(['Halbe Sachen', 1 + 0.25 * n('Halbe Sachen')]);
    if (ball?.dbl) l.push(['Wieder vereint', 2]);
    return l;
  }
  const product = (l) => l.reduce((v, [, f]) => v * f, 1);
  const factor = (ball) => product(parts(ball));

  // ---------- Rückblick ----------
  // Mitschreiben, was jede Fähigkeit gebracht hat: p Punkte, b Knäuel, g Glöckchen, s Würfe, in denen sie dabei war.
  // Gezählt wird, was es ohne sie nicht gegeben hätte. Was nur die Flugbahn ändert (z. B. Flummi), lässt sich nicht zählen.
  function credit(name, d) {
    if (!BY.has(name)) return;
    if (!S.have[name] && S.temp === name) name = 'Kater-Chaos'; // geliehen: das Verdienst des Katers
    const u = (S.use[name] ||= { p: 0, b: 0, g: 0, s: 0 });
    for (const k of Object.keys(d)) u[k] = Math.round(((u[k] || 0) + d[k]) * 10) / 10;
  }
  const share = (pts, l) => { for (const [name, f] of l) if (f !== 1) credit(name, { p: Math.round(pts * (1 - 1 / f)) }); };

  // ---------- Level ----------
  const live = (b) => b.alive && !b.lit && b.kind !== 's';
  function nextLevel() { // gibt zurück, was „Vergesslich“ vergessen und neu gelernt hat
    S.level++;
    rng = makeRng(`${seed}:l${S.level}`);
    const lost = [], learnt = [];
    if (n('Vergesslich') && S.level > 1 && S.level % 10 === 1) {
      const list = Object.keys(S.have).filter((x) => x !== 'Vergesslich');
      if (list.length) { const x = rng.pick(list); if (--S.have[x] <= 0) lose(x); lost.push(x); }
      for (let i = 0; i < 2; i++) { const a = pickAbility(rng, (q) => q.r < 3 && S.fits(q.n)); if (a) { learn(a.n); learnt.push(a.n); } }
    }
    S.world = worldOf(seed, S.level); S.boss = bossOf(seed, S.level);
    const L = makeLevel(seed, S.level, { world: S.world, boss: S.boss, blue: 4 * n('Dichter Wald'), bombs: n('Knallerbse'), pink: n('Pakt mit dem Mond') ? 2 : 0 });
    S.bells = L.bells; S.pinkTotal = L.pinkTotal; S.pinkHit = 0; S.kindName = L.kind;
    Object.assign(S, { fever: false, mercy: false, second: false, lvShots: 0, backs: 0, gifts: 0, letter: true, glass: false, boden: 0, over10: 0, temp: null, soul: null, clock: CLOCK, held: 0, stolen: false, dot: -1 });
    if (S.boss === 'arzt') { S.held = Math.max(0, S.balls - VET); S.balls = VET; }
    if (n('Kater-Chaos')) S.temp = pickAbility(rng, (q) => q.r < 3 && !['oscar'].includes(q.k) && !NOW[q.n])?.n || null;
    recalc();
    const pinks = rng.shuffle(S.bells.filter((b) => b.kind === 'p'));
    for (const b of pinks.splice(0, Math.min(n('Kleiner Vorsprung'), pinks.length - 1))) { b.alive = false; S.pinkHit++; credit('Kleiner Vorsprung', { g: 1 }); }
    if (n('Seelenverwandt') && pinks.length > 1) S.soul = [pinks[0].id, pinks[1].id];
    nextDot();
    sizes();
    pickGold();
    return { lost, learnt };
  }
  function nextDot() { // Roter Punkt: auf das nächste rosa Glöckchen
    if (!C.dot) return;
    const l = S.bells.filter((b) => b.kind === 'p' && live(b));
    S.dot = l.length ? rng.pick(l).id : -1;
  }
  function sizes() { // Endspurt: die letzten zwei rosa werden doppelt so groß
    if (!n('Endspurt') || S.pinkLeft() > 2) return;
    for (const b of S.bells) if (b.kind === 'p' && live(b)) b.r = Math.max(b.r, BR * 2);
  }
  function pickGold() {
    for (const b of S.bells) if (b.kind === 'g' || b.kind === 'c') { b.kind = 'n'; delete b.by; } // c = nur für einen Wurf golden
    if (S.boss === 'katze' && S.stolen) return; // die Nachbarskatze hat es mitgenommen
    const by = ['']; // by = welche Fähigkeit es vergoldet hat
    if (n('Zwei Fische')) by.push('Zwei Fische');
    if (rng() < 0.25 * n('Glänzendes Fell')) by.push('Glänzendes Fell');
    const c = rng.shuffle(S.bells.filter((b) => b.alive && b.kind === 'n'));
    for (const x of by) if (c.length) { const b = c.pop(); b.kind = 'g'; if (x) b.by = x; }
  }

  // ---------- Werfen ----------
  S.setAim = (a, raw = false) => { S.aim = clampAim(C.mirror && !raw ? Math.PI - a : a); };
  const ball0 = (x, y, vx, vy, r) => ({ x, y, vx, vy, r, half: 0, age: 0, life: 0, slow: 0 });
  S.shoot = () => {
    if (S.phase !== 'aim' || S.balls <= 0) return false;
    S.pending = { aim: S.aim };
    S.snap = S.save(); // Spielstand vor dem Wurf: beim Laden wird der Wurf genau so wiederholt
    rng = makeRng(`${seed}:s${S.shots}`);
    S.balls--; S.shots++; S.lvShots++;
    for (const x of Object.keys(S.have)) credit(x, { s: 1 });
    S.shot = {
      n: 0, pts: 0, pink: 0, caught: 0, halves: 0, booms: 0, rains: 0, blueT: [], goldHit: false,
      last: S.balls === 0 && n('Alles auf eins') > 0, boost: S.boost ? 1 + 0.3 * n('Fanglaune') : 1,
      rain: n('Goldener Regen') > 0 && S.shots % 8 === 0, ghost: n('Geisterwolle') ? 5 : 0,
    };
    if (S.shot.rain) for (const b of S.bells) if (b.kind === 'n' && b.alive) { b.kind = 'c'; b.by = 'Goldener Regen'; }
    const big = C.blind || (n('Jeder Dritte ein Riese') && S.shots % 3 === 0);
    const wobble = n('Wackelpfote'), count = 1 + (n('Zwillingswolle') ? 1 : 0) + (wobble ? 1 : 0);
    const scare = C.scare ? (rng() - 0.5) * 0.36 : 0;
    if (scare) emit('scare');
    S.flying = [];
    for (let i = 0; i < count; i++) {
      const v = aimVec(S.aim + scare + (i - (count - 1) / 2) * 0.16 + (wobble ? (rng() - 0.5) * 0.2 : 0));
      // by = welcher Fähigkeit dieses Knäuel zu verdanken ist (für den Rückblick)
      const by = i === 0 ? '' : i === 1 && n('Zwillingswolle') ? 'Zwillingswolle' : 'Wackelpfote';
      S.flying.push({ ...ball0(LAUNCH.x + v.x * 4, LAUNCH.y + v.y * 4, v.x * C.v0, v.y * C.v0, C.r * (big ? C.giant : 1)), by });
    }
    if (n('Kiki hilft mit') && S.shots % 5 === 0) {
      const s = rng() < 0.5 ? 1 : -1;
      S.flying.push({ ...ball0(50 - s * 44, 14, s * (30 + rng() * 40), 10, C.r), kiki: true, by: 'Kiki hilft mit' });
      emit('kiki');
    }
    S.phase = 'fly'; S.aimT = 0;
    emit('shoot');
    return true;
  };

  // Teilen: das Knäuel wird zur linken Hälfte, die rechte (und die dritte) kommt dazu
  function split(ball, by = '') {
    if (!ball || S.flying.length + born.length >= MAX_BALLS || ball.mini) return;
    const { x, y, vx, vy } = ball, again = ball.half ? 0 : 1;
    const part = (s) => ({ ...ball0(x, y, vx * 0.6 + s * 26, -Math.abs(vy) * 0.4 - (s ? 10 : 34), C.half), half: s || 1, again, life: ball.life, dbl: ball.dbl, flip: ball.flip });
    Object.assign(ball, part(-1));
    born.push({ ...part(1), by: by || ball.by });
    if (n('Drei statt zwei')) born.push({ ...part(0), by: 'Drei statt zwei' });
    emit('split', { x, y });
    if (n('Ausgefranst')) for (const b of S.bells) if (live(b) && Math.hypot(b.x - x, b.y - y) < 11) ring(b, ball, 'area', 'Ausgefranst');
    if (n('Wollregen') && S.shot.rains < 2) {
      S.shot.rains++;
      for (let i = 0; i < 5; i++) born.push({ ...ball0(10 + rng() * 80, 4 - i, (rng() - 0.5) * 24, 12, 1.15), mini: true, by: 'Wollregen' });
      emit('rain');
    }
  }
  function explode(x, y, ball, size = 1, by = '') {
    const sh = S.shot;
    if (!sh || sh.booms >= 30) return;
    sh.booms++;
    const r = C.boom * size;
    emit('boom', { x, y, r });
    for (const b of S.bells) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (!live(b) || d >= r + b.r) continue;
      ring(b, ball, 'boom', by);
      if (b.lit && d >= 12 * size + b.r) credit('Mehr Wumms', { g: 1 });
    }
    if (n('Druckwelle')) for (const f of S.flying) if (Math.hypot(f.x - x, f.y - y) < r * 1.5) { f.vy = -Math.abs(f.vy) * 0.5 - 48; f.by ||= 'Druckwelle'; }
    if (n('Funkenflug')) for (const b of rng.shuffle(S.bells.filter(live)).slice(0, 4)) { emit('spark', { x, y, tx: b.x, ty: b.y }); ring(b, ball, 'spark', 'Funkenflug'); }
    if (sh.booms === 5 && n('Feuerwerk')) bonus('Feuerwerk', 3000);
  }
  function bonus(why, v) { const pts = add(v); credit(why, { p: pts }); emit('bonus', { why, pts }); }
  function pinkUp() {
    if (S.pinkHit < S.pinkTotal) S.pinkHit++;
    S.pinks++; S.shot.pink++;
    sizes();
    nextDot();
  }

  // Ein Glöckchen läuten. how: hit = vom Knäuel, sonst von einer Fähigkeit (löst dann weniger Folgen aus, sonst gäbe es kein Halten).
  // by: welche Fähigkeit es war (für den Rückblick)
  function ring(b, ball, how = 'hit', by = '') {
    if (!b.alive || b.kind === 's') return;
    if (C.dot && b.kind === 'p' && !b.lit && b.id !== S.dot) { if (how === 'hit') emit('dull', { x: b.x, y: b.y, id: b.id }); return; } // ohne roten Punkt zählt es nicht
    const sh = S.shot, direct = how === 'hit';
    by ||= ball?.by || (b.kind === 'b' ? 'Knallerbse' : '');
    if (b.lit) {
      if (!direct || !n('Nachhall') || b.kind !== 'n' || b.again || S.t - b.at < 0.25) return; // einmal nachläuten
      b.again = true;
    } else if (b.hp > 1) {
      if (S.t - (b.at ?? -9) < 0.12) return;
      b.hp--; b.at = S.t;
      const ice = !!b.ice;
      delete b.ice;
      const fs = parts(ball), pts = add(20 * product(fs));
      share(pts, fs); credit(by, { p: pts });
      emit('crack', { x: b.x, y: b.y, id: b.id, pts, ice });
      return;
    }
    b.lit = true; b.at = S.t;
    sh.n++; S.hits++;
    const pink = b.kind === 'p', blue = b.kind === 'n', midas = sh.n % 10 === 0 && n('König Midas');
    const gold = b.kind === 'g' || midas;
    if (multFor(S.pinkHit, S.pinkTotal) === 10) S.over10++;
    if (pink) pinkUp();
    else if (blue && sh.n >= 12 && n('Blau wird Rosa')) { pinkUp(); credit('Blau wird Rosa', { g: 1 }); }
    const mult = S.mult(), fs = parts(ball);
    let v;
    const up = (name, f) => { v *= f; fs.push([name, f]); };
    if (pink && !midas) { v = PTS.p; up('Rosarot', 1 + 0.3 * n('Rosarot')); }
    else if (gold || b.kind === 'c') {
      v = PTS.g; up('Fischhunger', 1 + 0.5 * n('Fischhunger'));
      if (n('Geduldiger Angler')) up('Geduldiger Angler', 1 + 0.5 * S.noGold);
    } else if (b.kind === 'b') v = PTS.b;
    else {
      const w = n('Blaues Wunder') ? PTS.p : PTS.n, more = 10 * n('Glockenspiel');
      v = w + more;
      fs.push(['Glockenspiel', v / w], ['Blaues Wunder', v / (PTS.n + more)]);
    }
    if (pink) {
      if (S.bone) { up('Fischgräte', 2); S.bone = false; }
      if (S.letter) { S.letter = false; if (n('Liebesbrief')) up('Liebesbrief', 5); }
      if (n('Spiegelwelt')) up('Spiegelwelt', 2);
    }
    if (blue && S.lvShots === 1 && n('Blauer Montag')) up('Blauer Montag', 3);
    if (how === 'boom') up('Lauter Knall', 1 + 0.3 * n('Lauter Knall'));
    if (n('Goldstaub') && S.bells.some((g) => g !== b && g.kind === 'g' && g.alive && Math.hypot(g.x - b.x, g.y - b.y) < 13)) up('Goldstaub', 2);
    const got = add(v * mult * factor(ball));
    // Rückblick: Multiplikator, Faktoren und wer das Glöckchen geläutet hat
    let m0 = multFor(S.pinkHit, S.pinkTotal);
    if (m0 < 2 && n('Schnelles Herz')) { fs.push(['Schnelles Herz', 2 / m0]); m0 = 2; }
    if (m0 === 10 && n('Volle Punktzahl')) { const m = Math.min(15, 10 + S.over10); fs.push(['Volle Punktzahl', m / m0]); m0 = m; }
    fs.push(['Unendliche Melodie', mult / m0]);
    share(got, fs);
    if (by) credit(by, { g: 1, p: got });
    else if (b.again) credit('Nachhall', { g: 1, p: got });
    else if (b.back) credit('Perpetuum', { g: 1, p: got });
    if (midas) credit('König Midas', { p: got });
    if (b.by) credit(b.by, { p: got });
    emit('hit', { id: b.id, pts: got, mult, n: sh.n, kind: midas ? 'g' : b.kind, how, x: b.x, y: b.y });
    if (pink && rng() < 0.2 * n('Echo')) { const pts = add(got); credit('Echo', { p: pts }); emit('echo', { x: b.x, y: b.y, pts }); }
    if (S.pinkLeft() === 0 && !S.fever) {
      S.fever = true;
      emit('fever', { x: b.x, y: b.y });
      if (n('Großes Finale')) for (const q of S.bells) if (live(q)) ring(q, ball, 'finale', 'Großes Finale');
    }
    if (gold) goldHit(b, ball);
    if (blue) {
      S.blues++;
      if (S.blues % 100 === 0 && n('Glockenturm')) give(1, 'Glockenturm', b);
      if (n('Orchester')) { sh.blueT.push(S.t); if (sh.blueT.length >= 5 && S.t - sh.blueT.at(-5) <= 1) { sh.blueT = []; bonus('Orchester', 500); } }
    }
    if (pink) {
      if (sh.pink === 5 && n('Herzklopfen')) give(1, 'Herzklopfen', b);
      if (S.pinks % 5 === 0 && n('Rosa Welle')) { emit('wave', { y: b.y }); for (const q of S.bells) if (live(q) && Math.abs(q.y - b.y) < 4.5) ring(q, ball, 'wave', 'Rosa Welle'); }
      if (S.soul?.includes(b.id)) { const q = S.bells[S.soul.find((id) => id !== b.id)]; S.soul = null; if (q && live(q)) { emit('spark', { x: b.x, y: b.y, tx: q.x, ty: q.y }); q.hp = 1; delete q.ice; ring(q, ball, 'soul', 'Seelenverwandt'); } }
      if (direct && n('Rosa Lawine')) {
        let best = null;
        for (const q of S.bells) if (live(q)) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (!best || d < best.d) best = { q, d }; }
        if (best) ring(best.q, ball, 'wave', 'Rosa Lawine');
      }
      if ((direct || C.chain) && n('Rosa Knall')) explode(b.x, b.y, ball, 0.8, direct ? 'Rosa Knall' : 'Kettenreaktion');
      if (direct && ball) {
        if (n('Rosa Schnitt') && !sh.cut) { sh.cut = true; split(ball, 'Rosa Schnitt'); }
        else if (ball.half && ball.again && n('Hälften von Hälften')) { ball.again = 0; split(ball, 'Hälften von Hälften'); }
      }
    }
    if (b.kind === 'b' && (direct || how === 'spark' || C.chain)) { explode(b.x, b.y, ball, 1, direct || how === 'spark' ? 'Knallerbse' : 'Kettenreaktion'); if (rng() < 0.25 * (n('Knallbonbon') ? 1 : 0)) give(1, 'Knallbonbon', b); }
    if (sh.n === 3 && n('Knallharter Dritter')) explode(b.x, b.y, ball, 1, 'Knallharter Dritter');
    if (sh.n === 10 && n('Halbzeit')) split(ball || S.flying[0], 'Halbzeit');
    if (direct && C.area) for (const q of S.bells) if (live(q) && Math.hypot(q.x - b.x, q.y - b.y) < C.area + q.r) ring(q, ball, 'area', 'Schwere Wolle');
  }

  // Goldenes Glöckchen: Überraschung (Hälften, Riesen-Knäuel oder ein Knäuel extra)
  function goldHit(b, ball) {
    S.golds++; S.shot.goldHit = true;
    earn(FISH.gold, b);
    const cat = n('Schwarze Katze');
    if (cat && S.golds % 3 === 0) { emit('gold', { power: 'dud', x: b.x, y: b.y }); return; }
    if (n('Fischgräte')) S.bone = true;
    if (rng() < 0.2 * n('Leckerli')) give(1, 'Leckerli', b);
    if (n('Fischschwarm')) S.bells.filter((q) => live(q) && q.kind === 'n').sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 3).forEach((q) => { q.kind = 'c'; q.by = 'Fischschwarm'; });
    const pm = Math.min(0.9, 0.45 + 0.15 * n('Scharfe Kralle'));
    for (let i = 0; i < (cat ? 2 : 1); i++) {
      const x = rng();
      const powers = n('Alles auf einmal') ? ['multi', 'big', 'extra'] : [x < pm ? 'multi' : x < pm + (1 - pm) * 0.51 ? 'big' : 'extra'];
      const plain = x < 0.45 ? 'multi' : x < 0.45 + 0.55 * 0.51 ? 'big' : 'extra'; // das wäre es ohne Fähigkeiten geworden
      for (const power of powers) {
        const by = i ? 'Schwarze Katze' : power === plain ? '' : n('Alles auf einmal') ? 'Alles auf einmal' : 'Scharfe Kralle';
        const f = ball && S.flying.includes(ball) ? ball : S.flying[0];
        if (power === 'multi') { if (n('Kettenschnitt')) for (const q of S.flying.slice()) split(q, q === f ? by : 'Kettenschnitt'); else split(f, by); }
        else if (power === 'big') { if (f) f.r = Math.max(f.r, R * 1.9); }
        else credit(by, { b: give(1, 'gold', b) });
        emit('gold', { power, x: b.x, y: b.y });
      }
    }
  }

  // ---------- Körbchen ----------
  const two = (ph) => 50 + Math.sin(ph + 2.3) * 37;
  S.baskets = () => (!C.bw || S.fever ? [] : C.two ? [{ x: S.bx, w: C.bw }, { x: two(S.bph), w: C.bw * 0.6 }] : [{ x: S.bx, w: C.bw }]);
  function moveBasket() {
    S.bph += DT * C.bv;
    if (C.smart && S.phase === 'fly' && S.flying.length) {
      const low = S.flying.reduce((a, b) => (b.y > a.y ? b : a));
      const d = Math.max(-0.5, Math.min(0.5, (low.x - S.bx) / 6));
      S.bx = Math.max(10, Math.min(90, S.bx + d * 88 * DT));
    } else {
      const goal = 50 + Math.sin(S.bph) * 37, d = goal - S.bx; // nach dem Mitdenken gemütlich zurück auf die Bahn
      S.bx = Math.abs(d) < 60 * DT ? goal : S.bx + Math.sign(d) * 60 * DT;
    }
  }
  // true = Knäuel ist weg, false = es fliegt weiter (Trampolin)
  function caught(ball, by = '') {
    const sh = S.shot, p0 = S.score;
    sh.caught++;
    emit('basket', { x: ball.x, back: sh.caught === 1 && S.backs < levelSpec(S.level).back });
    if (sh.caught === 1) {
      if (S.backs < levelSpec(S.level).back) { S.backs++; credit(by, { b: give(1, 'basket', ball) }); } else add(500 * factor(ball));
      if (n('Doppelter Boden') && S.boden < 3) { S.boden++; give(1, 'Doppelter Boden', ball); }
    } else add(500 * factor(ball));
    if (S.score > p0) credit(by, { p: S.score - p0 });
    if (n('Fass ohne Boden')) S.fass += 0.02;
    if (ball.half && ++sh.halves === 2 && n('Geschwister')) give(1, 'Geschwister', ball);
    if (n('Trampolin') && !sh.tramp) { sh.tramp = true; ball.by ||= 'Trampolin'; ball.vy = -98 * C.jump; ball.y = BASKET.y - 0.5; return false; }
    return true;
  }

  // ---------- Physik ----------
  // Fliegen und Wände – dieselbe Rechnung für Vorschau und echten Wurf. Gibt 1 bei einer Wandberührung zurück.
  function fly(ball, dt) {
    let g = C.g;
    if (C.free && ball.age < 2 && !ball.mini) g = 0;
    else if (C.up && ball.x > 38 && ball.x < 62) g *= 0.45;
    if (C.bubbles && ball.y > 46 && ball.vy > -34) for (const q of S.bubbles()) if (Math.abs(ball.x - q.x) < q.w) g -= C.g * 2.6 * q.lift;
    if (ball.flip === 1) g = -C.g;
    ball.age += dt;
    ball.vy += g * dt;
    if (C.wind || C.breeze) ball.vx += S.windAt() * dt;
    if (C.suck) ball.vx += S.suckSide() * 24 * dt;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    let wall = 0;
    if (C.wrap) { if (ball.x < 0) ball.x += W; else if (ball.x > W) ball.x -= W; }
    else if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx) * WALL; wall = 1; }
    else if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx) * WALL; wall = 1; }
    if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy) * WALL; if (ball.flip === 1) ball.flip = 2; }
    return wall;
  }
  // Abprallen an einem Glöckchen; gibt false zurück, wenn es keins berührt
  function touch(ball, b) {
    if (b.gh != null && gone(b)) return false;
    const dx = ball.x - b.x, dy = ball.y - b.y, rr = ball.r + b.r;
    if (dx > rr || dx < -rr || dy > rr || dy < -rr) return false;
    const d2 = dx * dx + dy * dy;
    return d2 < rr * rr && d2 > 0 ? Math.sqrt(d2) : false;
  }
  function bounce(ball, b, d) {
    const nx = (ball.x - b.x) / d, ny = (ball.y - b.y) / d, rr = ball.r + b.r;
    ball.x = b.x + nx * rr; ball.y = b.y + ny * rr;
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn >= 0) return;
    // Pudding schleudert weg (mindestens mit Schwung 44), Sirup hält fast fest
    const out = b.z === 'pudding' ? Math.min(95, Math.max(44, -vn * 1.12)) : b.z === 'sirup' ? -vn * 0.15 : -vn * C.rest, drag = b.z === 'sirup' ? 0.45 : 0.99;
    ball.vx += (out - vn) * nx; ball.vy += (out - vn) * ny;
    ball.vx *= drag; ball.vy *= drag;
    // ganz sanft liegen bleiben gibt es nicht: ein kleiner Schubs zur Seite
    if (Math.abs(ball.vx) < 4 && Math.abs(nx) < 0.15) ball.vx += (ball.x < b.x ? -1 : 1) * 6;
  }
  function pull(ball, x, y, reach, force) {
    const dx = x - ball.x, dy = y - ball.y, d = Math.hypot(dx, dy);
    if (d < reach && d > 1) { ball.vx += dx / d * force * DT; ball.vy += dy / d * force * DT; }
  }

  // Ein Physik-Schritt für ein Knäuel. true = weg (unten raus oder im Körbchen)
  function stepBall(ball) {
    const sh = S.shot, vx0 = ball.vx;
    ball.life += DT;
    if (fly(ball, DT)) {
      emit('wall');
      if (C.wind) { const pts = add(200 * factor(ball)); credit('Sturmwarnung', { p: pts }); emit('bonus', { small: true, x: ball.x, y: ball.y, pts }); }
      if (n('Wandschnitt') && !sh.wallCut) { sh.wallCut = true; split(ball, 'Wandschnitt'); }
      if (n('Wandknaller') && Math.abs(vx0) > 42 && S.t - (ball.wt ?? -9) > 0.5) { ball.wt = S.t; explode(ball.x, ball.y, ball, 0.75, 'Wandknaller'); }
    }
    if (C.goldPull) for (const b of S.bells) if (b.kind === 'g' && live(b)) pull(ball, b.x, b.y, 20, 210);
    if (C.halfPull && ball.half) {
      let best = null, bd = 24;
      for (const b of S.bells) if (b.kind === 'p' && live(b)) { const d = Math.hypot(b.x - ball.x, b.y - ball.y); if (d < bd) { bd = d; best = b; } }
      if (best) pull(ball, best.x, best.y, 24, 170);
    }
    if (C.magnet && ball.y > 105 && !S.fever) ball.vx += Math.sign(S.bx - ball.x) * 150 * DT;
    for (const b of S.bells) {
      if (!b.alive) continue;
      const d = touch(ball, b);
      if (!d) { if (ball.thru === b.id) ball.thru = -1; continue; }
      if (ball.thru === b.id) continue;
      if (sh.ghost > 0 && live(b)) { sh.ghost--; ball.thru = b.id; ring(b, ball); continue; } // Geisterwolle: geht hindurch
      bounce(ball, b, d);
      if (!sh.first && n('Hoch hinaus')) { sh.first = true; ball.vy = -Math.max(38, Math.abs(ball.vy)); }
      sh.first = true;
      ring(b, ball);
    }
    if (!S.fever && ball.vy > 0 && ball.y >= BASKET.y && ball.y - ball.vy * DT < BASKET.y) {
      const list = S.baskets(), plain = C.bw / (1 + 0.15 * n('Breites Körbchen'));
      for (let i = 0; i < list.length; i++) {
        const d = Math.abs(ball.x - list[i].x);
        if (d < list[i].w / 2 + 0.4) return caught(ball, i ? 'Zwei Körbchen' : d >= plain / 2 + 0.4 ? 'Breites Körbchen' : '');
      }
    }
    if (S.fever && ball.y >= H - 6) {
      const i = Math.max(0, Math.min(BUCKETS.length - 1, Math.floor(ball.x / (W / BUCKETS.length))));
      emit('bucket', { i, pts: add(bucketPts(i, S.level) * (ball.half || ball.mini ? 0.5 : 1)), x: ball.x });
      return true;
    }
    if (ball.y > H + ball.r) {
      if (n('Bodenhüpfer') && !sh.floor) { sh.floor = true; ball.by ||= 'Bodenhüpfer'; ball.y = H; ball.vy = -92 * C.jump; emit('floor', { x: ball.x }); return false; }
      if (C.flip && !ball.flip && !ball.mini) { ball.flip = 1; ball.by ||= 'Kopfüber'; ball.y = H; ball.vy = -30; emit('floor', { x: ball.x }); return false; }
      if (!sh.caught && !ball.mini && rng() < 0.15 * n('Rettungspfote')) { sh.saved = true; emit('paw', { x: ball.x }); give(1, 'Rettungspfote', { x: ball.x, y: H - 10 }); return true; }
      emit('lost', { x: ball.x });
      return true;
    }
    if (ball.flip === 1 && ball.age > 5) ball.flip = 2;
    // Stecken geblieben? Langsam und lange unterwegs → die geläuteten Glöckchen in der Nähe verschwinden
    const sp = Math.hypot(ball.vx, ball.vy);
    ball.slow = sp < 9 && !(C.free && ball.age < 2) ? ball.slow + DT : 0;
    if (ball.slow > 1.1 || ball.life > 16) {
      let freed = 0;
      for (const b of S.bells) if (b.alive && b.lit && Math.hypot(b.x - ball.x, b.y - ball.y) < 14) { b.alive = false; freed++; }
      if (!freed) for (const b of S.bells) if (b.alive && Math.hypot(b.x - ball.x, b.y - ball.y) < 8) { if (b.giant || (C.dot && b.kind === 'p' && b.id !== S.dot)) continue; if (b.kind !== 's') { b.hp = 1; ring(b, ball, 'stuck'); } b.alive = false; freed++; }
      ball.slow = 0; ball.life = Math.min(ball.life, 10); ball.stuck = (ball.stuck || 0) + 1;
      if (!freed) { ball.vy += 30; ball.vx += 20 * (rng() - 0.5); }
      emit('stuck', { x: ball.x, y: ball.y });
      if (ball.stuck > 5) { emit('lost', { x: ball.x }); return true; }
    }
    return false;
  }
  // Wieder vereint: zwei Hälften, die sich berühren, werden zum Riesen-Knäuel, das doppelt zählt
  function join() {
    for (let i = 0; i < S.flying.length; i++) for (let j = i + 1; j < S.flying.length; j++) {
      const a = S.flying[i], b = S.flying[j];
      if (!a.half || !b.half || a.age < 0.4 || b.age < 0.4 || Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 0.6) continue;
      Object.assign(a, { half: 0, r: R * 1.9, dbl: true, vx: (a.vx + b.vx) / 2, vy: Math.min(a.vy, b.vy) });
      S.flying.splice(j--, 1);
      emit('join', { x: a.x, y: a.y });
    }
  }

  // ---------- Wurf zu Ende ----------
  function endShot() {
    const sh = S.shot, some = () => rng.shuffle(S.bells.filter(live));
    if (sh.n && n('Silvester')) for (const b of some().slice(0, 3)) explode(b.x, b.y, null, 1, 'Silvester');
    if (n('Zoomies') && S.shots % 7 === 0) {
      const rows = {};
      for (const b of S.bells) if (live(b)) { const y = Math.round(b.y / 9); (rows[y] ||= []).push(b); }
      const row = Object.values(rows).sort((a, b) => b.length - a.length)[0];
      if (row) { emit('zoomies', { y: row[0].y }); row.forEach((b) => ring(b, null, 'oscar', 'Zoomies')); }
    }
    S.good = sh.n >= 5 ? S.good + 1 : 0;
    if (S.good >= 3 && n('Gute Laune')) { S.good = 0; const b = some().find((q) => q.kind === 'p'); if (b) { b.hp = b.giant ? Math.max(1, b.hp - 3) : 1; delete b.ice; if (C.dot) S.dot = b.id; emit('paw', { x: b.x, y: b.y }); ring(b, null, 'oscar', 'Gute Laune'); } }
    // Kaskade
    const less = 2 * n('Klangteppich');
    const cascade = (less) => (sh.n >= Math.max(8, 20 - less) ? 2500 : sh.n >= Math.max(5, 12 - less) ? 800 : 0);
    let extra = cascade(less);
    if (extra) {
      const f = 1 - cascade(0) / extra;
      extra = add(extra * (n('Eiliger Kater') ? 3 : 1));
      if (f) credit('Klangteppich', { p: Math.round(extra * f) });
      if (n('Eiliger Kater')) share(extra, [['Eiliger Kater', 3]]);
    }
    if (sh.n >= 12) earn(FISH.combo);
    if (sh.caught) { S.streak++; if (n('Fangserie')) bonus('Fangserie', 500 * S.streak); } else S.streak = 0;
    S.boost = sh.caught > 0;
    if (!sh.caught && !sh.saved && !S.fever) S.glass = true;
    S.noGold = sh.goldHit ? 0 : S.noGold + 1;
    // geläutete Glöckchen verschwinden (blaue kommen mit „Perpetuum“ einmal wieder)
    const lit = [];
    for (const b of S.bells) {
      if (!b.alive || !b.lit) continue;
      lit.push({ x: b.x, y: b.y, kind: b.kind, r: b.r, id: b.id });
      if (n('Perpetuum') && (b.kind === 'n' || b.kind === 'c') && !b.back) { b.back = true; b.lit = false; b.again = false; } else b.alive = false;
    }
    let mercy = false;
    if (!S.fever) {
      if (sh.n === 0 && !S.mercy) { S.mercy = true; mercy = true; give(1, 'mercy'); }
      else if (sh.n <= 2 && !sh.caught && !S.second && n('Zweiter Versuch')) { S.second = true; give(1, 'Zweiter Versuch'); }
    }
    if (sh.n >= 20 && n('Goldener Faden')) give(1, 'Goldener Faden');
    S.bestShot = Math.max(S.bestShot, sh.pts); S.bestN = Math.max(S.bestN, sh.n);
    emit('shotEnd', { lit, pts: sh.pts, n: sh.n, bonus: extra, caught: sh.caught, mercy });
    S.flying = []; S.pending = null;
    if (S.fever) {
      S.levels++;
      if (S.boss) { S.beaten.push(S.boss); emit('beaten', { boss: S.boss }); }
      if (S.held) { S.balls = Math.min(STASH, S.balls + S.held); S.held = 0; }
      earn(S.boss ? FISH.boss : FISH.level);
      if (n('Hausputz') && S.bells.filter(live).length <= 5) { bonus('Hausputz', 5000); give(1, 'Hausputz'); }
      if (n('Sparfuchs') && S.lvShots === 1) give(2, 'Sparfuchs');
      const base = levelSpec(S.level).balls, k = base + n('Reservewolle') + (n('Kein Körbchen') ? 3 : 0);
      const more = Math.max(0, give(k, 'level') - base), own = Math.min(more, n('Reservewolle')); // (der Vorrat kann voll sein)
      if (own) credit('Reservewolle', { b: own });
      if (more > own) credit('Kein Körbchen', { b: more - own });
      emit('level', { level: S.level, balls: k });
      S.queue = [];
      if (!S.wheelDone && S.levels >= S.wheelAt) S.queue.push('wheel');
      if (S.level % CHEST_EVERY === 0) S.queue.push('chest');
      S.shot = null;
      advance();
      return;
    }
    S.shot = null;
    if (S.balls <= 0 && n('Neun Leben') && !S.nine) { S.nine = true; give(5, 'Neun Leben'); }
    if (C.clock && S.clock <= 0) { S.phase = 'over'; emit('over', { why: 'time' }); return; }
    if (S.balls <= 0 || (n('Alles oder nichts') && S.lvShots >= 5)) { S.phase = 'over'; emit('over', { why: S.balls > 0 ? 'throws' : 'empty' }); return; }
    if (S.boss === 'katze' && !S.stolen && !sh.goldHit) {
      const b = S.bells.find((q) => q.kind === 'g' && live(q));
      S.stolen = true;
      if (b) emit('steal', { x: b.x, y: b.y });
    }
    if (S.boss === 'motten') {
      const l = rng.shuffle(S.bells.filter((b) => live(b) && b.kind === 'n')), eat = l.slice(0, Math.max(0, Math.min(4, l.length - 8)));
      for (const b of eat) b.alive = false;
      if (eat.length) emit('moth', { list: eat.map((b) => ({ x: b.x, y: b.y })) });
    }
    pickGold();
    S.phase = 'aim'; S.aimT = 0;
  }
  // Nach dem Level: erst Glücksrad, dann Truhe oder Laden (nach einem Boss immer die große Truhe), dann das nächste Level
  function advance() {
    const q = S.queue.shift();
    if (q === 'wheel') { S.phase = 'wheel'; emit('wheel'); return; }
    if (q === 'chest') { if (S.level % BIG_EVERY === 0) openChest(); else { S.phase = 'way'; emit('way'); } return; }
    const { lost, learnt } = nextLevel();
    S.phase = 'aim'; S.aimT = 0;
    emit('next', { level: S.level, lost, learnt, temp: S.temp, world: S.level > 1 && S.level % 10 === 1 ? S.world : null, boss: S.boss });
  }

  // Glücksrad drehen: 1 bis 6 Knäuel, einmal pro Lauf. Gibt das Feld zurück.
  S.spin = () => {
    if (S.phase !== 'wheel' || S.wheelDone) return null;
    const i = Math.floor(makeRng(`bellwheel:${seed}`)() * WHEEL.length);
    S.wheelDone = true;
    give(WHEEL[i], 'wheel');
    return { i, n: WHEEL[i] };
  };
  S.wheelOk = () => { if (S.phase === 'wheel' && S.wheelDone) advance(); };

  // ---------- Halsband: höchstens 12 verschiedene Fähigkeiten ----------
  // Mehrfach genommene hängen am selben Platz. „Extra-Wolle“ wirkt sofort und braucht keinen. Flüche kleben fest.
  S.worn = () => S.owned().filter((o) => !NOSLOT.has(o.a.n));
  S.loose = () => S.worn().filter((o) => o.a.r !== 3);
  S.fits = (name) => !!S.have[name] || NOSLOT.has(name) || S.worn().length < SLOTS;
  function lose(name) { delete S.have[name]; S.got = S.got.filter((x) => x !== name); }

  // ---------- Truhe ----------
  function can(a) {
    const c = S.have[a.n] || 0;
    if (LATER.has(a.n) || (a.st ? c >= (MAX_STACK[a.n] || 5) : c > 0)) return false;
    if (NEEDS[a.n] && !NEEDS[a.n].some((x) => S.have[x])) return false;
    if (CLASH[a.n]?.some((x) => S.have[x])) return false;
    if (a.n === 'Neun Leben' && S.nine) return false;                                  // schon verbraucht
    if (a.n === 'Pakt mit dem Mond' && S.worn().length > SLOTS - 2) return false;      // braucht zwei Plätze
    return !(a.n === 'Zwei auf einmal' && S.level > 60);
  }
  // Eine zufällige Fähigkeit; Familien, die schon da sind, kommen etwas öfter (so entstehen Kombinationen)
  function pickAbility(r, ok = () => true, not = []) {
    const fam = {};
    for (const x of Object.keys(S.have)) { const k = BY.get(x)?.k; if (k) fam[k] = (fam[k] || 0) + 1; }
    const pool = ALL.filter((a) => can(a) && ok(a) && !not.includes(a.n));
    const w = pool.map((a) => 1 + Math.min(1.2, 0.3 * (fam[a.k] || 0)));
    let x = r() * w.reduce((s, v) => s + v, 0);
    for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i]; }
    return pool.at(-1) || null;
  }
  function deal() {
    const c = S.chest, r = makeRng(`chest:${seed}:${c.n}:${c.roll}`), luck = 1 + 0.35 * n('Gute Nase');
    const k = 3 + (n('Vier zur Wahl') ? 1 : 0);
    c.offer = [];
    for (let i = 0; i < k; i++) {
      const wt = c.big ? [0, 60, 34, 6] : [62, 28 * luck, (4 + Math.min(8, S.level * 0.15)) * luck, S.level >= 4 ? 7 : 0];
      let x = r() * wt.reduce((s, v) => s + v, 0), rar = 0;
      while (rar < 3 && (x -= wt[rar]) > 0) rar++;
      if (i === 0 && c.big) rar = 2;                                   // große Truhe: immer etwas Legendäres
      if (i === 0 && !c.big && n('Hungrige Truhe') && rar === 0) rar = 1;
      const a = pickAbility(r, (q) => q.r === rar, c.offer) || pickAbility(r, (q) => q.r < 3, c.offer);
      if (a) c.offer.push(a.n);
    }
  }
  function openChest() {
    const big = S.level % BIG_EVERY === 0;
    S.chests++;
    let cost = 0;
    if (n('Hungrige Truhe')) { cost = Math.min(2, Math.max(0, S.balls - 1)); S.balls -= cost; credit('Hungrige Truhe', { b: -cost }); }
    S.chest = { n: S.chests, big, cost, roll: 0, rolls: 1 + n('Neugierig'), picks: big && n('Zwei auf einmal') ? 2 : 1, offer: [] };
    deal();
    S.phase = 'chest';
    emit('chest', { big, cost });
  }
  // Fähigkeiten, die sofort wirken
  const NOW = {
    'Extra-Wolle': () => give(3, 'Extra-Wolle'),
    'Letzter Faden': () => { S.balls = Math.min(5, S.balls); },
    'Pakt mit dem Mond': () => { const a = pickAbility(makeRng(`pakt:${seed}:${S.chests}`), (q) => q.r === 2); if (a) learn(a.n); return a?.n; },
  };
  function learn(name) {
    S.have[name] = (S.have[name] || 0) + 1;
    if (!S.got.includes(name)) S.got.push(name);
    const gift = NOW[name]?.();
    recalc();
    return gift;
  }
  S.learn = (name) => (BY.has(name) ? learn(name) : undefined); // für Tests
  // Eine Fähigkeit nehmen; gibt { name, gift } zurück (gift: geschenkte zweite Fähigkeit).
  // Ist das Halsband voll, muss dafür eine andere weg: drop. Ohne gültiges drop passiert nichts (null).
  S.take = (name, drop = null) => {
    const c = S.chest;
    if (S.phase !== 'chest' || !c?.offer.includes(name)) return null;
    if (!S.fits(name)) {
      if (!S.loose().some((o) => o.a.n === drop)) return null;
      lose(drop);
    }
    const gift = learn(name);
    c.offer = c.offer.filter((x) => x !== name && can(BY.get(x)));
    if (--c.picks <= 0 || !c.offer.length) { S.chest = null; advance(); }
    return { name, gift: typeof gift === 'string' ? gift : null };
  };
  S.reroll = () => {
    if (S.phase !== 'chest' || S.chest.rolls <= 0) return false;
    S.chest.rolls--; S.chest.roll++;
    deal();
    return true;
  };
  // ---------- Truhe oder Oscars Laden ----------
  S.go = (where) => {
    if (S.phase !== 'way') return false;
    if (where === 'shop') openShop(); else openChest();
    return true;
  };
  const dearer = () => Math.floor(S.level / 20); // die Preise steigen langsam mit
  function openShop() {
    S.shop = { roll: 0, wool: 0, goods: [], curse: null };
    stock();
    const curses = S.worn().filter((o) => o.a.r === 3);
    if (curses.length) S.shop.curse = makeRng(`fluch:${seed}:${S.level}`).pick(curses).a.n;
    S.phase = 'shop';
    emit('shop');
  }
  function stock() { // drei Fähigkeiten ins Regal, die erste ist nie gewöhnlich, Flüche gibt es hier nicht
    const r = makeRng(`laden:${seed}:${S.level}:${S.shop.roll}`), list = [];
    for (let i = 0; i < 3; i++) {
      const x = r(), rar = i === 0 ? (x < 0.65 ? 1 : 2) : x < 0.45 ? 0 : x < 0.85 ? 1 : 2;
      const a = pickAbility(r, (q) => q.r === rar, list) || pickAbility(r, (q) => q.r < 3, list);
      if (a) list.push(a.n);
    }
    S.shop.goods = list;
  }
  S.price = (what) => (what === 'wool' ? PRICE.wool + 4 * S.shop.wool : what === 'roll' ? PRICE.roll * (S.shop.roll + 1) : what === 'curse' ? PRICE.curse : PRICE.ab[BY.get(what).r] + dearer());
  S.wallet = () => Math.floor(S.fish + 1e-6);
  const pay = (what) => { const c = S.price(what); if (S.wallet() < c) return false; S.fish = Math.round((S.fish - c) * 10) / 10; return true; };
  // Etwas kaufen: Name einer Fähigkeit (bei vollem Halsband mit drop im Tausch), 'wool', 'curse' oder 'roll'. null = geht nicht
  S.buy = (what, drop = null) => {
    const sh = S.shop;
    if (S.phase !== 'shop' || !sh) return null;
    if (what === 'wool') { if (S.balls >= (n('Letzter Faden') ? 5 : STASH) || !pay(what)) return null; sh.wool++; return { balls: give(3, 'shop') }; }
    if (what === 'roll') { if (!pay(what)) return null; sh.roll++; stock(); return {}; }
    if (what === 'curse') { const x = sh.curse; if (!x || !pay(what)) return null; lose(x); sh.curse = null; recalc(); return { lost: x }; }
    if (!sh.goods.includes(what)) return null;
    if (!S.fits(what) && !S.loose().some((o) => o.a.n === drop)) return null;
    if (!pay(what)) return null;
    if (!S.fits(what)) lose(drop);
    const gift = learn(what);
    sh.goods = sh.goods.filter((x) => x !== what && can(BY.get(x)));
    return { name: what, gift: typeof gift === 'string' ? gift : null };
  };
  S.leave = () => { if (S.phase !== 'shop') return false; S.shop = null; advance(); return true; };
  S.skipBalls = () => (n('Mittagsschlaf') ? 4 : 1);
  S.skip = () => {
    if (S.phase !== 'chest') return false;
    const k = give(S.skipBalls(), 'skip');
    if (k > 1) credit('Mittagsschlaf', { b: k - 1 });
    S.chest = null;
    advance();
    return true;
  };
  // Alle Fähigkeiten in der Reihenfolge, in der sie kamen: [{ a, c }]
  S.owned = () => S.got.filter((x) => S.have[x] && BY.has(x)).map((x) => ({ a: BY.get(x), c: S.have[x] }));

  // Rückblick: alle Fähigkeiten des Laufs (auch abgelegte: c = 0) mit dem, was sie gebracht haben, die wertvollsten zuerst.
  // w = Wert: Anteil an den Punkten + geschenkte Knäuel pro Wurf (0: nichts Zählbares)
  S.review = () => [...new Set([...S.owned().map((o) => o.a.n), ...Object.keys(S.use)])].filter((x) => BY.has(x))
    .map((x) => {
      const u = { a: BY.get(x), c: S.have[x] || 0, p: 0, b: 0, g: 0, s: 0, ...S.use[x] }, shots = Math.max(1, S.shots);
      return { ...u, w: u.p / Math.max(1, S.score) + u.b / shots + (u.p ? 0 : u.g / shots / 8) };
    }).sort((x, y) => y.w - x.w);
  // Tipp fürs nächste Mal: Was passt zur stärksten Fähigkeit und fehlte noch?
  S.tip = () => {
    const best = S.review().find((u) => u.w > 0 && u.c)?.a;
    if (!best) return null;
    const pals = PAIR[best.n] || ALL.filter((a) => a.k === best.k).sort((x, y) => y.r - x.r).map((a) => a.n);
    const list = pals.filter((x) => x !== best.n && !S.use[x] && !S.have[x] && !LATER.has(x) && !CLASH[best.n]?.includes(x)
      && (!NEEDS[x] || NEEDS[x].some((y) => y === best.n || S.have[y]))).slice(0, 2);
    return list.length ? { name: best.n, pals: list } : null;
  };

  // ---------- Zeit ----------
  // Die Oberfläche ruft das mit der echten Zeit auf (Zeitlupe: kleineres dt). Feste Schritte: überall gleich.
  let acc = 0;
  S.step = (dt) => {
    acc += Math.min(Math.max(dt, 0), 0.1);
    while (acc >= DT) {
      acc -= DT;
      if (S.phase !== 'fly' && S.phase !== 'aim') continue;
      S.t += DT;
      moveBasket();
      for (const b of S.bells) if (b.alive) {
        if (b.m) b.x = b.m[0] + Math.sin(S.t * b.m[2] + b.m[3]) * b.m[1];
        else if (b.o) { const a = b.o[3] + S.t * b.o[4]; b.x = b.o[0] + Math.cos(a) * b.o[2]; b.y = b.o[1] + Math.sin(a) * b.o[2]; }
      }
      if (C.clock && !S.fever && S.clock > 0 && (S.phase === 'fly' || S.ready)) { // der Wecker läuft (nicht in Pausen und Karten)
        S.clock -= DT;
        if (S.clock <= 0) { S.clock = 0; emit('ring'); if (S.phase === 'aim') { S.phase = 'over'; emit('over', { why: 'time' }); continue; } }
      }
      if (S.phase === 'aim') {
        if (C.hurry && S.ready && (S.aimT += DT) >= 3) S.shoot();
        continue;
      }
      S.flying = S.flying.filter((b) => !stepBall(b));
      if (born.length) S.flying.push(...born.splice(0));
      if (C.join && S.flying.length > 1) join();
      if (!S.flying.length) endShot();
    }
    return ev.splice(0);
  };
  // Nur fürs Simulieren: einen ganzen Wurf auf einmal
  S.fastShot = () => {
    if (!S.shoot()) return [];
    const all = [];
    let guard = 0;
    while (S.phase === 'fly' && guard++ < 240 * 120) all.push(...S.step(DT));
    if (S.phase === 'wheel') { S.spin(); S.wheelOk(); }
    return all;
  };

  // Vorschau beim Zielen: Flugbahn bis zum ersten Glöckchen („Langer Faden“: noch ein paar Abpraller weiter)
  S.preview = (a = S.aim, len = C.line) => {
    const v = aimVec(clampAim(a)), pts = [];
    if (!len) return { pts, hit: null };
    const g = ball0(LAUNCH.x + v.x * 4, LAUNCH.y + v.y * 4, v.x * C.v0, v.y * C.v0, C.r);
    let hit = null, left = C.bounces;
    for (let i = 0; i < len * 6 + left * 60; i++) {
      fly(g, 1 / 120);
      if (i % 6 === 0) pts.push([g.x, g.y]);
      let stop = false;
      for (const b of S.bells) {
        if (!b.alive) continue;
        const d = touch(g, b);
        if (!d) continue;
        if (b !== hit) hit ||= b;
        if (left-- <= 0) { stop = true; break; }
        bounce(g, b, d);
      }
      if (stop || g.y > H) break;
    }
    return { pts, hit };
  };

  // Wo ist gerade ein Knäuel kurz vor dem letzten rosa Glöckchen? (für Zeitlupe und Zoom)
  S.focus = () => {
    if (S.phase !== 'fly' || S.pinkLeft() !== 1) return null;
    const last = S.bells.find((b) => b.kind === 'p' && live(b));
    if (!last || last.hp > 1) return null;
    for (const b of S.flying) {
      const dx = last.x - b.x, dy = last.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 15 && dx * b.vx + dy * b.vy > 0) return { x: (b.x + last.x) / 2, y: (b.y + last.y) / 2, d };
    }
    return null;
  };

  // ---------- Speichern und Laden ----------
  S.save = () => JSON.parse(JSON.stringify(Object.fromEntries(KEEP.map((k) => [k, S[k]]))));
  if (o.from) {
    const d = JSON.parse(JSON.stringify(o.from));
    for (const k of KEEP) if (d[k] !== undefined) S[k] = d[k];
    for (const x of Object.keys(S.have)) if (!BY.has(x)) delete S.have[x]; // Fähigkeit gibt es nicht mehr
    recalc();
    if (S.pending) { // mitten im Wurf zugemacht: der Wurf wird genau so zu Ende gerechnet
      S.aim = S.pending.aim;
      S.replayed = [];
      S.shoot();
      for (let i = 0; i < 240 * 120 && S.phase === 'fly'; i++) S.replayed.push(...S.step(DT));
    }
  } else {
    recalc();
    nextLevel();
  }
  return S;
}

// Passt ein gespeicherter Stand zu dieser Fassung des Spiels?
export const canResume = (d) => !!d && d.v === 2 && typeof d.seed === 'string' && Array.isArray(d.bells) && d.phase !== 'over';

// ---------- Spieler für Tests und zum Einstellen der Schwierigkeit ----------
// tries Winkel ausprobieren (in einer Kopie gerechnet) und den mit den meisten rosa Glöckchen nehmen; tries = 1: zufällig
export function botAim(S, tries = 8, rnd = Math.random) {
  if (tries <= 1) return 0.2 + rnd() * (Math.PI - 0.4);
  let best = null;
  for (let i = 0; i < tries; i++) {
    const a = 0.2 + rnd() * (Math.PI - 0.4);
    const p = S.preview(a);
    const score = p.hit ? (p.hit.kind === 'p' ? (S.C.dot && p.hit.id !== S.dot ? 1 : 3) : p.hit.kind === 'g' ? 2 : p.hit.kind === 'b' ? 2.5 : p.hit.kind === 's' ? 0 : 1) : 0;
    if (!best || score > best.score) best = { a, score };
  }
  return best.a;
}
// Aus der Truhe wählen: smart nimmt, was am seltensten ist und zu den eigenen Familien passt; sonst zufällig
export function botPick(S, smart = true, rnd = Math.random) {
  const list = S.chest.offer;
  if (!list.length) return null;
  if (!smart) return list[Math.floor(rnd() * list.length)];
  const fam = {};
  for (const { a } of S.owned()) fam[a.k] = (fam[a.k] || 0) + 1;
  const val = (x) => { const a = BY.get(x); return [1, 2, 4, 0.5][a.r] + 0.5 * Math.min(3, fam[a.k] || 0); };
  return list.slice().sort((p, q) => val(q) - val(p))[0];
}
// Truhe ganz erledigen: aussuchen und, wenn das Halsband voll ist, das Schwächste ablegen (oder überspringen)
// Auch der Weg dorthin und Oscars Laden: Klug geht in den Laden, wenn die Fische für etwas Gutes reichen
export const CARDS = ['way', 'chest', 'shop'];
export function botTake(S, smart = true, rnd = Math.random) {
  if (S.phase === 'way') return S.go((smart ? S.wallet() >= PRICE.ab[2] + 4 : rnd() < 0.5) ? 'shop' : 'chest');
  if (S.phase === 'shop') {
    for (let i = 0; i < 12; i++) {
      const l = S.shop.goods.filter((x) => S.fits(x) && S.price(x) <= S.wallet()).sort((p, q) => S.price(q) - S.price(p));
      if (l.length ? !S.buy(smart ? l[0] : l[Math.floor(rnd() * l.length)]) : !(S.shop.wool < 2 && S.buy('wool'))) break;
    }
    return S.leave();
  }
  const name = botPick(S, smart, rnd);
  if (!name) return S.skip();
  if (S.fits(name)) return S.take(name);
  const loose = S.loose();
  if (!loose.length) return S.skip();
  if (!smart) return S.take(name, loose[Math.floor(rnd() * loose.length)].a.n);
  const fam = {};
  for (const { a } of S.worn()) fam[a.k] = (fam[a.k] || 0) + 1;
  const val = (a, c, own) => [1, 2, 4, 0.5][a.r] + (c - 1) + 0.5 * Math.min(3, (fam[a.k] || 0) - own);
  const weak = loose.map((o) => ({ n: o.a.n, v: val(o.a, o.c, 1) })).sort((p, q) => p.v - q.v)[0];
  return val(BY.get(name), 1, 0) > weak.v ? S.take(name, weak.n) : S.skip();
}
