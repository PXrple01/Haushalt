// Flatterherz – Oberfläche. Ein Einzelspiel: Tippen = flattern. Deine Herzhälfte fliegt mit kleinen Flügeln durch
// die Lücken zwischen Kratzbaum-Säulen, vom Abendrot bis zum Mond. Ein Tor = ein Punkt im Flug.
// Punkte für die Duell-Bilanz über die Tages-Hürde (hurdle.js): 16 Tore in einem Flug, dann 24, 32 …
// Sofort nochmal: Nach dem Absturz startet ein Tippen auf „Nochmal fliegen“ direkt den nächsten Flug.
// Regeln und Physik: logic.js. Hier: Zeichnen (Canvas), Töne, Meldungen, Zeitlupe beim Absturz.
import { icon } from '../../art/icons.js';
import { mascot, setMood } from '../../art/mascots.js';
import { HEART } from '../../art/heart.js';
import { me, get, set, on } from '../../core/store.js';
import { nameOf, other, uid } from '../../core/util.js';
import { announce } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, celebrate, shake } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { makeRng } from '../escape/rng.js';
import { glowShape, gradCache } from '../glow.js';
import { shell } from '../common.js';
import { HURDLES, dayKey } from '../hurdle.js';
import { todayOf, todayHTML, award, resultLine, stageFrame, fmtNum, pts, dw, plusDuel } from '../solo-ui.js';
import { canvasDpr, frameWatch } from '../quality.js';
import { makeRun, makeBot, gapY, W, H as FH, PX, PR, FLOOR, POST, SHIELD_EVERY } from './logic.js';

const HU = HURDLES.flap;
const RULES = [
  'Tippen (oder Leertaste) = flattern. Sonst fällt deine Herzhälfte. Flieg durch die Lücken zwischen den Kratzbaum-Säulen – jede Lücke ist ein Tor.',
  '<b>Perfekt:</b> Mitten durch die Lücke! Fünf Perfekte am Stück schenken dir eine Schutzblase – ein Zusammenstoß ist dann frei.',
  '🐟 <b>Fische</b> schweben nah am Rand der Lücke. Drei Fische → Oscar bekommt Zoomies und trägt dich durch die nächsten drei Tore.',
  '<b>Tages-Hürde:</b> Schaffst du in einem Flug 16 Tore, bekommst du einen Punkt fürs Duell. Jede weitere Hürde liegt 8 Tore weiter (24, 32, 40 …) – so oft du willst. Jeden Tag beginnt sie wieder bei 16.',
  'Je weiter du kommst, desto enger und schneller wird es – und irgendwann wackeln die Säulen.',
];
const recKey = (p) => `flapRecord_${p}`;
const qs = () => new URLSearchParams(location.search);

const heartSVG = (p, cls = '') => `<svg class="${cls}" viewBox="${p === 'jos' ? '8 12 140 200' : '100 12 140 200'}" aria-hidden="true"><path d="${p === 'jos' ? HEART.left : HEART.right}"/></svg>`;

export function setup(root) {
  const p = me.get();
  const q = other(p);
  const { body, cleanup } = shell({ root, game: 'flap', rules: RULES, solo: true });
  let open = null;
  body.innerHTML = `
    <div class="setup stack fl-setup sg-setup ${p}">
      <div class="fl-hero" aria-hidden="true">
        <span class="fl-post t a"></span><span class="fl-post b a"></span>
        <span class="fl-post t c"></span><span class="fl-post b c"></span>
        <span class="fl-fish">🐟</span>
        <span class="fl-flyer"><i class="fl-wing"></i>${heartSVG(p, 'fl-heart')}</span>
        <span class="fl-dots"><i></i><i></i><i></i><i></i></span>
        <span class="fl-ground"></span>
      </div>
      <section class="sg-today" data-slot="today" aria-live="polite"></section>
      <ul class="sg-how">
        <li><span class="sg-how-ic">👆</span><span><b>Tippen = flattern.</b> Flieg durch die Lücken – jede ist ein Tor.</span></li>
        <li><span class="sg-how-ic sparkle">${icon('sparkle')}</span><span><b>Mitten durch</b> = Perfekt. 5 am Stück schenken dir eine Schutzblase.</span></li>
        <li><span class="sg-how-ic fish">🐟</span><span><b>Drei Fische</b> – Oscar trägt dich durch drei Tore.</span></li>
        <li><span class="sg-how-ic gold">${icon('flag')}</span><span><b>${HU.first} Tore in einem Flug</b> = 1 Punkt fürs Duell. Die nächste Hürde liegt ${HU.step} Tore weiter.</span></li>
      </ul>
      <p class="sg-rec" data-slot="rec"></p>
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const todayEl = body.querySelector('[data-slot="today"]');
  const recEl = body.querySelector('[data-slot="rec"]');
  function render() {
    todayEl.innerHTML = todayHTML(HU, p, q, 'Tore');
    const rec = get(recKey(p), 0) || 0;
    recEl.hidden = !rec;
    recEl.innerHTML = rec ? `${icon('crown')}<span>Dein Rekord: <b>${rec}</b> ${rec === 1 ? 'Tor' : 'Tore'}</span>` : '';
  }
  render();
  body.querySelector('[data-a="start"]').addEventListener('click', () => { sfx.pop(); haptic(12); go(); });
  function go() { open = stage({ p, onClose: () => { open = null; render(); } }); }
  const offs = [on('stats', () => { if (!open) render(); })];
  const onVis = () => { if (!document.hidden && !open) render(); };
  document.addEventListener('visibilitychange', onVis);
  return () => { open?.close(); offs.forEach((f) => f()); document.removeEventListener('visibilitychange', onVis); cleanup(); };
}

// Himmel je Bereich (oben, unten) und Theme
const SKY = {
  baby: { abend: ['#FFB3CF', '#FFE6B8'], wolken: ['#8FCBFF', '#E3F3FF'], polar: ['#7FD9D0', '#CDB8FF'], sterne: ['#3B2A7A', '#9C7BE6'], mond: ['#1B1440', '#4A3A8C'] },
  lila: { abend: ['#2A0B3D', '#7A2366'], wolken: ['#0F1F45', '#25407F'], polar: ['#04201F', '#145C55'], sterne: ['#05030F', '#22104F'], mond: ['#000000', '#1C1240'] },
};
const mix = (a, b, k) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

// =====================================================================
// Flug-Bühne (Vollbild, Canvas). Mehrere Flüge hintereinander ohne Umweg über den Startbildschirm.
// =====================================================================
function stage({ p, onClose }) {
  const day = dayKey();
  const isBot = qs().has('flapbot');
  const lila = currentTheme() === 'lila';
  const F = stageFrame({ cls: 'fl-stage', label: 'Flatterherz', p, help: 'Tippen zum Losfliegen' });
  F.el.querySelector('.sg-count').textContent = '';
  F.play.innerHTML = `
    <div class="fl-meta">
      <span class="fl-fishes" aria-label="Fische für Oscar"><i></i><i></i><i></i></span>
      <span class="fl-chain" aria-label="Perfekt-Serie"><b>Perfekt</b><span class="fl-pips">${'<i></i>'.repeat(SHIELD_EVERY)}</span></span>
    </div>
    <div class="fl-wrap"><div class="fl-field">
      <canvas class="fl-canvas" role="img" aria-label="Flugfeld. Tippen oder Leertaste zum Flattern."></canvas>
      <span class="fl-osc-wrap" hidden>${mascot('kuro', 'cheer', 'fl-osc')}</span>
    </div></div>`;
  const field = F.play.querySelector('.fl-field');
  const wrap = F.play.querySelector('.fl-wrap');
  const cv = F.play.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const oscWrap = F.play.querySelector('.fl-osc-wrap');
  const fishEls = [...F.play.querySelectorAll('.fl-fishes i')];
  const chainEl = F.play.querySelector('.fl-chain');
  const pipEls = [...F.play.querySelectorAll('.fl-pips i')];
  const startEl = F.el.querySelector('.sg-start');
  const FONT = getComputedStyle(F.el).fontFamily || 'sans-serif';
  const heartPath = new Path2D(p === 'jos' ? HEART.left : HEART.right);
  const pc = p === 'jos' ? '#FF5FA8' : '#8B5CFF';
  let closed = false, scale = 1, dpr = 1;

  // ---------- ein Flug ----------
  let PW = 1; // Duell-Punkte je Hürde (Spiel des Tages: 2)
  let S, bot, n0, got, nextH, best, seed, deadT = 0, slowT = 0, shownCard = false;
  const parts = [], texts = [], rings = [];
  function newRun() {
    seed = qs().get('flapseed') || uid(8);
    S = makeRun(seed);
    bot = isBot ? makeBot(0.92, makeRng(`flapbot:${seed}`)) : null;
    n0 = todayOf(HU, p, day).n;
    PW = dw('flap');
    got = 0;
    nextH = HU.at(n0);
    best = get(recKey(p), 0) || 0;
    deadT = 0; slowT = 0; shownCard = false;
    parts.length = 0; texts.length = 0; rings.length = 0;
    F.scoreEl.textContent = '0';
    F.gotEl.hidden = true;
    F.hideCard();
    startEl.classList.remove('gone');
    hud();
  }

  // ---------- Größe ----------
  function fit() {
    const r = wrap.getBoundingClientRect();
    const w = Math.max(120, Math.min(r.width, r.height * W / FH));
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

  // ---------- Anzeige ----------
  function hud() {
    fishEls.forEach((f, i) => f.classList.toggle('on', S.zoom > 0 || i < S.fish));
    const c = S.chain % SHIELD_EVERY;
    pipEls.forEach((x, i) => x.classList.toggle('on', S.shield || i < c));
    chainEl.classList.toggle('shield', S.shield);
    chainEl.querySelector('b').textContent = S.shield ? 'Schutzblase' : S.chain >= 2 ? `Perfekt ×${S.chain}` : 'Perfekt';
    const left = Math.max(0, nextH - S.score);
    F.tryEl.innerHTML = `${icon('flag')}<span>Hürde ${nextH} · noch <b class="tnum">${left}</b> ${left === 1 ? 'Tor' : 'Tore'}</span>`;
  }

  // ---------- Ereignisse ----------
  const toPx = (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + x * scale, r.top + y * scale]; };
  function puff(x, y, n, colors, sp = 30) {
    if (!motionOK()) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v - 10, vy: Math.sin(a) * v, t: 0, ttl: 0.5 + Math.random() * 0.4, c: colors[i % colors.length], r: 0.6 + Math.random() * 0.9 }); }
  }
  function handle(evs) {
    for (const e of evs) {
      if (e.k === 'start') { startEl.classList.add('gone'); }
      else if (e.k === 'flap') { sfx.flutter(); puff(PX - 3, S.y + 2, 3, ['#fff', pc], 18); }
      else if (e.k === 'pass') {
        F.scoreEl.textContent = S.score;
        F.scoreEl.parentElement.classList.remove('bump'); void F.scoreEl.offsetWidth; F.scoreEl.parentElement.classList.add('bump');
        if (e.perfect) {
          sfx.bell(Math.min(e.chain - 1, 14)); haptic(6);
          texts.push({ x: PX + 6, y: S.y - 7, t: 0, s: e.chain >= 2 ? `Perfekt ×${e.chain}` : 'Perfekt!', c: '#FFD36E' });
          rings.push({ x: PX, y: S.y, t: 0 });
        } else sfx.gate();
        if (S.score === best && best > 0) { F.say('Rekord eingestellt – weiter!', 'good', 1400); }
        else if (S.score === best + 1 && best > 0) { sfx.sparkle(); F.say('Neuer Rekord!', 'good', 1600); }
        else if (S.score % 10 === 0) F.say(`${S.score} Tore!`, '', 1200);
        // Hürde: der Punkt kommt sofort in die Bilanz
        while (S.score >= nextH) {
          award(HU, p, day, n0 + got);
          got++;
          F.got(got * dw('flap'));
          sfx.win(); haptic([20, 40, 20]);
          F.say(`${nextH} Tore! ${plusDuel('flap')}`, 'pass', 2400);
          announce(`Hürde ${nextH} Tore geschafft. ${dw('flap') === 2 ? 'Zwei Punkte' : 'Ein Punkt'} für ${nameOf(p)}.`);
          if (motionOK()) { const [x, y] = toPx(PX, S.y); burst(x, y, { count: 30 }); }
          nextH = HU.at(n0 + got);
        }
      } else if (e.k === 'fish') {
        sfx.fish(); haptic(8);
        texts.push({ x: e.x, y: e.y - 5, t: 0, s: '🐟', c: '#FFB347' });
      } else if (e.k === 'zoom') {
        sfx.meow(); setTimeout(() => sfx.fever(), 150); haptic([10, 30, 10]);
        F.say('Zoomies! Oscar trägt dich 🐾', 'oscar', 2000);
      } else if (e.k === 'zoomEnd') { sfx.puff(); }
      else if (e.k === 'shield') { sfx.unlock(); haptic([10, 20, 10]); F.say('Schutzblase! Ein Stoß ist frei', 'good', 1800); }
      else if (e.k === 'shieldPop') { sfx.pop(); sfx.puff(); haptic(30); F.say('Puh – die Blase hat dich gerettet!', 'warn', 1600); puff(PX, S.y, 14, ['#BDF4FF', '#fff'], 50); }
      else if (e.k === 'zone') F.say(e.name, 'zone', 1700);
      else if (e.k === 'dead') {
        sfx.bonk(); setTimeout(() => sfx.bad(), 120); haptic([30, 30, 60]);
        deadT = 0.0001; slowT = 0.55;
        if (motionOK()) shake(field, 9);
        puff(PX, S.y, 16, [pc, '#fff', '#FFD36E'], 60);
      }
    }
    if (evs.length) hud();
  }

  // ---------- Zeichnen ----------
  const sky = SKY[lila ? 'lila' : 'baby'];
  const zoneIds = ['abend', 'wolken', 'polar', 'sterne', 'mond'];
  const zoneFrom = [0, 10, 25, 45, 70];
  function skyColors(score) {
    let i = 0;
    while (i < zoneFrom.length - 1 && score >= zoneFrom[i + 1]) i++;
    if (i === zoneFrom.length - 1) return sky[zoneIds[i]];
    const k = Math.max(0, Math.min(1, (score - zoneFrom[i + 1] + 3) / 3)); // die letzten 3 Tore vor dem Wechsel blenden über
    const a = sky[zoneIds[i]], b = sky[zoneIds[i + 1]];
    return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  }
  const rngBg = makeRng('flapbg');
  const stars = Array.from({ length: 50 }, () => ({ x: rngBg() * 200, y: rngBg() * 120, r: 0.2 + rngBg() * 0.5 }));
  const clouds = Array.from({ length: 6 }, () => ({ x: rngBg() * 200, y: 15 + rngBg() * 90, w: 14 + rngBg() * 16 }));
  function drawPost(gx, y0, y1, capY, up) {
    const x = gx - POST / 2;
    // Säule mit Sisal-Streifen
    ctx.fillStyle = lila ? '#1A0F3D' : '#E9CFA5';
    ctx.fillRect(x, y0, POST, y1 - y0);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y0, POST, y1 - y0); ctx.clip();
    ctx.strokeStyle = lila ? 'rgba(71,229,255,.35)' : 'rgba(150,100,50,.28)';
    ctx.lineWidth = 0.6;
    for (let yy = y0 - POST; yy < y1; yy += 2.4) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + POST, yy + POST * 0.35); ctx.stroke(); }
    ctx.restore();
    if (lila) { ctx.strokeStyle = '#47E5FF'; ctx.lineWidth = 0.6; ctx.strokeRect(x, y0, POST, y1 - y0); }
    // Kuschel-Plattform an der Lücke
    const cw = POST + 6, ch = 5;
    const cx = gx - cw / 2, cy = up ? capY - ch : capY;
    if (lila) glowShape(ctx, scale * dpr, 'cap', cx, cy, cw, ch, '#FF6FB5', 10 * dpr, (g, k) => { g.beginPath(); g.roundRect(0, 0, cw * k, ch * k, 2.4 * k); g.fill(); });
    ctx.fillStyle = lila ? '#FF6FB5' : '#FF9BCB';
    ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 2.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.roundRect(cx + 1.5, cy + 0.9, cw - 3, 1.3, 0.7); ctx.fill();
  }
  function label(text, x, y, bg, fg) {
    ctx.font = `800 3px ${FONT}`;
    const w = ctx.measureText(text).width + 4;
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 2.6, w, 5.2, 2.6); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.2);
  }
  function drawHeart(x, y, rot, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    // Flügel (schlagen beim Flattern)
    const flapA = S.phase === 'ready' ? Math.sin(S.t * 14) * 0.5 : S.wing > 0 ? -0.9 * S.wing : Math.sin(S.t * 18) * 0.25;
    ctx.fillStyle = lila ? 'rgba(200,240,255,.85)' : 'rgba(255,255,255,.92)';
    ctx.strokeStyle = lila ? '#47E5FF' : 'rgba(90,30,75,.35)'; ctx.lineWidth = 0.35;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 0.4 - 0.5, -1.8);
      ctx.rotate(flapA * s - 0.5 * s);
      ctx.beginPath(); ctx.ellipse(s * 2.6, -1.4, 3.2, 1.6, s * -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // Herzhälfte (Pfad aus dem Logo, auf ca. 8 Einheiten verkleinert)
    const k = 8.5 / 190;
    ctx.scale(k, k);
    ctx.translate(p === 'jos' ? -78 : -168, -112);
    // Leuchten vorgemalt statt shadowBlur (Kasten der Herzhälfte im Logo-Maß)
    if (lila) glowShape(ctx, scale * dpr * k, 'heart' + p, p === 'jos' ? 8 : 100, 12, 140, 200, pc, 14 * dpr, (g, u) => { g.scale(u, u); g.translate(p === 'jos' ? -8 : -100, -12); g.fill(heartPath); });
    ctx.fillStyle = pc;
    ctx.fill(heartPath);
    ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.stroke(heartPath);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  const skyGrad = gradCache(); // Himmel-Verlauf nur neu bauen, wenn sich die Farben ändern
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const [c0, c1] = skyColors(S.score);
    ctx.fillStyle = skyGrad(`${c0}|${c1}|${cv.height}`, () => {
      const gr = ctx.createLinearGradient(0, 0, 0, cv.height);
      gr.addColorStop(0, c0); gr.addColorStop(1, c1);
      return gr;
    });
    ctx.fillRect(0, 0, cv.width, cv.height);
    const s = scale * dpr;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    // ferne Sterne / Wolken (langsam)
    const dark = lila || S.score >= 40;
    if (dark) {
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (const st of stars) { const x = ((st.x - S.d * 0.08) % 200 + 200) % 200 - 50; ctx.globalAlpha = 0.5 + Math.sin(S.t * 2 + st.x) * 0.3; ctx.beginPath(); ctx.arc(x, st.y, st.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    if (!lila) {
      ctx.fillStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.7)';
      for (const c of clouds) {
        const x = ((c.x - S.d * 0.2) % 200 + 200) % 200 - 50;
        ctx.beginPath(); ctx.ellipse(x, c.y, c.w / 2, c.w / 6, 0, 0, Math.PI * 2); ctx.ellipse(x - c.w * 0.18, c.y - c.w * 0.1, c.w / 4, c.w / 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Hügel (mittlere Ebene)
    ctx.fillStyle = lila ? 'rgba(124,77,255,.22)' : 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(0, FLOOR);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, FLOOR - 14 - Math.sin((x + S.d * 0.4) / 13) * 5 - Math.sin((x + S.d * 0.4) / 5.3) * 2);
    ctx.lineTo(W, FLOOR); ctx.fill();
    // Tore
    for (const g of S.visible()) {
      const gx = S.sx(g);
      if (gx < -20 || gx > W + 20) continue;
      const cy = gapY(g, S.t), top = cy - g.gap / 2, bot = cy + g.gap / 2;
      // Hürde und Rekord als Band in der Lücke
      const isH = g.n === nextH, isRec = best > 0 && g.n === best + 1;
      if (isH || isRec) {
        ctx.strokeStyle = isH ? '#FFC94D' : 'rgba(255,255,255,.8)';
        ctx.lineWidth = isH ? 1.2 : 0.7; ctx.setLineDash(isH ? [] : [1.5, 1.5]);
        ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bot); ctx.stroke(); ctx.setLineDash([]);
        if (isH) {
          // kleine Wimpel am Band
          const cols = ['#FF8FC7', '#FFD36E', '#8FD3FF', '#B996FF', '#8EE6C1'];
          for (let i = 0, yy = top + 2; yy < bot - 3; yy += 4.5, i++) {
            ctx.fillStyle = cols[i % cols.length];
            ctx.beginPath(); ctx.moveTo(gx, yy); ctx.lineTo(gx + 3.2 + Math.sin(S.t * 6 + i) * 0.6, yy + 1.6); ctx.lineTo(gx, yy + 3.2); ctx.fill();
          }
        }
      }
      drawPost(gx, -2, top - 5, top, true);
      drawPost(gx, bot + 5, FLOOR, bot, false);
      if (isH) label(`${g.n} · +${PW} ${PW === 1 ? 'Punkt' : 'Punkte'}`, gx, Math.max(6, top - 11), '#FFC94D', '#4A2A00');
      else if (isRec) label('Rekord', gx, Math.max(6, top - 11), 'rgba(20,10,50,.6)', '#fff');
      if (g.fish && !g.fish.got) {
        ctx.font = '4.6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🐟', gx, cy + g.fish.dy + Math.sin(S.t * 4 + g.n) * 0.8);
      }
    }
    // Boden: eine Reihe Sofa-Kissen
    ctx.fillStyle = lila ? '#2A1460' : '#F06FAE';
    ctx.fillRect(0, FLOOR, W, FH - FLOOR);
    for (let x = -((S.d) % 20) - 20; x < W + 20; x += 20) {
      ctx.fillStyle = lila ? '#3A1C80' : '#FF9BCB';
      ctx.beginPath(); ctx.roundRect(x + 1, FLOOR + 1.5, 18, 6.5, 3); ctx.fill();
      if (lila) { ctx.strokeStyle = '#47E5FF'; ctx.lineWidth = 0.35; ctx.stroke(); }
    }
    // Teilchen, Ringe, Schrift
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      if (q.t > q.ttl) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - q.t / q.ttl;
      ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i], k = q.t / 0.4;
      if (k > 1) { rings.splice(i, 1); continue; }
      ctx.strokeStyle = '#FFD36E'; ctx.globalAlpha = 1 - k; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(q.x, q.y, PR + k * 9, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Herz (mit Schutzblase)
    const rot = S.phase === 'ready' ? 0 : Math.max(-0.45, Math.min(1.1, S.vy / 150));
    const blink = S.ghost > 0 && Math.floor(S.t * 16) % 2;
    drawHeart(PX, S.y, rot, blink ? 0.45 : 1);
    if (S.shield) {
      ctx.strokeStyle = 'rgba(189,244,255,.95)'; ctx.fillStyle = 'rgba(189,244,255,.18)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(PX, S.y, PR + 2.4 + Math.sin(S.t * 6) * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (S.zoom && motionOK()) {
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.5;
      for (let i = 0; i < 5; i++) { const yy = S.y - 6 + i * 3; const x0 = (PX - 8 - ((S.t * 90 + i * 17) % 30)); ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 - 8, yy); ctx.stroke(); }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = texts.length - 1; i >= 0; i--) {
      const q = texts[i], k = q.t / 0.9;
      if (k > 1) { texts.splice(i, 1); continue; }
      ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      ctx.font = `900 3.4px ${FONT}`;
      ctx.lineWidth = 0.9; ctx.strokeStyle = lila ? '#160B33' : '#5A1E4B'; ctx.lineJoin = 'round';
      ctx.strokeText(q.s, q.x, q.y - k * 5);
      ctx.fillStyle = q.c; ctx.fillText(q.s, q.x, q.y - k * 5);
    }
    ctx.globalAlpha = 1;
    // Oscar trägt das Herz (DOM, damit seine Stimmungen gehen)
    oscWrap.hidden = !S.zoom;
    if (S.zoom) oscWrap.style.transform = `translate(${(PX - 8) * scale}px, ${(S.y - 15) * scale}px)`;
  }

  // ---------- Schleife ----------
  let raf = 0, last = 0, paused = false;
  const fast = Math.max(1, Math.min(10, +(qs().get('flapfast') || 1)));
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const real = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    if (closed || paused) return;
    let dt;
    if (isBot) {
      dt = (1 / 60) * fast;
      if (S.phase === 'ready') S.flap();
      else if (bot(S, dt)) S.flap();
    } else {
      // Zeitlupe beim Absturz
      if (slowT > 0) { slowT -= real; dt = real * 0.25; } else dt = real;
      if (S.phase === 'fly') watch.tick(t);
    }
    const evs = S.step(dt);
    if (evs.length) handle(evs);
    for (const q of parts) { q.t += real; q.x += q.vx * real; q.y += q.vy * real; q.vy += 40 * real; }
    for (const q of rings) q.t += real;
    for (const q of texts) q.t += real;
    if (deadT) { deadT += real; if (deadT > 0.75 && !shownCard) { shownCard = true; showResult(); } }
    draw();
  }

  // ---------- Steuerung: überall tippen, Leertaste, Pfeil hoch ----------
  function flap() {
    if (closed || paused || !F.over.hidden || isBot) return;
    S.flap();
  }
  F.el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, .sg-over')) return;
    e.preventDefault();
    flap();
  });
  F.el.addEventListener('keydown', (e) => {
    if (!F.over.hidden) return;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); flap(); }
    else if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); showPause(); }
  });

  // ---------- Pause, Ergebnis ----------
  function showPause() {
    if (closed || !F.over.hidden || S.phase !== 'fly') return;
    paused = true;
    F.card(`<h2>Pause</h2><p class="soft">${got ? `Schon ${got * dw('flap') === 1 ? 'ein Punkt' : got * dw('flap') + ' Punkte'} fürs Duell in diesem Flug – sie sind sicher.` : `${S.score} ${S.score === 1 ? 'Tor' : 'Tore'} bisher.`}</p>
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="go">${icon('next')}<span>Weiterfliegen</span></button>
      <button class="btn quiet block" type="button" data-a="close">${icon('flag')}<span>Aufhören</span></button></div>`);
  }
  F.el.querySelector('.sg-pause').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); showPause(); });
  F.over.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') { F.hideCard(); paused = false; last = 0; }
    else if (a === 'again') { sfx.pop(); newRun(); paused = false; last = 0; F.el.focus({ preventScroll: true }); }
    else if (a === 'close') close();
  });
  function showResult() {
    if (closed) return;
    const allTime = get(recKey(p), 0) || 0;
    const isRec = S.score > allTime;
    if (isRec) set(recKey(p), S.score);
    const t = todayOf(HU, p, day);
    const why = S.phase === 'dead' ? 'Bonk!' : 'Flug beendet';
    F.card(`
      <p class="sg-res-k">${why}</p>
      <p class="sg-res-h"><b class="tnum">${S.score}</b><span>${S.score === 1 ? 'Tor' : 'Tore'}</span></p>
      ${resultLine(got * dw('flap'), S.score, t.next, 'Tore')}
      ${isRec && S.score ? `<p class="sg-res-all">${icon('crown')}<span>Neuer Rekord!</span></p>` : allTime ? `<p class="soft">Dein Rekord: ${allTime} Tore</p>` : ''}
      <p class="soft">${S.perfects ? `${S.perfects}× Perfekt${S.bestChain >= 2 ? ` · beste Serie ${S.bestChain}` : ''}` : 'Tipp: mitten durch die Lücke = Perfekt'}${S.fishTotal ? ` · 🐟 × ${S.fishTotal}` : ''}</p>
      <p class="sg-res-day">Heute: <b>${t.n * dw('flap')}</b> ${pts(t.n * dw('flap'))} fürs Duell · nächste Hürde <b>${t.next} Tore</b></p>
      <div class="sg-res-acts">
        <button class="btn primary big block" type="button" data-a="again">${icon('refresh')}<span>Nochmal fliegen</span></button>
        <button class="btn quiet block" type="button" data-a="close">${icon('check')}<span>Fertig</span></button>
      </div>`, got || (isRec && S.score) ? 'rec' : '');
    if ((got || (isRec && S.score >= 5)) && motionOK()) setTimeout(() => celebrate(), 150);
    setMood(F.el.querySelector('.fl-osc'), got ? 'cheer' : 'sad');
  }
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    F.remove();
    onClose?.();
  }

  newRun();
  F.el.tabIndex = -1;
  F.el.focus({ preventScroll: true });
  raf = requestAnimationFrame(loop);
  return { close };
}

// Flatterherz gibt es nur allein – alte Links führen zum Start
export function play() {
  nav('#/neu/flap', { replace: true });
  return () => {};
}
