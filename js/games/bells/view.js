// Glöckchenregen – Oberfläche. Ein Einzelspiel: Oscar wirft Wollknäuel durch ein Feld aus Halsband-Glöckchen.
// Zielen mit dem Finger (Vorschau der Flugbahn), loslassen = werfen. Rosa Glöckchen alle läuten → Level geschafft.
// Punkte für die Duell-Bilanz über die Tages-Hürde (hurdle.js): 20.000 Punkte in einem Lauf, dann 30.000 …
// Spielregeln und Physik: logic.js. Hier: Zeichnen (Canvas), Töne, Meldungen, Zeitlupe beim letzten rosa Glöckchen.
import { icon } from '../../art/icons.js';
import { mascot, setMood } from '../../art/mascots.js';
import { me, get, set, on } from '../../core/store.js';
import { nameOf, other, uid } from '../../core/util.js';
import { announce } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, celebrate } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { makeRng } from '../escape/rng.js';
import { glowDisc, gradCache } from '../glow.js';
import { shell } from '../common.js';
import { HURDLES, dayKey } from '../hurdle.js';
import { todayOf, todayHTML, award, resultLine, countUp, stageFrame, fmtNum, pts, dw, plusDuel } from '../solo-ui.js';
import { canvasDpr, frameWatch } from '../quality.js';
import { makeRun, botAim, W, H as FH, R, BR, LAUNCH, BASKET, BUCKETS, WHEEL, WHEEL_AT, basketX, aimVec, START_BALLS, LEVEL_BALLS } from './logic.js';

const HU = HURDLES.bells;
const RULES = [
  'Oscar wirft Wollknäuel. Zieh den Finger übers Feld zum Zielen – die gestrichelte Linie zeigt den Weg. Loslassen = werfen (oder Pfeiltasten und Leertaste).',
  'Jedes Glöckchen, das das Knäuel berührt, läutet und bringt Punkte: blau 10, rosa 100, gold 500. Je mehr rosa Glöckchen schon geläutet haben, desto höher der Multiplikator (bis ×10).',
  '🐟 <b>Goldenes Glöckchen:</b> Überraschung! Oscar teilt das Knäuel in zwei Hälften, macht es riesig oder schenkt dir ein Extra-Knäuel.',
  'Fällt das Knäuel in Oscars Körbchen unten, bekommst du es zurück. Alle rosa Glöckchen geläutet → Fieber-Körbchen mit bis zu 10.000 Punkten und das nächste Level (+3 Knäuel).',
  '<b>Tages-Hürde:</b> Schaffst du in einem Lauf 20.000 Punkte, bekommst du einen Punkt fürs Duell. Jede weitere Hürde liegt 10.000 höher – so oft du willst. Jeden Tag beginnt sie wieder bei 20.000. <b>Ab 90.000 zählt jede Hürde doppelt.</b>',
  '🎡 <b>Oscars Glücksrad:</b> Kommst du in einem Lauf auf 60.000 Punkte, darfst du einmal drehen und bekommst 1 bis 6 Knäuel dazu.',
];
const recKey = (p) => `bellsRecord_${p}`;
const qs = () => new URLSearchParams(location.search);

export function setup(root) {
  const p = me.get();
  const q = other(p);
  const { body, cleanup } = shell({ root, game: 'bells', rules: RULES, solo: true });
  let open = null;
  body.innerHTML = `
    <div class="setup stack gr-setup sg-setup">
      <div class="gr-hero" aria-hidden="true">
        <span class="gr-hero-osc">${mascot('kuro', 'happy', 'gr-osc')}</span>
        <svg class="gr-hero-path" viewBox="0 0 300 150" preserveAspectRatio="none"><path d="M150 30 Q 200 60 214 92 Q 226 70 250 118"/></svg>
        <span class="gr-yarn y1"></span>
        <i class="gr-b n" style="left:22%;top:58%"></i><i class="gr-b p" style="left:40%;top:74%"></i><i class="gr-b n" style="left:58%;top:52%"></i>
        <i class="gr-b p lit" style="left:70%;top:62%"></i><i class="gr-b g" style="left:84%;top:46%"></i><i class="gr-b n" style="left:30%;top:84%"></i>
        <span class="gr-hero-basket"></span>
      </div>
      <section class="sg-today" data-slot="today" aria-live="polite"></section>
      <ul class="sg-how">
        <li><span class="sg-how-ic">${icon('swap')}</span><span><b>Zielen und loslassen.</b> Die Linie zeigt, wo das Knäuel hinfliegt.</span></li>
        <li><span class="sg-how-ic pink">🔔</span><span><b>Alle rosa Glöckchen</b> läuten = Level geschafft. Je mehr läuten, desto mehr ×.</span></li>
        <li><span class="sg-how-ic fish">🐟</span><span><b>Goldenes Glöckchen:</b> Überraschung von Oscar!</span></li>
        <li><span class="sg-how-ic gold">🎡</span><span><b>Ab ${fmtNum(WHEEL_AT)} Punkten</b> darfst du einmal am Glücksrad drehen: 1 bis 6 Knäuel.</span></li>
        <li><span class="sg-how-ic gold">${icon('flag')}</span><span><b>${fmtNum(HU.first)} Punkte in einem Lauf</b> = 1 Punkt fürs Duell. Die nächste Hürde liegt ${fmtNum(HU.step)} höher. Ab ${fmtNum(HU.doubleAt)} zählt jede doppelt.</span></li>
      </ul>
      <p class="sg-rec" data-slot="rec"></p>
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const todayEl = body.querySelector('[data-slot="today"]');
  const recEl = body.querySelector('[data-slot="rec"]');
  function render() {
    todayEl.innerHTML = todayHTML(HU, p, q);
    const rec = get(recKey(p), 0) || 0;
    recEl.hidden = !rec;
    recEl.innerHTML = rec ? `${icon('crown')}<span>Dein Rekord: <b>${fmtNum(rec)}</b> Punkte</span>` : '';
  }
  render();
  body.querySelector('[data-a="start"]').addEventListener('click', () => { sfx.pop(); haptic(12); go(); });
  function go() { open = stage({ p, onClose: (again) => { open = null; render(); if (again) go(); } }); }
  const offs = [on('stats', () => { if (!open) render(); })];
  const onVis = () => { if (!document.hidden && !open) render(); };
  document.addEventListener('visibilitychange', onVis);
  return () => { open?.close(); offs.forEach((f) => f()); document.removeEventListener('visibilitychange', onVis); cleanup(); };
}

// Farben je Theme
function palette() {
  const lila = currentTheme() === 'lila';
  return lila
    ? { lila, bg0: '#0B0530', bg1: '#25105E', n: '#47E5FF', p: '#FF6FB5', g: '#FFE066', line: 'rgba(255,255,255,.7)', yarn: ['#FF6FB5', '#FFB3D9'], basket: '#7C4DFF', rim: '#47E5FF', text: '#fff', stroke: '#160B33' }
    : { lila, bg0: '#DDF0FF', bg1: '#FFE3F1', n: '#7CC8FF', p: '#FF7DBE', g: '#FFC94D', line: 'rgba(60,40,90,.55)', yarn: ['#FF5FA8', '#FFB3D9'], basket: '#C98A4B', rim: '#8B5A2B', text: '#fff', stroke: '#5A1E4B' };
}

// =====================================================================
// Glöckchen-Bühne (Vollbild, Canvas)
// =====================================================================
function stage({ p, onClose }) {
  const day = dayKey();
  const n0 = todayOf(HU, p, day).n;
  let got = 0, gotPts = 0; // Hürden und Duell-Punkte in diesem Lauf
  let nextH = HU.at(n0);
  const F = stageFrame({ cls: 'gr-stage', label: 'Glöckchenregen', p, help: 'Zielen und loslassen' });
  const isBot = qs().has('bellsbot');
  const seed = qs().get('bellsseed') || uid(8);
  const wheelTest = +qs().get('bellswheel') || 0; // Testhilfe: Glücksrad schon ab so vielen Punkten
  const S = makeRun(seed, wheelTest ? { wheelAt: wheelTest } : {});
  const botRnd = makeRng(`bot:${seed}`);
  const pal = palette();
  F.play.innerHTML = `
    <div class="gr-meta">
      <span class="gr-balls" aria-label="Knäuel übrig"><i class="gr-yarn"></i><b class="tnum">${S.balls}</b></span>
      <span class="gr-pink" aria-label="Rosa Glöckchen"><span class="gr-pink-bar"><i></i></span><b class="tnum"></b></span>
      <span class="gr-mult" aria-label="Multiplikator"><b class="tnum">×1</b></span>
    </div>
    <div class="gr-wrap">
      <div class="gr-field">
        <span class="gr-osc-wrap">${mascot('kuro', 'idle', 'gr-osc')}</span>
        <canvas class="gr-canvas" aria-label="Spielfeld mit Glöckchen. Pfeiltasten zum Zielen, Leertaste zum Werfen." role="img"></canvas>
        <span class="gr-level" aria-live="polite"></span>
      </div>
    </div>`;
  const field = F.play.querySelector('.gr-field');
  const wrap = F.play.querySelector('.gr-wrap');
  const cv = F.play.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const osc = F.play.querySelector('.gr-osc');
  const ballsEl = F.play.querySelector('.gr-balls b');
  const pinkEl = F.play.querySelector('.gr-pink');
  const multEl = F.play.querySelector('.gr-mult');
  const levelEl = F.play.querySelector('.gr-level');
  const FONT = getComputedStyle(F.el).fontFamily || 'sans-serif';
  let closed = false, started = false, paused = false, ended = false;
  let scale = 1, dpr = 1;
  let shown = 0; // angezeigter Punktestand
  // Effekte im Feld (in Feld-Einheiten)
  const pops = [];   // platzende Glöckchen nach dem Wurf
  const rings = [];  // Schallringe bei Treffern
  const texts = [];  // schwebende Punkte
  const trail = [];
  const ringT = new Map(); // Glöckchen-ID → Zeit des Läutens (Schwingen)
  let ts = 1, zoom = 1, zx = 50, zy = 75; // Zeitlupe und Zoom
  let feverT = 0, levelT = 0, holdSlow = 0;
  let now = 0;

  // ---------- Größe ----------
  function fit() {
    const r = wrap.getBoundingClientRect();
    const w = Math.max(120, Math.min(r.width - 8, (r.height - 4) * W / FH));
    field.style.width = `${w}px`;
    field.style.height = `${w * FH / W}px`;
    dpr = canvasDpr();
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(w * FH / W * dpr);
    scale = w / W;
    F.el.style.setProperty('--u', `${scale}px`);
  }
  const ro = new ResizeObserver(fit);
  ro.observe(wrap);
  fit();
  const watch = frameWatch(fit); // Sparmodus: ruckelt es, wird etwas weniger scharf gezeichnet

  // ---------- Anzeige oben ----------
  let lastMult = 1;
  function meta() {
    ballsEl.textContent = S.balls;
    const left = S.pinkLeft();
    pinkEl.querySelector('b').textContent = left;
    pinkEl.querySelector('.gr-pink-bar i').style.width = `${(S.pinkHit / S.pinkTotal) * 100}%`;
    pinkEl.setAttribute('aria-label', `Noch ${left} rosa Glöckchen`);
    const m = S.mult();
    multEl.querySelector('b').textContent = `×${m}`;
    multEl.dataset.m = m;
    if (m > lastMult) {
      multEl.classList.remove('bump'); void multEl.offsetWidth; multEl.classList.add('bump');
      F.say(`Multiplikator ×${m}!`, 'pass', 1400);
      sfx.sparkle();
    }
    lastMult = m;
    F.tryEl.innerHTML = `${icon('flag')}<span>Hürde ${fmtNum(nextH)}${HU.factor(nextH) === 2 ? ' (×2)' : ''} · noch <b class="tnum">${fmtNum(Math.max(0, nextH - S.score))}</b></span>`;
    levelEl.textContent = `Level ${S.level}`;
  }
  function scoreUp() {
    if (S.score !== shown) { countUp(F.scoreEl, shown, S.score, 300); shown = S.score; }
    while (S.score >= nextH) {
      award(HU, p, day, n0 + got);
      got++;
      const f = HU.factor(nextH), w = f * dw('bells');
      gotPts += w;
      F.got(gotPts);
      sfx.win(); haptic([20, 40, 20]);
      F.say(`${fmtNum(nextH)} geschafft! ${plusDuel('bells', f)}`, 'pass', 2400);
      announce(`Hürde ${fmtNum(nextH)} geschafft. ${w === 1 ? 'Ein Punkt' : `${w} Punkte`} für ${nameOf(p)}.`);
      if (motionOK()) { const r = field.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.3, { count: 30 }); }
      nextH = HU.at(n0 + got);
    }
  }
  meta();

  // ---------- Ereignisse aus der Physik ----------
  const toPx = (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + ((x - zx) * zoom + zx) * scale, r.top + ((y - zy) * zoom + zy) * scale]; };
  function handle(evs) {
    for (const e of evs) {
      if (e.k === 'hit') {
        ringT.set(e.bell.id, now);
        rings.push({ x: e.x, y: e.y, t: now, c: pal[e.kind] });
        texts.push({ x: e.x, y: e.y - 4, t: now, s: `+${fmtNum(e.pts)}`, big: e.kind !== 'n' });
        sfx.bell(e.n - 1, e.kind === 'g');
        haptic(e.kind === 'n' ? 3 : 8);
        if (e.kind === 'p') setMood(osc, 'happy', 700);
      } else if (e.k === 'gold') {
        sfx.fish(); setTimeout(() => sfx.meow(), 120); haptic([10, 30, 10]);
        setMood(osc, 'cheer', 1500);
        F.say(e.power === 'multi' ? '🐟 Zwei Hälften!' : e.power === 'big' ? '🐟 Riesen-Knäuel!' : '🐟 Extra-Knäuel! +1', 'fish', 1800);
        if (motionOK()) { const [x, y] = toPx(e.x, e.y); burst(x, y, { count: 18, colors: ['#FFD36E', '#FFB347', '#fff'] }); }
      } else if (e.k === 'basket') {
        sfx.pop(); sfx.meow(); haptic([10, 20, 10]);
        F.say('Ins Körbchen! Knäuel zurück 🐾', 'good', 1500);
        texts.push({ x: e.x, y: BASKET.y - 6, t: now, s: '+1 Knäuel', big: true });
      } else if (e.k === 'wall') sfx.wall();
      else if (e.k === 'stuck') sfx.puff();
      else if (e.k === 'fever') {
        feverT = now; holdSlow = now + 0.9;
        sfx.fever(); haptic([30, 40, 30, 40, 60]);
        setMood(osc, 'cheer', 3000);
        F.say('Alle rosa Glöckchen! Fieber! 🎉', 'pass', 2600);
        if (motionOK()) { const [x, y] = toPx(e.x, e.y); burst(x, y, { count: 40, speed: [200, 560] }); }
      } else if (e.k === 'bucket') {
        sfx.win(); haptic([20, 30, 40]);
        texts.push({ x: e.x, y: FH - 12, t: now, s: `+${fmtNum(e.pts)}`, big: true, huge: true });
        if (motionOK()) { const [x, y] = toPx(e.x, FH - 6); burst(x, y, { count: 30, angle: -Math.PI / 2, spread: 0.8 }); }
      } else if (e.k === 'shotEnd') {
        // die geläuteten Glöckchen platzen nacheinander
        e.lit.forEach((id, i) => { const b = S.bells[id]; if (b) pops.push({ x: b.x, y: b.y, kind: b.kind, t: now + i * 0.05 }); });
        if (e.bonus) F.say(`Glöckchen-Kaskade! +${fmtNum(e.bonus)}`, 'good', 1800);
        if (e.mercy) { F.say('Daneben? Oscar wirft das Knäuel zurück 🐾', 'oscar', 2000); sfx.meow(); }
        if (!e.n && !e.mercy) setMood(osc, 'sad', 900);
      } else if (e.k === 'level') {
        levelT = now;
        sfx.unlock();
        setTimeout(() => { if (!closed) { F.say(`Level ${S.level}! +${LEVEL_BALLS} Knäuel`, 'pass', 2000); sfx.sparkle(); } }, 300);
        lastMult = 1;
      } else if (e.k === 'wheel') {
        setTimeout(openWheel, isBot && !wheelTest ? 0 : 1300);
      } else if (e.k === 'over') {
        ended = true;
        setMood(osc, 'sad');
        setTimeout(() => showResult('empty'), 900);
      }
    }
    if (evs.length) { meta(); scoreUp(); }
  }

  // ---------- Zeichnen ----------
  let bgCache = null, bgKey = '';
  function background() {
    const key = `${cv.width}x${cv.height}`;
    if (bgCache && bgKey === key) return bgCache;
    bgKey = key;
    const c = document.createElement('canvas');
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, c.height);
    gr.addColorStop(0, pal.bg0); gr.addColorStop(1, pal.bg1);
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    const rng = makeRng('bg');
    g.fillStyle = pal.lila ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.55)';
    for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rng() * c.width, rng() * c.height, (pal.lila ? 0.6 : 1.4) * dpr * (0.5 + rng()), 0, Math.PI * 2); g.fill(); }
    bgCache = c;
    return c;
  }
  const grads = gradCache(); // Glanz-Verlauf je Farbe nur einmal bauen
  let unit = 1; // echte Pixel pro Spiel-Einheit im aktuellen Bild (wegen Zoom)
  function bellPath(r) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
  function drawBell(b, a = 1, sc = 1) {
    const col = pal[b.kind] || pal.n;
    const t = ringT.get(b.id);
    const sw = t != null ? Math.sin((now - t) * 28) * Math.exp(-(now - t) * 4) * 0.45 : 0;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(sw);
    ctx.scale(sc, sc);
    ctx.globalAlpha = a;
    const r = BR;
    if (b.kind === 'g' || b.lit) {
      ctx.fillStyle = b.lit ? 'rgba(255,255,255,.55)' : 'rgba(255,211,110,.35)';
      ctx.beginPath(); ctx.arc(0, 0, r * (b.kind === 'g' && !b.lit ? 1.6 + Math.sin(now * 5) * 0.15 : 1.55), 0, Math.PI * 2); ctx.fill();
    }
    // Aufhänger
    ctx.strokeStyle = col; ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.arc(0, -r - 0.5, 0.75, 0, Math.PI * 2); ctx.stroke();
    // Kugel mit Glanz
    ctx.fillStyle = grads(`${col}|${b.lit ? 1 : 0}`, () => {
      const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
      gr.addColorStop(0, '#fff');
      gr.addColorStop(0.35, b.lit ? '#fff' : col);
      gr.addColorStop(1, col);
      return gr;
    });
    if (pal.lila) glowDisc(ctx, unit * sc, r, col, (b.lit ? 18 : 8) * dpr); // Leuchten (vorgemalt statt shadowBlur)
    bellPath(r); ctx.fill();
    // Band und Schlitz
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 0.35;
    ctx.beginPath(); ctx.moveTo(-r * 0.92, -r * 0.15); ctx.quadraticCurveTo(0, r * 0.12, r * 0.92, -r * 0.15); ctx.stroke();
    ctx.lineWidth = 0.45;
    ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.lineTo(0, r * 0.85); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.arc(0, r * 0.35, 0.42, 0, Math.PI * 2); ctx.fill();
    if (b.kind === 'g' && !b.lit) { ctx.font = `${r * 1.15}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🐟', 0, -r * 0.15); }
    ctx.restore();
  }
  function drawYarn(x, y, r, spin = 0, half = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    if (half) { // Hälfte: nur ein Halbkreis, etwas größer gezeichnet, damit man sie gut erkennt
      r *= 1.35;
      ctx.translate(half * -r * 0.4, 0);
      ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, half < 0); ctx.closePath(); ctx.clip();
    }
    if (pal.lila && !half) glowDisc(ctx, unit, r, pal.yarn[0], 12 * dpr);
    ctx.fillStyle = pal.yarn[0];
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.yarn[1]; ctx.lineWidth = r * 0.18;
    for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * (0.35 + Math.abs(k)), k * 2, 0, Math.PI * 2); ctx.stroke(); }
    if (half) { ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.3; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke(); } // Schnittkante
    ctx.restore();
  }
  function draw() {
    const W2 = cv.width, H2 = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(background(), 0, 0);
    const s = scale * dpr;
    unit = s * zoom;
    ctx.setTransform(s * zoom, 0, 0, s * zoom, s * (zx - zx * zoom), s * (zy - zy * zoom));
    // Fieber-Körbchen oder Oscars Körbchen
    if (S.fever) {
      const bw = W / BUCKETS.length;
      BUCKETS.forEach((v, i) => {
        ctx.fillStyle = i % 2 ? (pal.lila ? 'rgba(255,111,181,.35)' : 'rgba(255,125,190,.45)') : (pal.lila ? 'rgba(71,229,255,.3)' : 'rgba(124,200,255,.5)');
        if (v === Math.max(...BUCKETS)) ctx.fillStyle = pal.lila ? 'rgba(255,224,102,.5)' : 'rgba(255,201,77,.7)';
        ctx.fillRect(i * bw + 0.4, FH - 7, bw - 0.8, 7);
        ctx.fillStyle = pal.lila ? '#fff' : '#3A1F5C';
        ctx.font = `bold 2.6px ${FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(fmtNum(v), i * bw + bw / 2, FH - 3.4);
      });
    } else {
      const bx = basketX(S.t), w = BASKET.w;
      ctx.fillStyle = pal.basket;
      ctx.beginPath();
      ctx.moveTo(bx - w / 2, BASKET.y); ctx.lineTo(bx + w / 2, BASKET.y);
      ctx.lineTo(bx + w / 2 - 1.5, FH + 1); ctx.lineTo(bx - w / 2 + 1.5, FH + 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 0.4;
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(bx - w / 2 + i * w / 6, BASKET.y + 0.4); ctx.lineTo(bx - w / 2 + i * w / 6 - 0.2, FH); ctx.stroke(); }
      ctx.strokeStyle = pal.rim; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx - w / 2 - 0.4, BASKET.y); ctx.lineTo(bx + w / 2 + 0.4, BASKET.y); ctx.stroke();
      ctx.font = '3.2px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🐾', bx, BASKET.y + 2.6);
    }
    // Zielhilfe
    if (S.phase === 'aim' && started && !paused) {
      const pv = S.preview();
      ctx.fillStyle = pal.line;
      pv.pts.forEach(([x, y], i) => { if (i % 2) return; ctx.globalAlpha = Math.max(0.15, 1 - i / pv.pts.length); ctx.beginPath(); ctx.arc(x, y, 0.55, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      if (pv.hit) { ctx.strokeStyle = pal.line; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(pv.hit.x, pv.hit.y, BR + 1.3, 0, Math.PI * 2); ctx.stroke(); }
      const v = aimVec(S.aim);
      drawYarn(LAUNCH.x + v.x * 3, LAUNCH.y + v.y * 3, R, 0);
    }
    // Glöckchen
    for (const b of S.bells) if (b.alive) drawBell(b);
    // platzende Glöckchen
    for (let i = pops.length - 1; i >= 0; i--) {
      const q = pops[i], k = (now - q.t) / 0.35;
      if (k < 0) { drawBell({ ...q, id: -1, lit: true }); continue; }
      if (k > 1) { pops.splice(i, 1); continue; }
      drawBell({ ...q, id: -1, lit: true }, 1 - k, 1 + k * 0.8);
    }
    // Schallringe
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i], k = (now - q.t) / 0.45;
      if (k > 1) { rings.splice(i, 1); continue; }
      ctx.strokeStyle = q.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(q.x, q.y, BR + k * 6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Spur und Knäuel
    for (let i = 0; i < trail.length; i++) {
      const q = trail[i];
      ctx.globalAlpha = (i / trail.length) * 0.35;
      ctx.fillStyle = pal.yarn[1];
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const b of S.flying) drawYarn(b.x, b.y, b.r, (b.x + b.y) * (b.half ? 0.1 : 0.25), b.half);
    // schwebende Punkte
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = texts.length - 1; i >= 0; i--) {
      const q = texts[i], k = (now - q.t) / 1.0;
      if (k > 1) { texts.splice(i, 1); continue; }
      ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.font = `900 ${q.huge ? 6 : q.big ? 3.6 : 2.6}px ${FONT}`;
      ctx.lineWidth = 0.9; ctx.strokeStyle = pal.stroke; ctx.lineJoin = 'round';
      ctx.strokeText(q.s, q.x, q.y - k * 6);
      ctx.fillStyle = q.huge ? '#FFD36E' : '#fff';
      ctx.fillText(q.s, q.x, q.y - k * 6);
    }
    ctx.globalAlpha = 1;
    // Fieber: Lichtstrahlen vom Rand
    if (S.fever && motionOK()) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const k = Math.min(1, (now - feverT) / 0.4);
      ctx.fillStyle = `rgba(255, 211, 110, ${0.12 * k + Math.sin(now * 8) * 0.04})`;
      ctx.fillRect(0, 0, W2, H2);
    }
    void H2;
  }

  // ---------- Schleife ----------
  let raf = 0, last = 0;
  const fast = Math.max(1, Math.min(10, +(qs().get('bellsfast') || 1)));
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const real = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    if (closed || paused) return;
    now += real;
    // Testhilfe: der Bot zielt (immer gleich zu einem Startwert) und wirft sofort
    if (isBot && started && F.over.hidden && S.phase === 'aim' && !ended) { S.setAim(botAim(S, 20, botRnd)); throwIt(); }
    // Zeitlupe und Zoom kurz vor dem letzten rosa Glöckchen
    const f = isBot ? null : S.focus();
    const slow = (f || now < holdSlow) && motionOK();
    const tsT = slow ? 0.22 : 1;
    ts += (tsT - ts) * (slow ? 0.25 : 0.08);
    const zT = slow && f ? 1.55 : 1;
    zoom += (zT - zoom) * 0.08;
    if (f) { zx += (f.x - zx) * 0.1; zy += (f.y - zy) * 0.1; }
    else if (zoom < 1.02) { zx += (50 - zx) * 0.1; zy += (75 - zy) * 0.1; }
    if (!started) { draw(); return; } // vor dem Countdown-Ende steht alles still (auch das Körbchen)
    if (!isBot) watch.tick(t);
    const dt = isBot ? (1 / 60) * fast : real * ts;
    const evs = S.step(dt);
    if (evs.length) handle(evs);
    for (const b of S.flying) { trail.push({ x: b.x, y: b.y, r: b.r }); }
    while (trail.length > 14 * Math.max(1, S.flying.length)) trail.shift();
    if (S.phase !== 'fly' && trail.length) trail.splice(0, 2);
    draw();
  }
  raf = requestAnimationFrame(loop);

  // ---------- Zielen und Werfen ----------
  function aimAt(clientX, clientY) {
    const r = cv.getBoundingClientRect();
    const x = ((clientX - r.left) / scale - zx) / zoom + zx;
    const y = ((clientY - r.top) / scale - zy) / zoom + zy;
    S.setAim(Math.atan2(y - LAUNCH.y, x - LAUNCH.x));
  }
  function throwIt() {
    if (!started || paused || S.phase !== 'aim' || ended) return;
    if (S.shoot()) {
      sfx.toss(); haptic(10);
      setMood(osc, 'happy', 600);
      meta();
    }
  }
  let down = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!started || paused || S.phase !== 'aim' || isBot) return;
    e.preventDefault();
    cv.setPointerCapture?.(e.pointerId);
    down = { id: e.pointerId, type: e.pointerType };
    aimAt(e.clientX, e.clientY);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!started || paused || S.phase !== 'aim' || isBot) return;
    if (down && e.pointerId === down.id) aimAt(e.clientX, e.clientY);
    else if (e.pointerType === 'mouse') aimAt(e.clientX, e.clientY);
  });
  const up = (e) => {
    if (!down || e.pointerId !== down.id) return;
    down = null;
    if (e.type === 'pointercancel') return;
    aimAt(e.clientX, e.clientY);
    throwIt();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  F.el.addEventListener('keydown', (e) => {
    if (!started || !F.over.hidden) return;
    const step = (e.shiftKey ? 0.3 : 1.5) * Math.PI / 180;
    if (e.key === 'ArrowLeft') { e.preventDefault(); S.setAim(S.aim + step); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); S.setAim(S.aim - step); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); throwIt(); }
  });

  // ---------- Oscars Glücksrad (einmal pro Lauf ab 60.000 Punkten) ----------
  const WCOL = ['#FF7DBE', '#7CC8FF', '#FFC94D', '#B79CFF', '#7FDDB0', '#FF9E6B'];
  const SEG = 360 / WHEEL.length;
  function wheelSVG() {
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(100 + Math.cos(a) * r).toFixed(2)} ${(100 + Math.sin(a) * r).toFixed(2)}`; };
    return `<svg viewBox="0 0 200 200" aria-hidden="true">${WHEEL.map((n, i) => {
      const [tx, ty] = pt(i * SEG, 64).split(' ');
      return `<path d="M100 100 L${pt((i - 0.5) * SEG, 96)} A96 96 0 0 1 ${pt((i + 0.5) * SEG, 96)} Z" fill="${WCOL[i]}" stroke="#fff" stroke-width="3"/>
        <text x="${tx}" y="${ty}" transform="rotate(${i * SEG} ${tx} ${ty})" text-anchor="middle" dominant-baseline="central">${n}</text>`;
    }).join('')}</svg>`;
  }
  function openWheel() {
    if (closed || paused || ended || S.phase !== 'wheel' || !F.over.hidden) return;
    if (isBot && !wheelTest) { S.spin(); meta(); return; }
    sfx.unlock(); haptic([20, 30, 40]);
    setMood(osc, 'cheer', 3000);
    F.card(`<h2>Oscars Glücksrad</h2><p class="soft" data-slot="wheel" aria-live="polite">${fmtNum(S.wheelAt)} Punkte geschafft! Dreh für 1 bis 6 Knäuel.</p>
      <div class="gr-wheel"><i class="gr-wheel-pin"></i><div class="gr-wheel-disc">${wheelSVG()}</div><span class="gr-wheel-hub">🐾</span></div>
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="spin">${icon('refresh')}<span>Drehen</span></button></div>`);
  }
  function spinWheel(btn) {
    const res = S.spin(); // sofort gutgeschrieben – das Drehen ist nur Schau
    if (!res) return;
    btn.disabled = true;
    const disc = F.over.querySelector('.gr-wheel-disc');
    const ms = motionOK() ? 3600 : 0;
    const wobble = (Math.random() - 0.5) * SEG * 0.6;
    disc.style.transition = ms ? `transform ${ms}ms cubic-bezier(.12, .7, .12, 1)` : 'none';
    disc.style.transform = `rotate(${(ms ? 360 * 5 : 0) - res.i * SEG + wobble}deg)`;
    if (ms) for (let i = 0; i < 16; i++) setTimeout(() => { if (!closed) { sfx.tick(); haptic(4); } }, 2900 * (i / 16) ** 1.9);
    setTimeout(() => {
      if (closed) return;
      sfx.win(); haptic([20, 40, 20, 40, 60]);
      F.over.querySelector('[data-slot="wheel"]').innerHTML = `<b class="gr-wheel-win">+${res.n} Knäuel!</b>`;
      btn.dataset.a = 'wheel-ok';
      btn.disabled = false;
      btn.innerHTML = `${icon('next')}<span>Weiterspielen</span>`;
      btn.focus({ preventScroll: true });
      meta();
      if (motionOK()) { const r = F.over.querySelector('.gr-wheel').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { count: 36 }); }
    }, ms + 100);
  }

  // ---------- Pause, Ergebnis ----------
  function showPause() {
    if (closed || !F.over.hidden || !started || ended) return;
    paused = true;
    F.card(`<h2>Pause</h2><p class="soft">${got ? `Schon ${gotPts === 1 ? 'ein Punkt' : gotPts + ' Punkte'} fürs Duell in diesem Lauf – sie sind sicher.` : 'Oscar putzt sich kurz die Pfoten.'}</p>
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="go">${icon('next')}<span>Weiterspielen</span></button>
      <button class="btn quiet block" type="button" data-a="end">${icon('flag')}<span>Lauf beenden</span></button></div>`);
  }
  F.el.querySelector('.sg-pause').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); showPause(); });
  F.over.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') { F.hideCard(); paused = false; last = 0; F.el.focus({ preventScroll: true }); if (S.phase === 'wheel') openWheel(); }
    else if (a === 'spin') spinWheel(e.target.closest('button'));
    else if (a === 'wheel-ok') { sfx.pop(); F.hideCard(); F.el.focus({ preventScroll: true }); }
    else if (a === 'end') showResult('stop');
    else if (a === 'again') { sfx.pop(); close(true); }
    else if (a === 'close') close(false);
  });
  function showResult(why) {
    if (closed) return;
    ended = true; paused = true;
    const allTime = get(recKey(p), 0) || 0;
    const isRec = S.score > allTime && S.score > 0;
    if (isRec) set(recKey(p), S.score);
    const t = todayOf(HU, p, day);
    F.card(`
      <p class="sg-res-k">${why === 'stop' ? 'Lauf beendet' : 'Keine Knäuel mehr'}</p>
      <p class="sg-res-h"><b class="tnum">${fmtNum(S.score)}</b><span>Punkte</span></p>
      ${resultLine(gotPts, S.score, t.next)}
      ${isRec ? `<p class="sg-res-all">${icon('crown')}<span>Neuer Rekord!</span></p>` : allTime ? `<p class="soft">Dein Rekord: ${fmtNum(allTime)}</p>` : ''}
      <p class="soft">Level ${S.level}${S.levels ? ` · ${S.levels} geschafft` : ''} · bester Wurf ${fmtNum(S.bestShot)}</p>
      <p class="sg-res-day">Heute: <b>${t.pts * dw('bells')}</b> ${pts(t.pts * dw('bells'))} fürs Duell · nächste Hürde <b>${fmtNum(t.next)}</b></p>
      <div class="sg-res-acts">
        <button class="btn primary big block" type="button" data-a="again">${icon('refresh')}<span>Nochmal spielen</span></button>
        <button class="btn quiet block" type="button" data-a="close">${icon('check')}<span>Fertig</span></button>
      </div>`, got || isRec ? 'rec' : '');
    if ((got || isRec) && motionOK()) setTimeout(() => celebrate(), 200);
  }
  function close(again = false) {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    F.remove();
    onClose?.(again);
  }

  (async () => {
    if (!(await F.countdown(() => closed, ['3', '2', '1', 'Los!']))) return;
    started = true;
    F.el.tabIndex = -1;
    F.el.focus({ preventScroll: true });
    announce(`Level 1. ${S.pinkTotal} rosa Glöckchen, ${START_BALLS} Knäuel.`);
  })();
  return { close: () => close(false) };
}

// Den Glöckchenregen gibt es nur allein – alte Links führen zum Start
export function play() {
  nav('#/neu/bells', { replace: true });
  return () => {};
}
