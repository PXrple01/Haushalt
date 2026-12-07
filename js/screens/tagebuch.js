// Oscars Tagebuch (#/tagebuch): ein Notizbuch zum Blättern. Jeden Abend ab 18 Uhr schreibt Oscar über euren Tag,
// jedes Mal in einer anderen Form. Sonntags liegt stattdessen der „Kater-Kurier“ drin, seine Zeitung über die Woche.
// Vor 18 Uhr klebt ein Notizzettel oben: was Oscar sich heute schon gemerkt hat.
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { mascot } from '../art/mascots.js';
import { on } from '../core/store.js';
import { listDe } from '../core/util.js';
import { currentTheme, motionOK } from '../core/theme.js';
import { buildScene } from '../core/scene.js';
import { sfx, haptic } from '../core/sound.js';
import { goBack } from '../core/router.js';
import { setWhere } from '../core/net.js';
import { look } from '../core/wardrobe.js';
import { getPhoto, wantPhotos } from '../core/photos.js';
import { dateLine } from '../core/diary-logic.js';
import { entries, notes, markRead, newestDay, WRITE_HOUR } from '../core/diary.js';

// So heißt die Form, in der Oscar an diesem Tag schreibt
const FMT = {
  hallo: 'Vorstellung', brief: 'Brief', liste: 'Hitliste', gedicht: 'Gedicht', gericht: 'Gerichtsprotokoll', ticker: 'Liveticker',
  beschwerde: 'Beschwerde', rezept: 'Rezept', horoskop: 'Horoskop', traum: 'Traumtagebuch', interview: 'Interview', wetter: 'Wetterbericht',
  studie: 'Verhaltensstudie', todo: 'To-do-Liste', telegramm: 'Telegramm', haiku: 'Haiku', agent: 'Geheimbericht', kritik: 'Kritik',
  kiki: 'Chat mit Kiki', doku: 'Naturdoku', steckbrief: 'Steckbrief', zeugnis: 'Zeugnis', napf: 'Liebesbrief', polizei: 'Polizeibericht',
  sport: 'Sportreportage', wunsch: 'Wunschzettel', ansage: 'Durchsage', maerchen: 'Märchen', boerse: 'Börsenbericht', anleitung: 'Anleitung',
  presse: 'Pressemitteilung', speisekarte: 'Speisekarte', quiz: 'Quiz', kurier: 'Zeitung',
};

let cssReady = null;
function loadCss() {
  if (!cssReady) {
    cssReady = new Promise((done) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = 'css/diary.css';
      l.onload = l.onerror = () => done();
      document.head.append(l);
    });
  }
  return cssReady;
}

const shortDate = (day) => dateLine(day).replace(/^(\w{2})\w*,/, '$1.,');

function block(b) {
  const li = (arr, fn) => arr.map(fn).join('');
  switch (b.t) {
    case 'p': return `<p>${esc(b.s)}</p>`;
    case 'h': return `<h3 class="db-h">${esc(b.s)}</h3>`;
    case 'list': return b.ord ? `<ol class="db-list">${li(b.s, (x) => `<li>${esc(x)}</li>`)}</ol>` : `<ul class="db-list">${li(b.s, (x) => `<li>${esc(x)}</li>`)}</ul>`;
    case 'poem': return `<p class="db-poem">${b.s.map(esc).join('<br>')}</p>`;
    case 'kv': return `<dl class="db-kv${b.s.some(([, v]) => String(v).length > 28) ? ' long' : ''}">${li(b.s, ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)}</dl>`;
    case 'big': return `<p class="db-big">${esc(b.s)}</p>`;
    case 'sig': return `<p class="db-sig">${esc(b.s)}</p>`;
    case 'ps': return `<p class="db-ps">${esc(b.s)}</p>`;
    case 'tick': return `<ul class="db-tick">${li(b.s, ([t, x]) => `<li><span class="db-time">+++ ${esc(t)} +++</span> ${esc(x)}</li>`)}</ul>`;
    case 'check': return `<ul class="db-check">${li(b.s, ([done, x]) => `<li class="${done ? 'done' : ''}"><span class="db-box" aria-hidden="true"></span><span class="sr-only">${done ? 'erledigt:' : 'offen:'} </span>${esc(x)}</li>`)}</ul>`;
    case 'qa': return `<dl class="db-qa">${li(b.s, ([q, a]) => `<div><dt>${esc(q)}</dt><dd>${esc(a)}</dd></div>`)}</dl>`;
    case 'chat': return `<ol class="db-chat">${li(b.s, ([w, x]) => `<li class="${w === 'k' ? 'k' : 'o'}"><b>${w === 'k' ? 'Kiki' : 'Oscar'}</b> ${esc(x)}</li>`)}</ol>`;
    // Kater-Kurier
    case 'mast': return `<header class="kk-mast"><h2 class="kk-name">${esc(b.s)}</h2><p class="kk-sub">${esc(b.sub)}</p></header>`;
    case 'head': return `<h3 class="kk-head">${esc(b.s)}</h3>`;
    case 'sec': return `<h4 class="kk-sec">${esc(b.s)}</h4>`;
    case 'photo': return `<figure class="kk-photo"><span class="kk-img" data-pid="${esc(b.pid)}"><span class="kk-miss">📷 Das Foto ist noch auf dem anderen Handy.</span></span><figcaption>${esc(b.s)}</figcaption></figure>`;
    case 'ads': return `<ul class="kk-ads">${li(b.s, (x) => `<li>${esc(x)}</li>`)}</ul>`;
    case 'riddle': return `<div class="kk-riddle"><p>${esc(b.s)}</p><p class="kk-ans"><span>Auflösung: ${esc(b.a)}</span></p></div>`;
    default: return '';
  }
}

// Form als kleine Notiz neben dem Datum – nur, wenn sie nicht schon im Titel steht
function fmtLabel(e) {
  const l = FMT[e.fmt];
  return l && !e.title.toLowerCase().includes(l.toLowerCase()) ? `<span class="db-fmt">${esc(l)}</span>` : '';
}

function pageHtml(e) {
  if (e.kind === 'paper') {
    const [mast, head, ...rest] = e.blocks;
    // Rubriken bleiben in einer Spalte zusammen (Überschrift + Inhalt)
    const parts = [];
    for (const b of rest) {
      if (b.t === 'sec' || !parts.length) parts.push([]);
      parts.at(-1).push(b);
    }
    return `
      <article class="db-page kk" aria-labelledby="db-title">
        ${block(mast)}
        <h3 class="kk-head" id="db-title">${esc(head.s)}</h3>
        <div class="kk-cols">${parts.map((p) => `<section class="kk-part">${p.map(block).join('')}</section>`).join('')}</div>
      </article>`;
  }
  return `
    <article class="db-page" aria-labelledby="db-title">
      <span class="db-tape" aria-hidden="true"></span>
      <span class="db-oscar" aria-hidden="true">${mascot('kuro', e.mood || 'idle', 'db-masc', { look: look() })}</span>
      <p class="db-meta"><span>${esc(dateLine(e.day))}</span>${fmtLabel(e)}</p>
      <h2 class="db-title" id="db-title">${esc(e.title)}</h2>
      <div class="db-body">${e.blocks.map(block).join('')}</div>
    </article>`;
}

function noteHtml() {
  const n = notes();
  if (!n) return '';
  const when = n.paper ? `Heute um ${WRITE_HOUR} Uhr erscheint der Kater-Kurier!` : `Heute Abend um ${WRITE_HOUR} Uhr schreibt Oscar weiter.`;
  const what = n.notes.length ? `Notiert hat er sich schon: ${listDe(n.notes)}.` : 'Notiert hat er sich noch nichts. Oscar wartet. Er ist sehr gut im Warten.';
  return `<aside class="db-note" aria-label="Oscars Notizzettel"><b>${esc(when)}</b> ${esc(what)}</aside>`;
}

export async function mount(root) {
  buildScene(currentTheme());
  setWhere('lobby');
  await loadCss();
  const s = h('section', { class: 'screen db stack' });
  root.append(s);
  let list = entries();
  let i = list.length - 1;
  markRead();

  s.innerHTML = `
    <header class="g-top">
      <button class="iconbtn" type="button" data-a="back" aria-label="Zur Lobby">${icon('back')}</button>
      <div class="g-head"><h1 class="g-title">Oscars Tagebuch</h1></div>
      <span class="slot" aria-hidden="true"></span>
    </header>
    <div data-slot="note"></div>
    <div class="db-book" data-slot="book" aria-live="polite"></div>
    <nav class="db-nav" aria-label="Blättern">
      <button class="btn db-prev" type="button" data-a="prev"><span aria-hidden="true">‹</span> Älter</button>
      <span class="db-pos tnum" data-slot="pos"></span>
      <button class="btn db-next" type="button" data-a="next">Neuer <span aria-hidden="true">›</span></button>
    </nav>
    <details class="db-toc" data-slot="toc"></details>`;
  const slot = (k) => s.querySelector(`[data-slot="${k}"]`);

  async function hydrate() {
    const miss = [];
    for (const el of s.querySelectorAll('.kk-img[data-pid]:not(.has)')) {
      const ph = await getPhoto(el.dataset.pid);
      if (!el.isConnected || el.classList.contains('has')) continue;
      if (!ph) { miss.push(el.dataset.pid); continue; }
      const img = new Image();
      img.alt = 'Foto der Woche aus der Fotojagd'; img.decoding = 'async'; img.src = ph.data;
      el.replaceChildren(img);
      el.classList.add('has');
    }
    if (miss.length) wantPhotos(miss);
  }

  function toc() {
    const d = slot('toc');
    const open = d.open;
    d.innerHTML = `<summary>Alle Seiten <span class="tnum">(${list.length})</span></summary>
      <ol class="db-toc-list" reversed>${list.map((e, k) => ({ e, k })).reverse().map(({ e, k }) => `
        <li><button type="button" data-go="${k}"${k === i ? ' aria-current="page"' : ''}><span class="db-toc-d">${esc(shortDate(e.day))}</span> <span class="db-toc-t">${esc(e.kind === 'paper' ? '📰 Kater-Kurier' : e.title)}</span></button></li>`).join('')}
      </ol>`;
    d.open = open;
  }

  function show(dir = 0) {
    const e = list[i];
    const book = slot('book');
    book.innerHTML = pageHtml(e);
    const pg = book.firstElementChild;
    if (dir && motionOK()) pg.classList.add(dir > 0 ? 'turn-next' : 'turn-prev');
    slot('pos').textContent = `Seite ${i + 1} von ${list.length}`;
    s.querySelector('[data-a="prev"]').disabled = i <= 0;
    s.querySelector('[data-a="next"]').disabled = i >= list.length - 1;
    slot('note').innerHTML = i === list.length - 1 ? noteHtml() : '';
    toc();
    hydrate();
  }
  show();

  function go(k, focus) {
    k = Math.max(0, Math.min(list.length - 1, k));
    if (k === i) return;
    const dir = k > i ? 1 : -1;
    i = k;
    sfx.tap(); haptic(6);
    show(dir);
    if (focus) slot('book').querySelector('h2, h3')?.setAttribute('tabindex', '-1');
    if (focus) slot('book').querySelector('#db-title')?.focus({ preventScroll: true });
    const top = slot('book').getBoundingClientRect().top;
    if (top < 0) window.scrollBy({ top: top - 70, behavior: motionOK() ? 'smooth' : 'auto' });
  }

  s.addEventListener('click', (e) => {
    const t = e.target.closest('[data-a], [data-go]');
    if (!t) return;
    if (t.dataset.go) { go(+t.dataset.go, true); slot('toc').open = false; return; }
    const a = t.dataset.a;
    if (a === 'back') { sfx.tap(); goBack('#/lobby'); }
    else if (a === 'prev') go(i - 1);
    else if (a === 'next') go(i + 1);
  });

  // Wischen: nach links = neuere Seite, nach rechts = ältere
  let sx = 0, sy = 0, st = 0;
  const book = slot('book');
  book.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; st = Date.now(); });
  book.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Date.now() - st < 700 && Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) * 0.6) go(i + (dx < 0 ? 1 : -1));
  });
  const onKey = (e) => {
    if (e.target.closest?.('input, textarea, [contenteditable]') || !s.isConnected) return;
    if (e.key === 'ArrowLeft') go(i - 1);
    else if (e.key === 'ArrowRight') go(i + 1);
  };
  document.addEventListener('keydown', onKey);

  // Neue Daten (anderes Handy, neue Partie) oder 18 Uhr: Seiten neu zusammenstellen
  let newest = newestDay();
  function refresh() {
    const atEnd = i === list.length - 1;
    const cur = list[i];
    list = entries();
    const same = list.findIndex((e) => e.day === cur.day && e.kind === cur.kind && e.fmt === cur.fmt);
    i = atEnd ? list.length - 1 : same >= 0 ? same : Math.min(i, list.length - 1);
    show();
    markRead();
  }
  const offs = [on('stats', refresh), on('garden', refresh), on('ward', refresh), on('chat', () => slot('note').innerHTML = i === list.length - 1 ? noteHtml() : ''), on('photo', hydrate)];
  const tick = setInterval(() => { if (newestDay() !== newest) { newest = newestDay(); refresh(); } }, 60000);
  return () => { offs.forEach((f) => f()); clearInterval(tick); document.removeEventListener('keydown', onKey); };
}
