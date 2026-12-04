// Gleiche Welle – die Skala: Halbkreis mit Zielbereich (4/3/2 Punkte), Klappe darüber und Zeiger zum Ziehen.
import { h } from '../../core/dom.js';
import { clamp } from '../../core/util.js';
import { BANDS } from './logic.js';

const CX = 110, CY = 114, R = 100;
const ang = (v) => Math.PI * (1 - v / 100);
const pt = (v, r) => [CX + r * Math.cos(ang(v)), CY - r * Math.sin(ang(v))].map((n) => n.toFixed(2)).join(' ');
const arc = (r) => `M${pt(0, r)} A${r} ${r} 0 0 1 ${pt(100, r)}`;
const sector = (a, b, r = R) => { a = clamp(a, 0, 100); b = clamp(b, 0, 100); return b <= a ? '' : `M${CX} ${CY} L${pt(a, r)} A${r} ${r} 0 0 1 ${pt(b, r)} Z`; };
const RAINBOW = ['#FF9DCB', '#FFC48A', '#FFE27A', '#8EE6C1', '#8FD3FF', '#B79CFF'];

export function dial() {
  const el = h('div', { class: 'wv-dial' });
  const ticks = Array.from({ length: 11 }, (_, i) => `<path d="M${pt(i * 10, R - 2)} L${pt(i * 10, R - (i % 5 ? 8 : 13))}"/>`).join('');
  el.innerHTML = `
    <svg class="wv-svg" viewBox="0 0 220 124" aria-hidden="true">
      <defs>
        <clipPath id="wv-clip"><rect x="0" y="0" width="220" height="${CY}"/></clipPath>
        <pattern id="wv-polka" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.6" fill="#fff" fill-opacity=".55"/><circle cx="9" cy="9" r="1.1" fill="#fff" fill-opacity=".4"/></pattern>
        <pattern id="wv-scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="#47E5FF" fill-opacity=".08"/></pattern>
      </defs>
      <g clip-path="url(#wv-clip)">
        <path class="wv-face" d="${sector(0, 100)}"/>
        <g class="wv-rainbow">${RAINBOW.map((c, i) => `<path d="${arc(R - 8 - i * 13)}" stroke="${c}" stroke-width="13" fill="none"/>`).join('')}</g>
        <g class="wv-radar">${[30, 55, 80].map((r) => `<path d="${arc(r)}"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<path d="M${CX} ${CY} L${pt((i + 1) * 10, R)}"/>`).join('')}</g>
        <g class="wv-target" data-slot="target"></g>
        <g class="wv-shutter" data-slot="shutter"><path d="${sector(0, 100, R + 4)}"/><path class="wv-sh-pat" d="${sector(0, 100, R + 4)}"/><path class="wv-sh-q" d="M${CX - 9} ${CY - 54} q0 -12 9 -12 q9 0 9 9 q0 7 -9 10 v6 M${CX} ${CY - 26} v.5"/></g>
      </g>
      <g class="wv-ticks">${ticks}</g>
      <path class="wv-rim" d="${arc(R)}"/>
      <g class="wv-needle" data-slot="needle"><path class="wv-n-line" d="M${CX} ${CY} L${CX} ${CY - R + 16}"/><circle class="wv-n-tip" cx="${CX}" cy="${CY - R + 14}" r="7"/></g>
      <g class="wv-needle ghost" data-slot="ghost"><path class="wv-n-line" d="M${CX} ${CY} L${CX} ${CY - R + 16}"/><circle class="wv-n-tip" cx="${CX}" cy="${CY - R + 14}" r="7"/></g>
      <circle class="wv-pivot" cx="${CX}" cy="${CY}" r="11"/>
    </svg>
    <div class="wv-ends"><span class="wv-end l" data-slot="l"></span><span class="wv-end r" data-slot="r"></span></div>`;
  const svg = el.querySelector('svg');
  const target = el.querySelector('[data-slot="target"]');
  const shutter = el.querySelector('[data-slot="shutter"]');
  const needle = el.querySelector('[data-slot="needle"]');
  const ghost = el.querySelector('[data-slot="ghost"]');
  const rot = (v) => `rotate(${((v - 50) * 1.8).toFixed(2)}deg)`;
  let value = 50, onInput = null, interactive = false;

  const api = {
    el,
    labels(l, r) { el.querySelector('[data-slot="l"]').textContent = l; el.querySelector('[data-slot="r"]').textContent = r; },
    target(t) {
      if (t == null) { target.innerHTML = ''; return; }
      const [a, b, c] = BANDS;
      const mid = (v, s) => { const p = pt(v, R * .8).split(' '); return `<text x="${p[0]}" y="${p[1]}">${s}</text>`; };
      target.innerHTML = `
        <path class="b2" d="${sector(t - c - .5, t + c + .5)}"/>
        <path class="b3" d="${sector(t - b - .5, t + b + .5)}"/>
        <path class="b4" d="${sector(t - a - .5, t + a + .5)}"/>
        <g class="wv-pts">${mid(t - (b + c) / 2 - .5, 2)}${mid(t - (a + b) / 2 - .5, 3)}${mid(t, 4)}${mid(t + (a + b) / 2 + .5, 3)}${mid(t + (b + c) / 2 + .5, 2)}</g>`;
      target.querySelectorAll('text').forEach((tx) => { const x = +tx.getAttribute('x'); if (x < 6 || x > 214) tx.remove(); });
    },
    shutter(closed, animate = false) {
      shutter.classList.toggle('instant', !animate);
      shutter.classList.toggle('open', !closed);
    },
    needle(v, { color, show = true, smooth = false } = {}) {
      value = clamp(Math.round(v), 0, 100);
      needle.style.display = show ? '' : 'none';
      needle.classList.toggle('smooth', smooth);
      needle.style.transform = rot(value);
      if (color) needle.dataset.p = color;
      el.setAttribute('aria-valuenow', String(value));
      el.setAttribute('aria-valuetext', `${value} von 100`);
    },
    ghost(v, color) {
      if (v == null) { ghost.style.display = 'none'; return; }
      ghost.style.display = '';
      ghost.dataset.p = color;
      ghost.style.transform = rot(v);
    },
    // Zeiger ziehen (Finger, Maus) oder mit Pfeiltasten stellen
    interactive(on, fn) {
      interactive = on;
      onInput = fn;
      el.classList.toggle('live', on);
      if (on) { el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); }
      else { el.removeAttribute('tabindex'); el.removeAttribute('role'); }
    },
    get value() { return value; },
  };
  ghost.style.display = 'none';

  const fromPointer = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return value;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let a = Math.atan2(CY - p.y, p.x - CX);
    if (a < 0) a = p.x < CX ? Math.PI : 0;
    return clamp(Math.round(100 * (1 - a / Math.PI)), 0, 100);
  };
  let dragging = false;
  svg.addEventListener('pointerdown', (e) => {
    if (!interactive) return;
    e.preventDefault();
    dragging = true;
    svg.setPointerCapture?.(e.pointerId);
    api.needle(fromPointer(e));
    onInput?.(value, false);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const v = fromPointer(e);
    if (v !== value) { api.needle(v); onInput?.(value, false); }
  });
  const end = () => { if (dragging) { dragging = false; onInput?.(value, true); } };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  el.addEventListener('keydown', (e) => {
    if (!interactive) return;
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
    let v = null;
    if (step) v = value + step * (e.shiftKey ? 5 : 1);
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = 100;
    if (v == null) return;
    e.preventDefault();
    api.needle(v);
    onInput?.(value, true);
  });
  api.needle(50);
  return api;
}
