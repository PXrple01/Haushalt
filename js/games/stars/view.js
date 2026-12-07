// Sterne verbinden – Oberfläche. Ein ruhiger Nachthimmel; jede Linie hat die Farbe der Person, die sie gezogen hat.
// Am Ende leuchtet das Sternbild, sein Name erscheint, Oscar schläft ein. Der eine große Moment: das Aufleuchten.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { mascot } from '../../art/mascots.js';
import { me, on, get, set } from '../../core/store.js';
import { nameOf, other, pick } from '../../core/util.js';
import { announce, toast } from '../../core/ui.js';
import { motionOK } from '../../core/theme.js';
import { burst } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav, goBack } from '../../core/router.js';
import { createSession, addEvent, getSession } from '../../core/sync.js';
import { reduce, sky, nextStar, linesTotal, nightLine, CONSTELLATIONS, CIDS } from './logic.js';
import { shell, partnerNote, whoSeg, resolveWho, turnBanner, reactionBar, onReactions, markCelebrated } from '../common.js';

const RULES = [
  'Ihr tippt abwechselnd einen Stern an. Ist es der richtige, zieht sich eine Linie – und der oder die andere ist dran.',
  'Stern für Stern entsteht ein Sternbild. Was es wird, seht ihr erst am Ende.',
  'Falsche Sterne funkeln nur kurz. Wartet ihr ein paar Sekunden, leuchtet der nächste Stern sanft auf.',
  'Es gibt keine Punkte und keinen Gewinner – nur euch zwei und den Himmel.',
  'Jede Nacht mit Sternen wächst in eurem Garten als Mondblume.',
];
const COL = { jos: '#FF8CC6', joh: '#B996FF' };
const HINT_MS = 3200;

// neues Sternbild – nicht dasselbe wie zuletzt
function freshC(not = get('starsLast')) {
  const c = pick(CIDS.filter((x) => x !== not));
  set('starsLast', c);
  return c;
}
const newSeed = () => Math.floor(Math.random() * 1e6);
const startNew = (mode, first, not) => createSession('stars', mode, { c: freshC(not), seed: newSeed(), first });

// ======================================================================
export function setup(root) {
  const p = me.get();
  const { body, mode, cleanup } = shell({ root, game: 'stars', rules: RULES });
  let first = p;
  const demo = sky('herz', 3, 9);
  const H = CONSTELLATIONS.herz;
  body.innerHTML = `
    <div class="setup stack">
      <div class="st-hero" aria-hidden="true">
        <svg viewBox="0 0 100 100"><path d="M${H.path.slice(0, 5).map((i) => H.pts[i].join(' ')).join(' L')}" pathLength="1"/></svg>
        ${demo.map((s, i) => `<i class="st-dot ${s.k}${i < 5 ? ' lit' : ''}" style="--x:${s.x}%;--y:${s.y}%;--tw:${(i * 0.37) % 3}s"></i>`).join('')}
        ${mascot('kuro', 'sleep', 'st-hero-m')}
      </div>
      <p class="lead measure">Das Gute-Nacht-Spiel für euch zwei: Tippt abwechselnd Sterne an, bis ein Sternbild leuchtet. ${mode === 'remote' ? 'Jeder am eigenen Handy – ihr seht denselben Himmel.' : 'Zusammen auf einem Handy, kuschelig nebeneinander.'}</p>
      <section class="setup-sec stack"><h2 class="setup-h">Wer tippt den ersten Stern?</h2><div data-slot="first"></div></section>
      ${partnerNote(mode)}
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  body.querySelector('[data-slot="first"]').append(whoSeg({ label: 'Wer fängt an?', value: first, random: true, onChange: (v) => { first = v; } }));
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    nav('#/spiel/' + startNew(mode, resolveWho(first)), { replace: true });
  });
  return cleanup;
}

// ======================================================================
export function play(root, sid) {
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'stars', sid, rules: RULES });
  const remote = mode === 'remote';
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  const C = CONSTELLATIONS[st.c];
  const stars = sky(st.c, st.seed);
  const offs = [];

  const box = h('div', { class: 'st-play stack', style: { '--gap': '14px' } });
  const turn = turnBanner();
  const skyEl = h('div', { class: 'st-sky', role: 'group', 'aria-label': 'Sternenhimmel' });
  skyEl.innerHTML = `
    <svg class="st-lines" viewBox="0 0 100 100" aria-hidden="true"><g class="st-ln"></g>
      ${C.eyes ? `<g class="st-eyes">${C.eyes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join('')}</g>` : ''}</svg>
    ${stars.map((s, i) => `<button class="st-star ${s.k}" type="button" data-i="${i}" style="--x:${s.x}%;--y:${s.y}%;--tw:${((i * 0.61) % 3.4).toFixed(2)}s" aria-label="Stern"></button>`).join('')}
    <p class="st-name" aria-hidden="true"></p>`;
  const prog = h('p', { class: 'st-prog', 'aria-live': 'polite' });
  const foot = h('div', { class: 'stack', style: { '--gap': '12px' } });
  box.append(turn, skyEl, prog, foot);
  body.replaceChildren(box);
  const btns = [...skyEl.querySelectorAll('.st-star')];
  const lnG = skyEl.querySelector('.st-ln');
  let drawn = 0;

  function addLine(k, animate) {
    const a = C.pts[C.path[k]], b = C.pts[C.path[k + 1]];
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    ln.setAttribute('x1', a[0]); ln.setAttribute('y1', a[1]); ln.setAttribute('x2', b[0]); ln.setAttribute('y2', b[1]);
    ln.setAttribute('pathLength', '1');
    ln.style.stroke = COL[st.by[k]] || '#fff';
    if (animate && motionOK()) ln.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
    lnG.append(ln);
  }

  let hintT = 0;
  function paint(animate = false) {
    while (drawn < st.step) addLine(drawn++, animate);
    const lit = new Set(C.path.slice(0, st.step + 1));
    const cur = st.phase === 'play' ? C.path[st.step] : null;
    const mine = st.phase === 'play' && (!remote || st.turn === p);
    btns.forEach((b, i) => {
      b.classList.toggle('lit', lit.has(i));
      b.classList.toggle('cur', i === cur);
      b.classList.remove('hint');
      b.disabled = !mine;
      b.setAttribute('aria-label', i === cur ? 'Hier geht die Linie weiter' : lit.has(i) ? 'Leuchtender Stern' : 'Stern');
    });
    skyEl.classList.toggle('done', st.phase === 'end' && !st.aborted);
    const total = linesTotal(st);
    prog.textContent = st.phase === 'end' ? '' : `${st.step} von ${total} Linien`;
    if (st.phase === 'play') {
      const who = remote ? (st.turn === p ? 'Du bist dran' : `${nameOf(st.turn)} ist dran`) : `${nameOf(st.turn)} ist dran`;
      turn.set(st.turn, who, remote && st.turn !== p ? 'Schau zu, wie die Linie wächst' : 'Tippe den nächsten Stern an');
    }
    turn.hidden = st.phase !== 'play';
    clearTimeout(hintT);
    if (mine) hintT = setTimeout(() => { const n = nextStar(st); if (n != null) btns[n].classList.add('hint'); }, HINT_MS);
  }

  function renderFoot() {
    foot.replaceChildren();
    if (st.phase === 'end') { renderEnd(); return; }
    if (remote) foot.append(reactionBar(sid));
  }

  function renderEnd() {
    const nameEl = skyEl.querySelector('.st-name');
    if (st.aborted) {
      foot.innerHTML = `<div class="result st-end" role="status">${mascot('kuro', 'sleep', 'res-masc')}<h2 class="res-title">Der Himmel wartet</h2><p class="res-line">${esc(nameOf(st.abortBy))} hat aufgehört. Die Sterne bleiben da.</p><div class="res-actions"></div></div>`;
    } else {
      nameEl.textContent = `${C.name} ${C.e}`;
      foot.innerHTML = `<div class="result st-end" role="status">${mascot('kuro', 'sleep', 'res-masc')}<h2 class="res-title">${esc(C.name)}!</h2><p class="res-line">${esc(nightLine(st.seed))}</p><div class="res-actions"></div></div>`;
      announce(`${C.name}! ${nightLine(st.seed)}`);
    }
    const acts = foot.querySelector('.res-actions');
    const again = h('button', { class: 'btn primary big block', type: 'button' });
    again.innerHTML = `${icon('sparkle')}<span>Noch ein Sternbild</span>`;
    again.addEventListener('click', () => { sfx.pop(); nav('#/spiel/' + startNew(mode, other(st.first), st.c), { replace: true }); });
    const bye = h('button', { class: 'btn block', type: 'button' });
    bye.innerHTML = `${icon('home')}<span>Gute Nacht</span>`;
    bye.addEventListener('click', () => goBack('#/lobby'));
    acts.append(again, bye);
  }

  // Das Sternbild leuchtet auf
  function glow() {
    if (!motionOK()) return;
    sfx.sparkle();
    setTimeout(() => sfx.note(84), 260);
    setTimeout(() => sfx.note(91), 520);
    const r = skyEl.getBoundingClientRect();
    C.path.slice(0, -1).forEach((i, k) => {
      const s = stars[i];
      setTimeout(() => burst(r.left + (s.x / 100) * r.width, r.top + (s.y / 100) * r.height, { count: 5, speed: [30, 90], size: [3, 7], gravity: -10, colors: ['#FFF6C8', '#FFD36E', '#fff'], shapes: ['star'] }), 120 + k * 70);
    });
  }

  skyEl.addEventListener('click', (e) => {
    const b = e.target.closest('.st-star');
    if (!b || b.disabled || st.phase !== 'play') return;
    const i = +b.dataset.i;
    if (i === nextStar(st)) {
      haptic(10);
      addEvent(sid, 'tap', { i });
      return;
    }
    // falscher Stern: kurz funkeln, sonst nichts
    sfx.flip(); haptic(5);
    b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
    if (i === C.path[st.step]) toast('Von hier geht die Linie los – welcher Stern kommt als Nächstes?', { key: 'stars', icon: 'sparkle' });
  });

  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    paint(true);
    if (st.step > prev.step) {
      const s = stars[st.last.i];
      const r = skyEl.getBoundingClientRect();
      sfx.note(72 + ((st.step * 5) % 24));
      if (motionOK()) burst(r.left + (s.x / 100) * r.width, r.top + (s.y / 100) * r.height, { count: 6, speed: [20, 70], size: [3, 6], gravity: 0, colors: [COL[st.last.by], '#fff'], shapes: ['star'] });
      if (remote && st.phase === 'play' && st.turn === p) { haptic(12); }
    }
    if (st.phase === 'end' && prev.phase !== 'end') {
      renderFoot();
      if (!st.aborted) setTimeout(glow, 380);
      else if (st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat aufgehört.`, { key: 'game', icon: 'flag' });
      return;
    }
    if (prev.phase !== st.phase) renderFoot();
  }));
  offs.push(onReactions(sid));

  if (st.phase === 'end') markCelebrated(sid);
  paint(false);
  renderFoot();
  return () => { shellOff(); clearTimeout(hintT); offs.forEach((f) => f()); };
}
