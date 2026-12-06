// Flatterherz – Regeln und Physik. Rein und ohne Browser (testbar, im Node-Test nachspielbar).
// Deine Herzhälfte hat kleine Flügel: Tippen = flattern, sonst fällt sie. Sie fliegt durch Lücken zwischen
// Kratzbaum-Säulen. Jede durchflogene Lücke = 1 Tor. Mitten durch („Perfekt“) baut eine Serie auf: alle 5 Perfekten
// gibt es eine Schutzblase (ein Zusammenstoß ist dann frei). 🐟 Fische in der Lücke: 3 Fische → Oscar trägt dich
// mit Zoomies durch die nächsten 3 Tore. Je weiter, desto enger und schneller; später wackeln manche Säulen.
// Koordinaten: x 0 … 100 (Bildschirm), y 0 … 150 (nach unten), Zeit in Sekunden.
import { makeRng } from '../escape/rng.js';

export const W = 100, H = 150;
export const PX = 30;            // wo das Herz fliegt (x)
export const PR = 3.3;           // Trefferkreis des Herzens
export const G = 285;            // Schwerkraft
export const FLAP = -96;         // Flügelschlag (nach oben)
export const MAXFALL = 150;
export const FLOOR = 140;        // Boden (Sofa-Kissen)
export const POST = 13;          // Breite einer Säule
export const SPACING = 50;       // Abstand der Tore
export const ZOOM_GATES = 3;     // so viele Tore trägt Oscar dich
export const PERFECT = 0.15;     // Anteil der Lücke um die Mitte, der als „Perfekt“ zählt
export const SHIELD_EVERY = 5;   // Perfekte am Stück für eine Schutzblase
const DT = 1 / 240;

export const speedAt = (n) => 34 + Math.min(16, n * 0.2);                  // Tempo nach n Toren
export const gapAt = (n) => (n < 3 ? 56 : Math.max(33, 49 - n * 0.27));    // Lückengröße für Tor n

// Bereiche nach Toren: Abendrot → Wolkenmeer → Polarlicht → Sternenmeer → Mondlicht
export const ZONES = [
  { from: 0, id: 'abend', name: 'Abendrot' },
  { from: 10, id: 'wolken', name: 'Wolkenmeer' },
  { from: 25, id: 'polar', name: 'Polarlicht' },
  { from: 45, id: 'sterne', name: 'Sternenmeer' },
  { from: 70, id: 'mond', name: 'Mondlicht' },
];
export const zoneAt = (n) => ZONES.reduce((a, z) => (n >= z.from ? z : a), ZONES[0]);

// Tore aus dem Startwert (immer der Reihe nach erzeugt → gleich auf jedem Gerät)
export function makeGates(seed) {
  const rng = makeRng(`flap:${seed}`);
  const gates = [];
  let cy = 72;
  const make = (n) => {
    const gap = gapAt(n);
    const lo = 16 + gap / 2, hi = FLOOR - 12 - gap / 2;
    const maxStep = n < 3 ? 14 : 24 + Math.min(22, n * 0.35);
    cy = Math.max(lo, Math.min(hi, cy + (rng() * 2 - 1) * maxStep));
    const g = { n, x: 118 + (n - 1) * SPACING, cy, gap, passed: false, fish: null, amp: 0, sp: 0, ph: 0 };
    // später wackeln manche Säulen ein bisschen
    if (n >= 22 && rng() < Math.min(0.5, 0.12 + (n - 22) * 0.012)) {
      g.amp = 4 + rng() * Math.min(9, 3 + n * 0.08); g.sp = 0.9 + rng() * 0.9; g.ph = rng() * 6.28;
      g.cy = Math.max(lo + g.amp, Math.min(hi - g.amp, g.cy)); // auch beim Wackeln bleibt die Lücke im Feld
    }
    // Fisch nah am Rand der Lücke: ein kleines Wagnis
    if (n >= 2 && rng() < 0.3) g.fish = { dy: (rng() < 0.5 ? -1 : 1) * gap * (0.24 + rng() * 0.08), got: false };
    return g;
  };
  return { gates, get(n) { while (gates.length < n) gates.push(make(gates.length + 1)); return gates[n - 1]; } };
}
export const gapY = (g, t) => g.cy + (g.amp ? Math.sin(t * g.sp + g.ph) * g.amp : 0);

// ---------- Ein Lauf ----------
export function makeRun(seed = 'x') {
  const G_ = makeGates(seed);
  const S = {
    seed, phase: 'ready', t: 0, y: 70, vy: 0, d: 0, score: 0, fish: 0, chain: 0, bestChain: 0, perfects: 0,
    shield: false, ghost: 0, zoom: 0, fishTotal: 0, wing: 0, flaps: 0,
  };
  const ev = [];
  const emit = (k, d = {}) => ev.push({ k, ...d });
  S.gate = (n) => G_.get(n);
  S.next = () => G_.get(S.score + 1);   // das nächste Tor
  S.visible = () => { const out = []; for (let n = Math.max(1, S.score - 1); n <= S.score + 4; n++) out.push(G_.get(n)); return out; };
  S.sx = (g) => g.x - S.d;              // Bildschirm-x eines Tors

  S.flap = () => {
    if (S.phase === 'dead') return false;
    if (S.phase === 'ready') { S.phase = 'fly'; emit('start'); }
    if (S.zoom) return false; // Oscar fliegt
    S.vy = FLAP;
    S.wing = 1;
    S.flaps++;
    emit('flap');
    return true;
  };

  function die(why) {
    if (S.shield) {
      S.shield = false;
      S.ghost = 0.9;
      S.vy = FLAP * 0.75;
      emit('shieldPop', { why });
      return;
    }
    S.phase = 'dead';
    emit('dead', { why, score: S.score });
  }

  function stepOnce() {
    S.t += DT;
    S.wing = Math.max(0, S.wing - DT * 5);
    if (S.phase === 'ready') { S.y = 70 + Math.sin(S.t * 3) * 3; return; }
    if (S.phase === 'dead') {
      // runterfallen bis zum Boden
      if (S.y < FLOOR - PR) { S.vy = Math.min(MAXFALL * 1.4, S.vy + G * DT); S.y = Math.min(FLOOR - PR, S.y + S.vy * DT); }
      return;
    }
    const nx = S.next();
    const sp = speedAt(S.score) * (S.zoom ? 1.7 : 1);
    S.d += sp * DT;
    if (S.zoom) {
      // Oscar trägt dich zur Mitte der nächsten Lücke
      const ty = gapY(nx, S.t);
      S.vy = (ty - S.y) * 7;
      S.y += S.vy * DT;
    } else {
      S.vy = Math.min(MAXFALL, S.vy + G * DT);
      S.y += S.vy * DT;
    }
    if (S.y < PR) { S.y = PR; S.vy = Math.max(0, S.vy); }
    S.ghost = Math.max(0, S.ghost - DT);
    // Fisch einsammeln
    for (const g of [nx, G_.get(S.score + 2)]) {
      if (!g.fish || g.fish.got) continue;
      const fx = S.sx(g), fy = gapY(g, S.t) + g.fish.dy;
      if (Math.hypot(fx - PX, fy - S.y) < PR + 2.6) {
        g.fish.got = true;
        S.fishTotal++;
        if (!S.zoom) S.fish++;
        emit('fish', { x: fx, y: fy, n: S.fish });
        if (S.fish >= 3) { S.fish = 0; S.zoom = ZOOM_GATES; emit('zoom'); }
      }
    }
    // Zusammenstoß mit Säulen oder Boden
    const safe = S.zoom || S.ghost > 0;
    if (S.y + PR >= FLOOR) {
      if (safe) { S.y = FLOOR - PR; S.vy = FLAP * 0.6; }
      else { S.y = FLOOR - PR; die('floor'); if (S.phase === 'dead') return; }
    }
    if (!safe) {
      for (const g of [nx, G_.get(Math.max(1, S.score))]) {
        if (g.passed && g !== nx) continue;
        const gx = S.sx(g);
        if (Math.abs(gx - PX) > POST / 2 + PR) continue;
        const cy = gapY(g, S.t), top = cy - g.gap / 2, bot = cy + g.gap / 2;
        // Kreis gegen die beiden Säulen (Rechtecke)
        const cx = Math.max(gx - POST / 2, Math.min(PX, gx + POST / 2));
        const hitTop = (PX - cx) ** 2 + (S.y - Math.min(S.y, top)) ** 2 < PR * PR && S.y - PR < top;
        const hitBot = (PX - cx) ** 2 + (Math.max(S.y, bot) - S.y) ** 2 < PR * PR && S.y + PR > bot;
        if (hitTop || hitBot) { die(hitTop ? 'top' : 'bottom'); if (S.phase === 'dead') return; break; }
      }
    }
    // Tor geschafft?
    if (S.sx(nx) + POST / 2 < PX - PR) {
      nx.passed = true;
      S.score++;
      const off = Math.abs(S.y - gapY(nx, S.t)) / nx.gap;
      const perfect = !S.zoom && off < PERFECT;
      if (perfect) { S.chain++; S.perfects++; S.bestChain = Math.max(S.bestChain, S.chain); } else if (!S.zoom) S.chain = 0;
      emit('pass', { n: S.score, perfect, chain: S.chain, off, zoom: !!S.zoom });
      if (perfect && S.chain % SHIELD_EVERY === 0 && !S.shield) { S.shield = true; emit('shield'); }
      if (S.zoom) { S.zoom--; if (!S.zoom) { S.vy = FLAP * 0.4; emit('zoomEnd'); } }
      const z = zoneAt(S.score);
      if (z.from === S.score && S.score > 0) emit('zone', z);
    }
  }

  let acc = 0;
  // Gibt alle Ereignisse seit dem letzten Aufruf zurück – auch die vom Tippen (start, flap) dazwischen
  S.step = (dt) => {
    acc += Math.min(Math.max(dt, 0), 0.1);
    while (acc >= DT) { acc -= DT; stepOnce(); }
    return ev.splice(0);
  };
  return S;
}

// ---------- Ein Spieler für Tests und um die Hürden einzustellen ----------
// Zielt auf die Mitte der nächsten Lücke, mit Reaktionszeit und Ungenauigkeit (skill 0 … 1).
export function makeBot(skill = 0.7, rnd = Math.random) {
  let wait = 0, err = 0, gate = 0;
  return (S, dt) => {
    wait -= dt;
    if (S.phase !== 'fly' || S.zoom || wait > 0) return false;
    wait = 0.03 + (1 - skill) * 0.05 * rnd();
    const g = S.next();
    if (g.n !== gate) { gate = g.n; err = (rnd() * 2 - 1) * g.gap * (0.42 - skill * 0.36); }
    // Flattern, wenn das Herz unter die Ziel-Linie fällt (dann pendelt es knapp darüber)
    const ty = gapY(g, S.t + 0.2) + err + g.gap * 0.16;
    const look = S.y + S.vy * (0.06 + (1 - skill) * 0.08);
    return look > ty && S.vy > 0;
  };
}
