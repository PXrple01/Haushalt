// Blind-Rangliste – Themen-Modus: Begriffe, Filme, Serien … kommen einzeln vom Stapel und landen sofort auf einem Platz.
// Danach die Auflösung: zwei Listen nebeneinander, Linien verbinden dieselben Einträge (bei „Wertung“: die echte Reihenfolge).
// Nebeneinander sortiert ihr nacheinander (das Handy wandert, die Liste bleibt geheim), weit weg gleichzeitig.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { miniHalf } from '../../art/heart.js';
import { me, on } from '../../core/store.js';
import { nameOf, other, uid } from '../../core/util.js';
import { handoff, announce, toast } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession } from '../../core/sync.js';
import { reduce, firstOf, simTitle, truthRanges } from './logic.js';
import { topicById, topicSets } from './topics.js';
import { shell, resultCard, finale, markCelebrated, waitCard } from '../common.js';
import { soloRecord, recLine } from './record.js';

export const TOPIC_RULES = [
  'Einträge kommen einzeln vom Stapel – keiner weiß, was als Nächstes kommt.',
  'Jeder Eintrag muss sofort auf einen freien Platz eurer Liste. Umlegen geht nicht.',
  'Vergleichen: Jeder sortiert nach Geschmack, danach seht ihr, wie ähnlich ihr euch seid.',
  'Erraten: Einer sortiert nach Geschmack, der andere errät die Reihenfolge. Jede Runde wechselt ihr.',
  'Wertung: Sortiert nach der Bewertung (IMDb, bei Animes AniList). Wer näher dran ist, gewinnt.',
];

const SOLO_RULES = [
  'Einträge kommen einzeln vom Stapel – du weißt nie, was als Nächstes kommt.',
  'Jeder Eintrag muss sofort auf einen freien Platz deiner Liste. Umlegen geht nicht.',
  'Meine Liste: Sortiere nach deinem Geschmack. Am Ende steht deine persönliche Rangliste.',
  'Wertung: Sortiere nach der Bewertung (IMDb, bei Animes AniList). Wie nah kommst du an die echte Reihenfolge?',
];

// Genitiv: „Josefines Liste“, aber „Jos’ Liste“
const gen = (n) => (/[sßxz]$/i.test(n) ? `${n}’` : `${n}s`);
const fmtV = (v) => (Number.isFinite(v) ? v.toFixed(1).replace('.', ',') : '–');

export function playTopic(root, sid) {
  const p = me.get();
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  const solo = st.solo || null;   // Einzelmodus: nur eine Liste, keine Übergabe
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'blind', sid, rules: solo ? SOLO_RULES : TOPIC_RULES, solo: !!solo });
  const remote = mode === 'remote';
  const offs = [];
  // Welche Auflösung wurde schon weggeklickt? (Runde seen ist die nächste, die gezeigt wird)
  let seen;
  if (remote) { const P = st.P[p]; seen = !P ? 0 : P.finished ? st.rounds - 1 : P.k === 0 && P.r > 0 ? P.r - 1 : P.r; }
  else if (solo) { const P = st.P[solo]; seen = P.finished ? st.rounds - 1 : P.k === 0 && P.r > 0 ? P.r - 1 : P.r; }
  else {
    const R = st.round;
    seen = R > 0 && st.P.jos?.k === 0 && st.P.joh?.k === 0 && st.P[firstOf(st, R)]?.r === R ? R - 1 : R;
  }
  let handed = '';        // Nebeneinander: Übergabe schon gemacht für „Runde:Spieler“
  let confirm = null;     // Nebeneinander: gerade fertig sortiert, noch nicht weitergegeben
  let lastPlace = null;   // Nebeneinander: letzter Zug {id, q, R} (Rückgängig)
  let busy = false;       // Übergabe-Bildschirm offen
  let fly = null;         // Karte fliegt auf den Platz
  let cardKey = '';
  let endShown = false;

  const box = h('div', { class: 'bt-play stack', style: { '--gap': '14px' } });
  body.replaceChildren(box);

  const scoreMode = () => st.kind === 'score';
  const ranker = (R) => firstOf(st, R);
  const labels = (q, R) => {
    const S = st.sets[R];
    if (scoreMode()) return ['Beste Wertung', 'Schwächste Wertung'];
    if (st.kind === 'guess' && q !== ranker(R)) return [`${nameOf(ranker(R))}: ${S.top}`, `${nameOf(ranker(R))}: ${S.bot}`];
    return [S.top, S.bot];
  };
  const sayHTML = (q, R) => {
    const du = remote || solo;
    const who = du ? 'Du' : nameOf(q);
    let txt;
    if (scoreMode()) txt = `${esc(who)} ${du ? 'sortierst' : 'sortiert'} nach Wertung`;
    else if (st.kind === 'guess' && q !== ranker(R)) txt = `${esc(who)} ${remote ? 'rätst' : 'rät'}: Wie sortiert ${esc(nameOf(ranker(R)))}?`;
    else txt = `${esc(who)} ${du ? 'sortierst' : 'sortiert'} nach Geschmack`;
    return `<p class="bl-say bt-say ${q}">${miniHalf(q)}<span>${txt}</span></p>`;
  };

  // ---------- Liste (eigene, beim Sortieren) ----------
  function ladderHTML(q, R, board, active) {
    const S = st.sets[R];
    const [top, bot] = labels(q, R);
    const rows = board.map((it, i) => {
      if (it != null) {
        const x = S.items[it];
        return `<li><div class="bt-slot has" data-i="${i}"><i class="bt-rank tnum">${i + 1}</i><span class="bt-txt" title="${esc(x.t)}">${esc(x.t)}${x.s ? ` <small>${esc(x.s)}</small>` : ''}</span></div></li>`;
      }
      if (active) return `<li><button class="bt-slot free" type="button" data-slot="${i}" aria-label="Platz ${i + 1}"><i class="bt-rank tnum">${i + 1}</i><span class="bt-txt"></span></button></li>`;
      return `<li><div class="bt-slot"><i class="bt-rank tnum">${i + 1}</i><span class="bt-txt"></span></div></li>`;
    }).join('');
    return `<section class="bt-ladder ${q}" aria-label="Liste von ${esc(nameOf(q))}">
      <p class="bt-end top">${icon('next', 'up')}<span>${esc(top)}</span></p>
      <ol class="bt-lad">${rows}</ol>
      <p class="bt-end bot">${icon('next', 'down')}<span>${esc(bot)}</span></p>
    </section>`;
  }

  function cardHTML(q, R) {
    const S = st.sets[R], P = st.P[q], x = S.items[P.k];
    const left = st.slots - P.k - 1;
    return `<div class="bt-deck ${q}" style="--left:${Math.min(left, 3)}">
      <article class="bt-card ${q}" aria-live="polite">
        <header class="bt-card-head"><span class="bt-topic">${esc(S.name)}</span><span class="bt-count tnum" aria-label="Eintrag ${P.k + 1} von ${st.slots}">${P.k + 1}/${st.slots}</span></header>
        <p class="bt-item">${esc(x.t)}</p>
        ${x.s ? `<p class="bt-sub">${esc(x.s)}</p>` : '<p class="bt-sub" aria-hidden="true">&nbsp;</p>'}
      </article>
    </div>`;
  }

  // ---------- Zeichnen ----------
  function render() {
    if (busy) return;
    const hadFocus = box.contains(document.activeElement);
    if (confirm) { renderConfirm(); return; }
    if (st.phase === 'end') { showEnd(); return; }
    if (remote) {
      const P = st.P[p];
      if (P.r > seen) { if (st.res[seen]) renderReveal(seen); else renderWait(seen); return; }
      renderPlace(p, P.r, hadFocus);
      return;
    }
    if (st.round > seen && st.res[seen]) { renderReveal(seen); return; }
    const q = st.turn, R = st.round;
    if (!solo && handed !== `${R}:${q}`) { doHandoff(q, R); return; }
    renderPlace(q, R, hadFocus);
  }

  function renderPlace(q, R, hadFocus) {
    const P = st.P[q];
    box.innerHTML = `${sayHTML(q, R)}${cardHTML(q, R)}${ladderHTML(q, R, P.board, true)}<div data-slot="foot" class="stack" style="--gap:10px"></div>`;
    const foot = box.querySelector('[data-slot="foot"]');
    if (!remote && lastPlace?.q === q && lastPlace.R === R) {
      const u = h('button', { class: 'btn small quiet', type: 'button' });
      u.innerHTML = `${icon('undo')}<span>Rückgängig</span>`;
      u.addEventListener('click', () => { const { id } = lastPlace; lastPlace = null; sfx.whoosh(); addEvent(sid, 'undo', { id }); });
      foot.append(h('div', { class: 'row center' }, u));
    }
    if (remote) foot.insertAdjacentHTML('beforeend', partnerHTML());
    animate(q, R);
    if (hadFocus) box.querySelector('button.bt-slot.free')?.focus({ preventScroll: true });
  }

  function partnerHTML() {
    const o = other(p), P = st.P[o];
    if (P.finished) return `<p class="bt-partner ${o}">${miniHalf(o)}<span>${esc(nameOf(o))} ist schon fertig.</span></p>`;
    const dots = Array.from({ length: st.slots }, (_, i) => `<i class="${i < P.k ? 'on' : ''}"></i>`).join('');
    return `<p class="bt-partner ${o}">${miniHalf(o)}<span>${esc(nameOf(o))}, Runde ${P.r + 1}</span><span class="bt-dots" aria-label="${P.k} von ${st.slots} einsortiert">${dots}</span></p>`;
  }

  function renderWait(R) {
    const o = other(p), P = st.P[o];
    box.innerHTML = `${ladderHTML(p, R, st.P[p].hist[R], false)}<div data-slot="foot"></div>`;
    const w = waitCard(`${nameOf(o)} sortiert noch`, `Runde ${R + 1}: ${P.r > R ? 'fertig' : `${P.k} von ${st.slots} einsortiert`}. Danach deckt ihr gemeinsam auf.`);
    box.querySelector('[data-slot="foot"]').append(w);
  }

  // Nebeneinander: fertig sortiert – noch mal ansehen, Rückgängig oder weitergeben
  function renderConfirm() {
    const { q, R } = confirm;
    const board = st.P[q].hist[R] || st.P[q].board;
    box.innerHTML = `<p class="bl-say bt-say ${q}">${miniHalf(q)}<span>${remote || solo ? 'Deine' : esc(gen(nameOf(q)))} Liste steht!</span></p>${ladderHTML(q, R, board, false)}<div class="row center bt-confirm"></div>`;
    const row = box.querySelector('.bt-confirm');
    const u = h('button', { class: 'btn quiet', type: 'button' });
    u.innerHTML = `${icon('undo')}<span>Rückgängig</span>`;
    u.addEventListener('click', () => { const id = lastPlace?.id; lastPlace = null; confirm = null; sfx.whoosh(); if (id) addEvent(sid, 'undo', { id }); else render(); });
    const done = h('button', { class: 'btn primary', type: 'button' });
    const last = solo ? scoreMode() : st.P.jos.hist[R] && st.P.joh.hist[R];
    done.innerHTML = `${icon(last ? 'sparkle' : solo ? 'check' : 'next')}<span>${last ? 'Aufdecken' : 'Fertig'}</span>`;
    done.addEventListener('click', () => { confirm = null; lastPlace = null; sfx.pop(); haptic(10); render(); });
    row.append(u, done);
    setTimeout(() => done.focus({ preventScroll: true }), 60);
  }

  async function doHandoff(q, R) {
    busy = true;
    box.replaceChildren();
    const S = st.sets[R], o = other(q);
    let text;
    if (scoreMode()) text = `Sortiere nach Wertung, oben die beste. ${nameOf(o)}, nicht hinschauen!`;
    else if (st.kind === 'guess') text = q === ranker(R) ? `Sortiere nach deinem Geschmack. ${nameOf(o)}, nicht hinschauen!` : `Errate, wie ${nameOf(o)} sortiert hat.`;
    else text = st.P[o].r > R ? `${gen(nameOf(o))} Liste bleibt geheim, bis ihr aufdeckt.` : `Sortiere nach deinem Geschmack. ${nameOf(o)}, nicht hinschauen!`;
    await handoff({ to: q, kicker: `Runde ${R + 1} von ${st.rounds}: ${S.name}`, title: `${nameOf(q)} ist dran`, text, button: `Ich bin ${nameOf(q)} – los!` });
    handed = `${R}:${q}`;
    busy = false;
    st = compute();
    render();
  }

  // ---------- Auflösung ----------
  function revealHTML(R, { anim = true, head = true } = {}) {
    const S = st.sets[R], res = st.res[R];
    if (!res) return '';
    const kick = `Runde ${R + 1}${st.rounds > 1 ? ` von ${st.rounds}` : ''}: ${esc(S.name)}`;
    if (scoreMode()) return scoreHTML(R, kick, anim);
    if (solo) return mineHTML(R, kick, anim, head);
    const A = st.kind === 'guess' ? res.ranker : 'jos', B = other(A);
    const a = st.P[A].hist[R], b = st.P[B].hist[R];
    const sub = st.kind === 'guess'
      ? `${esc(nameOf(B))} hat ${esc(gen(nameOf(A)))} Liste erraten${res.same ? ` – ${res.same}× genau richtig` : ''}.`
      : res.same ? `${res.same} ${res.same === 1 ? 'Eintrag' : 'Einträge'} auf demselben Platz.` : 'Kein Eintrag auf demselben Platz.';
    const n = st.slots, H = 46, G = 6, W = 40;
    const y = (i) => i * (H + G) + H / 2;
    const posB = []; b.forEach((it, i) => { posB[it] = i; });
    const lines = a.map((it, i) => {
      const j = posB[it], same = i === j;
      return `<path class="${same ? 'same' : ''}" style="--d:${i}" pathLength="1" d="M0 ${y(i)} C${W / 2} ${y(i)} ${W / 2} ${y(j)} ${W} ${y(j)}"/>${same ? `<circle class="bt-heart" style="--d:${i}" cx="${W / 2}" cy="${y(i)}" r="4.5"/>` : ''}`;
    }).join('');
    const col = (q, board) => `<div class="bt-col ${q}"><h3 class="bt-col-h">${miniHalf(q)}<span>${esc(nameOf(q))}</span></h3><ol>${board.map((it, i) => {
      const x = S.items[it];
      return `<li style="--d:${i}"><i class="bt-rank tnum">${i + 1}</i><span class="bt-txt" title="${esc(x.t)}">${esc(x.t)}</span></li>`;
    }).join('')}</ol></div>`;
    return `<section class="bt-reveal${anim ? ' anim' : ''}" aria-label="Auflösung ${kick}">
      <header class="bt-rv-head">
        <p class="bt-rv-kick">${kick}</p>
        ${head ? `<p class="bt-rv-pct"><b class="tnum">${res.pct}</b><span>%</span></p>
        <p class="bt-rv-title">${esc(simTitle(st.kind, res.pct))}</p>` : ''}
        <p class="bt-rv-sub soft">${sub}</p>
      </header>
      <div class="bt-bump" style="--n:${n}">
        ${col(A, a)}
        <svg class="bt-lines" viewBox="0 0 ${W} ${n * (H + G) - G}" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="bt-g-${R}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--${A})"/><stop offset="1" stop-color="var(--${B})"/></linearGradient></defs>
          <g stroke="url(#bt-g-${R})">${lines}</g>
        </svg>
        ${col(B, b)}
      </div>
    </section>`;
  }

  // Einzelmodus „Meine Liste“: deine Rangliste, die ersten drei mit Medaille
  function mineHTML(R, kick, anim, head) {
    const S = st.sets[R], board = st.P[solo].hist[R];
    const fav = S.items[board[0]];
    return `<section class="bt-reveal mine${anim ? ' anim' : ''}" aria-label="Deine Rangliste, ${kick}">
      <header class="bt-rv-head">
        <p class="bt-rv-kick">${kick}</p>
        ${head ? '<p class="bt-rv-title">Deine Rangliste</p>' : ''}
        <p class="bt-rv-sub soft">${esc(S.top)}: <b>${esc(fav.t)}</b></p>
      </header>
      <ol class="bt-truth bt-mine">${board.map((it, i) => {
        const x = S.items[it];
        return `<li style="--d:${i}" class="${i < 3 ? `m${i + 1}` : ''}"><i class="bt-rank tnum">${i + 1}</i><span class="bt-txt" title="${esc(x.t)}">${esc(x.t)}${x.s ? ` <small>${esc(x.s)}</small>` : ''}</span></li>`;
      }).join('')}</ol>
      <p class="bt-mine-bot soft">${icon('next', 'down')}<span>${esc(S.bot)}</span></p>
    </section>`;
  }

  function scoreHTML(R, kick, anim) {
    const S = st.sets[R], res = st.res[R], T = truthRanges(S.items);
    const order = S.items.map((_, i) => i).sort((x, y) => S.items[y].v - S.items[x].v || x - y);
    const slotOf = (q) => { const o = []; st.P[q].hist[R]?.forEach((it, i) => { o[it] = i; }); return o; };
    const pos = { jos: slotOf('jos'), joh: slotOf('joh') };
    const who = solo ? [solo] : ['jos', 'joh'];
    const badge = (q, it) => {
      const s = pos[q][it], ok = s >= T[it].lo && s <= T[it].hi;
      return `<span class="bt-pl ${q}${ok ? ' ok' : ''}" aria-label="${esc(nameOf(q))}: Platz ${s + 1}${ok ? ', richtig' : ''}">${ok ? icon('check') : s + 1}</span>`;
    };
    const best = solo ? null : res.jos.pct === res.joh.pct ? null : res.jos.pct > res.joh.pct ? 'jos' : 'joh';
    const pl = (q) => `<div class="bt-sc ${q}${best === q ? ' best' : ''}">${miniHalf(q)}<b class="tnum">${res[q].pct} %</b><span>${res[q].hits}× genau</span></div>`;
    const src = st.topicId.startsWith('anime') || st.topicId === 'sw-anime' ? 'AniList' : 'IMDb';
    return `<section class="bt-reveal score${anim ? ' anim' : ''}" aria-label="Auflösung ${kick}">
      <header class="bt-rv-head">
        <p class="bt-rv-kick">${kick}</p>
        <div class="bt-scores">${who.map(pl).join('')}</div>
      </header>
      <div class="bt-truth-h"><span>Echte Reihenfolge (${src})</span><span class="bt-pl-h">${who.map((q) => miniHalf(q)).join('')}</span></div>
      <ol class="bt-truth${solo ? ' one' : ''}">${order.map((it, i) => {
        const x = S.items[it];
        return `<li style="--d:${i}"><i class="bt-rank tnum">${i + 1}</i><span class="bt-txt" title="${esc(x.t)}">${esc(x.t)}${x.s ? ` <small>${esc(x.s)}</small>` : ''}</span><b class="bt-val tnum">${icon('star')}${fmtV(x.v)}</b>${who.map((q) => badge(q, it)).join('')}</li>`;
      }).join('')}</ol>
    </section>`;
  }

  function renderReveal(R) {
    box.innerHTML = `${revealHTML(R)}<div class="bt-next"></div>`;
    const go = h('button', { class: 'btn primary big block', type: 'button' });
    go.innerHTML = `${icon('next')}<span>Weiter zu Runde ${R + 2}</span>`;
    go.addEventListener('click', () => { seen = R + 1; lastPlace = null; sfx.whoosh(); haptic(10); render(); });
    box.querySelector('.bt-next').append(go);
    celebrateRound(R);
    setTimeout(() => go.focus({ preventScroll: true }), 60);
  }

  const cheered = new Set();
  function celebrateRound(R) {
    if (cheered.has(R)) return;
    cheered.add(R);
    const res = st.res[R];
    const el = box.querySelector('.bt-rv-head');
    if (!el) return;
    const c = centerOf(el);
    const good = solo ? !scoreMode() || res[solo].pct >= 75 : scoreMode() ? Math.max(res.jos.pct, res.joh.pct) >= 75 : res.pct >= 75;
    sfx.sparkle(); haptic([20, 30, 20]);
    if (good && motionOK()) burst(c.x, c.y, { count: 22, emoji: currentTheme() === 'baby' });
    if (solo) { announce(scoreMode() ? `Runde ${R + 1}: ${res[solo].pct} Prozent richtig.` : `Runde ${R + 1}: Deine Rangliste steht.`); return; }
    announce(scoreMode() ? `Runde ${R + 1}: ${nameOf('jos')} ${res.jos.pct} Prozent, ${nameOf('joh')} ${res.joh.pct} Prozent.` : `Runde ${R + 1}: ${res.pct} Prozent – ${simTitle(st.kind, res.pct)}`);
  }

  // ---------- Ende ----------
  function showEnd() {
    renderEnd();
    if (endShown) return;
    endShown = true;
    if (st.aborted) return;
    if (solo) { setTimeout(() => finale(sid, { winner: null, iWon: true, couch: true }), 900); return; }
    const iWon = scoreMode() ? st.winner === p || st.winner === 'draw' : st.sim >= 45;
    setTimeout(() => finale(sid, { winner: scoreMode() ? st.winner : null, iWon, couch: !remote && scoreMode() }), 900);
  }

  function renderEnd() {
    if (st.aborted) {
      box.replaceChildren(resultCard({
        title: 'Partie beendet', aborted: true, game: 'blind',
        lines: [st.broken ? 'Die Partie konnte nicht gestartet werden.' : solo ? 'Du hast die Partie beendet.' : `${esc(nameOf(st.abortBy))} hat die Partie beendet.`], onRematch: rematch,
      }));
      return;
    }
    const last = st.rounds - 1;
    if (solo) { renderSoloEnd(last); return; }
    const per = st.rounds > 1 ? `<p class="res-line bl-per">${st.res.map((x, i) => `<span>R${i + 1} ${scoreMode() ? `${x.jos.pct}:${x.joh.pct}` : `${x.pct} %`}</span>`).join('')}</p>` : '';
    let card;
    if (scoreMode()) {
      const w = st.winner;
      card = resultCard({
        winner: w, game: 'blind', sad: remote && w !== p && w !== 'draw',
        title: w === 'draw' ? 'Unentschieden!' : remote && w === p ? 'Du schätzt besser!' : `${nameOf(w)} schätzt besser!`,
        lines: [`${esc(nameOf('jos'))} <b>${st.acc.jos} %</b> · ${esc(nameOf('joh'))} <b>${st.acc.joh} %</b>`, `Genau richtig: ${st.hits.jos} : ${st.hits.joh}`, per].filter(Boolean),
        onRematch: rematch,
      });
    } else {
      card = resultCard({
        title: simTitle(st.kind, st.sim), game: 'blind', sad: st.sim < 45,
        lines: [`<b>${st.sim} %</b> ${st.kind === 'guess' ? 'richtig erraten' : 'gleicher Geschmack'}`, per].filter(Boolean),
        onRematch: rematch,
      });
    }
    box.innerHTML = revealHTML(last, { anim: !endShown, head: st.rounds > 1 });
    box.append(card);
    if (st.rounds > 1) {
      const more = h('details', { class: 'bt-more panel' });
      more.innerHTML = `<summary>Alle Runden ansehen</summary>${st.res.slice(0, last).map((_, i) => revealHTML(i, { anim: false })).join('')}`;
      box.append(more);
    }
  }

  function renderSoloEnd(last) {
    let card;
    if (scoreMode()) {
      const acc = st.acc[solo];
      const rec = soloRecord(`blind:best:${st.topicId}:${st.slots}`, acc, sid, false);
      const per = st.rounds > 1 ? `<p class="res-line bl-per">${st.res.map((x, i) => `<span>R${i + 1} ${x[solo].pct} %</span>`).join('')}</p>` : '';
      card = resultCard({
        winner: solo, game: 'blind',
        title: acc === 100 ? 'Alles richtig!' : rec.isNew ? 'Neuer Rekord!' : acc >= 75 ? 'Richtig gut geschätzt!' : acc >= 50 ? 'Gar nicht schlecht!' : 'Knifflig, oder?',
        lines: [`<b>${acc} %</b> nah an der echten Reihenfolge`, st.hits[solo] ? `${st.hits[solo]}× genau richtig` : '', per, recLine(rec, (v) => `${v} %`)].filter(Boolean),
        onRematch: rematch,
      });
    } else {
      card = resultCard({
        winner: solo, game: 'blind', title: st.rounds > 1 ? 'Deine Ranglisten stehen!' : 'Deine Rangliste steht!',
        lines: ['Spiel es zu zweit und vergleicht, wie ähnlich ihr sortiert.'],
        onRematch: rematch,
      });
    }
    box.innerHTML = revealHTML(last, { anim: !endShown, head: true });
    box.append(card);
    if (st.rounds > 1) {
      const more = h('details', { class: 'bt-more panel' });
      more.innerHTML = `<summary>Alle Runden ansehen</summary>${st.res.slice(0, last).map((_, i) => revealHTML(i, { anim: false })).join('')}`;
      box.append(more);
    }
  }

  function rematch() {
    const T = topicById(st.topicId);
    if (!T || T.sw) { nav('#/neu/blind', { replace: true }); return; }
    const seed = uid(8);
    const sets = topicSets(T, st.slots, st.rounds, seed, st.kind);
    if (st.kind === 'score') sets.forEach((x) => { x.top = 'Beste Wertung'; x.bot = 'Schwächste Wertung'; });
    const id = solo
      ? createSession('blind', 'couch', { topic: T.id, kind: st.kind, slots: st.slots, rounds: st.rounds, first: solo, seed, sets, solo }, { noCpu: true })
      : createSession('blind', mode, { topic: T.id, kind: st.kind, slots: st.slots, rounds: st.rounds, first: other(st.first), seed, sets });
    nav('#/spiel/' + id, { replace: true });
  }

  // ---------- Animation ----------
  function animate(q, R) {
    const key = `${q}:${R}:${st.P[q].k}`;
    const card = box.querySelector('.bt-card');
    if (card && key !== cardKey && motionOK()) {
      card.animate([{ transform: 'translate(46px, -10px) rotate(7deg) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
    cardKey = key;
    if (fly) {
      const f = fly; fly = null;
      const txt = box.querySelector(`.bt-slot[data-i="${f.slot}"] .bt-txt`);
      if (txt && motionOK()) {
        const c = centerOf(txt);
        txt.animate([
          { transform: `translate(${f.x - c.x}px, ${f.y - c.y}px) scale(1.25)`, opacity: .6 },
          { transform: 'translate(0,0) scale(.96)', opacity: 1, offset: .8 },
          { transform: 'none' },
        ], { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
  }

  // ---------- Antippen ----------
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button.bt-slot.free');
    if (!b || busy) return;
    const q = remote ? p : st.turn;
    const P = st.P[q];
    const slot = +b.dataset.slot;
    const card = box.querySelector('.bt-item');
    if (card) { const c = centerOf(card); fly = { x: c.x, y: c.y, slot }; }
    sfx.pop(); haptic(10);
    if (!remote && P.k === st.slots - 1) confirm = { q, R: P.r };
    const ev = addEvent(sid, 'place', { p: q, r: P.r, k: P.k, slot });
    if (!remote && ev) lastPlace = { id: ev.id, q, R: P.r };
    const x = st.sets[P.r]?.items[P.k];
    if (x) announce(`${x.t} auf Platz ${slot + 1}.`);
  });

  // ---------- Updates ----------
  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    if (busy) return;
    if (prev.phase !== 'end' && st.phase === 'end' && st.aborted && st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' });
    if (!remote) {
      seen = Math.min(seen, st.round);
      // nach „Rückgängig“ zurück in die laufende Runde
      if (confirm && st.P[confirm.q].r === confirm.R) confirm = null;
    }
    render();
  }));

  if (st.phase === 'end') { markCelebrated(sid); endShown = true; }
  render();
  return () => { shellOff(); offs.forEach((f) => f()); };
}
