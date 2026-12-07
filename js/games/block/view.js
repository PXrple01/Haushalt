// Kuschelblock – Oberfläche. Ein Einzelspiel: Kissen-Teile aufs Sofa ziehen, volle Reihen/Spalten räumen ab.
// Punkte für die Duell-Bilanz über die Tages-Hürde (hurdle.js): 8.000 Punkte in einem Lauf, dann 12.000, 16.000 …
// Startbildschirm mit „Heute“-Leiter, Vollbild-Bühne (Ziehen mit Vorschau, Combo, Fisch-Überraschungen, Oscar)
// und Ergebnis mit „Nochmal“. Spielregeln: logic.js
import { h } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { mascot, setMood } from '../../art/mascots.js';
import { me, get, set, on } from '../../core/store.js';
import { nameOf, other, uid, sleep } from '../../core/util.js';
import { announce } from '../../core/ui.js';
import { motionOK } from '../../core/theme.js';
import { burst, celebrate, stamp, shake } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { shell } from '../common.js';
import { HURDLES, dayKey } from '../hurdle.js';
import { todayOf, todayHTML, award, resultLine, countUp, stageFrame, fmtNum, pts, dw, plusDuel } from '../solo-ui.js';
import { makeGame, botMove, SIZE, CELLS, FISH, COMBO_KEEP, COMBO_MAX, fits, wouldClear, lineCells, spots, idx } from './logic.js';

const H = HURDLES.block;
const RULES = [
  'Zieh die Kissen-Teile unten aufs Sofa. Ist eine Reihe oder Spalte voll, verschwindet sie und bringt Punkte – mehrere auf einmal bringen viel mehr.',
  '<b>Combo:</b> Räumst du innerhalb von 3 Zügen wieder etwas ab, steigt der Multiplikator (×2, ×3 … bis ×5). Drei Züge ohne Abräumen, und die Combo ist weg.',
  '🐟 <b>Fisch-Kissen:</b> Räumst du eins ab, gibt es eine Überraschung: ein Leckerli (+250), doppelte Punkte oder Oscar wälzt sich über die vollste Reihe.',
  '<b>Tages-Hürde:</b> Schaffst du in einem Lauf 8.000 Punkte, bekommst du einen Punkt fürs Duell. Jede weitere Hürde liegt 4.000 höher – so oft du willst. Jeden Tag beginnt sie wieder bei 8.000.',
  'Passt kein Teil mehr, ist der Lauf vorbei. Einmal pro Lauf hilft dir Oscar und macht Platz.',
];
const recKey = (p) => `blockRecord_${p}`;
const qs = () => new URLSearchParams(location.search);
const bot = () => qs().has('blockbot'); // Testhilfe: spielt von allein

// Kissen als kleines Raster (Startbild, Teile, Ziehen)
const pieceHTML = (pc, cls = '') => `<span class="ku-pc ${cls}" style="--w:${pc.w};--h:${pc.h}">${pc.cells.map(([r, c], j) => `<i class="ku-c k${pc.color}${j === pc.fish ? ' fish' : ''}" style="grid-row:${r + 1};grid-column:${c + 1}"></i>`).join('')}</span>`;

// Bild oben: ein Stück Sofa, eine Reihe kurz vor dem Abräumen, ein schwebendes Teil und Oscar
const HERO = [
  '........',
  '..2.....',
  '1132.4..',
  '66.25411',
  '5.1F6.23',
];
const hero = () => `<div class="ku-hero" aria-hidden="true">
    <div class="ku-hero-sofa"><div class="ku-hero-grid">${HERO.join('').split('').map((ch, i) => `<i class="ku-c${ch === '.' ? '' : ch === 'F' ? ' k3 fish' : ` k${ch}`}${i >= 24 && i < 32 && ch === '.' ? ' hl' : ''}"></i>`).join('')}</div></div>
    <span class="ku-hero-pc">${pieceHTML({ w: 1, h: 1, cells: [[0, 0]], color: 5, fish: -1 })}</span>
    <span class="ku-hero-osc">${mascot('kuro', 'happy', 'ku-osc')}</span>
  </div>`;

export function setup(root) {
  const p = me.get();
  const q = other(p);
  const { body, cleanup } = shell({ root, game: 'block', rules: RULES, solo: true });
  let open = null;
  body.innerHTML = `
    <div class="setup stack ku-setup sg-setup">
      ${hero()}
      <section class="sg-today" data-slot="today" aria-live="polite"></section>
      <ul class="sg-how">
        <li><span class="sg-how-ic">${icon('swap')}</span><span><b>Kissen aufs Sofa ziehen.</b> Volle Reihen und Spalten verschwinden.</span></li>
        <li><span class="sg-how-ic fire">🔥</span><span><b>Combo:</b> innerhalb von 3 Zügen wieder abräumen – bis zu ×5 Punkte.</span></li>
        <li><span class="sg-how-ic fish">🐟</span><span><b>Fisch-Kissen</b> abräumen – Überraschung von Oscar!</span></li>
        <li><span class="sg-how-ic gold">${icon('flag')}</span><span><b>${fmtNum(H.first)} Punkte in einem Lauf</b> = 1 Punkt fürs Duell. Die nächste Hürde liegt ${fmtNum(H.step)} höher.</span></li>
      </ul>
      <p class="sg-rec" data-slot="rec"></p>
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const todayEl = body.querySelector('[data-slot="today"]');
  const recEl = body.querySelector('[data-slot="rec"]');
  function render() {
    todayEl.innerHTML = todayHTML(H, p, q);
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

// =====================================================================
// Sofa-Bühne (Vollbild)
// =====================================================================
function stage({ p, onClose }) {
  const day = dayKey();
  const n0 = todayOf(H, p, day).n;
  let got = 0;
  const F = stageFrame({ cls: 'ku-stage', label: 'Kuschelblock', p, help: 'Zieh die Kissen aufs Sofa' });
  const seed = qs().get('blockseed') || uid(8);
  const g = makeGame(seed);
  F.play.innerHTML = `
    <div class="ku-meta">
      <div class="ku-combo" aria-live="off"><span class="ku-flame">🔥</span><b class="tnum">×1</b><span class="ku-pips"><i></i><i></i><i></i></span></div>
    </div>
    <div class="ku-sofa">
      <span class="ku-osc-wrap">${mascot('kuro', 'idle', 'ku-osc')}</span>
      <div class="ku-board" role="application" aria-label="Sofa mit 8 mal 8 Feldern. Teil mit 1, 2 oder 3 wählen, mit den Pfeiltasten schieben, mit Enter ablegen." tabindex="0"></div>
      <div class="ku-floats" aria-hidden="true"></div>
    </div>
    <div class="ku-tray" aria-label="Kissen zur Auswahl"></div>`;
  const boardEl = F.play.querySelector('.ku-board');
  const trayEl = F.play.querySelector('.ku-tray');
  const floats = F.play.querySelector('.ku-floats');
  const comboEl = F.play.querySelector('.ku-combo');
  const osc = F.play.querySelector('.ku-osc');
  const cellEls = [];
  for (let i = 0; i < CELLS; i++) { const c = h('i', { class: 'ku-c' }); cellEls.push(c); boardEl.append(c); }
  let shown = new Array(CELLS).fill(-1);
  let closed = false, started = false, busyEnd = false;
  let sel = -1, cur = null; // gewähltes Teil (Tippen/Tastatur) und Position der Vorschau
  let drag = null;
  let nextH = H.at(n0);

  // ---------- Anzeige ----------
  function renderBoard(land = []) {
    for (let i = 0; i < CELLS; i++) {
      const v = g.board[i];
      if (shown[i] === v) continue;
      shown[i] = v;
      const el = cellEls[i];
      el.className = 'ku-c' + (v ? ` k${v & 7}` : '') + (v & FISH ? ' fish' : '');
    }
    // Lande-Hüpfer neu starten: erst bei allen weg, EINMAL neu messen, dann bei allen wieder an
    // (statt für jedes Kissen einzeln – das zwang das Handy bis zu 9× zum Neu-Rechnen der Seite)
    if (motionOK() && land.length) {
      for (const k of land) cellEls[k].classList.remove('land');
      void boardEl.offsetWidth;
      for (const k of land) cellEls[k].classList.add('land');
    }
  }
  function renderTray() {
    trayEl.innerHTML = g.tray.map((pc, i) => {
      if (!pc) return `<span class="ku-slot empty"></span>`;
      const ok = spots(g.board, pc).length > 0;
      return `<button class="ku-slot${ok ? '' : ' nofit'}${sel === i ? ' sel' : ''}" type="button" data-i="${i}" aria-label="Teil ${i + 1}: ${pc.n} ${pc.n === 1 ? 'Kissen' : 'Kissen'}${pc.fish >= 0 ? ' mit Fisch' : ''}${ok ? '' : ', passt nicht'}" aria-pressed="${sel === i}">${pieceHTML(pc)}</button>`;
    }).join('');
  }
  function renderCombo(ev) {
    const on_ = g.combo > 0;
    comboEl.classList.toggle('on', on_);
    comboEl.classList.toggle('hot', g.combo >= 3);
    comboEl.querySelector('b').textContent = `×${Math.min(g.combo, COMBO_MAX) || 1}`;
    const keep = on_ ? COMBO_KEEP - g.miss : 0;
    comboEl.querySelectorAll('.ku-pips i').forEach((x, i) => x.classList.toggle('on', i < keep));
    comboEl.classList.toggle('warn', on_ && keep === 1);
    comboEl.setAttribute('aria-label', on_ ? `Combo mal ${Math.min(g.combo, COMBO_MAX)}, noch ${keep} ${keep === 1 ? 'Zug' : 'Züge'}` : 'Keine Combo');
    if (ev?.combo > (ev?.comboBefore || 0) && motionOK()) { comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump'); }
  }
  function hudText() {
    F.tryEl.innerHTML = `${icon('flag')}<span>Hürde ${fmtNum(nextH)} · noch <b class="tnum">${fmtNum(Math.max(0, nextH - g.score))}</b></span>`;
  }
  renderBoard(); renderTray(); renderCombo(); hudText();
  const cs = () => boardEl.getBoundingClientRect().width / SIZE;
  const fitSize = () => { F.el.style.setProperty('--cs', `${cs().toFixed(1)}px`); };
  fitSize();
  const ro = new ResizeObserver(fitSize);
  ro.observe(boardEl);

  // ---------- Vorschau ----------
  let pv = [];
  function clearPreview() {
    for (const k of pv) cellEls[k].classList.remove('pv', 'hl', 'bad', ...[1, 2, 3, 4, 5, 6].map((c) => `pk${c}`));
    pv = [];
  }
  function showPreview(pc, r, c) {
    clearPreview();
    if (r == null) return false;
    const ok = fits(g.board, pc, r, c);
    if (!ok) return false;
    for (const [dr, dc] of pc.cells) { const k = idx(r + dr, c + dc); cellEls[k].classList.add('pv', `pk${pc.color}`); pv.push(k); }
    // Vorfreude: Reihen, die gleich verschwinden, leuchten schon
    const L = wouldClear(g.board, pc, r, c);
    for (const k of lineCells(L.rows, L.cols)) { cellEls[k].classList.add('hl'); pv.push(k); }
    return true;
  }

  // ---------- Ablegen ----------
  function score(ev, before) {
    countUp(F.scoreEl, before, g.score);
    // Hürden: jeder Punkt sofort in die Bilanz
    while (g.score >= nextH) {
      award(H, p, day, n0 + got);
      got++;
      F.got(got * dw('block'));
      sfx.win(); haptic([20, 40, 20]);
      F.say(`${fmtNum(nextH)} geschafft! ${plusDuel('block')}`, 'pass', 2400);
      announce(`Hürde ${fmtNum(nextH)} geschafft. ${dw('block') === 2 ? 'Zwei Punkte' : 'Ein Punkt'} für ${nameOf(p)}.`);
      if (motionOK()) { const rr = boardEl.getBoundingClientRect(); burst(rr.left + rr.width / 2, rr.top + rr.height * 0.4, { count: 30 }); }
      nextH = H.at(n0 + got);
    }
    hudText();
  }
  function floatText(text, x, y, cls = '') {
    const f = h('span', { class: `ku-float ${cls}` });
    f.textContent = text;
    f.style.left = `${x}px`; f.style.top = `${y}px`;
    floats.append(f);
    setTimeout(() => f.remove(), 1300);
  }
  function poof(keys, colors, delayOf) {
    for (const k of keys) {
      const el = cellEls[k];
      const pf = h('b', { class: `ku-poof k${colors[k] & 7}${colors[k] & FISH ? ' fish' : ''}` });
      pf.style.animationDelay = `${delayOf(k)}ms`;
      el.append(pf);
      setTimeout(() => pf.remove(), 700 + delayOf(k));
    }
  }
  function commit(i, r, c) {
    const pc = g.tray[i];
    if (!pc) return false;
    const before = g.score;
    const prev = g.board.slice();
    const ev = g.place(i, r, c);
    if (!ev) return false;
    clearPreview();
    sel = -1; cur = null;
    const full = prev.slice();
    ev.cells.forEach((k, j) => { full[k] = pc.color | (j === pc.fish ? FISH : 0); });
    renderBoard(ev.cells);
    renderTray();
    sfx.plop(); haptic(8);
    const bRect = boardEl.getBoundingClientRect(); // einmal messen, unten mehrfach nutzen
    const csz = bRect.width / SIZE;
    const center = (keys) => { let x = 0, y = 0; for (const k of keys) { x += (k % SIZE) + 0.5; y += Math.floor(k / SIZE) + 0.5; } return [x / keys.length * csz, y / keys.length * csz]; };
    if (ev.cleared.length) {
      const [cr, cc] = [r + pc.h / 2, c + pc.w / 2];
      poof(ev.cleared, full, (k) => Math.round(Math.hypot(Math.floor(k / SIZE) + 0.5 - cr, (k % SIZE) + 0.5 - cc) * 38));
      const L = ev.rows.length + ev.cols.length;
      sfx.clear(L, ev.combo);
      haptic(L > 1 ? [15, 30, 25] : 14);
      const [fx, fy] = center(ev.cleared);
      floatText(`+${fmtNum(ev.linePts)}`, fx, fy, L > 1 ? 'big' : '');
      if (ev.mult > 1) floatText(`×${ev.mult}`, fx, fy + csz * 0.9, 'mult');
      if (motionOK()) {
        burst(bRect.left + fx, bRect.top + fy, { count: 10 + L * 8, speed: [120, 320 + L * 60] });
        if (L >= 2) shake(boardEl, 4 + L * 2);
      }
      if (L >= 2) stamp(['', '', 'Doppelt!', 'Dreifach!', 'Vierfach!', 'Wahnsinn!', 'Wahnsinn!', 'Wahnsinn!'][Math.min(L, 7)], innerWidth / 2, bRect.top + 40, { cls: 'ku-stamp' });
      setMood(osc, g.combo >= 3 || L >= 2 ? 'cheer' : 'happy', 1300);
      // Fisch-Überraschungen (zufällig – nie dieselbe Belohnung)
      ev.bonus.forEach((b, n) => setTimeout(() => {
        if (closed) return;
        const bx = ((b.at % SIZE) + 0.5) * csz, by = (Math.floor(b.at / SIZE) + 0.5) * csz;
        sfx.fish(); haptic(10);
        if (b.kind === 'treat') { floatText('+250 Leckerli', bx, by, 'fish'); F.say('🐟 Leckerli! +250', 'fish'); }
        else if (b.kind === 'double') { floatText('Doppelt!', bx, by, 'fish'); F.say('🐟 Doppelte Punkte!', 'fish'); }
        else { F.say('🐟 Oscar wälzt sich übers Sofa!', 'oscar'); sfx.meow(); setMood(osc, 'cheer', 1600); }
      }, 260 + n * 380));
      if (ev.extra.length) {
        setTimeout(() => {
          if (closed) return;
          const ks = ev.extra.flatMap((e) => e.cells);
          poof(ks, full, (k) => (ev.extra[0].kind === 'row' ? (k % SIZE) : Math.floor(k / SIZE)) * 45);
          sfx.whoosh();
        }, 300);
      }
      if (ev.allClear) {
        setTimeout(() => {
          if (closed) return;
          sfx.fever(); haptic([30, 40, 30, 40, 60]);
          F.say('Alles leer! +2.000', 'pass', 2600);
          const br = boardEl.getBoundingClientRect();
          if (motionOK()) celebrate(br.left + br.width / 2, br.top + br.height / 2);
        }, 400);
      }
    } else if (ev.broke) {
      sfx.fizzle();
      F.say('Combo vorbei', 'bad', 1200);
      setMood(osc, 'sad', 1200);
    } else if (g.combo && COMBO_KEEP - g.miss === 1) {
      F.say('Letzter Zug für die Combo!', 'warn', 1300);
    }
    renderCombo(ev);
    score(ev, before);
    if (ev.dealt && motionOK()) trayEl.querySelectorAll('.ku-slot').forEach((s, n) => { s.style.animationDelay = `${n * 70}ms`; s.classList.add('deal'); });
    if (ev.over) setTimeout(stuck, ev.cleared.length ? 700 : 350);
    else if (sel < 0 && document.activeElement === document.body) boardEl.focus({ preventScroll: true });
    return true;
  }

  // ---------- Ziehen ----------
  // br: Lage des Sofas – beim Ziehen einmal gemerkt (es bewegt sich dabei nicht), spart Rechnen bei jeder Fingerbewegung
  const boardPos = (pc, left, top, br = boardEl.getBoundingClientRect()) => {
    const s = br.width / SIZE;
    return [Math.round((top - br.top) / s), Math.round((left - br.left) / s)];
  };
  trayEl.addEventListener('pointerdown', (e) => {
    const slot = e.target.closest('.ku-slot[data-i]');
    if (!slot || !started || busyEnd || !F.over.hidden) return;
    const i = +slot.dataset.i;
    const pc = g.tray[i];
    if (!pc) return;
    e.preventDefault();
    const s = cs();
    const el = h('div', { class: 'ku-drag' });
    el.innerHTML = pieceHTML(pc, 'big');
    F.el.append(el);
    const lift = e.pointerType === 'mouse' ? 0 : s * 1.2 + 26;
    drag = { i, pc, el, slot, lift, s, br: boardEl.getBoundingClientRect(), x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false, r: null, c: null, ok: false, id: e.pointerId };
    slot.classList.add('lifted');
    moveDrag(e.clientX, e.clientY);
    sfx.tap();
  });
  function moveDrag(x, y) {
    const d = drag;
    if (!d) return;
    if (Math.hypot(x - d.x0, y - d.y0) > 8) d.moved = true;
    const w = d.pc.w * d.s, hh = d.pc.h * d.s;
    const left = x - w / 2;
    const top = y - (d.lift ? hh + d.lift : hh / 2);
    d.el.style.transform = `translate(${left}px, ${top}px)`;
    const [r, c] = boardPos(d.pc, left, top, d.br);
    if (r !== d.r || c !== d.c) {
      d.r = r; d.c = c;
      d.ok = showPreview(d.pc, r, c);
    }
    d.el.classList.toggle('ok', d.ok);
  }
  const onMove = (e) => { if (drag && e.pointerId === drag.id) { e.preventDefault(); moveDrag(e.clientX, e.clientY); } };
  const onUp = (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.id) return;
    drag = null;
    const tap = !d.moved && performance.now() - d.t0 < 450;
    if (!tap && d.ok && commit(d.i, d.r, d.c)) { d.el.remove(); return; }
    clearPreview();
    d.slot.classList.remove('lifted');
    // Zurück in die Ablage fliegen
    const sr = d.slot.getBoundingClientRect();
    if (motionOK() && !tap) {
      d.el.style.transition = 'transform .22s cubic-bezier(.3,1.3,.5,1), opacity .22s';
      d.el.style.transform = `translate(${sr.left + sr.width / 2 - d.pc.w * d.s / 2}px, ${sr.top + sr.height / 2 - d.pc.h * d.s / 2}px) scale(.5)`;
      d.el.style.opacity = '0';
      setTimeout(() => d.el.remove(), 240);
    } else d.el.remove();
    if (tap) select(d.i);
    else if (!d.ok && d.moved) sfx.tap();
  };
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  // ---------- Tippen / Tastatur: Teil wählen, Platz zeigen, ablegen ----------
  function select(i) {
    const pc = g.tray[i];
    if (!pc) return;
    sel = i;
    const sp = spots(g.board, pc);
    // Startplatz: möglichst in der Mitte
    sp.sort((a, b) => Math.hypot(a[0] + pc.h / 2 - 4, a[1] + pc.w / 2 - 4) - Math.hypot(b[0] + pc.h / 2 - 4, b[1] + pc.w / 2 - 4));
    cur = sp[0] ? [...sp[0]] : [0, 0];
    renderTray();
    showCursor();
    boardEl.focus({ preventScroll: true });
    announce(`Teil ${i + 1} gewählt. Pfeiltasten zum Schieben, Enter zum Ablegen – oder aufs Sofa tippen.`);
  }
  function showCursor() {
    if (sel < 0 || !cur) return;
    const pc = g.tray[sel];
    const ok = showPreview(pc, cur[0], cur[1]);
    if (!ok) { // passt hier nicht: Umriss rot zeigen
      for (const [dr, dc] of pc.cells) {
        const r = cur[0] + dr, c = cur[1] + dc;
        if (r < SIZE && c < SIZE) { const k = idx(r, c); cellEls[k].classList.add('bad'); pv.push(k); }
      }
    }
  }
  boardEl.addEventListener('click', (e) => {
    if (sel < 0 || !F.over.hidden) return;
    const pc = g.tray[sel];
    const br = boardEl.getBoundingClientRect();
    const s = br.width / SIZE;
    const r = Math.floor((e.clientY - br.top) / s - (pc.h - 1) / 2 + 0.0001);
    const c = Math.floor((e.clientX - br.left) / s - (pc.w - 1) / 2 + 0.0001);
    const rr = Math.max(0, Math.min(SIZE - pc.h, r)), cc = Math.max(0, Math.min(SIZE - pc.w, c));
    if (cur && cur[0] === rr && cur[1] === cc && fits(g.board, pc, rr, cc)) { commit(sel, rr, cc); return; }
    cur = [rr, cc];
    if (fits(g.board, pc, rr, cc)) commit(sel, rr, cc);
    else { showCursor(); shake(boardEl, 3); sfx.tap(); }
  });
  F.el.addEventListener('keydown', (e) => {
    if (!started || !F.over.hidden) return;
    if (['1', '2', '3'].includes(e.key)) { const i = +e.key - 1; if (g.tray[i]) { e.preventDefault(); select(i); } return; }
    if (e.key === 'Escape' && sel >= 0) { e.preventDefault(); e.stopPropagation(); sel = -1; cur = null; clearPreview(); renderTray(); return; }
    if (sel < 0) {
      if (e.key.startsWith('Arrow') || e.key === 'Enter') { const i = g.tray.findIndex((x) => x); if (i >= 0) { e.preventDefault(); select(i); } }
      return;
    }
    const pc = g.tray[sel];
    const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (mv) {
      e.preventDefault();
      cur = [Math.max(0, Math.min(SIZE - pc.h, cur[0] + mv[0])), Math.max(0, Math.min(SIZE - pc.w, cur[1] + mv[1]))];
      showCursor();
      sfx.tick();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!commit(sel, cur[0], cur[1])) { shake(boardEl, 3); sfx.bad(); }
    }
  });

  // ---------- Kein Platz mehr ----------
  function stuck() {
    if (closed || !g.over) return;
    setMood(osc, 'shock');
    sfx.bad(); haptic([30, 30, 60]);
    if (!g.rescued) {
      F.card(`<h2>Kein Kissen passt mehr</h2>
        <p class="soft">${got ? `Schon +${got * dw('block')} ${pts(got * dw('block'))} fürs Duell in diesem Lauf.` : `Noch <b>${fmtNum(Math.max(0, nextH - g.score))}</b> Punkte bis zur Hürde.`}</p>
        <div class="ku-help-osc">${mascot('kuro', 'happy', 'ku-osc big')}<span>Oscar kann einmal pro Lauf Platz machen.</span></div>
        <div class="sg-res-acts">
          <button class="btn primary big block" type="button" data-a="rescue">${icon('sparkle')}<span>Oscar, hilf mir!</span></button>
          <button class="btn quiet block" type="button" data-a="end">${icon('flag')}<span>Lauf beenden</span></button>
        </div>`);
    } else showResult('full');
  }
  function rescue() {
    const prev = g.board.slice();
    const res = g.rescue();
    F.hideCard();
    if (!res) return;
    sfx.meow(); haptic([10, 30, 10]);
    setMood(osc, 'cheer', 1800);
    F.say('Oscar macht Platz! 🐾', 'oscar', 2000);
    const ks = res.lines.flatMap((l) => l.cells);
    poof(ks, prev, (k) => ((k % SIZE) + Math.floor(k / SIZE)) * 25);
    renderBoard(); renderTray(); renderCombo();
    if (g.over) setTimeout(stuck, 600);
  }

  // ---------- Pause, Ergebnis ----------
  function showPause() {
    if (closed || !F.over.hidden || !started) return;
    F.card(`<h2>Pause</h2><p class="soft">${got ? `Schon ${got * dw('block') === 1 ? 'ein Punkt' : got * dw('block') + ' Punkte'} fürs Duell in diesem Lauf – sie sind sicher.` : 'Das Sofa wartet auf dich.'}</p>
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="go">${icon('next')}<span>Weiterspielen</span></button>
      <button class="btn quiet block" type="button" data-a="end">${icon('flag')}<span>Lauf beenden</span></button></div>`);
  }
  F.el.querySelector('.sg-pause').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); showPause(); });
  F.over.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') F.hideCard();
    else if (a === 'rescue') rescue();
    else if (a === 'end') showResult(g.over ? 'full' : 'stop');
    else if (a === 'again') { sfx.pop(); close(true); }
    else if (a === 'close') close(false);
  });
  function showResult(why) {
    busyEnd = true;
    const allTime = get(recKey(p), 0) || 0;
    const isRec = g.score > allTime && g.score > 0;
    if (isRec) set(recKey(p), g.score);
    const t = todayOf(H, p, day);
    setMood(osc, got || isRec ? 'cheer' : 'sad');
    F.card(`
      <p class="sg-res-k">${why === 'stop' ? 'Lauf beendet' : 'Das Sofa ist voll'}</p>
      <p class="sg-res-h"><b class="tnum">${fmtNum(g.score)}</b><span>Punkte</span></p>
      ${resultLine(got * dw('block'), g.score, t.next)}
      ${isRec ? `<p class="sg-res-all">${icon('crown')}<span>Neuer Rekord!</span></p>` : allTime ? `<p class="soft">Dein Rekord: ${fmtNum(allTime)}</p>` : ''}
      <p class="soft">${g.lines} ${g.lines === 1 ? 'Reihe' : 'Reihen'} abgeräumt${g.bestCombo >= 2 ? ` · beste Combo ×${Math.min(g.bestCombo, COMBO_MAX)}${g.bestCombo > COMBO_MAX ? ` (${g.bestCombo} am Stück)` : ''}` : ''}${g.fish ? ` · 🐟 × ${g.fish}` : ''}</p>
      <p class="sg-res-day">Heute: <b>${t.n * dw('block')}</b> ${pts(t.n * dw('block'))} fürs Duell · nächste Hürde <b>${fmtNum(t.next)}</b></p>
      <div class="sg-res-acts">
        <button class="btn primary big block" type="button" data-a="again">${icon('refresh')}<span>Nochmal spielen</span></button>
        <button class="btn quiet block" type="button" data-a="close">${icon('check')}<span>Fertig</span></button>
      </div>`, got || isRec ? 'rec' : '');
    if ((got || isRec) && motionOK()) setTimeout(() => celebrate(), 200);
  }
  function close(again = false) {
    if (closed) return;
    closed = true;
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    drag?.el.remove();
    F.remove();
    onClose?.(again);
  }

  // Countdown, dann los (Testhilfe: der Bot legt von allein)
  (async () => {
    if (!(await F.countdown(() => closed, ['3', '2', '1', 'Los!']))) return;
    started = true;
    boardEl.focus({ preventScroll: true });
    if (!bot()) return;
    while (!closed) {
      await sleep(40);
      if (!F.over.hidden) {
        const a = F.over.querySelector('[data-a="rescue"]');
        if (a) a.click(); else break;
        continue;
      }
      if (g.over) { await sleep(200); continue; }
      const m = botMove(g, 1);
      if (!m) { await sleep(100); continue; }
      commit(m.i, m.r, m.c);
      if (got && qs().get('blockbot') === 'hurdle') { showPause(); break; }
    }
  })();
  return { close: () => close(false) };
}

// Den Kuschelblock gibt es nur allein – alte Links führen zum Start
export function play() {
  nav('#/neu/block', { replace: true });
  return () => {};
}
