// Himmelhüpfer – Oberfläche. Ein Einzelspiel: Du hüpfst allein, so oft du willst.
// Punkte für die Duell-Bilanz gibt es über die Tages-Hürde (daily.js): 100 m, dann 150, 200 … – immer in einem Lauf.
// Startbildschirm mit „Heute“-Leiter, Vollbild-Bühne (Countdown, Anzeige, Meldungen, Pause) und Ergebnis mit „Nochmal“.
import { h, esc } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { HEART } from '../../art/heart.js';
import { me, get, set, on } from '../../core/store.js';
import { nameOf, other, uid, sleep } from '../../core/util.js';
import { toast, announce } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, celebrate } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { shareStats } from '../../core/sync.js';
import { addRecord } from '../../core/stats.js';
import { shell } from '../common.js';
import { dw, plusDuel } from '../solo-ui.js';
import { startRun } from './engine.js';
import { hurdleAt, dayKey, pointId, pointsToday, STEP } from './daily.js';

const RULES = [
  'Hüpf mit deiner Herzhälfte von Wolke zu Wolke, so hoch du kannst. Steuern: links oder rechts auf den Bildschirm tippen (oder Pfeiltasten, oder das Handy neigen).',
  '<b>Tages-Hürde:</b> Schaffst du in einem Lauf 100 m, bekommst du einen Punkt für die Duell-Bilanz. Die nächste Hürde liegt 50 m höher (150 m, 200 m, 250 m …) – auch sie musst du in einem einzigen Lauf schaffen.',
  'Du kannst so oft hüpfen, wie du willst, und beliebig viele Punkte holen. Jeden Tag beginnt die Hürde wieder bei 100 m.',
  '🐟 Drei Fische → Oscar bekommt Zoomies und trägt dich ein Stück hoch. Oscars Kissen schleudern dich weit nach oben.',
  'Staubsauger: von oben draufspringen ist okay, seitlich dagegen – eingesaugt! Rosa Pustewolken halten nur einen Sprung.',
];
const recKey = (p) => `jumpRecord_${p}`;
const bot = () => new URLSearchParams(location.search).has('jumpbot'); // Testhilfe

// Stand heute (aus der Duell-Bilanz, auch was vom anderen Handy kam)
const allStats = () => get('stats', []) || [];
export function today(p, day = dayKey()) {
  const n = pointsToday(allStats(), p, day);
  return { n, next: hurdleAt(n), day };
}

const halfSVG = (p, cls = '') => `<svg class="jp-half ${p} ${cls}" viewBox="${p === 'jos' ? '8 12 126 200' : '106 12 126 200'}" aria-hidden="true"><path d="${p === 'jos' ? HEART.left : HEART.right}"/></svg>`;

// Bild oben: Wolkentreppe, hüpfende Herzhälfte, Fisch und die Wimpelkette der Hürde
const hero = (p, next) => `<div class="jp-hero" aria-hidden="true">
    <span class="jp-bunt"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b>${next} m</b></span>
    <span class="jp-cl c1"></span><span class="jp-cl c2"></span><span class="jp-cl c3"></span>
    <span class="jp-fish">🐟</span>
    <span class="jp-hop">${halfSVG(p)}</span>
  </div>`;

// Leiter: geschaffte Hürden (✓), die nächste (hervorgehoben) und zwei kommende
function ladder(n) {
  const from = Math.max(0, n - 2);
  let out = '';
  for (let i = from; i <= n + 2; i++) {
    const cls = i < n ? 'done' : i === n ? 'next' : 'later';
    out += `<li class="${cls}">${i < n ? icon('check') : ''}<b class="tnum">${hurdleAt(i)}</b><small>m</small></li>`;
  }
  return `<ol class="jp-ladder" aria-label="Hürden heute">${out}</ol>`;
}

export function setup(root) {
  const p = me.get();
  const q = other(p);
  const { body, cleanup } = shell({ root, game: 'jump', rules: RULES, solo: true });
  let open = null; // laufende Bühne
  const t0 = today(p);
  body.innerHTML = `
    <div class="setup stack jp-setup">
      ${hero(p, t0.next)}
      <section class="jp-today" data-slot="today" aria-live="polite"></section>
      <ul class="jp-how">
        <li><span class="jp-how-ic">${icon('swap')}</span><span><b>Links oder rechts tippen</b> zum Steuern – oder das Handy neigen.</span></li>
        <li><span class="jp-how-ic gold">${icon('flag')}</span><span><b>Durch die Wimpelkette hüpfen</b> = 1 Punkt fürs Duell. Die nächste hängt 50 m höher.</span></li>
        <li><span class="jp-how-ic fish">🐟</span><span><b>Drei Fische</b> und Oscar trägt dich mit Zoomies nach oben.</span></li>
        <li><span class="jp-how-ic vac"><svg class="jp-vac" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6c3-3 7-1 6 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="9" width="14" height="9" rx="4" fill="currentColor"/><circle cx="7" cy="19.5" r="2" fill="currentColor"/><circle cx="13" cy="19.5" r="2" fill="currentColor"/></svg></span><span><b>Staubsauger</b> nur von oben anspringen – sonst eingesaugt!</span></li>
      </ul>
      <p class="jp-rec" data-slot="rec"></p>
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const todayEl = body.querySelector('[data-slot="today"]');
  const recEl = body.querySelector('[data-slot="rec"]');
  function render() {
    const t = today(p), tq = today(q);
    todayEl.innerHTML = `
      <div class="jp-t-head"><h2>Heute</h2><span class="jp-t-pts ${t.n ? 'on' : ''}">${icon('trophy')}<b class="tnum">${t.n * dw('jump')}</b> ${t.n * dw('jump') === 1 ? 'Punkt' : 'Punkte'} fürs Duell</span></div>
      ${ladder(t.n)}
      <p class="jp-t-next">Nächste Hürde: <b>${t.next} m</b> in einem Lauf</p>
      <p class="jp-t-partner">${halfSVG(q)}<span>${esc(nameOf(q))} heute: ${tq.n ? `${tq.n * dw('jump')} ${tq.n * dw('jump') === 1 ? 'Punkt' : 'Punkte'} (bis ${hurdleAt(tq.n - 1)} m)` : 'noch kein Punkt'}</span></p>`;
    const rec = get(recKey(p), 0) || 0;
    recEl.hidden = !rec;
    recEl.innerHTML = rec ? `${icon('crown')}<span>Dein Rekord: <b>${rec} m</b></span>` : '';
    const b = body.querySelector('.jp-bunt b');
    if (b) b.textContent = `${t.next} m`;
  }
  render();
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    go();
  });
  function go() {
    open = stage({
      p,
      onClose: (again) => { open = null; render(); if (again) go(); },
    });
  }
  // Punkte vom anderen Handy (oder ein neuer Tag) → Anzeige auffrischen
  const offs = [on('stats', () => { if (!open) render(); })];
  const onVis = () => { if (!document.hidden && !open) render(); };
  document.addEventListener('visibilitychange', onVis);
  return () => { open?.close(); offs.forEach((f) => f()); document.removeEventListener('visibilitychange', onVis); cleanup(); };
}

// =====================================================================
// Hüpf-Bühne (Vollbild): Countdown, Hüpfen, Hürden-Punkte, Ergebnis
// =====================================================================
function stage({ p, onClose }) {
  const day = dayKey(); // Ein Lauf zählt für den Tag, an dem er begonnen hat
  const n0 = today(p, day).n; // so viele Punkte gab es vor diesem Lauf
  let got = 0; // Punkte in diesem Lauf
  const best = get(recKey(p), 0) || 0;
  const el = h('div', { class: `jp-stage ${p}`, role: 'dialog', 'aria-label': 'Himmelhüpfer' });
  el.innerHTML = `
    <div class="jp-field"></div>
    <div class="jp-hud">
      <div class="jp-height" aria-live="off"><b class="tnum">0</b><small>m</small></div>
      <div class="jp-fishes" aria-label="Fische für Oscar"><i></i><i></i><i></i></div>
      <span class="jp-got" hidden>${icon('trophy')}<b class="tnum">+0</b></span>
      <button class="iconbtn jp-pause" type="button" aria-label="Pause">${icon('pause')}</button>
    </div>
    <p class="jp-try" aria-live="off"></p>
    <div class="jp-banner" aria-live="polite"></div>
    <div class="jp-start">
      <p class="jp-count" aria-live="assertive"></p>
      <p class="jp-help">Links oder rechts tippen zum Steuern</p>
      ${'DeviceOrientationEvent' in window ? '<button class="btn small jp-tilt" type="button">📱 <span>Lieber neigen</span></button>' : ''}
    </div>
    <div class="jp-over" hidden></div>`;
  document.body.append(el);
  document.documentElement.classList.add('jp-open');
  const field = el.querySelector('.jp-field');
  const hEl = el.querySelector('.jp-height b');
  const fishEls = [...el.querySelectorAll('.jp-fishes i')];
  const goalEl = el.querySelector('.jp-try');
  const gotEl = el.querySelector('.jp-got');
  const banner = el.querySelector('.jp-banner');
  const over = el.querySelector('.jp-over');
  let bannerT = 0;
  const say = (text, cls = '', ms = 1900) => {
    banner.className = 'jp-banner show ' + cls;
    banner.textContent = text;
    clearTimeout(bannerT);
    bannerT = setTimeout(() => { banner.className = 'jp-banner'; }, ms);
  };
  let closed = false;
  let hNow = 0, nextH = hurdleAt(n0);
  const goalText = () => { goalEl.innerHTML = `${icon('flag')}<span>Hürde ${nextH} m · noch <b class="tnum">${Math.max(0, nextH - hNow)}</b> m</span>`; };
  goalText();

  // Hürde geschafft: Punkt sofort in die Bilanz (geht nicht verloren, auch wenn die App zugeht)
  function point(m) {
    const n = n0 + got;
    got++;
    addRecord({ id: pointId(p, day, n), game: 'jump', winner: p, ts: Date.now(), mode: 'solo' });
    shareStats();
    gotEl.hidden = false;
    gotEl.querySelector('b').textContent = `+${got * dw('jump')}`;
    gotEl.classList.remove('pop'); void gotEl.offsetWidth; gotEl.classList.add('pop');
    sfx.win(); haptic([20, 40, 20]);
    say(`${m} m geschafft! ${plusDuel('jump')}`, 'pass', 2300);
    announce(`Hürde ${m} Meter geschafft. ${dw('jump') === 2 ? 'Zwei Punkte' : 'Ein Punkt'} für ${nameOf(p)}.`);
    if (motionOK()) { const r = field.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.35, { count: 30 }); }
  }

  const api = startRun(field, {
    input: el, seed: uid(8), theme: currentTheme(), me: p, best, hurdle: nextH, step: STEP, w: dw('jump'), bot: bot(), tilt: !!get('jumpTilt', false),
    onHud: ({ h: m, meter, boost, hurdle }) => {
      hEl.textContent = m;
      hNow = m; nextH = hurdle;
      goalText();
      fishEls.forEach((f, i) => f.classList.toggle('on', boost || i < meter));
      el.classList.toggle('boost', boost);
    },
    onEvent: (k, d) => {
      if (k === 'hop') sfx.hop();
      else if (k === 'spring') { sfx.spring(); haptic(10); }
      else if (k === 'puff') sfx.puff();
      else if (k === 'fish') { sfx.fish(); haptic(6); }
      else if (k === 'stomp') { sfx.stamp(); haptic(14); say('Plopp! Staubsauger erledigt', 'good'); }
      else if (k === 'oscar') { sfx.meow(); haptic([10, 30, 10]); say('Zoomies! Oscar trägt dich 🐾', 'oscar'); }
      else if (k === 'zone') say(d.name, 'zone');
      else if (k === 'hurdle') point(d.h);
      else if (k === 'record') { sfx.sparkle(); say('Neuer Rekord!', 'rec'); }
      else if (k === 'pause') showPause();
      else if (k === 'dead') {
        if (d === 'vacuum') { sfx.suck(); haptic([30, 30, 60]); say('Eingesaugt! 🙀', 'bad'); } else { sfx.bad(); say('Runtergefallen …', 'bad'); }
      }
    },
    onEnd: (res) => showResult(res),
  });
  // Neigen (iPhone fragt erst um Erlaubnis)
  el.querySelector('.jp-tilt')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch { return; }
    const on_ = !get('jumpTilt', false);
    set('jumpTilt', on_);
    api.setTilt(on_);
    btn.querySelector('span').textContent = on_ ? 'Lieber tippen' : 'Lieber neigen';
    toast(on_ ? 'Neigen ist an – kipp das Handy nach links oder rechts.' : 'Tippen ist an.', { icon: 'info', key: 'jp' });
  });
  const tiltBtn = el.querySelector('.jp-tilt span');
  if (tiltBtn && get('jumpTilt', false)) tiltBtn.textContent = 'Lieber tippen';

  // Countdown
  (async () => {
    const c = el.querySelector('.jp-count');
    const steps = motionOK() ? ['3', '2', '1', 'Hüpf!'] : ['Los!'];
    for (const x of steps) {
      if (closed) return;
      c.textContent = x;
      c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
      sfx.tick();
      await sleep(x.length > 1 ? 450 : 620);
    }
    if (closed) return;
    el.querySelector('.jp-start').classList.add('gone');
    api.go();
  })();

  function showPause() {
    if (closed || !over.hidden) return;
    api.pause();
    over.hidden = false;
    over.innerHTML = `<div class="jp-card"><h2>Pause</h2><p class="soft">${got ? `Schon ${got * dw('jump') === 1 ? 'ein Punkt' : got * dw('jump') + ' Punkte'} in diesem Lauf – sie sind sicher.` : 'Atme kurz durch.'}</p>
      <button class="btn primary big block" type="button" data-a="go">${icon('next')}<span>Weiterhüpfen</span></button>
      <button class="btn quiet block" type="button" data-a="stop">${icon('flag')}<span>Lauf beenden</span></button></div>`;
    over.querySelector('[data-a="go"]').focus({ preventScroll: true });
  }
  el.querySelector('.jp-pause').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); showPause(); });
  over.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') { over.hidden = true; api.resume(); }
    else if (a === 'stop') { const st_ = api.stats(); api.destroy(); showResult({ h: st_.h, fish: st_.fish, why: 'stop' }); }
    else if (a === 'again') { sfx.pop(); close(true); }
    else if (a === 'close') close(false);
  });

  function showResult(res) {
    const allTime = get(recKey(p), 0) || 0;
    const isRec = res.h > allTime && res.h > 0;
    if (isRec) set(recKey(p), res.h);
    const t = today(p, day);
    const missing = t.next - res.h;
    // „Fast geschafft“ zählt: sagen, wie knapp es war
    const line = got
      ? `<p class="jp-res-pts">${icon('trophy')}<span>+${got * dw('jump')} ${got * dw('jump') === 1 ? 'Punkt' : 'Punkte'} fürs Duell</span></p>`
      : missing <= 15 ? `<p class="jp-res-near">Nur <b>${missing} m</b> bis zur Hürde – so knapp!</p>`
        : missing <= 40 ? `<p class="jp-res-near">Noch ${missing} m bis zur Hürde bei ${t.next} m.</p>`
          : `<p class="soft">Die Hürde hängt bei ${t.next} m.</p>`;
    over.hidden = false;
    over.innerHTML = `<div class="jp-card ${got || isRec ? 'rec' : ''}">
      <p class="jp-res-k">${res.why === 'vacuum' ? 'Eingesaugt!' : res.why === 'stop' ? 'Lauf beendet' : 'Runtergefallen'}</p>
      <p class="jp-res-h"><b class="tnum">${res.h}</b><span>m</span></p>
      ${line}
      ${isRec ? `<p class="jp-res-all">${icon('crown')}<span>Neuer Rekord!</span></p>` : allTime ? `<p class="soft">Dein Rekord: ${allTime} m</p>` : ''}
      ${res.fish ? `<p class="soft">🐟 × ${res.fish} gefangen</p>` : ''}
      <p class="jp-res-day">Heute: <b>${t.n * dw('jump')}</b> ${t.n * dw('jump') === 1 ? 'Punkt' : 'Punkte'} · nächste Hürde <b>${t.next} m</b></p>
      <div class="jp-res-acts">
        <button class="btn primary big block" type="button" data-a="again">${icon('refresh')}<span>Nochmal hüpfen</span></button>
        <button class="btn quiet block" type="button" data-a="close">${icon('check')}<span>Fertig</span></button>
      </div></div>`;
    if ((got || isRec) && motionOK()) setTimeout(() => celebrate(), 200);
    over.querySelector('[data-a="again"]').focus({ preventScroll: true });
  }
  function close(again = false) {
    if (closed) return;
    closed = true;
    clearTimeout(bannerT);
    api.destroy();
    el.remove();
    document.documentElement.classList.remove('jp-open');
    onClose?.(again);
  }
  return { close: () => close(false) };
}

// Den Himmelhüpfer gibt es nur noch allein – alte Partien (aus der Testzeit) führen zum Start
export function play() {
  nav('#/neu/jump', { replace: true });
  return () => {};
}
