// Update-Bildschirm als Diashow: kommt auf jedem Handy genau einmal nach einem Update (gemerkt in „newsSeen“).
// Einleitung immer gleich: „HALLO <NAME> 🥹✌️‼️“ → „nicht ausflippen!“ (hibbeliger Oscar) → „Hier ist ein.....“
// → „NEUES UPDATEEEEE 😱😱‼️‼️“, danach die Folien aus js/data/news.js. Unten weiterklicken. Stil: css/news.css
import { h, esc } from '../core/dom.js';
import { me, get, set, emit } from '../core/store.js';
import { nameOf } from '../core/util.js';
import { mascot, setMood } from '../art/mascots.js';
import { sfx, haptic } from '../core/sound.js';
import { motionOK } from '../core/theme.js';
import { confetti, burst, flash } from '../core/fx.js';
import { announce } from '../core/ui.js';
import { latestNews } from '../data/news.js';

const KEY = 'newsSeen';
export const newsPending = () => !!me.get() && get(KEY, null) !== latestNews().id;

let cssReady = null;
function loadCss() {
  if (!cssReady) {
    cssReady = new Promise((done) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = 'css/news.css';
      l.onload = l.onerror = () => done();
      document.head.append(l);
    });
  }
  return cssReady;
}

// Text in Wörter und Buchstaben zerlegen (Emojis bleiben ganz) – jeder Buchstabe hüpft einzeln herein
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('de', { granularity: 'grapheme' }) : null;
const graphemes = (s) => (SEG ? [...SEG.segment(s)].map((x) => x.segment) : Array.from(s));
const isEmo = (g) => /\p{Extended_Pictographic}|‼/u.test(g);
function letters(text, start = 0) {
  let i = start;
  return text.split(' ').map((w) => `<span class="nws-w">${graphemes(w).map((g) => `<span class="nws-l${isEmo(g) ? ' nws-emo' : ''}" style="--i:${i++}">${esc(g)}</span>`).join('')}</span>`).join(' ');
}

// Die vier Einleitungsfolien + die Folien des Updates
function slidesFor(news) {
  const name = (nameOf(me.get()) || '').toUpperCase();
  return [
    { kind: 'hello', big: `HALLO ${name} 🥹✌️‼️`, btn: 'hiiii 🥹' },
    { kind: 'calm', big: 'nicht ausflippen!', btn: 'ok ok ich bleib ruhig 😳' },
    { kind: 'dots', big: 'Hier ist ein', btn: 'ein WAS??' },
    { kind: 'boom', big: 'NEUES UPDATEEEEE 😱😱‼️‼️', btn: 'zeig her 👀' },
    ...news.slides,
  ];
}

function slideHTML(s) {
  const big = (cls = '') => `<h1 class="nws-big ${cls}">${letters(s.big)}</h1>`;
  const text = s.text ? `<p class="nws-text">${esc(s.text)}</p>` : '';
  const small = s.small ? `<p class="nws-small">${esc(s.small)}</p>` : '';
  switch (s.kind) {
    case 'hello':
      return `<div class="nws-hearts" aria-hidden="true"><i>💗</i><i>💜</i></div>${big('nws-hello')}`;
    case 'calm':
      return `<div class="nws-osc" aria-hidden="true">
          <span class="nws-lines"><i></i><i></i><i></i><i></i></span>
          <span class="nws-bang nws-b1">‼️</span><span class="nws-bang nws-b2">❗</span><span class="nws-bang nws-b3">💦</span>
          ${mascot('kuro', 'shock', 'nws-masc')}
        </div>${big('nws-calm')}`;
    case 'dots': {
      // Die fünf Punkte kleben am letzten Wort, damit sie nie allein in eine neue Zeile rutschen
      const words = s.big.split(' ');
      const last = words.pop();
      const head = words.length ? letters(words.join(' ')) + ' ' : '';
      const tail = letters(last, s.big.length - last.length).replace(/<\/span>$/, '');
      const dots = [0, 1, 2, 3, 4].map((d) => `<span class="nws-dot" style="--d:${d}">.</span>`).join('');
      return `<h1 class="nws-big nws-dots">${head}${tail}${dots}</span></h1>`;
    }
    case 'boom': {
      // „UPDATEEEEE“: die vielen E wackeln wie eine Welle
      const [a, ...rest] = s.big.split(' ');
      const word = graphemes(a).map((g, i) => `<span class="nws-l${i >= 6 ? ' nws-wave' : ''}" style="--i:${i}">${esc(g)}</span>`).join('');
      return `<div class="nws-rays" aria-hidden="true"></div><h1 class="nws-big nws-boom"><span class="nws-w">${word}</span> ${letters(rest.join(' '), 12)}</h1>`;
    }
    case 'chat':
      return `${big('nws-sm')}<div class="nws-chatdemo" aria-hidden="true">
          <span class="nws-peek"><b>${esc(nameOf(me.get() === 'jos' ? 'joh' : 'jos'))}</b>hiii 🥹 spielst du mit?</span>
          <span class="nws-fab"><svg viewBox="0 0 48 48"><path class="nws-fb" d="M24 7c10.5 0 19 6.9 19 15.6S34.5 38.2 24 38.2c-1.9 0-3.7-.2-5.4-.6L10 42l1.8-7.4C7.6 31.8 5 27.4 5 22.6 5 13.9 13.5 7 24 7z"/><path class="nws-fh" d="M24 30.5s-7.5-4.6-7.5-9.5c0-2.4 1.8-4.2 4-4.2 1.6 0 2.8.9 3.5 2.1.7-1.2 1.9-2.1 3.5-2.1 2.2 0 4 1.8 4 4.2 0 4.9-7.5 9.5-7.5 9.5z"/></svg><b class="nws-badge"><span>1</span><span>2</span><span>3</span></b></span>
        </div>${text}${small}`;
    case 'cards':
      return `${big('nws-sm')}<ul class="nws-cards">${(s.items || []).map((it, i) => `<li style="--k:${i}"><span class="nws-ce">${esc(it.e)}</span><span><b>${esc(it.t)}</b><small>${esc(it.s)}</small></span></li>`).join('')}</ul>`;
    case 'points':
      return `<div class="nws-trophy" aria-hidden="true"><span class="nws-tr">🏆</span><b class="nws-p nws-p1">+1</b><b class="nws-p nws-p2">+1</b><b class="nws-p nws-p3">+1</b></div>${big('nws-sm')}${text}`;
    case 'end':
      return `<div class="nws-endheart" aria-hidden="true">💖</div>${big('nws-sm nws-end')}${text}`;
    default:
      return `${big('nws-sm')}${text}${small}`;
  }
}

export async function showNews({ force = false } = {}) {
  const news = latestNews();
  if (!force && !newsPending()) return;
  if (document.querySelector('.nws')) return;
  await loadCss();
  const slides = slidesFor(news);
  const html = document.documentElement;
  html.classList.add('news-open');
  emit('news', { open: true });
  const root = h('div', { class: 'nws', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Neuigkeiten', tabindex: '-1' });
  const bits = ['💖', '✨', '🎀', '⭐', '🫧', '💗', '☁️', '🌸', '💜', '✨', '🍓', '💫', '🎀', '💕'];
  root.innerHTML = `
    <div class="nws-bg" aria-hidden="true">${bits.map((b, i) => `<i style="--x:${(i * 37) % 100};--s:${0.7 + ((i * 13) % 7) / 10};--t:${7 + (i % 5) * 1.6}s;--dl:-${(i * 1.3) % 9}s">${b}</i>`).join('')}</div>
    <div class="nws-top">
      <div class="nws-prog" aria-hidden="true">${slides.map(() => '<i></i>').join('')}</div>
      <button class="nws-skip" type="button">überspringen</button>
    </div>
    <div class="nws-stage" aria-live="polite"></div>
    <div class="nws-bottom"><button class="nws-next" type="button"><span></span></button></div>`;
  document.body.append(root);
  const stage = root.querySelector('.nws-stage');
  const next = root.querySelector('.nws-next');
  const prog = [...root.querySelectorAll('.nws-prog i')];
  let i = -1, busy = false, timers = [], jitter = 0;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function show(k) {
    const s = slides[k];
    i = k;
    timers.forEach(clearTimeout); timers = [];
    clearInterval(jitter);
    const old = stage.querySelector('.nws-slide:not(.nws-leave)');
    if (old) {
      old.classList.add('nws-leave');
      setTimeout(() => old.remove(), motionOK() ? 420 : 0);
    }
    const el = h('section', { class: `nws-slide nws-k-${s.kind}` });
    el.innerHTML = slideHTML(s);
    stage.append(el);
    root.dataset.k = String(k % 6);
    prog.forEach((p, n) => { p.classList.toggle('nws-on', n <= k); p.classList.toggle('nws-now', n === k); });
    const label = next.querySelector('span');
    label.textContent = s.btn || 'weiter ✨';
    next.classList.remove('nws-boing'); void next.offsetWidth; next.classList.add('nws-boing');
    next.classList.toggle('nws-last', k === slides.length - 1);
    announce(s.big + (s.text ? '. ' + s.text : ''));
    // Besondere Momente
    if (s.kind === 'hello') { sfx.join(); haptic(10); }
    if (s.kind === 'calm') {
      sfx.meow?.();
      const m = el.querySelector('.nws-masc');
      const moods = ['shock', 'cheer', 'shock', 'happy'];
      let n = 0;
      if (motionOK()) jitter = setInterval(() => setMood(m, moods[++n % moods.length]), 260);
      haptic([8, 30, 8, 30, 8]);
    }
    if (s.kind === 'dots') {
      for (let d = 0; d < 5; d++) later(() => { sfx.tap(); haptic(4); }, 700 + d * 420);
    }
    if (s.kind === 'boom') {
      if (motionOK()) { flash('#fff', 0.7); later(() => confetti({ count: 120, emojiRate: 0.22 }), 120); }
      sfx.win?.(); haptic([20, 40, 20, 40, 60]);
    }
    if (s.kind === 'cards') (s.items || []).forEach((_, n) => later(() => sfx.pop(), 450 + n * 260));
    if (s.kind === 'points') later(() => sfx.good(), 500);
    if (s.kind === 'end') later(() => { sfx.sparkle?.(); if (motionOK()) { const r = el.querySelector('.nws-endheart').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { count: 28 }); } }, 600);
  }

  function go(d = 1) {
    if (busy) return;
    if (i + d >= slides.length) { finish(true); return; }
    if (i + d < 0) return;
    busy = true;
    setTimeout(() => { busy = false; }, motionOK() ? 320 : 0);
    sfx.pop(); haptic(6);
    show(i + d);
  }

  function finish(party) {
    set(KEY, news.id);
    timers.forEach(clearTimeout);
    clearInterval(jitter);
    document.removeEventListener('keydown', onKey, true);
    if (party && motionOK()) confetti({ count: 90 });
    root.classList.add('nws-bye');
    setTimeout(() => {
      root.remove();
      html.classList.remove('news-open');
      emit('news', { open: false });
      document.getElementById('app')?.focus({ preventScroll: true });
    }, motionOK() ? 450 : 0);
  }

  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation(); go(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); e.stopPropagation(); go(-1); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
  };
  document.addEventListener('keydown', onKey, true);
  next.addEventListener('click', () => go(1));
  root.querySelector('.nws-skip').addEventListener('click', () => finish(false));
  show(0);
  setTimeout(() => next.focus({ preventScroll: true }), 80);
}
