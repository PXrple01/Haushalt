// Glöckchenregen – Regeln und Physik. Rein und ohne Browser (testbar, im Node-Test nachspielbar).
// Oscar sitzt oben und wirft Wollknäuel. Unterwegs läuten Glöckchen: blaue (10), rosa (100 – alle müssen läuten,
// dann ist das Level geschafft) und pro Wurf ein goldenes Fisch-Glöckchen (500 + Überraschung).
// Je mehr rosa Glöckchen schon geläutet haben, desto höher der Multiplikator (×2, ×3, ×5, ×10).
// Unten fährt Oscars Körbchen hin und her: hineingefallen = Knäuel zurück. Endlos: jedes Level bringt 3 Knäuel dazu.
// Koordinaten: x 0 … 100, y 0 … 150 (nach unten), Zeit in Sekunden.
import { makeRng } from '../escape/rng.js';

export const W = 100, H = 150;
export const R = 1.8;           // Wollknäuel
export const HALF_R = 1.6;      // eine Hälfte nach dem goldenen Glöckchen
export const BR = 2.5;          // Glöckchen
export const G = 72;            // Schwerkraft
export const V0 = 78;           // Wurfgeschwindigkeit
export const LAUNCH = { x: 50, y: 9 };
export const START_BALLS = 10;
export const LEVEL_BALLS = 3;
export const BASKET = { y: 145, w: 20 };
export const BUCKETS = [2500, 5000, 10000, 5000, 2500]; // Fieber-Körbchen nach dem letzten rosa Glöckchen
export const WHEEL_AT = 60000;   // ab so vielen Punkten im Lauf: einmal Oscars Glücksrad
export const WHEEL = [1, 4, 2, 6, 3, 5]; // Felder im Uhrzeigersinn, alle gleich wahrscheinlich
export const PTS = { n: 10, p: 100, g: 500 };
const REST = 0.72;              // Abprall an Glöckchen
const WALL = 0.82;
const DT = 1 / 240;

// Multiplikator nach Anteil der schon geläuteten rosa Glöckchen
export function multFor(hit, total) {
  const f = total ? hit / total : 0;
  return f >= 0.9 ? 10 : f >= 0.75 ? 5 : f >= 0.6 ? 3 : f >= 0.4 ? 2 : 1;
}
export const basketX = (t) => 50 + Math.sin(t * 0.85) * 37;
export const aimVec = (a) => ({ x: Math.cos(a), y: Math.sin(a) }); // a: 0 = rechts, π/2 = gerade runter
export const clampAim = (a) => Math.max(0.14, Math.min(Math.PI - 0.14, a));

// ---------- Level-Formen ----------
const PATTERNS = ['rows', 'heart', 'rings', 'waves', 'spiral', 'arcs'];
function shapePoints(kind, rng) {
  const pts = [];
  const X0 = 9, X1 = 91, Y0 = 34, Y1 = 128;
  if (kind === 'rows') {
    for (let y = Y0, row = 0; y <= Y1; y += 11, row++) for (let x = X0 + (row % 2 ? 6.5 : 0); x <= X1; x += 13) pts.push([x, y]);
  } else if (kind === 'heart') {
    // Herz aus zwei Ringen (außen und innen), dazu Glöckchen oben links und rechts
    for (const [s, n] of [[1, 34], [0.55, 18]]) for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([50 + hx * 2.5 * s, 78 - hy * 2.6 * s]);
    }
    for (let i = 0; i < 4; i++) { pts.push([14 + i * 6, 112 + i * 4]); pts.push([86 - i * 6, 112 + i * 4]); }
  } else if (kind === 'rings') {
    for (const [cx, cy, r, n] of [[30, 62, 17, 12], [70, 62, 17, 12], [50, 104, 21, 16], [50, 104, 8, 6]]) for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + rng() * 0.2;
      pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
  } else if (kind === 'waves') {
    const ph = rng() * 6;
    for (let row = 0; row < 7; row++) for (let x = X0; x <= X1; x += 10.5) pts.push([x, Y0 + row * 14 + Math.sin(x / 12 + ph + row) * 5]);
  } else if (kind === 'spiral') {
    for (let i = 0; i < 70; i++) {
      const t = i * 0.42, r = 4 + t * 3.1;
      if (r > 44) break;
      pts.push([50 + Math.cos(t) * r, 82 + Math.sin(t) * r * 1.05]);
    }
    for (let x = X0; x <= X1; x += 12) pts.push([x, 128]);
  } else { // Bögen
    for (let a = 0; a < 5; a++) for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([X0 + t * (X1 - X0), Y0 + a * 20 + Math.sin(t * Math.PI) * (a % 2 ? -9 : 9)]);
    }
  }
  return pts;
}

export function makeLevel(seed, level) {
  const rng = makeRng(`bells:${seed}:${level}`);
  const kind = level === 1 ? 'rows' : level === 2 ? 'heart' : PATTERNS[Math.floor(rng() * PATTERNS.length)];
  const raw = shapePoints(kind, rng);
  const bells = [];
  for (const [x0, y0] of raw) {
    const x = Math.max(6, Math.min(94, x0 + (rng() - 0.5) * 1.2));
    const y = Math.max(30, Math.min(130, y0 + (rng() - 0.5) * 1.2));
    if (bells.some((b) => (b.x - x) ** 2 + (b.y - y) ** 2 < 8.6 ** 2)) continue; // Platz für das Knäuel
    bells.push({ id: bells.length, x, y, kind: 'n', lit: false, alive: true });
  }
  const pinkN = Math.min(bells.length - 6, 9 + Math.min(level, 9));
  const order = bells.map((b) => b.id).sort(() => rng() - 0.5);
  for (const id of order.slice(0, pinkN)) bells[id].kind = 'p';
  return { kind, bells, pinkTotal: pinkN };
}

// ---------- Ein Lauf ----------
export function makeRun(seed = 'x', o = {}) {
  const rng = makeRng(`bellrun:${seed}`);
  const S = {
    seed, level: 0, bells: [], pinkTotal: 0, pinkHit: 0, balls: o.balls ?? START_BALLS, score: 0,
    phase: 'aim', aim: Math.PI / 2, t: 0, flying: [], shot: null, gold: -1, fever: false, levels: 0, mercy: false,
    shots: 0, bestShot: 0, wheelAt: o.wheelAt ?? WHEEL_AT, wheelDone: false,
  };
  const wheelRng = makeRng(`bellwheel:${seed}`);
  const born = []; // im laufenden Schritt entstandene Knäuel-Hälften
  const ev = [];
  const emit = (k, d = {}) => ev.push({ k, ...d });

  function nextLevel() {
    S.level++;
    const L = makeLevel(seed, S.level);
    S.bells = L.bells; S.pinkTotal = L.pinkTotal; S.pinkHit = 0; S.kindName = L.kind;
    S.fever = false; S.mercy = false;
    pickGold();
  }
  function pickGold() {
    const c = S.bells.filter((b) => b.alive && b.kind === 'n');
    for (const b of S.bells) if (b.kind === 'g') b.kind = 'n';
    S.gold = c.length ? c[Math.floor(rng() * c.length)].id : -1;
    if (S.gold >= 0) S.bells[S.gold].kind = 'g';
  }
  S.mult = () => multFor(S.pinkHit, S.pinkTotal);
  S.pinkLeft = () => S.pinkTotal - S.pinkHit;

  S.setAim = (a) => { S.aim = clampAim(a); };
  S.shoot = () => {
    if (S.phase !== 'aim' || S.balls <= 0) return false;
    S.balls--;
    S.shots++;
    const v = aimVec(S.aim);
    S.flying = [{ x: LAUNCH.x + v.x * 4, y: LAUNCH.y + v.y * 4, vx: v.x * V0, vy: v.y * V0, r: R, slow: 0, age: 0 }];
    S.shot = { hits: [], pts: 0, caught: 0, n: 0 };
    S.phase = 'fly';
    emit('shoot');
    return true;
  };

  function hitBell(b, ball) {
    if (b.lit) return;
    b.lit = true;
    const shot = S.shot;
    shot.n++;
    if (b.kind === 'p') S.pinkHit++;
    const mult = S.mult();
    const pts = PTS[b.kind] * mult;
    shot.pts += pts; S.score += pts;
    shot.hits.push(b.id);
    emit('hit', { bell: b, pts, mult, n: shot.n, kind: b.kind, x: b.x, y: b.y });
    if (b.kind === 'p' && S.pinkLeft() === 0 && !S.fever) { S.fever = true; emit('fever', { x: b.x, y: b.y }); }
    if (b.kind === 'g') {
      const x = rng();
      const power = x < 0.45 ? 'multi' : x < 0.73 ? 'big' : 'extra';
      if (power === 'multi') {
        // Das Knäuel zerfällt in zwei Hälften: die eine fliegt nach links, die andere nach rechts
        const { x: bx, y: by, vx, vy } = ball;
        const half = (s) => ({ x: bx, y: by, vx: vx * 0.6 + s * 26, vy: -Math.abs(vy) * 0.4 - 10, r: HALF_R, half: s, slow: 0, age: 0 });
        Object.assign(ball, half(-1));
        born.push(half(1));
      } else if (power === 'big') { ball.r = R * 1.9; }
      else S.balls++;
      emit('gold', { power, x: b.x, y: b.y });
    }
  }

  // Ein Physik-Schritt für ein Knäuel. true = weg (unten raus oder im Körbchen)
  function stepBall(ball) {
    ball.age += DT;
    ball.vy += G * DT;
    ball.x += ball.vx * DT; ball.y += ball.vy * DT;
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx) * WALL; emit('wall'); }
    if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx) * WALL; emit('wall'); }
    if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy) * WALL; }
    for (const b of S.bells) {
      if (!b.alive) continue;
      const dx = ball.x - b.x, dy = ball.y - b.y, rr = ball.r + BR;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      ball.x = b.x + nx * rr; ball.y = b.y + ny * rr;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + REST) * vn * nx; ball.vy -= (1 + REST) * vn * ny;
        ball.vx *= 0.99; ball.vy *= 0.99;
        // ganz sanft liegen bleiben gibt es nicht: ein kleiner Schubs zur Seite
        if (Math.abs(ball.vx) < 4 && Math.abs(nx) < 0.15) ball.vx += (ball.x < b.x ? -1 : 1) * 6;
      }
      hitBell(b, ball);
    }
    // Körbchen
    if (!S.fever && ball.vy > 0 && ball.y >= BASKET.y && ball.y - ball.vy * DT < BASKET.y && Math.abs(ball.x - basketX(S.t)) < BASKET.w / 2) {
      S.shot.caught++;
      emit('basket', { x: ball.x });
      return true;
    }
    if (S.fever && ball.y >= H - 6) {
      const i = Math.max(0, Math.min(BUCKETS.length - 1, Math.floor(ball.x / (W / BUCKETS.length))));
      S.score += BUCKETS[i]; S.shot.pts += BUCKETS[i];
      emit('bucket', { i, pts: BUCKETS[i], x: ball.x });
      return true;
    }
    if (ball.y > H + ball.r) { emit('lost', { x: ball.x }); return true; }
    // Stecken geblieben? Langsam und lange unterwegs → die geläuteten Glöckchen in der Nähe verschwinden
    const sp = Math.hypot(ball.vx, ball.vy);
    ball.slow = sp < 9 ? ball.slow + DT : 0;
    if (ball.slow > 1.1 || ball.age > 16) {
      let freed = 0;
      for (const b of S.bells) if (b.alive && b.lit && Math.hypot(b.x - ball.x, b.y - ball.y) < 14) { b.alive = false; freed++; }
      if (!freed) for (const b of S.bells) if (b.alive && Math.hypot(b.x - ball.x, b.y - ball.y) < 7) { hitBell(b, ball); b.alive = false; freed++; }
      ball.slow = 0; ball.age = Math.min(ball.age, 10);
      if (!freed) { ball.vy += 30; ball.vx += 20 * (rng() - 0.5); }
      emit('stuck', { x: ball.x, y: ball.y });
    }
    return false;
  }

  function endShot() {
    const shot = S.shot;
    const lit = S.bells.filter((b) => b.alive && b.lit).map((b) => b.id);
    for (const id of lit) S.bells[id].alive = false;
    let bonus = 0;
    if (shot.n >= 20) bonus = 2500; else if (shot.n >= 12) bonus = 800;
    S.score += bonus; shot.pts += bonus;
    S.balls += shot.caught;
    let mercy = false;
    if (shot.n === 0 && !S.mercy && !S.fever) { S.mercy = true; S.balls++; mercy = true; }
    S.bestShot = Math.max(S.bestShot, shot.pts);
    emit('shotEnd', { lit: shot.hits.slice(), pts: shot.pts, n: shot.n, bonus, caught: shot.caught, mercy });
    S.flying = [];
    const wheel = !S.wheelDone && S.score >= S.wheelAt; // rettet auch einen Lauf ohne Knäuel
    if (S.fever) {
      S.levels++;
      S.balls += LEVEL_BALLS;
      emit('level', { level: S.level, balls: LEVEL_BALLS });
      nextLevel();
      S.phase = 'aim';
    } else if (S.balls <= 0 && !wheel) {
      S.phase = 'over';
      emit('over', { score: S.score });
    } else {
      pickGold();
      S.phase = 'aim';
    }
    if (wheel) { S.phase = 'wheel'; emit('wheel'); }
    S.shot = null;
  }
  // Glücksrad drehen: 1 bis 6 Knäuel, einmal pro Lauf. Gibt das Feld zurück.
  S.spin = () => {
    if (S.phase !== 'wheel') return null;
    const i = Math.floor(wheelRng() * WHEEL.length);
    S.wheelDone = true;
    S.balls += WHEEL[i];
    S.phase = 'aim';
    return { i, n: WHEEL[i] };
  };

  // Zeit vorstellen (die Oberfläche ruft das mit der echten Zeit auf – Zeitlupe: kleineres dt). Feste Schritte: überall gleich.
  let acc = 0;
  S.step = (dt) => {
    ev.length = 0;
    acc += Math.min(Math.max(dt, 0), 0.1);
    while (acc >= DT) {
      acc -= DT;
      S.t += DT;
      if (S.phase !== 'fly') continue;
      S.flying = S.flying.filter((b) => !stepBall(b));
      if (born.length) S.flying.push(...born.splice(0));
      if (!S.flying.length) endShot();
    }
    return ev.slice();
  };
  // Nur fürs Simulieren: einen ganzen Wurf auf einmal
  S.fastShot = () => {
    if (!S.shoot()) return [];
    const all = [];
    let guard = 0;
    while (S.phase === 'fly' && guard++ < 240 * 40) all.push(...S.step(DT));
    S.spin();
    return all;
  };

  // Vorschau beim Zielen: Flugbahn bis zum ersten Glöckchen (und ein Stück danach)
  S.preview = (a = S.aim, n = 70) => {
    const v = aimVec(clampAim(a));
    let x = LAUNCH.x + v.x * 4, y = LAUNCH.y + v.y * 4, vx = v.x * V0, vy = v.y * V0;
    const pts = [];
    let hit = null;
    for (let i = 0; i < n * 6; i++) {
      const dt = 1 / 120;
      vy += G * dt; x += vx * dt; y += vy * dt;
      if (x < R) { x = R; vx = Math.abs(vx) * WALL; }
      if (x > W - R) { x = W - R; vx = -Math.abs(vx) * WALL; }
      if (i % 6 === 0) pts.push([x, y]);
      for (const b of S.bells) {
        if (!b.alive) continue;
        if ((x - b.x) ** 2 + (y - b.y) ** 2 < (R + BR) ** 2) { hit = b; break; }
      }
      if (hit || y > H) break;
    }
    return { pts, hit };
  };

  // Wo ist gerade ein Knäuel kurz vor dem letzten rosa Glöckchen? (für Zeitlupe und Zoom)
  S.focus = () => {
    if (S.phase !== 'fly' || S.pinkLeft() !== 1) return null;
    const last = S.bells.find((b) => b.alive && !b.lit && b.kind === 'p');
    if (!last) return null;
    for (const b of S.flying) {
      const dx = last.x - b.x, dy = last.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 15 && dx * b.vx + dy * b.vy > 0) return { x: (b.x + last.x) / 2, y: (b.y + last.y) / 2, d };
    }
    return null;
  };

  nextLevel();
  return S;
}

// ---------- Spieler für Tests und zum Einstellen der Hürden ----------
// tries Winkel ausprobieren (in einer Kopie gerechnet) und den mit den meisten rosa Glöckchen nehmen; tries = 1: zufällig
export function botAim(S, tries = 8, rnd = Math.random) {
  if (tries <= 1) return 0.2 + rnd() * (Math.PI - 0.4);
  let best = null;
  for (let i = 0; i < tries; i++) {
    const a = 0.2 + rnd() * (Math.PI - 0.4);
    const p = S.preview(a, 90);
    const score = p.hit ? (p.hit.kind === 'p' && !p.hit.lit ? 3 : p.hit.kind === 'g' ? 2 : 1) : 0;
    if (!best || score > best.score) best = { a, score };
  }
  return best.a;
}
