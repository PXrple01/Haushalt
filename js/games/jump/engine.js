// Himmelhüpfer – das eigentliche Hüpfen: Physik, Steuerung (Tippen links/rechts, Pfeiltasten oder Neigen),
// Zeichnen auf einer Leinwand. Du bist deine Herzhälfte und hüpfst von Wolke zu Wolke.
// Drei Fische → Oscar bekommt Zoomies und trägt dich ein Stück hoch. Staubsauger: draufspringen ja, dagegen nein!
// Die Tages-Hürde hängt als Wimpelkette im Himmel: Wer durchhüpft, holt einen Punkt fürs Duell – dann hängt die nächste 50 m höher.
import { HEART } from '../../art/heart.js';
import { makeWorld, xAt, wrapDist, U, G, JUMP, SPRING, zoneAt } from './world.js';
import { glowShape, gradCache } from '../glow.js';
import { canvasDpr, frameWatch } from '../quality.js';

const STEP = 1 / 120;
const PW = 7, PH = 12;              // Herzhälfte: Breite, Höhe (Einheiten)
const SPEED = 94, ACC = 560;        // seitlich
const BOOST_T = 1.7, BOOST_V = 250; // Oscars Zoomies
const PAL = { jos: ['#FFB3D9', '#FF6FB1', '#E23C8C'], joh: ['#B996FF', '#8253FF', '#4E22C9'] };
const HALF = { jos: { path: HEART.left, cx: 71, cy: 112 }, joh: { path: HEART.right, cx: 169, cy: 112 } };
const SKY = {
  baby: [[0, '#9ED8FF', '#FFE3F1'], [60, '#86C8FF', '#FFD3EA'], [250, '#B49BFF', '#FFC2DF'], [500, '#2E2470', '#6B48B5'], [900, '#0E0A2E', '#2A1660']],
  lila: [[0, '#2A1260', '#4A1E7A'], [250, '#1A0B45', '#3A1670'], [500, '#0D0630', '#22104F'], [900, '#05030F', '#120830']],
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
function skyAt(theme, m) {
  const L = SKY[theme] || SKY.baby;
  let i = 0;
  while (i < L.length - 1 && m >= L[i + 1][0]) i++;
  if (i === L.length - 1) return [L[i][1], L[i][2]];
  const k = clamp((m - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1);
  return [mix(L[i][1], L[i + 1][1], k), mix(L[i][2], L[i + 1][2], k)];
}
// kleiner, fester Zufall für Deko (Sterne, Hintergrundwolken)
const hash = (n) => { let x = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

export function startRun(host, o) {
  const theme = o.theme === 'lila' ? 'lila' : 'baby';
  const PW = o.w === 2 ? 2 : 1; // Spiel des Tages: Hürde zählt doppelt
  const cv = document.createElement('canvas');
  cv.className = 'jp-canvas';
  cv.setAttribute('aria-hidden', 'true');
  host.append(cv);
  const g = cv.getContext('2d');
  let W = 1, H = 1, s = 1, viewH = 100, dpr = 1;
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  function resize() {
    const r = host.getBoundingClientRect();
    dpr = canvasDpr();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    s = W / 100; viewH = H / s;
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const watch = frameWatch(resize); // Sparmodus: ruckelt es, wird etwas weniger scharf gezeichnet

  const world = makeWorld(o.seed);
  const me = o.me === 'joh' ? 'joh' : 'jos';
  const P = { x: 50, y: 0, vx: 0, vy: 0, squash: 0, tilt: 0 };
  let running = false, paused = false, dead = null, deadT = 0, ended = false;
  let t = 0, camY = 0, maxY = 0, fish = 0, meter = 0, boost = 0, zone = 'garten';
  let recorded = false;
  let hurdleY = o.hurdle ? o.hurdle * U : 0, hurdleT = -9; // nächste Hürde (Einheiten), Zeit der letzten geschafften
  const hurdleStep = (o.step || 50) * U;
  const broken = new Map(); // id → Zeit
  const eaten = new Set();
  const puffs = [];
  const bestY = o.best ? o.best * U : 0;
  const path = new Path2D(HALF[me].path);
  const emit = (k, d) => { try { o.onEvent?.(k, d); } catch (e) { console.error(e); } };

  // ---------- Steuerung ----------
  const ptrs = new Map();
  let keyL = false, keyR = false, tiltDir = 0;
  const dirNow = () => {
    if (o.bot) return botDir();
    if (ptrs.size) return [...ptrs.values()].at(-1);
    if (keyL || keyR) return (keyR ? 1 : 0) - (keyL ? 1 : 0);
    return tiltDir;
  };
  const side = (e) => { const r = host.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  const down = (e) => { if (e.target.closest?.('button')) return; ptrs.set(e.pointerId, side(e)); e.preventDefault?.(); };
  const move = (e) => { if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, side(e)); };
  const up = (e) => { ptrs.delete(e.pointerId); };
  const inp = o.input || host; // Tippen zählt auch neben dem Spielfeld (am Computer ist es eine Spalte in der Mitte)
  inp.addEventListener('pointerdown', down);
  inp.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  const kd = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keyL = true; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keyR = true; e.preventDefault(); }
  };
  const ku = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keyL = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keyR = false;
  };
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  const orient = (e) => {
    if (e.gamma == null) return;
    const v = clamp(e.gamma / 22, -1, 1);
    tiltDir = Math.abs(v) < 0.08 ? 0 : v;
  };
  let tiltOn = false;
  const setTilt = (on) => {
    if (on === tiltOn) return;
    tiltOn = on;
    if (on) window.addEventListener('deviceorientation', orient); else { window.removeEventListener('deviceorientation', orient); tiltDir = 0; }
  };
  if (o.tilt) setTilt(true);
  const vis = () => { if (document.hidden && running && !dead) { paused = true; emit('pause'); } };
  document.addEventListener('visibilitychange', vis);

  // Testhilfe (nur mit ?jumpbot): zielt auf die beste erreichbare Wolke
  function botDir() {
    if (P.vy > 60) return 0;
    const apex = P.y + Math.max(0, P.vy) ** 2 / (2 * G);
    let best = null, bs = -1e9;
    for (const p of world.plats) {
      if (p.kind === 'ground' || p.y > apex - 1 || p.y < P.y - 40 || broken.has(p.id)) continue;
      const sc = p.y - wrapDist(P.x, xAt(p, t)) * 0.6 - (p.kind === 'b' ? 8 : 0) + (p.spring ? 30 : 0);
      if (sc > bs) { bs = sc; best = p; }
    }
    if (!best) return 0;
    const d = ((xAt(best, t) - P.x + 150) % 100) - 50;
    return Math.abs(d) < 1.5 ? 0 : Math.sign(d);
  }

  // ---------- Physik ----------
  function die(why) {
    if (dead) return;
    dead = why; deadT = t;
    emit('dead', why);
  }
  function finish() {
    if (ended) return;
    ended = true;
    running = false;
    o.onEnd?.({ h: Math.floor(maxY / U), fish, why: dead });
  }
  function update() {
    t += STEP;
    if (dead) {
      if (dead === 'vacuum') { P.squash = Math.min(1, (t - deadT) * 1.4); }
      else { P.vy -= G * STEP; P.y += P.vy * STEP; }
      if (t - deadT > 1.15) finish();
      return;
    }
    if (boost > 0) { boost -= STEP; P.vy = BOOST_V; } else P.vy -= G * STEP;
    const target = dirNow() * SPEED;
    P.vx += clamp(target - P.vx, -ACC * STEP, ACC * STEP);
    P.x = (P.x + P.vx * STEP + 100) % 100;
    P.tilt += ((P.vx / SPEED) * 0.28 - P.tilt) * 0.15;
    const prevY = P.y;
    P.y += P.vy * STEP;
    P.squash = Math.max(0, P.squash - STEP * 5);
    // Landen (nur im Fallen)
    if (P.vy < 0 && boost <= 0) {
      for (const p of world.plats) {
        if (p.y > prevY + 0.01 || p.y < P.y - 0.01 || broken.has(p.id)) continue;
        if (p.kind !== 'ground' && wrapDist(P.x, xAt(p, t)) > p.w / 2 + PW * 0.35) continue;
        P.y = p.y;
        P.squash = 1;
        if (p.spring) { P.vy = SPRING; emit('spring'); }
        else { P.vy = JUMP; emit('hop'); }
        if (p.kind === 'b') { broken.set(p.id, t); for (let i = 0; i < 7; i++) puffs.push({ x: xAt(p, t) + (Math.random() - 0.5) * p.w, y: p.y, vx: (Math.random() - 0.5) * 30, vy: Math.random() * 20, t, c: theme === 'lila' ? '#B996FF' : '#FFFFFF' }); emit('puff'); }
        break;
      }
    }
    // Staubsauger
    for (const f of world.foes) {
      if (!f.alive || Math.abs(f.y - P.y) > 14) continue;
      const fx = xAt(f, t);
      if (wrapDist(P.x, fx) > 7.5 || P.y > f.y + 5 || P.y + PH < f.y - 4) continue;
      if (boost > 0 || (P.vy < 0 && prevY >= f.y + 1)) {
        f.alive = false;
        for (let i = 0; i < 10; i++) puffs.push({ x: fx, y: f.y, vx: (Math.random() - 0.5) * 60, vy: Math.random() * 50, t, c: '#C9D2E3' });
        if (boost <= 0) { P.vy = JUMP * 1.12; P.squash = 1; }
        emit('stomp');
      } else { die('vacuum'); P.x = fx; P.y = f.y - 2; return; }
    }
    // Fische
    for (const f of world.fish) {
      if (eaten.has(f.id) || Math.abs(f.y - P.y - PH / 2) > 7 || wrapDist(P.x, f.x) > 6) continue;
      eaten.add(f.id);
      fish++; meter++;
      for (let i = 0; i < 6; i++) puffs.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 40, vy: 10 + Math.random() * 30, t, c: '#FFB347', star: true });
      if (meter >= 3) { meter = 0; boost = BOOST_T; emit('oscar'); } else emit('fish', meter);
    }
    if (P.y > maxY) {
      maxY = P.y;
      const z = zoneAt(maxY / U);
      if (z.id !== zone) { zone = z.id; emit('zone', z); }
      if (hurdleY && maxY >= hurdleY) {
        const m = hurdleY / U;
        hurdleT = t;
        for (let i = 0; i < 18; i++) puffs.push({ x: Math.random() * 100, y: hurdleY, vx: (Math.random() - 0.5) * 30, vy: 10 + Math.random() * 40, t, c: ['#FFD36E', '#FF8FC7', '#8FD3FF', '#B996FF', '#8EE6C1'][i % 5], star: true });
        hurdleY += hurdleStep;
        emit('hurdle', { h: m, next: hurdleY / U });
      }
      if (bestY && !recorded && maxY > bestY) { recorded = true; emit('record'); }
    }
    camY = Math.max(camY, P.y - viewH * 0.42);
    world.ensure(camY + viewH + 120);
    if (world.plats.length > 400) world.trim(camY - 200);
    if (P.y < camY - PH * 1.4) die('fall');
  }

  // ---------- Zeichnen ----------
  // abgerundetes Rechteck (ältere Browser kennen roundRect nicht)
  const rrOn = (g, x, y, w, h, r) => {
    if (g.roundRect) { g.roundRect(x, y, w, h, r); return; }
    r = Math.min(r, w / 2, h / 2);
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  const rr = (x, y, w, h, r) => rrOn(g, x, y, w, h, r);
  const grads = gradCache(); // Farbverläufe nur neu bauen, wenn sich die Farben ändern
  const sx = (x) => x * s;
  const sy = (y) => H - (y - camY) * s;
  function cloud(x, y, w, fill, stroke, alpha = 1) {
    const X = sx(x), Y = sy(y), Wd = w * s, h = Math.max(6, 4.2 * s);
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = fill;
    g.beginPath();
    rr(X - Wd / 2, Y - h * 0.55, Wd, h, h / 2);
    g.moveTo(X - Wd * 0.18 - h * 0.62, Y - h * 0.55); g.arc(X - Wd * 0.18, Y - h * 0.55, h * 0.62, Math.PI, 0);
    g.moveTo(X + Wd * 0.14 - h * 0.78, Y - h * 0.55); g.arc(X + Wd * 0.14, Y - h * 0.55, h * 0.78, Math.PI, 0);
    g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = Math.max(1, s * 0.35); g.stroke(); }
    g.restore();
  }
  function neon(x, y, w, col, dashed) {
    const X = sx(x), Y = sy(y), Wd = w * s, h = Math.max(5, 2.6 * s), lw = Math.max(1.5, s * 0.6);
    // Leuchten vorgemalt statt shadowBlur (sonst bei jeder Wolke in jedem Bild neu gerechnet)
    glowShape(g, dpr, 'neon' + (dashed ? 'd' : ''), X - Wd / 2 - lw, Y - h / 2 - lw, Wd + lw * 2, h + lw * 2, col, 12, (c, k) => {
      c.scale(k, k);
      c.translate(lw, lw);
      c.strokeStyle = col; c.lineWidth = lw;
      if (dashed) c.setLineDash([s * 1.6, s * 1.2]);
      c.fillStyle = 'rgba(255,255,255,.10)';
      c.beginPath(); rrOn(c, 0, 0, Wd, h, h / 2); c.fill(); c.stroke();
    });
    g.save();
    g.strokeStyle = col; g.lineWidth = lw;
    if (dashed) g.setLineDash([s * 1.6, s * 1.2]);
    g.fillStyle = 'rgba(255,255,255,.10)';
    g.beginPath(); rr(X - Wd / 2, Y - h / 2, Wd, h, h / 2); g.fill(); g.stroke();
    g.restore();
  }
  function plat(p) {
    if (p.kind === 'ground') {
      const Y = sy(0);
      if (Y > H + 40) return;
      g.fillStyle = theme === 'lila' ? '#1A0B3D' : '#9BE3A6';
      g.fillRect(0, Y, W, H - Y + 40);
      if (theme === 'lila') {
        // Dächer mit Fenstern
        for (let i = 0; i < 7; i++) {
          const bx = i * W / 6 - W / 24, bh = (14 + hash(i * 7 + 1) * 22) * s;
          g.fillStyle = '#251150'; g.fillRect(bx, Y - bh, W / 7, bh);
          g.fillStyle = hash(i * 3) > 0.4 ? '#FFD36E' : '#47E5FF';
          for (let k = 0; k < 3; k++) if (hash(i * 11 + k) > 0.45) g.fillRect(bx + (k + 0.6) * W / 30, Y - bh + s * 3, s * 1.6, s * 2);
        }
        g.fillStyle = '#120830'; g.fillRect(0, Y, W, H - Y + 40);
      } else {
        g.fillStyle = '#7FD38E';
        g.beginPath(); g.moveTo(0, Y + s * 2);
        for (let i = 0; i <= 10; i++) g.quadraticCurveTo(i * W / 10 - W / 20, Y - s * 3, i * W / 10, Y + s * 1);
        g.lineTo(W, H + 40); g.lineTo(0, H + 40); g.fill();
        for (let i = 0; i < 9; i++) {
          const fx = (i + 0.5) * W / 9 + (hash(i) - 0.5) * 20, fy = Y + s * (2 + hash(i + 9) * 4);
          g.fillStyle = ['#FF8FC7', '#FFD36E', '#B996FF', '#FFFFFF'][i % 4];
          for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(fx + Math.cos(k * 1.26) * s * 1.1, fy + Math.sin(k * 1.26) * s * 1.1, s * 0.8, 0, 7); g.fill(); }
          g.fillStyle = '#FFE27A'; g.beginPath(); g.arc(fx, fy, s * 0.6, 0, 7); g.fill();
        }
      }
      return;
    }
    const bt = broken.get(p.id);
    if (bt != null && t - bt > 0.25) return;
    const x = xAt(p, t);
    const a = bt != null ? 1 - (t - bt) / 0.25 : 1;
    const draw = (xx) => {
      if (theme === 'lila') neon(xx, p.y, p.w, p.kind === 'b' ? '#B996FF' : p.kind === 'm' ? '#FF6FB5' : '#47E5FF', p.kind === 'b');
      else cloud(xx, p.y, p.w, p.kind === 'b' ? '#FFE3F1' : p.kind === 'm' ? '#EAF6FF' : '#FFFFFF', p.kind === 'b' ? '#FFA3CF' : p.kind === 'm' ? '#8FC9FF' : 'rgba(120,150,210,.35)', a * (p.kind === 'b' ? 0.9 : 1));
      if (p.spring) cushion(xx, p.y);
    };
    draw(x);
    // am Rand: auf der anderen Seite noch ein Stück zeigen
    if (x - p.w / 2 < 0) draw(x + 100);
    if (x + p.w / 2 > 100) draw(x - 100);
  }
  function cushion(x, y) {
    const X = sx(x), Y = sy(y) - s * 2.2;
    g.save();
    g.fillStyle = theme === 'lila' ? '#FFD36E' : '#FF8FC7';
    g.beginPath(); rr(X - s * 4, Y - s * 1.6, s * 8, s * 2.6, s * 1.3); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)';
    // Pfotenabdruck
    g.beginPath(); g.arc(X, Y - s * 0.2, s * 0.55, 0, 7); g.fill();
    for (const [dx, dy] of [[-0.9, -0.9], [-0.3, -1.3], [0.3, -1.3], [0.9, -0.9]]) { g.beginPath(); g.arc(X + dx * s, Y + dy * s * 0.8, s * 0.25, 0, 7); g.fill(); }
    g.restore();
  }
  function fishAt(f) {
    if (eaten.has(f.id)) return;
    const X = sx(f.x), Y = sy(f.y + Math.sin(t * 3 + f.id) * 0.8), k = s * 1.1;
    g.save();
    g.translate(X, Y);
    g.fillStyle = '#FF9F43';
    g.beginPath(); g.ellipse(0, 0, 2.6 * k, 1.5 * k, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(2.2 * k, 0); g.lineTo(4 * k, -1.3 * k); g.lineTo(4 * k, 1.3 * k); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-1.3 * k, -0.3 * k, 0.5 * k, 0, 7); g.fill();
    g.fillStyle = '#3B1F2E'; g.beginPath(); g.arc(-1.4 * k, -0.3 * k, 0.25 * k, 0, 7); g.fill();
    g.restore();
  }
  function vacuum(f) {
    if (!f.alive) return;
    const X = sx(xAt(f, t)), Y = sy(f.y), k = s;
    const wob = Math.sin(t * 9 + f.id) * 0.6;
    g.save();
    g.translate(X, Y + wob * k);
    // Schlauch
    g.strokeStyle = '#6B7488'; g.lineWidth = 1.3 * k; g.lineCap = 'round';
    g.beginPath(); g.moveTo(3.5 * k, -3 * k); g.quadraticCurveTo(7 * k, -8 * k, 2 * k, -9 * k); g.stroke();
    // Körper
    g.fillStyle = '#C9D2E3'; g.strokeStyle = '#6B7488'; g.lineWidth = 0.5 * k;
    g.beginPath(); rr(-5.5 * k, -5 * k, 11 * k, 6.5 * k, 2.6 * k); g.fill(); g.stroke();
    g.fillStyle = '#FF5A7A'; g.fillRect(-5.5 * k, -2.4 * k, 11 * k, 1.2 * k);
    // böse Äuglein
    g.fillStyle = '#fff';
    for (const dx of [-2, 1.6]) { g.beginPath(); g.arc(dx * k, -3.6 * k, 1.05 * k, 0, 7); g.fill(); }
    g.fillStyle = '#2A2230';
    for (const dx of [-2, 1.6]) { g.beginPath(); g.arc(dx * k + 0.25 * k, -3.5 * k, 0.5 * k, 0, 7); g.fill(); }
    g.strokeStyle = '#2A2230'; g.lineWidth = 0.45 * k;
    g.beginPath(); g.moveTo(-3.2 * k, -5.2 * k); g.lineTo(-1 * k, -4.5 * k); g.moveTo(2.8 * k, -5.2 * k); g.lineTo(0.6 * k, -4.5 * k); g.stroke();
    // Räder
    g.fillStyle = '#2A2230';
    for (const dx of [-3.2, 3.2]) { g.beginPath(); g.arc(dx * k, 1.6 * k, 1.2 * k, 0, 7); g.fill(); }
    // Sog-Linien
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.35 * k;
    const ph = (t * 3) % 1;
    for (let i = 0; i < 3; i++) { const r = (i + ph) * 2 * k; g.beginPath(); g.arc(2 * k, -9 * k, r, Math.PI * 0.9, Math.PI * 1.6); g.stroke(); }
    g.restore();
  }
  function heart(x, y, who, pth, alpha, squash, tilt) {
    const X = sx(x), Y = sy(y);
    const k = (PH * s) / 190;
    const sqx = 1 + squash * 0.22, sqy = 1 - squash * 0.2;
    g.save();
    g.globalAlpha = alpha;
    g.translate(X, Y);
    g.rotate(tilt);
    g.scale(sqx * k, sqy * k);
    g.translate(-HALF[who].cx, -206);
    g.fillStyle = grads('p' + who, () => {
      const gr = g.createLinearGradient(0, 20, 0, 206);
      gr.addColorStop(0, PAL[who][0]); gr.addColorStop(0.45, PAL[who][1]); gr.addColorStop(1, PAL[who][2]);
      return gr;
    });
    g.fill(pth);
    g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke(pth);
    // Gesicht
    const ex = HALF[who].cx;
    g.fillStyle = '#3B1F2E';
    g.beginPath(); g.ellipse(ex - 16, 92, 7, 10, 0, 0, 7); g.ellipse(ex + 16, 92, 7, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(ex - 14, 88, 3, 0, 7); g.arc(ex + 18, 88, 3, 0, 7); g.fill();
    g.strokeStyle = '#3B1F2E'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath();
    if (dead) g.arc(ex, 128, 9, Math.PI * 1.15, Math.PI * 1.85); else g.arc(ex, 112, 10, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
    g.restore();
  }
  function oscar(x, y) {
    const X = sx(x), Y = sy(y), k = s * 0.9;
    g.save();
    g.translate(X, Y + k * 3);
    // Speed-Linien
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.5 * k; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * 2.2 * k, l = (3 + ((t * 20 + i * 7) % 4)) * k; g.beginPath(); g.moveTo(ox, 4 * k); g.lineTo(ox, 4 * k + l); g.stroke(); }
    g.fillStyle = '#1E1140'; g.strokeStyle = '#7C4DFF'; g.lineWidth = 0.45 * k;
    // Ohren
    g.beginPath(); g.moveTo(-4.4 * k, -2 * k); g.lineTo(-4 * k, -6.8 * k); g.lineTo(-1.2 * k, -3.6 * k); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(4.4 * k, -2 * k); g.lineTo(4 * k, -6.8 * k); g.lineTo(1.2 * k, -3.6 * k); g.closePath(); g.fill(); g.stroke();
    // Kopf
    g.beginPath(); g.ellipse(0, 0, 5.4 * k, 4.4 * k, 0, 0, 7); g.fill(); g.stroke();
    // Brille
    g.strokeStyle = '#5AA2FF'; g.lineWidth = 0.5 * k;
    g.beginPath(); g.arc(-2.1 * k, -0.2 * k, 1.7 * k, 0, 7); g.moveTo(3.8 * k, -0.2 * k); g.arc(2.1 * k, -0.2 * k, 1.7 * k, 0, 7); g.stroke();
    g.fillStyle = '#6FF3FF';
    g.beginPath(); g.arc(-2.1 * k, -0.2 * k, 0.6 * k, 0, 7); g.arc(2.1 * k, -0.2 * k, 0.6 * k, 0, 7); g.fill();
    // Halsband mit Glöckchen
    g.strokeStyle = '#5AA2FF'; g.lineWidth = 0.7 * k;
    g.beginPath(); g.moveTo(-3.4 * k, 3.6 * k); g.quadraticCurveTo(0, 5 * k, 3.4 * k, 3.6 * k); g.stroke();
    g.fillStyle = '#FFD36E'; g.beginPath(); g.arc(0, 4.8 * k, 0.8 * k, 0, 7); g.fill();
    g.restore();
  }
  function label(text, x, y, col, align = 'left') {
    g.save();
    g.font = `800 ${Math.round(Math.max(10, s * 3))}px ${font}`;
    g.textAlign = align; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = theme === 'lila' ? 'rgba(10,5,30,.85)' : 'rgba(255,255,255,.85)';
    g.strokeText(text, x, y);
    g.fillStyle = col;
    g.fillText(text, x, y);
    g.restore();
  }
  function render() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const m = camY / U;
    const [top, bot] = skyAt(theme, m + viewH / U / 2);
    g.fillStyle = grads(`${top}|${bot}|${H}`, () => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, top); gr.addColorStop(1, bot);
      return gr;
    });
    g.fillRect(0, 0, W, H);
    // Sterne (nachts immer, tagsüber erst weit oben)
    const starA = theme === 'lila' ? 1 : clamp((m - 380) / 200, 0, 1);
    if (starA > 0) {
      g.fillStyle = '#fff';
      const base = Math.floor(camY * 0.4 / 40);
      for (let c = base - 1; c < base + Math.ceil(viewH / 40) + 2; c++) {
        for (let i = 0; i < 4; i++) {
          const hx = hash(c * 13 + i), hy = hash(c * 29 + i * 7);
          const y = (c + hy) * 40, Y = H - (y - camY * 0.4) * s;
          g.globalAlpha = starA * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + c + i)));
          g.fillRect(hx * W, Y, Math.max(1.5, s * 0.45), Math.max(1.5, s * 0.45));
        }
      }
      g.globalAlpha = 1;
    }
    // Hintergrundwolken (Baby, unten) bzw. Neon-Schimmer
    if (theme === 'baby' && m < 520) {
      const base = Math.floor(camY * 0.5 / 70);
      for (let c = base - 1; c < base + Math.ceil(viewH / 70) + 2; c++) {
        const hx = hash(c * 17 + 3), y = c * 70 + hash(c * 5) * 30;
        const Y = H - (y - camY * 0.5) * s;
        g.globalAlpha = 0.45 * (1 - clamp((m - 380) / 140, 0, 1));
        cloudRaw(hx * W, Y, (16 + hash(c) * 14) * s);
      }
      g.globalAlpha = 1;
    }
    // Regenbogen in der Regenbogen-Zone (Baby)
    if (theme === 'baby') {
      const ry = 330 * U, Y = sy(ry);
      if (Y > -W && Y < H + W) {
        const cols = ['#FF9DCB', '#FFC48A', '#FFE27A', '#8EE6C1', '#8FD3FF', '#C3A6FF'];
        g.save(); g.globalAlpha = 0.5; g.lineWidth = s * 2.4;
        cols.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(W * 0.5, Y + W * 0.6, W * 0.62 - i * s * 2.4, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); });
        g.restore();
      }
    }
    // Höhen-Striche
    const step = 25 * U;
    for (let y = Math.ceil(camY / step) * step; y < camY + viewH; y += step) {
      if (y <= 0) continue;
      const Y = sy(y);
      g.fillStyle = theme === 'lila' ? 'rgba(255,255,255,.35)' : 'rgba(60,40,90,.28)';
      g.fillRect(0, Y, s * 3, 2);
      label(`${Math.round(y / U)} m`, s * 4, Y, theme === 'lila' ? 'rgba(255,255,255,.7)' : 'rgba(60,40,90,.6)');
    }
    // Eigener Rekord
    if (bestY && sy(bestY) > -20 && sy(bestY) < H + 20) {
      const Y = sy(bestY);
      g.save(); g.setLineDash([6, 6]); g.strokeStyle = PAL[me][1]; g.lineWidth = 2; g.globalAlpha = 0.7;
      g.beginPath(); g.moveTo(0, Y); g.lineTo(W, Y); g.stroke(); g.restore();
      label('Dein Rekord', W - s * 2, Y - s * 2.4, PAL[me][2], 'right');
    }
    // Tages-Hürde: Wimpelkette quer über den Himmel, darüber „+1 Punkt“
    if (hurdleY && sy(hurdleY) > -40 && sy(hurdleY) < H + 40) bunting(hurdleY, hurdleY / U);
    // die gerade geschaffte Hürde flattert noch kurz weg
    if (t - hurdleT < 0.9) { const y = hurdleY - hurdleStep; g.save(); g.globalAlpha = 1 - (t - hurdleT) / 0.9; bunting(y + (t - hurdleT) * 30, y / U, true); g.restore(); }
    // Welt
    const lo = camY - 20, hi = camY + viewH + 20;
    for (const p of world.plats) if (p.y >= lo && p.y <= hi) plat(p);
    for (const f of world.fish) if (f.y >= lo && f.y <= hi) fishAt(f);
    for (const f of world.foes) if (f.y >= lo && f.y <= hi) vacuum(f);
    // Ich
    const pa = dead === 'vacuum' ? 1 - P.squash : 1;
    if (boost > 0) oscar(P.x, P.y - 2.5);
    if (pa > 0.02) {
      heart(P.x, P.y, me, path, pa, P.squash * (dead === 'vacuum' ? 0 : 1), P.tilt + (dead === 'fall' ? (t - deadT) * 4 : 0));
      if (P.x < PW / 2) heart(P.x + 100, P.y, me, path, pa, P.squash, P.tilt);
      if (P.x > 100 - PW / 2) heart(P.x - 100, P.y, me, path, pa, P.squash, P.tilt);
    }
    // Wölkchen, Funken
    for (let i = puffs.length - 1; i >= 0; i--) {
      const q = puffs[i], age = t - q.t;
      if (age > 0.7) { puffs.splice(i, 1); continue; }
      const X = sx(q.x + q.vx * age), Y = sy(q.y + q.vy * age - 30 * age * age);
      g.globalAlpha = 1 - age / 0.7;
      g.fillStyle = q.c;
      g.beginPath(); g.arc(X, Y, s * (q.star ? 0.7 : 1.6) * (1 - age), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function bunting(y, m, done = false) {
    const Y = sy(y), sag = s * 3;
    const cols = ['#FF8FC7', '#FFD36E', '#8FD3FF', '#B996FF', '#8EE6C1'];
    g.save();
    // Schnur
    g.strokeStyle = theme === 'lila' ? 'rgba(255,255,255,.75)' : 'rgba(90,60,120,.55)';
    g.lineWidth = Math.max(1.5, s * 0.35);
    g.beginPath(); g.moveTo(0, Y); g.quadraticCurveTo(W / 2, Y + sag * 2, W, Y); g.stroke();
    // Wimpel
    const n = 11;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = k * W, yy = Y + sag * 2 * 2 * k * (1 - k) * 2 * 0.5 + Math.sin(t * 4 + i) * s * 0.3;
      if (theme === 'lila') glowShape(g, dpr, 'flag', x - s * 2.4, yy, s * 4.8, s * 4.2, cols[i % cols.length], 8, (c, k) => {
        c.scale(k, k); c.beginPath(); c.moveTo(0, 0); c.lineTo(s * 4.8, 0); c.lineTo(s * 2.4, s * 4.2); c.closePath(); c.fill();
      });
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(x - s * 2.4, yy); g.lineTo(x + s * 2.4, yy); g.lineTo(x, yy + s * 4.2); g.closePath(); g.fill();
    }
    // Schild in der Mitte
    const txt = done ? 'Geschafft!' : `${m} m · +${PW} ${PW === 1 ? 'Punkt' : 'Punkte'}`;
    g.font = `800 ${Math.round(Math.max(12, s * 3.4))}px ${font}`;
    const tw = g.measureText(txt).width + s * 5, th = Math.max(22, s * 6.2);
    g.fillStyle = theme === 'lila' ? 'rgba(20,10,50,.85)' : 'rgba(255,255,255,.92)';
    g.beginPath(); rr(W / 2 - tw / 2, Y - th - s * 1.4, tw, th, th / 2); g.fill();
    g.strokeStyle = '#FFC94D'; g.lineWidth = Math.max(1.5, s * 0.45); g.stroke();
    g.fillStyle = theme === 'lila' ? '#FFD36E' : '#B0670A';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, W / 2, Y - th / 2 - s * 1.4);
    g.restore();
  }
  function cloudRaw(X, Y, w) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(X, Y, w * 0.5, w * 0.18, 0, 0, 7);
    g.ellipse(X - w * 0.15, Y - w * 0.12, w * 0.22, w * 0.18, 0, 0, 7);
    g.ellipse(X + w * 0.12, Y - w * 0.16, w * 0.26, w * 0.22, 0, 0, 7);
    g.fill();
  }

  // ---------- Schleife ----------
  let raf = 0, last = 0, acc = 0, lastHud = '';
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (running && !paused) {
      if (!o.bot) watch.tick(now);
      acc += dt;
      while (acc >= STEP && !ended) { update(); acc -= STEP; }
    }
    render();
    const hud = `${Math.floor(maxY / U)}|${fish}|${meter}|${boost > 0 ? 1 : 0}|${hurdleY}`;
    if (hud !== lastHud) { lastHud = hud; o.onHud?.({ h: Math.floor(maxY / U), fish, meter, boost: boost > 0, hurdle: hurdleY / U }); }
  }
  raf = requestAnimationFrame(frame);

  return {
    go() { if (!running && !ended) { running = true; P.vy = JUMP; emit('hop'); } },
    pause() { if (running && !dead) paused = true; },
    resume() { paused = false; last = 0; },
    get paused() { return paused; },
    setTilt,
    stats: () => ({ h: Math.floor(maxY / U), fish, meter, t }),
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      inp.removeEventListener('pointerdown', down);
      inp.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('deviceorientation', orient);
      document.removeEventListener('visibilitychange', vis);
      cv.remove();
    },
  };
}
