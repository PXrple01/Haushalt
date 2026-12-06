// Gleiches Wort – Oberfläche: zwei Herzhälften, die mit jeder Runde näher rücken und beim gleichen Wort zusammenschnappen.
// Nebeneinander: Countdown, beide sagen laut ein Wort, dann eintragen. Weit weg: jeder schreibt heimlich, dann Aufdecken.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { heartDefs, halfJos, halfJoh, miniHalf } from '../../art/heart.js';
import { me, on, get, set } from '../../core/store.js';
import { nameOf, other, sleep } from '../../core/util.js';
import { announce, toast, confirmBox } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, ring, shake } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession, sendFx } from '../../core/sync.js';
import { reduce, tidy, used, MAXLEN } from './logic.js';
import { enc } from '../secret.js';
import { shell, partnerNote, resultCard, finale, markCelebrated, onReactions, reactionBar, cpuRival } from '../common.js';
import { mascot } from '../../art/mascots.js';

const RULES = [
  'Auf „Los!“ sagt ihr beide gleichzeitig irgendein Wort.',
  'Ist es dasselbe, habt ihr gewonnen – zusammen.',
  'Sonst sucht ihr in der nächsten Runde ein Wort, das eure beiden letzten Wörter verbindet. Aus „Sonne“ und „Meer“ wird vielleicht „Strand“.',
  'Kein Wort darf zweimal vorkommen. Fast gleiche Wörter (Katze / Katzen) dürft ihr selbst gelten lassen.',
  'Weit weg schreibt jeder sein Wort heimlich, dann deckt die App beide gleichzeitig auf.',
];
const BEST = 'meld:best';

// ======================================================================
export function setup(root) {
  const { body, mode, cleanup } = shell({ root, game: 'meld', rules: RULES });
  const best = get(BEST, null);
  body.innerHTML = `
    <div class="setup stack">
      <div class="ml-hero" aria-hidden="true">
        <span class="ml-bub jos">Sonne</span><span class="ml-bub joh">Meer</span>
        <span class="ml-arrow">${icon('next')}</span>
        <span class="ml-bub both">Strand</span>
      </div>
      <p class="lead measure">${cpuRival() ? `Du und ${cpuRival().name} schreibt heimlich je ein Wort, dann deckt die App beide auf. Ist es nicht dasselbe, sucht ihr ein Wort, das beide verbindet – ${cpuRival().name} hat dafür ein eigenes Wörter-Netz im Kopf.`
        : mode === 'remote'
        ? 'Jeder schreibt heimlich ein Wort, dann deckt die App beide gleichzeitig auf. Ihr spielt zusammen – bis ihr dasselbe Wort habt.'
        : 'Auf „Los!“ sagt ihr beide gleichzeitig ein Wort. Ihr spielt zusammen – bis ihr dasselbe Wort sagt.'}</p>
      ${best ? `<p class="note">${icon('trophy')}<span>Euer Rekord: dasselbe Wort nach ${best} ${best === 1 ? 'Runde' : 'Runden'}.</span></p>` : ''}
      ${partnerNote(mode)}
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    const id = createSession('meld', mode, {});
    nav('#/spiel/' + id, { replace: true });
  });
  return cleanup;
}

// ---------- 3 – 2 – 1 ----------
function countdown(words = ['3', '2', '1', 'Los!']) {
  return new Promise((done) => {
    const ov = h('div', { class: 'ml-count', role: 'status', 'aria-live': 'assertive' });
    document.body.append(ov);
    let i = 0;
    const step = () => {
      if (i >= words.length) { ov.classList.add('out'); setTimeout(() => { ov.remove(); done(); }, motionOK() ? 260 : 0); return; }
      const last = i === words.length - 1;
      ov.innerHTML = `<span class="ml-cnum${last ? ' go' : ''}">${esc(words[i])}</span>`;
      if (last) { sfx.pop(); haptic(30); } else { sfx.tick(); haptic(8); }
      i++;
      setTimeout(step, last ? 700 : 620);
    };
    step();
  });
}

// ======================================================================
export function play(root, sid) {
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'meld', sid, rules: RULES });
  const remote = mode === 'remote';
  const rv = cpuRival();
  // Partner-Zeichen: gegen den Computer das Maskottchen statt der Herzhälfte
  const pIcon = (x) => (rv && x === rv.slot ? mascot(rv.kind, 'idle', 'ml-cpu-m') : miniHalf(x));
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  let stage = 'idle';      // Nebeneinander: idle → (Countdown) → entry
  let lastPair = null;     // Rückgängig (Nebeneinander)
  let revealing = false;
  let partnerTyping = 0;
  const offs = [];

  const box = h('div', { class: 'ml-play stack', style: { '--gap': '16px' } });
  box.innerHTML = `
    <div class="ml-stage" data-slot="stage">
      <svg class="ml-half jos" viewBox="0 0 240 220" aria-hidden="true">${heartDefs('mlh')}${halfJos('mlh')}</svg>
      <svg class="ml-half joh" viewBox="0 0 240 220" aria-hidden="true">${halfJoh('mlh')}</svg>
      <span class="ml-word jos" data-w="jos"></span><span class="ml-word joh" data-w="joh"></span>
      <span class="ml-round" data-slot="round"></span>
    </div>
    <div data-slot="main" class="stack" style="--gap:12px"></div>
    <div data-slot="chain"></div>`;
  body.replaceChildren(box);
  const stageEl = box.querySelector('[data-slot="stage"]');
  const mainEl = box.querySelector('[data-slot="main"]');
  const chainEl = box.querySelector('[data-slot="chain"]');

  // Abstand der Hälften: jede Runde ein Stück näher, beim Treffer zusammen
  function paintStage(animateWords = false) {
    const n = st.rounds.length;
    const last = st.rounds.at(-1);
    const merged = st.won;
    const gap = merged ? 0 : Math.max(8, 46 - n * 7);
    stageEl.style.setProperty('--gap', gap + '%');
    stageEl.classList.toggle('merged', merged);
    stageEl.classList.toggle('close', !merged && last?.same === 'close');
    for (const q of ['jos', 'joh']) {
      const w = stageEl.querySelector(`[data-w="${q}"]`);
      w.textContent = last ? last[q] : '';
      w.hidden = !last;
      if (animateWords && last && motionOK()) {
        w.animate([{ transform: `translate(${q === 'jos' ? '-40px' : '40px'}, 18px) scale(.6)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 520, delay: q === 'jos' ? 0 : 120, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
      }
    }
    stageEl.querySelector('[data-slot="round"]').textContent = merged ? '' : `Runde ${n + 1}`;
  }

  function paintChain() {
    const list = st.rounds.length > 1 || st.won ? st.rounds : [];
    if (!list.length) { chainEl.replaceChildren(); return; }
    chainEl.innerHTML = `<h2 class="ml-ch-h">Eure Kette</h2><ol class="ml-chain">${list.map((r, i) => `
      <li class="${r.ok ? 'hit' : ''}"><span class="ml-n tnum">${i + 1}</span><span class="ml-pair"><b class="jos">${esc(r.jos)}</b><b class="joh">${esc(r.joh)}</b></span>${r.ok ? `<span class="ml-hit">${icon('heart')}</span>` : ''}</li>`).join('')}</ol>`;
  }

  // Aufgabe dieser Runde
  function promptHTML() {
    const last = st.rounds.at(-1);
    if (!last) return `<p class="ml-task">Runde 1: Jeder sagt <b>irgendein</b> Wort.</p>`;
    return `<p class="ml-task">Was verbindet <b class="jos">${esc(last.jos)}</b> und <b class="joh">${esc(last.joh)}</b>?</p>`;
  }

  // Fast gleich? Dann dürft ihr selbst entscheiden
  function closeCard(onNo) {
    const last = st.rounds.at(-1);
    if (!last || last.same !== 'close' || st.cur.jos || st.cur.joh) return null;
    const c = h('div', { class: 'ml-close panel' });
    c.innerHTML = `<p><b>Fast gleich!</b> „${esc(last.jos)}“ und „${esc(last.joh)}“ – zählt das?</p>`;
    const row = h('div', { class: 'row' });
    const yes = h('button', { class: 'btn primary grow', type: 'button' });
    yes.innerHTML = `${icon('heart')}<span>Zählt!</span>`;
    yes.addEventListener('click', () => { haptic(15); addEvent(sid, 'judge', { r: st.rounds.length - 1 }); });
    const no = h('button', { class: 'btn grow', type: 'button' });
    no.innerHTML = `${icon('next')}<span>Weiter</span>`;
    no.addEventListener('click', () => { sfx.tap(); c.remove(); onNo?.(); });
    row.append(yes, no);
    c.append(row);
    return c;
  }

  function wordInput(id, label, cls = '') {
    return `<label class="ml-field ${cls}"><span class="ml-label">${label}</span>
      <input class="field big center" id="${id}" maxlength="${MAXLEN}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="${esc(label.replace(/<[^>]+>/g, ''))}"></label>`;
  }
  const checkWord = (w) => {
    const t = tidy(w);
    if (!t) return 'Bitte ein Wort eintragen.';
    if (used(st, t)) return `„${t}“ hattet ihr schon – ein neues Wort, bitte.`;
    return '';
  };

  // ---------- Nebeneinander ----------
  function renderCouch() {
    mainEl.replaceChildren();
    if (stage === 'entry') {
      const f = h('form', { class: 'ml-entry panel stack', autocomplete: 'off', style: { '--gap': '12px' } });
      f.innerHTML = `<h2 class="setup-h">Was habt ihr gesagt?</h2>
        <div class="ml-fields">${wordInput('ml-jos', `${miniHalf('jos')}${esc(nameOf('jos'))}`, 'jos')}${wordInput('ml-joh', `${miniHalf('joh')}${esc(nameOf('joh'))}`, 'joh')}</div>
        <p class="hint" aria-live="polite"></p>
        <button class="btn primary big block" type="submit">${icon('check')}<span>Aufdecken</span></button>`;
      const [a, b] = f.querySelectorAll('input');
      const hint = f.querySelector('.hint');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const msg = checkWord(a.value) || checkWord(b.value);
        if (msg) { hint.textContent = msg; hint.classList.add('bad'); shake(f, 5); sfx.bad(); return; }
        stage = 'idle';
        const ev = addEvent(sid, 'pair', { r: st.rounds.length, jos: tidy(a.value), joh: tidy(b.value) });
        lastPair = ev?.id || null;
      });
      mainEl.append(f);
      setTimeout(() => a.focus(), 80);
      return;
    }
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    wrap.innerHTML = promptHTML();
    const go = h('button', { class: 'btn primary big block ml-go', type: 'button' });
    const cc = closeCard(() => { go.hidden = false; go.focus(); });
    if (cc) { wrap.append(cc); go.hidden = true; }
    go.innerHTML = `${icon('sparkle')}<span>3, 2, 1 – Wort!</span>`;
    go.addEventListener('click', async () => {
      go.disabled = true;
      await countdown(['3', '2', '1', 'Jetzt!']);
      stage = 'entry';
      renderCouch();
    });
    wrap.append(go);
    const tools = h('div', { class: 'row center wrap' });
    if (lastPair) {
      const u = h('button', { class: 'btn small quiet', type: 'button' });
      u.innerHTML = `${icon('undo')}<span>Vertippt? Rückgängig</span>`;
      u.addEventListener('click', () => { const id = lastPair; lastPair = null; addEvent(sid, 'undo', { id }); });
      tools.append(u);
    }
    tools.append(giveupBtn());
    wrap.append(tools);
    mainEl.append(wrap);
  }

  function giveupBtn() {
    const g = h('button', { class: 'btn small quiet', type: 'button' });
    g.innerHTML = `${icon('flag')}<span>Aufgeben</span>`;
    g.addEventListener('click', async () => {
      const ok = await confirmBox({ title: 'Aufgeben?', text: 'Dann endet die Runde ohne gemeinsames Wort.', ok: 'Aufgeben', danger: true });
      if (ok) addEvent(sid, 'giveup', {});
    });
    return g;
  }

  // ---------- Weit weg ----------
  function renderRemote() {
    mainEl.replaceChildren();
    const q = other(p);
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    wrap.innerHTML = promptHTML();
    let form = null;
    const cc = closeCard(() => { if (form) { form.hidden = false; form.querySelector('input').focus(); } });
    if (cc) wrap.append(cc);
    if (!st.cur[p]) {
      const f = h('form', { class: 'ml-entry panel stack', autocomplete: 'off', style: { '--gap': '10px' } });
      f.innerHTML = `${wordInput('ml-me', 'Dein Wort (geheim)', p)}<p class="hint" aria-live="polite"></p>
        <button class="btn primary big block" type="submit">${icon('send')}<span>Wort abgeben</span></button>`;
      const inp = f.querySelector('input');
      const hint = f.querySelector('.hint');
      let lastT = 0;
      inp.addEventListener('input', () => { if (Date.now() - lastT > 2000) { lastT = Date.now(); sendFx({ kind: 'typing', sid }); } });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const msg = checkWord(inp.value);
        if (msg) { hint.textContent = msg; hint.classList.add('bad'); shake(f, 5); sfx.bad(); return; }
        sfx.send(); haptic(10);
        addEvent(sid, 'word', { r: st.rounds.length, w: enc(tidy(inp.value), sid) });
      });
      wrap.append(f);
      form = f;
      if (cc) f.hidden = true;
      else setTimeout(() => inp.focus({ preventScroll: true }), 80);
    } else {
      wrap.insertAdjacentHTML('beforeend', `<div class="ml-sent panel"><span class="ml-sealed ${p}">${icon('lock')}<b>${esc(st.cur[p])}</b></span><span class="soft">Abgegeben – das sieht ${esc(nameOf(q))} erst beim Aufdecken.</span></div>`);
    }
    const typing = Date.now() - partnerTyping < 3500;
    wrap.insertAdjacentHTML('beforeend', `<p class="ml-partner ${st.cur[q] ? 'ready' : ''}">${pIcon(q)}<span>${st.cur[q] ? `${esc(nameOf(q))} hat ein Wort ${icon('check')}` : typing ? `${esc(nameOf(q))} schreibt …` : `${esc(nameOf(q))} überlegt noch`}</span></p>`);
    const tools = h('div', { class: 'row center' });
    tools.append(giveupBtn());
    wrap.append(tools, reactionBar(sid));
    mainEl.append(wrap);
  }

  // ---------- Ende ----------
  function renderEnd() {
    mainEl.replaceChildren();
    const n = st.rounds.length;
    if (st.aborted) {
      mainEl.append(resultCard({ title: 'Partie beendet', aborted: true, game: 'meld', lines: [`${esc(nameOf(st.abortBy))} hat die Partie beendet.`], onRematch: rematch }));
      return;
    }
    if (st.won) {
      const best = get(BEST, null);
      const record = !best || n < best;
      if (record) set(BEST, n);
      mainEl.append(resultCard({
        title: 'Gleiches Wort!', game: 'meld',
        lines: [`Geschafft in <b>${n} ${n === 1 ? 'Runde' : 'Runden'}</b>.`,
          record ? (best ? 'Neuer Rekord! 🎉' : 'Euer erster Rekord.') : `Euer Rekord: ${best} ${best === 1 ? 'Runde' : 'Runden'}.`],
        onRematch: rematch,
      }));
    } else {
      mainEl.append(resultCard({ title: 'Diesmal nicht', sad: true, game: 'meld', lines: [n ? `Nach ${n} ${n === 1 ? 'Runde' : 'Runden'} aufgegeben. Nächstes Mal klappt’s!` : 'Aufgegeben, bevor es losging.'], onRematch: rematch }));
    }
  }
  const rematch = () => { const id = createSession('meld', mode, {}); nav('#/spiel/' + id, { replace: true }); };

  function render(animateWords = false) {
    paintStage(animateWords);
    paintChain();
    if (st.phase === 'end') renderEnd();
    else if (remote) renderRemote();
    else renderCouch();
  }

  // Treffer: Hälften schnappen zusammen
  function snap() {
    const c = centerOf(stageEl);
    sfx.heart(); setTimeout(() => sfx.win(), 380); haptic([20, 60, 20, 60, 60]);
    setTimeout(() => {
      burst(c.x, c.y, { count: 40, emoji: currentTheme() === 'baby', speed: [180, 520] });
      ring(c.x, c.y, { color: currentTheme() === 'lila' ? '#47E5FF' : '#FFFFFF', r1: 200, width: 7 });
    }, motionOK() ? 520 : 0);
  }

  async function onReveal() {
    revealing = true;
    if (remote) {
      await countdown(['3', '2', '1', 'Aufdecken!']);
    }
    const last = st.rounds.at(-1);
    render(true);
    announce(`${nameOf('jos')}: ${last.jos}. ${nameOf('joh')}: ${last.joh}.`);
    if (st.won) { snap(); markCelebrated(sid); }
    else if (last.same === 'close') { sfx.sparkle(); haptic(15); }
    else { await sleep(motionOK() ? 400 : 0); sfx.whoosh(); }
    revealing = false;
  }

  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    if (st.rounds.length > prev.rounds.length) { onReveal(); return; }
    if (revealing) return;
    if (st.phase === 'end' && prev.phase !== 'end') {
      render();
      if (st.won) { snap(); markCelebrated(sid); }
      else if (st.aborted) { if (st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' }); }
      else finale(sid, { winner: null, iWon: false, couch: false });
      return;
    }
    if (remote && st.cur[other(p)] && !prev.cur[other(p)]) { sfx.join(); haptic(10); }
    if (st.rounds.length < prev.rounds.length) stage = 'idle';
    // Eingabe nicht wegwerfen, während jemand tippt
    if (!remote && stage === 'entry') return;
    if (remote && !st.cur[p] && mainEl.querySelector('#ml-me') && st.rounds.length === prev.rounds.length) { paintPartner(); return; }
    render();
  }));
  // Nur die Zeile „… schreibt“ auffrischen (Eingabe behält Fokus und Text)
  function paintPartner() {
    const q = other(p);
    const el = mainEl.querySelector('.ml-partner');
    if (!el) return;
    const typing = Date.now() - partnerTyping < 3500;
    el.classList.toggle('ready', !!st.cur[q]);
    el.innerHTML = `${pIcon(q)}<span>${st.cur[q] ? `${esc(nameOf(q))} hat ein Wort ${icon('check')}` : typing ? `${esc(nameOf(q))} schreibt …` : `${esc(nameOf(q))} überlegt noch`}</span>`;
  }
  offs.push(onReactions(sid, (d) => {
    if (d.kind === 'typing') { partnerTyping = Date.now(); paintPartner(); setTimeout(paintPartner, 3700); }
  }));

  if (st.phase === 'end') markCelebrated(sid);
  render();
  return () => { shellOff(); offs.forEach((f) => f()); document.querySelector('.ml-count')?.remove(); };
}
