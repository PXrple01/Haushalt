// Chat-Bläschen (in Lobby & Co. unten links, lässt sich an jeden Rand schieben) mit roter Zahl für neue Nachrichten
// und ein Chatfenster, das höchstens die halbe Höhe einnimmt – das Spiel darüber bleibt sichtbar und bedienbar.
// In Spielen dockt das Bläschen oben neben „?“ bzw. „Pause“ an, damit es nie Spielknöpfe (Tastaturen …) verdeckt.
// Sichtbar nur bei „Weit weg“ mit Code (sonst gibt es kein zweites Handy). Stil: css/chat.css
import { h, esc } from './dom.js';
import { icon } from '../art/icons.js';
import { miniHalf } from '../art/heart.js';
import { me, prefs, on, get, set } from './store.js';
import { nameOf, other, clamp } from './util.js';
import { netState } from './net.js';
import { messages, unread, markRead, say, typing, seenBy, MAX_LEN } from './chat.js';
import { sfx, haptic } from './sound.js';
import { motionOK } from './theme.js';
import { announce } from './ui.js';

const EMO = ['🥹', '❤️', '😂', '😱', '✌️', '‼️', '🥰', '🐾'];
const BUBBLE = `<svg class="cf-svg" viewBox="0 0 48 48" aria-hidden="true">
  <path class="cf-b" d="M24 7c10.5 0 19 6.9 19 15.6S34.5 38.2 24 38.2c-1.9 0-3.7-.2-5.4-.6L10 42l1.8-7.4C7.6 31.8 5 27.4 5 22.6 5 13.9 13.5 7 24 7z"/>
  <path class="cf-h" d="M24 30.5s-7.5-4.6-7.5-9.5c0-2.4 1.8-4.2 4-4.2 1.6 0 2.8.9 3.5 2.1.7-1.2 1.9-2.1 3.5-2.1 2.2 0 4 1.8 4 4.2 0 4.9-7.5 9.5-7.5 9.5z"/></svg>`;
const onlyEmoji = (x) => x.length <= 16 && /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s)+$/u.test(x) && !/^[\d#*\s]+$/.test(x);
const hhmm = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
function dayLabel(t) {
  const d = new Date(t), now = new Date();
  const k = (x) => x.toDateString();
  if (k(d) === k(now)) return 'Heute';
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (k(d) === k(y)) return 'Gestern';
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
}

export function mountChat() {
  const root = h('div', { class: 'chat-root' });
  root.innerHTML = `
    <button class="chat-fab" type="button" hidden>
      <span class="cf-ic">${BUBBLE}</span>
      <span class="cf-dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="cf-badge" aria-hidden="true" hidden></span>
    </button>
    <button class="chat-peek" type="button" hidden></button>
    <section class="chat-panel" role="dialog" aria-modal="false" hidden>
      <header class="kc-head">
        <span class="kc-grab" aria-hidden="true"></span>
        <span class="kc-av" aria-hidden="true"></span>
        <span class="kc-who"><b class="kc-name"></b><span class="kc-st"><i class="kc-dot"></i><span class="kc-st-t"></span></span></span>
        <button class="kc-x" type="button" aria-label="Chat schließen">${icon('close')}</button>
      </header>
      <div class="kc-list" role="log" aria-live="polite" tabindex="0"></div>
      <div class="kc-quick" role="group" aria-label="Schnell-Emojis">${EMO.map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>
      <form class="kc-form" autocomplete="off">
        <textarea class="kc-in" rows="1" maxlength="${MAX_LEN}" enterkeyhint="send" aria-label="Nachricht"></textarea>
        <button class="kc-send" type="submit" aria-label="Senden" disabled>${icon('send')}</button>
      </form>
    </section>`;
  document.body.append(root);
  const fab = root.querySelector('.chat-fab');
  const badge = root.querySelector('.cf-badge');
  const peek = root.querySelector('.chat-peek');
  const panel = root.querySelector('.chat-panel');
  const list = root.querySelector('.kc-list');
  const inp = root.querySelector('.kc-in');
  const sendBtn = root.querySelector('.kc-send');
  const stT = root.querySelector('.kc-st-t');
  const stEl = root.querySelector('.kc-st');
  let open = false, shown = false, typingT = 0, lastCount = unread(), peekT = 0, freshId = '';

  // Spiele mit Tasten- oder Fingersteuerung sollen nichts vom Chat mitbekommen
  for (const ev of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel']) root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });

  // ---------- Sichtbar? ----------
  const allowed = () => !!me.get() && prefs.get('mode') === 'remote' && !!(prefs.get('code') || '').trim()
    && !/^#\/(wer|dev)?$/.test(location.hash || '#/') && !document.documentElement.classList.contains('news-open');
  function refresh() {
    const ok = allowed();
    if (ok !== shown) {
      shown = ok;
      fab.hidden = !ok;
      if (!ok) { close(true); peek.hidden = true; }
    }
    place();
    const them = other(me.get() || 'jos');
    root.dataset.them = them;
    root.querySelector('.kc-av').innerHTML = miniHalf(them);
    root.querySelector('.kc-name').textContent = nameOf(them);
    panel.setAttribute('aria-label', `Chat mit ${nameOf(them)}`);
    inp.placeholder = `Schreib ${nameOf(them)} was …`;
    renderBadge();
    renderStatus();
  }

  // ---------- Rote Zahl ----------
  function renderBadge() {
    const n = open ? 0 : unread();
    badge.hidden = !n;
    badge.textContent = n > 9 ? '9+' : String(n);
    const them = nameOf(other(me.get() || 'jos'));
    fab.setAttribute('aria-label', `Chat mit ${them}${n ? `, ${n} ${n === 1 ? 'neue Nachricht' : 'neue Nachrichten'}` : ''}`);
    fab.setAttribute('aria-expanded', String(open));
    if (n > lastCount && motionOK()) { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); fab.classList.remove('wiggle'); void fab.offsetWidth; fab.classList.add('wiggle'); }
    lastCount = n;
    try { if (n) navigator.setAppBadge?.(n)?.catch?.(() => {}); else navigator.clearAppBadge?.()?.catch?.(() => {}); } catch { /* egal */ }
  }

  // ---------- Status in der Kopfzeile ----------
  function renderStatus() {
    const them = other(me.get() || 'jos');
    const ns = netState();
    const here = ns.status === 'online' && ns.partner?.p === them;
    let t;
    if (Date.now() < typingT) t = 'tippt …';
    else if (here) t = 'ist gerade da';
    else if (ns.status !== 'online') t = 'keine Verbindung – Nachrichten warten';
    else t = 'gerade nicht da – liest es beim nächsten Öffnen';
    stT.textContent = t;
    stEl.classList.toggle('on', here);
    stEl.classList.toggle('typing', Date.now() < typingT);
    fab.classList.toggle('typing', Date.now() < typingT && !open);
  }

  // ---------- Nachrichten ----------
  function render() {
    if (!open) return;
    const p = me.get();
    const them = other(p);
    const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    const ms = messages();
    const seen = seenBy(them);
    const lastMine = [...ms].reverse().find((m) => m.by === p);
    let html = '', day = '';
    if (!ms.length) {
      html = `<div class="kc-empty"><span class="kc-empty-h">${miniHalf(them)}</span><p>Noch keine Nachrichten.<br>Schreib ${esc(nameOf(them))} was Süßes – oder schick ein Herz.</p></div>`;
    }
    ms.forEach((m, i) => {
      const d = dayLabel(m.t);
      if (d !== day) { day = d; html += `<p class="kc-day"><span>${esc(d)}</span></p>`; }
      const mine = m.by === p;
      const prev = ms[i - 1], next = ms[i + 1];
      const first = !prev || prev.by !== m.by || m.t - prev.t > 5 * 60e3 || dayLabel(prev.t) !== d;
      const last = !next || next.by !== m.by || next.t - m.t > 5 * 60e3 || dayLabel(next.t) !== d;
      const big = onlyEmoji(m.x);
      const st = mine ? (seen >= m.t ? 'seen' : m.ok ? 'ok' : 'wait') : '';
      html += `<div class="kc-m ${mine ? 'me' : 'them'}${first ? ' first' : ''}${last ? ' last' : ''}${big ? ' big' : ''}${m.id === freshId ? ' fresh' : ''}" data-id="${m.id}">
        <p class="kc-b">${esc(m.x)}</p>
        ${last ? `<span class="kc-meta">${hhmm(m.t)}${mine ? `<i class="kc-tick ${st}" aria-label="${st === 'seen' ? 'gesehen' : st === 'ok' ? 'angekommen' : 'wartet'}"></i>` : ''}</span>` : ''}
      </div>`;
      if (mine && m === lastMine && !next) {
        const label = st === 'seen' ? `Gesehen 💕` : st === 'ok' ? 'Angekommen' : `Wartet, bis ${esc(nameOf(them))} online ist`;
        html += `<p class="kc-state ${st}">${label}</p>`;
      }
    });
    if (Date.now() < typingT) html += `<div class="kc-m them first last kc-typing" aria-label="${esc(nameOf(them))} tippt"><p class="kc-b"><i></i><i></i><i></i></p></div>`;
    list.innerHTML = html;
    freshId = '';
    if (atEnd || list.dataset.jump) { list.scrollTop = list.scrollHeight; delete list.dataset.jump; }
  }

  // ---------- Öffnen / Schließen ----------
  function toggle() { if (open) close(); else openChat(); }
  function openChat() {
    if (open || !shown) return;
    open = true;
    peek.hidden = true;
    panel.hidden = false;
    panel.classList.remove('out');
    panel.classList.toggle('r', fab.classList.contains('r'));
    root.classList.add('open');
    fitViewport();
    list.dataset.jump = '1';
    render();
    if (!document.hidden) markRead();
    renderBadge();
    renderStatus();
    sfx.pop(); haptic(8);
    // Am PC gleich losschreiben; am Handy erst tippen (sonst schiebt die Tastatur sofort das Spiel weg)
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 60);
    else panel.focus({ preventScroll: true });
  }
  function close(silent) {
    if (!open) return;
    open = false;
    root.classList.remove('open');
    inp.blur();
    if (silent || !motionOK()) panel.hidden = true;
    else {
      panel.classList.add('out');
      setTimeout(() => { if (!open) { panel.hidden = true; panel.classList.remove('out'); } }, 220);
    }
    renderBadge();
    renderStatus();
    if (!silent) { sfx.tap(); if (shown) fab.focus({ preventScroll: true }); }
  }
  panel.tabIndex = -1;
  root.querySelector('.kc-x').addEventListener('click', () => close());
  // Kopfzeile nach unten wischen = Chat zu (wie bei einem Blatt, das man wegschiebt)
  const head = root.querySelector('.kc-head');
  let swipe = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button > 0) return;
    swipe = { id: e.pointerId, y: e.clientY, dy: 0 };
    head.setPointerCapture?.(e.pointerId);
  });
  head.addEventListener('pointermove', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    swipe.dy = Math.max(0, e.clientY - swipe.y);
    panel.style.transform = swipe.dy ? `translateY(${swipe.dy}px)` : '';
  });
  const endSwipe = (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const far = swipe.dy > 70;
    swipe = null;
    panel.style.transform = '';
    if (far) close();
  };
  head.addEventListener('pointerup', endSwipe);
  head.addEventListener('pointercancel', endSwipe);
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });

  // ---------- Schreiben ----------
  const grow = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 96) + 'px'; sendBtn.disabled = !inp.value.trim(); };
  inp.addEventListener('input', () => { grow(); if (inp.value.trim()) typing(); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
  });
  root.querySelector('.kc-form').addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  function submit(text) {
    const m = say(text ?? inp.value);
    if (!m) return;
    if (text == null) { inp.value = ''; grow(); }
    freshId = m.id;
    list.dataset.jump = '1';
    render();
    sfx.send(); haptic(6);
  }
  root.querySelector('.kc-quick').addEventListener('click', (e) => {
    const b = e.target.closest('[data-e]');
    if (!b) return;
    // Mit Text im Feld: Emoji anhängen; ohne Text: sofort als großes Emoji schicken
    if (inp.value.trim()) { inp.value += b.dataset.e; grow(); inp.focus({ preventScroll: true }); }
    else submit(b.dataset.e);
    if (motionOK()) { b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing'); }
  });

  // ---------- Neue Nachricht ----------
  on('chat', ({ kind, m, mine } = {}) => {
    if (kind === 'new' && m && !mine) {
      typingT = 0;
      if (open && !document.hidden) { freshId = m.id; markRead(); sfx.join(); }
      else if (shown) {
        sfx.join(); haptic([12, 40, 12]);
        showPeek(m);
        announce(`Neue Nachricht von ${nameOf(m.by)}: ${m.x}`);
      }
    }
    render();
    renderBadge();
    renderStatus();
  });
  on('chat-typing', ({ from } = {}) => {
    if (from !== other(me.get())) return;
    const was = Date.now() < typingT;
    typingT = Date.now() + 4000;
    if (!was) { render(); renderStatus(); }
    clearTimeout(root._typT);
    root._typT = setTimeout(() => { render(); renderStatus(); }, 4100);
  });
  function showPeek(m) {
    if (open || !shown) return;
    peek.innerHTML = `<b>${esc(nameOf(m.by))}</b><span>${esc(m.x.length > 70 ? m.x.slice(0, 68) + ' …' : m.x)}</span>`;
    const docked = fab.classList.contains('dock');
    peek.classList.toggle('r', fab.classList.contains('r'));
    peek.classList.toggle('dk', docked);
    if (docked) {
      const r = fab.getBoundingClientRect();
      Object.assign(peek.style, { top: Math.round(r.bottom + 10) + 'px', bottom: 'auto', left: 'auto', right: Math.max(8, Math.round(innerWidth - r.right)) + 'px' });
    } else {
      Object.assign(peek.style, { top: fab.style.top || '', bottom: fab.style.top ? 'auto' : '', left: '', right: '' });
    }
    peek.hidden = false;
    peek.classList.remove('in'); void peek.offsetWidth; peek.classList.add('in');
    clearTimeout(peekT);
    peekT = setTimeout(() => { peek.hidden = true; }, 4200);
  }
  peek.addEventListener('click', () => { peek.hidden = true; openChat(); });

  // ---------- Andocken in Spielen: oben neben „?“ (Kopfzeile) bzw. „Pause“ (Vollbild-Spiele) ----------
  // Platz dafür hält ein Abstandhalter in der Kopfzeile frei (html.chat-dock, siehe css/chat.css).
  function anchor() {
    if (!shown) return null;
    const st = [...document.querySelectorAll('.sg-stage, .jp-stage')].pop();
    if (st) return st.querySelector('.sg-pause, .jp-pause');
    return document.querySelector('#app .g-top > [data-a="menu"]');
  }
  function dockTo(a) {
    const html = document.documentElement;
    if (!html.classList.contains('chat-dock')) html.classList.add('chat-dock');
    fab.classList.add('dock');
    fab.classList.remove('r');
    const r = a.getBoundingClientRect();
    const S = Math.round(r.height) || 46; // so groß wie der Knopf daneben
    html.style.setProperty('--kc-dock', S + 'px');
    fab.style.setProperty('--cf', S + 'px');
    const gap = parseFloat(getComputedStyle(a.parentElement).columnGap) || 10;
    // Kopfzeile scrollt mit der Seite: Lage bei ganz oben nehmen; Bühnen sind fest
    const top = r.top + (a.closest('.sg-stage, .jp-stage') ? 0 : scrollY);
    Object.assign(fab.style, { left: Math.round(r.left - gap - S) + 'px', top: Math.round(top) + 'px', right: 'auto', bottom: 'auto' });
  }

  // ---------- Bläschen verschieben (an den linken oder rechten Rand, Höhe frei) ----------
  let pos = get('chatPos', null); // { side: 'l' | 'r', y: Anteil der Bildschirmhöhe }
  function place() {
    const a = anchor();
    if (a) { dockTo(a); return; }
    if (fab.classList.contains('dock')) {
      fab.classList.remove('dock');
      document.documentElement.classList.remove('chat-dock');
      fab.style.left = ''; fab.style.right = '';
      fab.style.removeProperty('--cf');
    }
    fab.classList.toggle('r', pos?.side === 'r');
    if (!pos) { fab.style.top = ''; fab.style.bottom = ''; return; }
    const y = clamp(pos.y * innerHeight, 90, innerHeight - 80);
    fab.style.top = Math.round(y - 28) + 'px';
    fab.style.bottom = 'auto';
  }
  place();
  let drag = null, dragged = false;
  fab.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || fab.classList.contains('dock')) return; // angedockt: nur tippen
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    try { fab.setPointerCapture(e.pointerId); } catch { /* egal */ }
  });
  fab.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    if (!drag.moved) { drag.moved = true; fab.classList.add('drag'); peek.hidden = true; }
    fab.style.left = clamp(e.clientX - 28, 4, innerWidth - 60) + 'px';
    fab.style.right = 'auto';
    fab.style.top = clamp(e.clientY - 28, 60, innerHeight - 70) + 'px';
    fab.style.bottom = 'auto';
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      dragged = true;
      setTimeout(() => { dragged = false; }, 80); // der Klick direkt nach dem Loslassen öffnet nicht
      pos = { side: e.clientX < innerWidth / 2 ? 'l' : 'r', y: clamp(e.clientY / innerHeight, 0.08, 0.95) };
      set('chatPos', pos);
      fab.classList.remove('drag');
      fab.style.left = ''; fab.style.right = '';
      place();
      haptic(6);
    }
    drag = null;
  };
  fab.addEventListener('pointerup', endDrag);
  fab.addEventListener('pointercancel', endDrag);
  fab.addEventListener('click', () => { if (dragged) return; toggle(); });

  // ---------- Höhe: höchstens die Hälfte; mit offener Tastatur bleibt das Fenster über ihr ----------
  function fitViewport() {
    const vv = window.visualViewport;
    const vh = vv ? vv.height : innerHeight;
    const kb = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
    panel.style.setProperty('--vvh', vh + 'px');
    panel.style.setProperty('--kb', kb + 'px');
    panel.classList.toggle('kb', kb > 80 || (vv && vv.height < innerHeight * 0.75 && document.activeElement === inp));
    if (open && list.dataset.stick !== '0') list.scrollTop = list.scrollHeight;
  }
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
  window.addEventListener('resize', () => { place(); fitViewport(); });
  inp.addEventListener('focus', () => setTimeout(fitViewport, 250));
  inp.addEventListener('blur', () => setTimeout(fitViewport, 250));

  // ---------- Immer aktuell ----------
  let placeT = [];
  const placeSoon = () => { placeT.forEach(clearTimeout); placeT = [60, 450].map((ms) => setTimeout(place, ms)); };
  on('route', () => { refresh(); placeSoon(); });
  // Bühnen (Flatterherz, Kuschelblock, Himmelhüpfer …) setzen html.sg-open / html.jp-open
  let stageOpen = '';
  new MutationObserver(() => {
    const now = ['sg-open', 'jp-open'].filter((c) => document.documentElement.classList.contains(c)).join();
    if (now !== stageOpen) { stageOpen = now; requestAnimationFrame(place); placeSoon(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', refresh);
  on('prefs', ({ k }) => { if (k === 'mode' || k === 'code' || k === 'nicks') refresh(); });
  on('me', refresh);
  on('net', renderStatus);
  on('news', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && open) { markRead(); renderBadge(); } });
  refresh();
  return { open: openChat, close, refresh };
}
