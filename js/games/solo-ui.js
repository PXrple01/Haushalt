// Gemeinsame Bausteine der Einzelspiele mit Tages-Hürde (Kuschelblock, Glöckchenregen):
// „Heute“-Tafel mit Hürden-Leiter, Punkt vergeben (Duell-Bilanz + sofort ans andere Handy), Ergebnis-Zeile
// mit „so knapp!“, Bühne (Vollbild) mit Countdown, Meldungen, Pause und Ergebnis-Karte. Aussehen: css/solo.css
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { miniHalf } from '../art/heart.js';
import { get } from '../core/store.js';
import { nameOf, sleep } from '../core/util.js';
import { motionOK } from '../core/theme.js';
import { sfx } from '../core/sound.js';
import { addRecord } from '../core/stats.js';
import { shareStats } from '../core/sync.js';
import { dayKey } from './hurdle.js';
import { weightOf } from '../core/daily.js';

// Zahlen mit Tausenderpunkt (12.000). Der Formatierer wird nur einmal gebaut – beim Hochzählen der Punkte läuft das in jedem Bild.
const NF = new Intl.NumberFormat('de-DE');
export const fmtNum = (n) => NF.format(Math.round(n));
export const pts = (n) => (n === 1 ? 'Punkt' : 'Punkte');
// Spiel des Tages: jede Hürde zählt doppelt (dw = Duell-Punkte je Hürde)
export const dw = (game) => weightOf(game);
export const plusDuel = (game, f = 1) => { const w = weightOf(game) * f; return `+${w} ${pts(w)} fürs Duell`; };
const allStats = () => get('stats', []) || [];

// Stand heute (aus der Duell-Bilanz, auch was vom anderen Handy kam)
export function todayOf(H, p, day = dayKey()) {
  const n = H.today(allStats(), p, day);
  return { n, next: H.at(n), day, pts: H.points(allStats(), p, day) }; // pts: Duell-Punkte (ohne „Spiel des Tages“)
}
// Hürde geschafft: Punkt sofort in die Bilanz (geht nicht verloren, auch wenn die App zugeht)
// f: 2 = doppelte Hürde (beim Glöckchenregen zählt das wirklich erreichte Level, weil ein Lauf über mehrere Tage gehen kann)
export function award(H, p, day, n, f = H.factor(H.at(n))) {
  addRecord({ id: H.id(p, day, n), game: H.game, winner: p, ts: Date.now(), mode: 'solo' });
  if (f === 2) addRecord({ id: H.bonusId(p, day, n), game: H.game, winner: p, ts: Date.now(), mode: 'solo' }); // doppelte Hürde
  shareStats();
}

const goal = (v, what) => (what === 'Level' ? `Level ${fmtNum(v)}` : `${fmtNum(v)} ${what}`); // „Level 10“, aber „8.000 Punkte“

// Leiter: geschaffte Hürden (✓), die nächste (hervorgehoben) und zwei kommende
export function ladderHTML(H, n) {
  let out = '';
  for (let i = Math.max(0, n - 2); i <= n + 2; i++) {
    const cls = i < n ? 'done' : i === n ? 'next' : 'later';
    out += `<li class="${cls}">${i < n ? icon('check') : ''}<b class="tnum">${fmtNum(H.at(i))}</b>${H.factor(H.at(i)) === 2 ? '<i class="sg-x2">×2</i>' : ''}</li>`;
  }
  return `<ol class="sg-ladder" aria-label="Hürden heute">${out}</ol>`;
}
export function todayHTML(H, p, q, what = 'Punkte') {
  const t = todayOf(H, p), tq = todayOf(H, q), w = weightOf(H.game);
  return `
    <div class="sg-t-head"><h2>Heute</h2><span class="sg-t-pts ${t.n ? 'on' : ''}">${icon('trophy')}<b class="tnum">${t.pts * w}</b> ${pts(t.pts * w)} fürs Duell</span></div>
    ${ladderHTML(H, t.n)}
    <p class="sg-t-next">Nächste Hürde: <b>${goal(t.next, what)}</b> in einem Lauf</p>
    <p class="sg-t-partner"><span class="sg-mini">${miniHalf(q)}</span><span>${esc(nameOf(q))} heute: ${tq.n ? `${tq.pts * w} ${pts(tq.pts * w)} (bis ${fmtNum(H.at(tq.n - 1))})` : 'noch kein Punkt'}</span></p>`;
}

// Ergebnis: Punkte fürs Duell – oder wie knapp es war
export function resultLine(got, score, next, what = 'Punkte') {
  const missing = Math.max(0, next - score);
  if (got) return `<p class="sg-res-pts">${icon('trophy')}<span>+${got} ${pts(got)} fürs Duell</span></p>`;
  if (missing <= next * 0.15) return `<p class="sg-res-near">Nur <b>${fmtNum(missing)}</b> ${what} bis zur Hürde – so knapp!</p>`;
  if (missing <= next * 0.4) return `<p class="sg-res-near">Noch ${fmtNum(missing)} ${what} bis zur Hürde bei ${what === 'Level' ? goal(next, what) : fmtNum(next)}.</p>`;
  return `<p class="soft">Die Hürde liegt bei ${goal(next, what)}.</p>`;
}

// Zahl hochzählen lassen (Punktestand)
export function countUp(el, from, to, ms = 420) {
  if (!motionOK() || to - from < 2) { el.textContent = fmtNum(to); return; }
  const t0 = performance.now();
  cancelAnimationFrame(el._cu);
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = fmtNum(from + (to - from) * (1 - (1 - k) ** 3));
    if (k < 1) el._cu = requestAnimationFrame(tick);
  };
  el._cu = requestAnimationFrame(tick);
}

// Kleine Bühne: Vollbild-Ebene mit Anzeige, Meldung, Countdown und Karten-Ebene (Pause/Ergebnis)
export function stageFrame({ cls, label, p, help }) {
  const el = h('div', { class: `sg-stage ${cls} ${p}`, role: 'dialog', 'aria-label': label });
  el.innerHTML = `
    <div class="sg-col">
      <div class="sg-hud">
        <div class="sg-score"><b class="tnum">0</b></div>
        <span class="sg-got" hidden>${icon('trophy')}<b class="tnum">+0</b></span>
        <button class="iconbtn sg-pause" type="button" aria-label="Pause">${icon('pause')}</button>
      </div>
      <p class="sg-try" aria-live="off"></p>
      <div class="sg-play"></div>
      <div class="sg-banner" aria-live="polite"></div>
    </div>
    <div class="sg-start"><p class="sg-count" aria-live="assertive"></p>${help ? `<p class="sg-help">${help}</p>` : ''}</div>
    <div class="sg-over" hidden></div>`;
  document.body.append(el);
  document.documentElement.classList.add('sg-open');
  const banner = el.querySelector('.sg-banner');
  let bannerT = 0;
  const api = {
    el,
    play: el.querySelector('.sg-play'),
    scoreEl: el.querySelector('.sg-score b'),
    gotEl: el.querySelector('.sg-got'),
    tryEl: el.querySelector('.sg-try'),
    over: el.querySelector('.sg-over'),
    say(text, c = '', ms = 1900) {
      banner.className = 'sg-banner show ' + c;
      banner.textContent = text;
      clearTimeout(bannerT);
      bannerT = setTimeout(() => { banner.className = 'sg-banner'; }, ms);
    },
    got(n) {
      api.gotEl.hidden = false;
      api.gotEl.querySelector('b').textContent = `+${n}`;
      api.gotEl.classList.remove('pop'); void api.gotEl.offsetWidth; api.gotEl.classList.add('pop');
    },
    // Countdown; liefert false, wenn die Bühne vorher zuging
    async countdown(isClosed, steps = ['3', '2', '1', 'Los!']) {
      const c = el.querySelector('.sg-count');
      for (const x of motionOK() ? steps : ['Los!']) {
        if (isClosed()) return false;
        c.textContent = x;
        c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
        sfx.tick();
        await sleep(x.length > 1 ? 450 : 560);
      }
      if (isClosed()) return false;
      el.querySelector('.sg-start').classList.add('gone');
      return true;
    },
    card(html, c = '') {
      api.over.hidden = false;
      api.over.innerHTML = `<div class="sg-card ${c}">${html}</div>`;
      api.over.querySelector('.btn.primary')?.focus({ preventScroll: true });
    },
    hideCard() { api.over.hidden = true; api.over.innerHTML = ''; },
    remove() {
      clearTimeout(bannerT);
      el.remove();
      document.documentElement.classList.remove('sg-open');
    },
  };
  return api;
}
