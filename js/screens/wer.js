// „Wer spielt?“ – das Puzzle-Herz. Hälften fliegen herein, rasten ein, Herzschlag, teilen sich in zwei Knöpfe.
// Auswahl: die andere Hälfte wird zum gestrichelten Umriss, und es geht weiter mit „Zu zweit oder allein?“:
//   Zu zweit – die Hälfte fliegt zurück und rastet ein. Allein – das Maskottchen des anderen springt in die Lücke.
// Danach öffnet sich die App kreisförmig aus dem Herz ins Theme der Person.
// Das volle Intro läuft nur beim ersten Start des Tages – danach steht das Herz sofort bereit.
import { h, centerOf, done } from '../core/dom.js';
import { HEART, heartDefs, halfJos, halfJoh, logo } from '../art/heart.js';
import { buildScene } from '../core/scene.js';
import { me, get, set } from '../core/store.js';
import { mascot, setMood } from '../art/mascots.js';
import { nameOf } from '../core/util.js';
import { isSolo, setPlay, rival } from '../core/solo.js';
import { say } from '../cpu/persona.js';
import { themeOf, setTheme, motionOK } from '../core/theme.js';
import { burst, ring, trail, flash } from '../core/fx.js';
import { sfx, haptic } from '../core/sound.js';
import { nav } from '../core/router.js';
import { announce } from '../core/ui.js';

const SPLIT = { jos: 'translate(-12px, 0px) rotate(-4deg)', joh: 'translate(12px, 0px) rotate(4deg)' };

export function mount(root) {
  buildScene('duo');
  const s = h('section', { class: 'screen wer', 'aria-labelledby': 'wer-title' });
  const title = 'Wer spielt?';
  s.innerHTML = `
    <div class="wer-logo">${logo()}</div>
    <h1 class="wer-title" id="wer-title" aria-label="${title}">${[...title].map((c) => (c === ' ' ? '<span class="ch sp" aria-hidden="true"> </span>' : `<span class="ch" aria-hidden="true">${c}</span>`)).join('')}</h1>
    <div class="wer-stage">
      <div class="wer-glow"></div>
      <svg class="wer-heart" viewBox="${HEART.view}" aria-hidden="false">
        ${heartDefs('w')}
        <g class="half jos" role="button" tabindex="0" aria-label="Josefine spielt" data-p="jos">${halfJos('w')}<path class="hf-ghost" d="${HEART.left}"/></g>
        <g class="half joh" role="button" tabindex="0" aria-label="Johann spielt" data-p="joh">${halfJoh('w')}<path class="hf-ghost" d="${HEART.right}"/></g>
        <path class="seam" d="${HEART.seam}" pathLength="1"/>
      </svg>
    </div>
    <div class="wer-names">
      <button class="wer-name jos" type="button" data-p="jos"><span>Josefine</span></button>
      <button class="wer-name joh" type="button" data-p="joh"><span>Johann</span></button>
    </div>
    <p class="wer-hint">Tippe auf deine Hälfte</p>`;
  root.append(s);

  const svg = s.querySelector('.wer-heart');
  const hj = s.querySelector('.half.jos');
  const hv = s.querySelector('.half.joh');
  const seam = s.querySelector('.seam');
  const glow = s.querySelector('.wer-glow');
  const chars = [...s.querySelectorAll('.wer-title .ch')];
  const names = [...s.querySelectorAll('.wer-name span')];
  const hint = s.querySelector('.wer-hint');

  const anims = [];
  const timers = [];
  let idle = [];
  let picking = false;
  let introDone = false;
  const A = (node, kf, o) => { const a = node.animate(kf, { fill: 'both', ...o }); anims.push(a); return a; };
  const T = (fn, ms) => timers.push(setTimeout(fn, ms));

  function startIdle() {
    if (!motionOK()) return;
    idle = [
      hj.animate([{ transform: `${SPLIT.jos} translateY(-3px)` }, { transform: `${SPLIT.jos} translateY(3px)` }], { duration: 2600, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }),
      hv.animate([{ transform: `${SPLIT.joh} translateY(3px)` }, { transform: `${SPLIT.joh} translateY(-3px)` }], { duration: 2600, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }),
      glow.animate([{ opacity: .3, transform: 'scale(.96)' }, { opacity: .5, transform: 'scale(1.04)' }], { duration: 2600, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }),
    ];
  }

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    timers.forEach(clearTimeout);
    anims.forEach((a) => { try { a.finish(); } catch { /* schon fertig */ } });
    hj.style.transform = SPLIT.jos; hv.style.transform = SPLIT.joh;
    startIdle();
  }

  // ---------- Intro ----------
  const today = new Date().toLocaleDateString('sv'); // JJJJ-MM-TT, lokale Zeit
  const seenToday = get('introDay') === today;
  if (!motionOK() || seenToday) {
    hj.style.transform = SPLIT.jos; hv.style.transform = SPLIT.joh;
    hint.style.opacity = 1;
    introDone = true;
    if (motionOK()) {
      // kurzes Erscheinen statt der ganzen Geschichte
      svg.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 440, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      names.forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 140 + i * 80, easing: 'ease-out', fill: 'backwards' }));
      startIdle();
    }
  } else {
    set('introDay', today);
    const flyIn = 900, snapAt = 1080;
    A(hj, [
      { transform: 'translate(-430px, -60px) rotate(-38deg) scale(.55)', opacity: 0 },
      { opacity: 1, offset: .15 },
      { transform: 'translate(-30px, 0px) rotate(-7deg) scale(1)', opacity: 1 },
    ], { duration: flyIn, easing: 'cubic-bezier(.16,1,.3,1)' });
    A(hv, [
      { transform: 'translate(430px, -60px) rotate(38deg) scale(.55)', opacity: 0 },
      { opacity: 1, offset: .15 },
      { transform: 'translate(30px, 0px) rotate(7deg) scale(1)', opacity: 1 },
    ], { duration: flyIn, easing: 'cubic-bezier(.16,1,.3,1)' });
    // Einrasten
    A(hj, [{ transform: 'translate(-30px, 0px) rotate(-7deg)' }, { transform: 'translate(0px, 0px) rotate(0deg)' }], { delay: flyIn, duration: snapAt - flyIn, easing: 'cubic-bezier(.55,0,.85,.25)', fill: 'forwards' });
    A(hv, [{ transform: 'translate(30px, 0px) rotate(7deg)' }, { transform: 'translate(0px, 0px) rotate(0deg)' }], { delay: flyIn, duration: snapAt - flyIn, easing: 'cubic-bezier(.55,0,.85,.25)', fill: 'forwards' });

    // Glitzerspur während des Flugs
    const t0 = performance.now();
    const trailTick = () => {
      if (introDone || performance.now() - t0 > snapAt) return;
      const a = centerOf(hj), b = centerOf(hv);
      trail(a.x - 20, a.y, { count: 2, colors: ['#FFFFFF', '#FFB3D9', '#FF7AB8'], shapes: ['heart', 'sparkle'] });
      trail(b.x + 20, b.y, { count: 2, colors: ['#FFFFFF', '#47E5FF', '#D19BFF'], shapes: ['star', 'sparkle'], glow: true });
      requestAnimationFrame(trailTick);
    };
    requestAnimationFrame(trailTick);

    // Klick! Naht leuchtet, Ring, Partikel, Herz federt
    T(() => {
      const c = centerOf(svg);
      sfx.click(); sfx.sparkle(); haptic([12, 40, 18]);
      flash('#ffffff', .35);
      ring(c.x, c.y, { color: '#ffffff', r0: 40, r1: Math.max(220, c.r.width), width: 8 });
      ring(c.x, c.y, { color: '#FF8CC6', r0: 30, r1: 170, width: 4, ttl: .9 });
      burst(c.x - 30, c.y, { count: 26, colors: ['#FF7AB8', '#FFB3D9', '#FFFFFF', '#FFE58F'], shapes: ['heart', 'heart', 'sparkle'], speed: [200, 520], angle: Math.PI, spread: 1.6 });
      burst(c.x + 30, c.y, { count: 26, colors: ['#8B5CFF', '#D19BFF', '#47E5FF', '#FFFFFF'], shapes: ['star', 'sparkle'], speed: [200, 520], angle: 0, spread: 1.6, glow: true });
      A(seam, [{ opacity: 0, strokeDasharray: '0 1' }, { opacity: 1, strokeDasharray: '1 0', offset: .45 }, { opacity: 0, strokeDasharray: '1 0' }], { duration: 650, easing: 'ease-out' });
      A(svg, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .3 }, { transform: 'scale(.97)', offset: .65 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
      A(glow, [{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: .35 }], { duration: 900 });
    }, snapAt);

    // Herzschlag (lub-dub)
    T(() => {
      sfx.heart();
      A(svg, [
        { transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: .14 }, { transform: 'scale(1)', offset: .3 },
        { transform: 'scale(1.045)', offset: .44 }, { transform: 'scale(1)', offset: .62 }, { transform: 'scale(1)' },
      ], { duration: 900, easing: 'ease-in-out' });
    }, snapAt + 520);

    // Titel: Buchstaben fallen herein
    chars.forEach((ch, i) => A(ch, [
      { transform: `translateY(-34px) rotate(${(i % 2 ? 1 : -1) * 18}deg) scale(.6)`, opacity: 0 },
      { transform: 'translateY(0) rotate(0) scale(1)', opacity: 1 },
    ], { delay: 1300 + i * 45, duration: 620, easing: 'cubic-bezier(.34,1.56,.64,1)' }));

    // Teilen in zwei Knöpfe
    A(hj, [{ transform: 'translate(0px, 0px) rotate(0deg)' }, { transform: SPLIT.jos }], { delay: 2150, duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    A(hv, [{ transform: 'translate(0px, 0px) rotate(0deg)' }, { transform: SPLIT.joh }], { delay: 2150, duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' });
    names.forEach((n, i) => A(n, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { delay: 2280 + i * 120, duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
    A(hint, [{ opacity: 0 }, { opacity: 1 }], { delay: 2800, duration: 500 });
    T(() => { introDone = true; hj.style.transform = SPLIT.jos; hv.style.transform = SPLIT.joh; startIdle(); }, 2700);

    // Antippen überspringt das Intro
    s.addEventListener('pointerdown', () => { if (!introDone) finishIntro(); });
  }

  // ---------- Auswahl ----------
  // Schritt 1: Person. Die eigene Hälfte hebt sich, die andere wird zum Umriss, die Namen weichen „Zu zweit / Allein“.
  let who = null;
  let playBox = null;
  function choose(p) {
    if (picking) return;
    if (!introDone) { finishIntro(); }
    picking = true;
    who = p;
    idle.forEach((a) => a.cancel());
    const mine = p === 'jos' ? hj : hv;
    const other = p === 'jos' ? hv : hj;
    const c = centerOf(mine);
    sfx.pop(); haptic(20);
    s.classList.add('picked');
    me.set(p);
    mine.removeAttribute('tabindex'); other.removeAttribute('tabindex');
    if (motionOK()) {
      const sign = p === 'jos' ? -1 : 1;
      mine.animate([{ transform: SPLIT[p] }, { transform: `translate(${sign * 4}px, -4px) rotate(${sign * 2}deg) scale(1.05)` }], { duration: 480, fill: 'forwards', easing: 'cubic-bezier(.34,1.56,.64,1)' });
      other.animate([{ transform: SPLIT[p === 'jos' ? 'joh' : 'jos'] }, { transform: `translate(${-sign * 22}px, 6px) rotate(${-sign * 6}deg)` }], { duration: 520, fill: 'forwards', easing: 'cubic-bezier(.22,1,.36,1)' });
      burst(c.x, c.y, p === 'jos'
        ? { count: 22, colors: ['#FF7AB8', '#FFB3D9', '#FFFFFF', '#FFE58F'], shapes: ['heart', 'sparkle'], speed: [160, 420] }
        : { count: 22, colors: ['#8B5CFF', '#D19BFF', '#47E5FF', '#FFFFFF'], shapes: ['star', 'sparkle'], glow: true, speed: [160, 420] });
    } else {
      mine.style.transform = SPLIT[p];
    }
    other.classList.add('ghost');
    retitle('Wie spielst du?');
    showPlay(p);
  }

  // Titel tauschen: Buchstaben fallen neu herein
  function retitle(text) {
    const t = s.querySelector('.wer-title');
    t.setAttribute('aria-label', text);
    t.innerHTML = [...text].map((ch) => (ch === ' ' ? '<span class="ch sp" aria-hidden="true"> </span>' : `<span class="ch" aria-hidden="true">${ch}</span>`)).join('');
    if (motionOK()) t.querySelectorAll('.ch').forEach((ch, i) => ch.animate([{ transform: 'translateY(-20px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: i * 28, duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
  }

  // Schritt 2: Zu zweit oder allein?
  function showPlay(p) {
    const q = p === 'jos' ? 'joh' : 'jos';
    const r = rival(p);
    const last = isSolo() ? 'solo' : 'duo';
    s.querySelector('.wer-names').hidden = true;
    hint.hidden = true;
    playBox = h('div', { class: `wer-play ${p}`, role: 'group', 'aria-label': 'Wie spielst du?' });
    playBox.innerHTML = `
      <button class="wp-opt duo${last === 'duo' ? ' last' : ''}" type="button" data-play="duo">
        <span class="wp-art duo" aria-hidden="true"><svg viewBox="${HEART.view}"><path d="${HEART.left}" fill="#FF5FA8"/><path d="${HEART.right}" fill="#8B5CFF"/></svg></span>
        <span class="wp-t">Zu zweit</span><span class="wp-s">mit ${nameOf(q)}</span>
      </button>
      <button class="wp-opt solo${last === 'solo' ? ' last' : ''}" type="button" data-play="solo">
        <span class="wp-art" aria-hidden="true">${mascot(r.kind, 'happy', 'wp-m')}</span>
        <span class="wp-t">Allein</span><span class="wp-s">gegen ${r.name}</span>
      </button>
      <button class="wer-back" type="button" data-a="back">Andere Hälfte wählen</button>`;
    s.querySelector('.wer-names').after(playBox);
    announce(`${p === 'jos' ? 'Josefine' : 'Johann'} spielt. Zu zweit mit ${nameOf(q)} oder allein gegen ${r.name}?`);
    if (motionOK()) playBox.querySelectorAll('.wp-opt, .wer-back').forEach((b, i) => b.animate([{ transform: 'translateY(22px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 140 + i * 90, duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
    setTimeout(() => playBox?.querySelector(`.wp-opt.${last}`)?.focus({ preventScroll: true }), 300);
    // Vorschau: Zu zweit lässt den Umriss aufleuchten, Allein lässt das Maskottchen hineinlugen
    const other = q === 'jos' ? hj : hv;
    playBox.addEventListener('pointerover', (e) => preview(e.target.closest('[data-play]')?.dataset.play, other, q));
    playBox.addEventListener('pointerleave', () => preview(null, other, q));
    playBox.addEventListener('focusin', (e) => preview(e.target.closest('[data-play]')?.dataset.play, other, q));
  }

  let peek = null;
  function preview(kind, other, q) {
    other.classList.toggle('glow', kind === 'duo');
    if (kind === 'solo' && !peek) {
      peek = cpuNode(q, 'peek');
      s.querySelector('.wer-stage').append(peek);
    } else if (kind !== 'solo' && peek) { peek.remove(); peek = null; }
  }
  // Das Maskottchen in der leeren Hälfte
  function cpuNode(q, cls) {
    const r = rival(who);
    const el = h('div', { class: `wer-cpu ${q} ${cls}`, 'aria-hidden': 'true' });
    el.innerHTML = mascot(r.kind, cls === 'peek' ? 'idle' : 'cheer', 'wc-m');
    return el;
  }

  async function decide(play) {
    if (!who || !playBox || playBox.classList.contains('done')) return;
    playBox.classList.add('done');
    playBox.querySelector('.wer-back').style.visibility = 'hidden';
    const p = who, q = p === 'jos' ? 'joh' : 'jos';
    const mine = p === 'jos' ? hj : hv;
    const other = q === 'jos' ? hj : hv;
    setPlay(play);
    sfx.pop(); haptic(16);
    peek?.remove(); peek = null;
    const stage = s.querySelector('.wer-stage');
    let c = centerOf(svg);
    if (motionOK()) {
      playBox.querySelectorAll('[data-play]').forEach((b) => b.animate(b.dataset.play === play
        ? [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }]
        : [{ opacity: 1 }, { opacity: 0, transform: 'translateY(12px) scale(.92)' }], { duration: 360, fill: 'forwards', easing: 'ease-out' }));
      if (play === 'duo') {
        // Die Hälfte fliegt zurück und rastet ein – das Herz ist wieder ganz
        other.classList.remove('ghost', 'glow');
        other.animate([{ transform: `translate(${q === 'jos' ? -60 : 60}px, 30px) rotate(${q === 'jos' ? -20 : 20}deg) scale(.85)`, opacity: .3 }, { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 }], { duration: 460, fill: 'forwards', easing: 'cubic-bezier(.34,1.56,.64,1)' });
        mine.animate([{ transform: getComputedStyle(mine).transform === 'none' ? SPLIT[p] : getComputedStyle(mine).transform }, { transform: 'translate(0,0) rotate(0) scale(1)' }], { duration: 420, fill: 'forwards', easing: 'cubic-bezier(.55,0,.85,.25)' });
        await new Promise((r) => setTimeout(r, 430));
        c = centerOf(svg);
        sfx.click(); sfx.heart(); haptic([12, 40, 18]);
        seam.animate([{ opacity: 0, strokeDasharray: '0 1' }, { opacity: 1, strokeDasharray: '1 0', offset: .45 }, { opacity: 0, strokeDasharray: '1 0' }], { duration: 600, easing: 'ease-out' });
        ring(c.x, c.y, { color: '#ffffff', r0: 40, r1: Math.max(200, c.r.width), width: 7 });
        burst(c.x - 30, c.y, { count: 18, colors: ['#FF7AB8', '#FFB3D9', '#FFFFFF'], shapes: ['heart', 'sparkle'], speed: [180, 460], angle: Math.PI, spread: 1.6 });
        burst(c.x + 30, c.y, { count: 18, colors: ['#8B5CFF', '#D19BFF', '#47E5FF'], shapes: ['star', 'sparkle'], speed: [180, 460], angle: 0, spread: 1.6, glow: true });
        svg.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: .3 }, { transform: 'scale(.97)', offset: .65 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
        await new Promise((r) => setTimeout(r, 520));
      } else {
        // Die Hälfte verschwindet ganz, das Maskottchen springt in die Lücke
        other.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
        const cpu = cpuNode(q, 'pop');
        stage.append(cpu);
        const m = cpu.firstElementChild;
        cpu.animate([
          { transform: 'translateY(60px) scale(.2) rotate(-25deg)', opacity: 0 },
          { transform: 'translateY(-26px) scale(1.15) rotate(8deg)', opacity: 1, offset: .55 },
          { transform: 'translateY(4px) scale(.96) rotate(-3deg)', offset: .8 },
          { transform: 'none', opacity: 1 },
        ], { duration: 640, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
        await new Promise((r) => setTimeout(r, 340));
        const k = centerOf(cpu);
        sfx.sparkle(); haptic([10, 30, 10]);
        const r = rival(p);
        burst(k.x, k.y, r.kind === 'kiki'
          ? { count: 26, colors: ['#FF7AB8', '#C9B2FF', '#9FDCFF', '#FFE58F'], shapes: ['heart', 'sparkle'], emoji: ['🌈', '✨'], emojiRate: .2, speed: [200, 480] }
          : { count: 26, colors: ['#8B5CFF', '#47E5FF', '#FFD36E', '#FFFFFF'], shapes: ['star', 'sparkle'], glow: true, speed: [200, 480] });
        const b = h('div', { class: `wer-say ${q}` }, say(r.kind, 'hello', p));
        stage.append(b);
        b.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' });
        setMood(m, 'cheer');
        await new Promise((r) => setTimeout(r, 1200)); // Zeit zum Lesen
        c = centerOf(stage);
      }
    }
    await openApp(p, c);
  }

  // Kreis-Übergang: die Lobby öffnet sich aus dem Herz
  async function openApp(p, c) {
    const theme = themeOf(p);
    const root = document.documentElement;
    if (document.startViewTransition && motionOK()) {
      root.classList.add('vt-theme');
      try {
        const t = document.startViewTransition(async () => { setTheme(theme); await nav('#/lobby', { vt: false, replace: true }); });
        await t.ready;
        const r = Math.hypot(Math.max(c.x, innerWidth - c.x), Math.max(c.y, innerHeight - c.y));
        await done(root.animate({ clipPath: [`circle(0px at ${c.x}px ${c.y}px)`, `circle(${r}px at ${c.x}px ${c.y}px)`] },
          { duration: 820, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }));
        await t.finished.catch(() => {});
      } finally {
        root.classList.remove('vt-theme');
      }
    } else {
      setTheme(theme);
      nav('#/lobby', { vt: false, replace: true });
    }
  }

  s.addEventListener('click', (e) => {
    const pl = e.target.closest('[data-play]');
    if (pl) { decide(pl.dataset.play); return; }
    if (e.target.closest('[data-a="back"]')) { sfx.tap(); nav('#/wer', { replace: true, vt: false }); return; }
    const t = e.target.closest('[data-p]');
    if (t && !who) choose(t.dataset.p);
  });
  s.addEventListener('keydown', (e) => {
    const t = e.target.closest('.half[data-p]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(t.dataset.p); }
  });

  return () => {
    timers.forEach(clearTimeout);
    anims.forEach((a) => a.cancel());
    idle.forEach((a) => a.cancel());
  };
}
