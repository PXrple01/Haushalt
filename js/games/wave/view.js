// Gleiche Welle – Oberfläche: Hellseher sieht das Ziel und gibt einen Hinweis, der andere stellt den Zeiger.
// Nebeneinander wird das Handy weitergereicht (Hinweis laut), weit weg tippt der Hellseher und sieht den Zeiger live wandern.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { miniHalf } from '../../art/heart.js';
import { me, on, get, set } from '../../core/store.js';
import { nameOf, other, uid } from '../../core/util.js';
import { handoff, announce, toast } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, stamp } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession, sendFx } from '../../core/sync.js';
import { reduce, rating, pairText, REROLLS, ROUNDS } from './logic.js';
import { dial } from './dial.js';
import { shell, partnerNote, whoSeg, resolveWho, radioCards, resultCard, finale, markCelebrated, waitCard, reactionBar, onReactions, cpuRival } from '../common.js';

const RULES = [
  'Jede Runde ist einer von euch Hellseher: Nur er sieht, wo auf der Skala zwischen zwei Gegensätzen das Ziel liegt.',
  'Der Hellseher gibt einen einzigen Hinweis – ein Wort oder eine Sache, die genau dort liegt. Beispiel: zwischen „kalt“ und „heiß“, ziemlich weit rechts → „Sauna“.',
  'Der andere stellt den Zeiger ein. Mitte getroffen: 4 Punkte, knapp daneben 3, noch in der Nähe 2.',
  'Die Rollen wechseln jede Runde. Ihr spielt zusammen und sammelt gemeinsam Punkte.',
  `Passt eine Karte gar nicht, darf der Hellseher bis zu ${REROLLS}-mal pro Runde eine andere ziehen.`,
];
const BEST = (n) => `wave:best:${n}`;

// ======================================================================
export function setup(root) {
  const p = me.get();
  const { body, mode, cleanup } = shell({ root, game: 'wave', rules: RULES });
  let rounds = 6, first = p;
  body.innerHTML = `
    <div class="setup stack">
      <div class="wv-hero" aria-hidden="true" data-slot="hero"></div>
      <p class="lead measure">${cpuRival() ? `Du und ${cpuRival().name} spielt zusammen: Einer sieht das Ziel und gibt einen Hinweis, der andere stellt den Zeiger ein. ${cpuRival().name} gibt Pfoten-Hinweise wie „ziemlich heiß“ – und versteht deine Hinweise, wenn du die Seiten-Wörter benutzt.`
        : mode === 'remote'
        ? 'Einer sieht das Ziel und schreibt einen Hinweis, der andere stellt den Zeiger ein. Ihr spielt zusammen.'
        : 'Einer sieht heimlich das Ziel und sagt einen Hinweis, der andere stellt den Zeiger ein. Ihr spielt zusammen.'}</p>
      <section class="setup-sec stack"><h2 class="setup-h">Wie viele Runden?</h2><div data-slot="rounds"></div></section>
      <section class="setup-sec stack"><h2 class="setup-h">Wer ist zuerst Hellseher?</h2><div data-slot="first"></div></section>
      ${partnerNote(mode)}
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const d = dial();
  d.labels('kalt', 'heiß');
  d.target(72);
  d.needle(64, { color: 'jos' });
  d.shutter(false);
  body.querySelector('[data-slot="hero"]').append(d.el);
  const best = (n) => get(BEST(n), null);
  body.querySelector('[data-slot="rounds"]').append(radioCards({
    label: 'Wie viele Runden?', value: rounds,
    options: ROUNDS.map((n) => ({ value: n, title: n === 4 ? 'Kurz' : n === 6 ? 'Normal' : 'Lang', sub: `${n} Runden${best(n) != null ? ` · Rekord ${best(n)}` : ''}` })),
    onChange: (v) => { rounds = v; },
  }));
  body.querySelector('[data-slot="first"]').append(whoSeg({ label: 'Wer ist zuerst Hellseher?', value: first, random: true, onChange: (v) => { first = v; } }));
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    const id = createSession('wave', mode, { rounds, seed: uid(8), first: resolveWho(first) });
    nav('#/spiel/' + id, { replace: true });
  });
  return cleanup;
}

// ======================================================================
export function play(root, sid) {
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'wave', sid, rules: RULES });
  const remote = mode === 'remote';
  const cpu = !!getSession(sid)?.meta.cpu;
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  let reveal = null;        // Ergebnis der letzten Runde, bis „Weiter“ getippt wird
  let handed = -1;          // Nebeneinander: für welche Runde/Phase das Handy schon übergeben wurde
  let busy = false;
  let partnerNeedle = null;
  const offs = [];

  const box = h('div', { class: 'wv-play stack', style: { '--gap': '14px' } });
  box.innerHTML = `<div class="wv-meter" data-slot="meter"></div><div data-slot="head"></div><div data-slot="dial"></div><div data-slot="main" class="stack" style="--gap:12px"></div>`;
  body.replaceChildren(box);
  const D = dial();
  box.querySelector('[data-slot="dial"]').append(D.el);
  const meterEl = box.querySelector('[data-slot="meter"]');
  const headEl = box.querySelector('[data-slot="head"]');
  const mainEl = box.querySelector('[data-slot="main"]');

  function paintMeter() {
    const dots = Array.from({ length: st.rounds }, (_, i) => {
      const r = st.results[i];
      return `<i class="${r ? 'p' + r.pts : i === st.r && st.phase === 'play' ? 'now' : ''}" title="${r ? `${r.pts} Punkte` : ''}">${r ? r.pts : ''}</i>`;
    }).join('');
    meterEl.innerHTML = `<span class="wv-round">${st.phase === 'end' ? 'Fertig' : `Runde ${Math.min(st.r + 1, st.rounds)} von ${st.rounds}`}</span><span class="wv-dots" aria-hidden="true">${dots}</span><span class="wv-total tnum" aria-label="${st.total} Punkte">${st.total}<small>Pkt</small></span>`;
  }

  const roleLine = (q, text) => `<p class="wv-role ${q}">${miniHalf(q)}<span>${text}</span></p>`;
  const clueHTML = (clue, from) => `<div class="wv-clue ${from}"><span class="wv-clue-from">${esc(remote && from === p ? 'Dein Hinweis' : `Hinweis von ${nameOf(from)}`)}</span><b>${esc(clue)}</b></div>`;

  // ---------- Zeichnen ----------
  function render() {
    paintMeter();
    if (st.phase === 'end' && !reveal) { renderEnd(); return; }
    if (reveal) { renderReveal(); return; }
    const [l, r] = pairText(st.card);
    D.labels(l, r);
    D.ghost(null);
    const amPsychic = remote ? st.psychic === p : true;
    if (st.clue == null) {
      // Hellseher sieht das Ziel
      if (amPsychic) {
        D.target(st.target); D.shutter(false); D.needle(50, { show: false }); D.interactive(false);
        headEl.innerHTML = roleLine(st.psychic, remote ? 'Du bist Hellseher' : `${esc(nameOf(st.psychic))}, nur du siehst das Ziel`);
        renderPsychic();
      } else {
        D.target(null); D.shutter(true); D.needle(50, { show: false }); D.interactive(false);
        headEl.innerHTML = roleLine(st.psychic, `${esc(nameOf(st.psychic))} ist Hellseher`);
        mainEl.replaceChildren(waitCard(`${nameOf(st.psychic)} überlegt sich einen Hinweis`, `Gleich stellst du den Zeiger zwischen „${l}“ und „${r}“.`));
      }
      return;
    }
    // Hinweis da: Rater stellt den Zeiger
    const amGuesser = remote ? st.guesser === p : true;
    if (amGuesser) {
      D.target(null); D.shutter(true);
      D.needle(D.value, { color: st.guesser });
      D.interactive(true, (v, done) => { if (remote) sendNeedle(v, done); if (done) sfx.tick(); });
      D.el.setAttribute('aria-label', `Zeiger zwischen ${l} und ${r}`);
      headEl.innerHTML = roleLine(st.guesser, `${remote ? 'Du stellst' : `${esc(nameOf(st.guesser))} stellt`} den Zeiger`);
      renderGuesser();
    } else {
      // Weit weg, Hellseher: sieht Ziel und den Zeiger des anderen live
      D.target(st.target); D.shutter(false); D.interactive(false);
      D.needle(partnerNeedle ?? 50, { color: st.guesser, smooth: true });
      headEl.innerHTML = roleLine(st.guesser, `${esc(nameOf(st.guesser))} stellt den Zeiger`);
      mainEl.replaceChildren(h('div', { class: 'stack', style: { '--gap': '12px' } }));
      mainEl.firstChild.innerHTML = `${clueHTML(st.clue, st.psychic)}<p class="soft center">${cpu ? `${esc(nameOf(st.guesser))} grübelt, wo dein Hinweis hingehört …` : `Du siehst live, wo ${esc(nameOf(st.guesser))} den Zeiger hinschiebt.`}</p>`;
      mainEl.firstChild.append(reactionBar(sid));
    }
  }

  function renderPsychic() {
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    const [l, r] = pairText(st.card);
    const left = REROLLS - st.rerolls;
    if (remote) {
      wrap.innerHTML = `<form class="wv-form row" autocomplete="off"><input class="field grow" maxlength="60" placeholder="Dein Hinweis …" aria-label="Dein Hinweis" enterkeyhint="send"><button class="btn primary square" type="submit" aria-label="Hinweis senden">${icon('send')}</button></form>
        <p class="hint">${cpu
          ? `${esc(nameOf(st.guesser))} ist ein Kater: Er versteht „${esc(l)}“ und „${esc(r)}“ (auch mit „nicht“), dazu „sehr“, „ziemlich“, „eher“, „Mitte“ und Zahlen von 0 bis 100. Bei allem anderen rät er nach Bauchgefühl.`
          : `Ein Wort oder eine Sache, die genau dort zwischen „${esc(l)}“ und „${esc(r)}“ liegt.`}</p>`;
      const f = wrap.querySelector('form');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const t = f.querySelector('input').value.trim();
        if (!t) { f.querySelector('input').focus(); return; }
        sfx.send(); haptic(10);
        addEvent(sid, 'clue', { r: st.r, text: t });
      });
      setTimeout(() => f.querySelector('input').focus({ preventScroll: true }), 80);
    } else {
      wrap.innerHTML = `<p class="wv-say">Sag laut <b>einen</b> Hinweis, der dort zwischen „${esc(l)}“ und „${esc(r)}“ liegt.</p>`;
      const go = h('button', { class: 'btn primary big block', type: 'button' });
      go.innerHTML = `${icon('swap')}<span>Hinweis gesagt</span>`;
      go.addEventListener('click', () => { sfx.pop(); haptic(10); addEvent(sid, 'clue', { r: st.r, text: '' }); });
      wrap.append(go);
    }
    if (left > 0) {
      const re = h('button', { class: 'btn small quiet', type: 'button' });
      re.innerHTML = `${icon('refresh')}<span>Andere Karte (noch ${left})</span>`;
      re.addEventListener('click', () => { sfx.flip(); haptic(6); addEvent(sid, 'card', { r: st.r }); });
      wrap.append(h('div', { class: 'row center' }, re));
    }
    mainEl.replaceChildren(wrap);
  }

  function renderGuesser() {
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    if (remote || st.clue) wrap.innerHTML = clueHTML(st.clue, st.psychic);
    else wrap.innerHTML = `<p class="wv-say">Was hat ${esc(nameOf(st.psychic))} gesagt? Zieh den Zeiger dorthin.</p>`;
    const go = h('button', { class: 'btn primary big block', type: 'button' });
    go.innerHTML = `${icon('target')}<span>Zeiger festlegen</span>`;
    go.addEventListener('click', () => { sfx.pop(); haptic(14); addEvent(sid, 'guess', { r: st.r, v: D.value }); });
    wrap.append(go);
    mainEl.replaceChildren(wrap);
  }

  // Weit weg: Zeiger live zum Hellseher (gebremst)
  let lastSent = 0, sendT = 0;
  function sendNeedle(v, done) {
    clearTimeout(sendT);
    const go = () => { lastSent = Date.now(); sendFx({ kind: 'needle', sid, v }); };
    if (done || Date.now() - lastSent > 90) go(); else sendT = setTimeout(go, 90);
  }

  // ---------- Aufdecken ----------
  function renderReveal() {
    const R = reveal;
    const [l, r] = pairText(R.card);
    D.labels(l, r);
    D.interactive(false);
    D.target(R.target);
    D.needle(R.guess, { color: other(R.psychic) });
    D.ghost(null);
    headEl.innerHTML = `<p class="wv-role">${icon('eye')}<span>Aufgedeckt!</span></p>`;
    const words = { 4: 'Volltreffer!', 3: 'Knapp daneben!', 2: 'In der Nähe!', 0: 'Daneben!' };
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    wrap.innerHTML = `${R.clue ? clueHTML(R.clue, R.psychic) : ''}<div class="wv-score p${R.pts}"><b class="tnum">+${R.pts}</b><span>${words[R.pts]}</span></div>`;
    const last = st.phase === 'end' && st.results.length === R.r + 1;
    const go = h('button', { class: 'btn primary big block', type: 'button' });
    go.innerHTML = `${icon('next')}<span>${last ? 'Zum Ergebnis' : 'Nächste Runde'}</span>`;
    go.addEventListener('click', () => { sfx.whoosh(); reveal = null; if (remote || st.phase === 'end') render(); else decide(); });
    wrap.append(go);
    mainEl.replaceChildren(wrap);
    setTimeout(() => go.focus({ preventScroll: true }), 60);
  }

  function playReveal(R) {
    reveal = R;
    // Klappe erst zu zeigen, dann aufschwingen lassen
    D.shutter(true);
    render();
    D.shutter(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      D.shutter(false, true);
      sfx.whoosh();
      setTimeout(() => {
        const c = centerOf(D.el);
        if (R.pts >= 3) { sfx.win(); haptic([20, 40, 20]); burst(c.x, c.y, { count: R.pts === 4 ? 40 : 22, emoji: currentTheme() === 'baby' }); }
        else if (R.pts === 2) { sfx.good(); haptic(15); }
        else { sfx.bad(); haptic([30, 30]); }
        if (R.pts === 4) stamp(currentTheme() === 'lila' ? 'PERFEKT!' : 'Volltreffer!', c.x, c.y - 30, { cls: currentTheme() === 'lila' ? 'manga' : '' });
        announce(`Aufgedeckt: ${R.pts} Punkte.`);
      }, motionOK() ? 900 : 0);
    }));
  }

  // ---------- Ende ----------
  function renderEnd() {
    D.interactive(false);
    const last = st.results.at(-1);
    if (last) { D.labels(...pairText(last.card)); D.target(last.target); D.needle(last.guess, { color: other(last.psychic) }); D.shutter(false); }
    headEl.innerHTML = '';
    if (st.aborted) {
      mainEl.replaceChildren(resultCard({ title: 'Partie beendet', aborted: true, game: 'wave', lines: [`${esc(nameOf(st.abortBy))} hat die Partie beendet.`], onRematch: rematch }));
      return;
    }
    const rt = rating(st.total, st.max);
    const prevBest = get(BEST(st.rounds), null);
    const record = prevBest == null || st.total > prevBest;
    if (record) set(BEST(st.rounds), st.total);
    const list = h('ol', { class: 'wv-list' });
    list.innerHTML = st.results.map((x) => { const [a, b] = pairText(x.card); return `<li><span class="wv-l-pair">${esc(a)} ↔ ${esc(b)}</span>${x.clue ? `<span class="wv-l-clue">„${esc(x.clue)}“</span>` : ''}<b class="wv-l-pts p${x.pts}">${x.pts}</b></li>`; }).join('');
    mainEl.replaceChildren(resultCard({
      title: rt.title, game: 'wave', sad: st.total < st.max * .4,
      lines: [`<b>${st.total} von ${st.max}</b> Punkten`, rt.line, record && prevBest != null ? 'Neuer Rekord! 🎉' : prevBest != null ? `Euer Rekord: ${prevBest} Punkte.` : ''].filter(Boolean),
      onRematch: rematch,
    }), list);
  }
  const rematch = () => { const id = createSession('wave', mode, { rounds: st.rounds, seed: uid(8), first: other(st.first) }); nav('#/spiel/' + id, { replace: true }); };

  // ---------- Nebeneinander: Handy übergeben ----------
  async function decide() {
    if (remote || st.phase !== 'play' || reveal || busy) return;
    const key = `${st.r}:${st.clue == null ? 'p' : 'g'}`;
    if (handed === key) return;
    handed = key;
    busy = true;
    paintMeter();
    headEl.innerHTML = '';
    mainEl.replaceChildren();
    D.shutter(true); D.target(null); D.needle(50, { show: false });
    if (st.clue == null) {
      await handoff({ to: st.psychic, kicker: `Runde ${st.r + 1} von ${st.rounds}`, title: `${nameOf(st.psychic)} ist Hellseher`, text: `${nameOf(st.guesser)}, nicht hinschauen!`, button: `Ich bin ${nameOf(st.psychic)} – zeig mir das Ziel` });
    } else {
      await handoff({ to: st.guesser, kicker: 'Zeiger einstellen', title: `Gib das Handy an ${nameOf(st.guesser)}`, text: 'Das Ziel ist wieder versteckt.', button: `Ich bin ${nameOf(st.guesser)} – los!` });
    }
    busy = false;
    st = compute();
    render();
    decide();
  }

  // ---------- Updates ----------
  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    if (st.results.length > prev.results.length) {
      playReveal(st.results.at(-1));
      return;
    }
    if (st.phase === 'end' && prev.phase !== 'end') {
      if (st.aborted && st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' });
      reveal = null;
      render();
      return;
    }
    if (busy || reveal) return;
    if (remote) {
      if (st.clue != null && prev.clue == null && st.guesser === p) { sfx.join(); haptic(15); D.needle(50, { color: p }); }
      if (st.clue == null && prev.clue != null) partnerNeedle = null;
      render();
      return;
    }
    if (st.clue != null && prev.clue == null) { decide(); return; }
    render();
  }));
  offs.push(on('fx', (d) => {
    if (d.sid !== sid || d.kind !== 'needle' || !remote || reveal) return;
    const v = Math.max(0, Math.min(100, +d.v || 0));
    partnerNeedle = v;
    if (st.clue != null && st.psychic === p) D.needle(v, { color: st.guesser, smooth: true });
  }));
  offs.push(onReactions(sid));

  // Ergebnis-Feier am Ende (einmal)
  const endWatch = on('session', (d) => {
    if (d.id !== sid) return;
    if (st.phase === 'end' && !st.aborted) setTimeout(() => finale(sid, { winner: null, iWon: st.total >= st.max * .4, couch: false }), 1700);
  });
  offs.push(endWatch);

  if (st.phase === 'end') markCelebrated(sid);
  if (st.phase === 'play' && !remote) { D.shutter(true, false); decide(); }
  else render();
  return () => { shellOff(); offs.forEach((f) => f()); };
}
