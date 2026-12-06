// Himmelhüpfer – Oberfläche: Start (mit Üben), Höhentafel mit beiden Herzhälften, Hüpf-Bühne mit Countdown,
// Anzeige (Höhe, Fische), Meldungen („Über den Wolken“, „Zoomies!“, „Überholt!“) und Ergebnis.
import { h, esc } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { HEART, miniHalf } from '../../art/heart.js';
import { mascot } from '../../art/mascots.js';
import { me, prefs, get, set, on } from '../../core/store.js';
import { nameOf, other, uid, sleep } from '../../core/util.js';
import { toast, confirmBox, announce } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, stamp, celebrate } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession } from '../../core/sync.js';
import { isSolo } from '../../core/solo.js';
import { shell, partnerNote, whoSeg, resolveWho, waitCard, resultCard, finale, markCelebrated } from '../common.js';
import { reduce, activeOf, triesLeft, decodeGhost, TRIES } from './logic.js';
import { startRun } from './engine.js';

const RULES = [
  'Hüpf mit deiner Herzhälfte von Wolke zu Wolke, so hoch du kannst. Steuern: links oder rechts auf den Bildschirm tippen (oder Pfeiltasten, oder das Handy neigen).',
  'Ihr hüpft beide <b>denselben Himmel</b>: gleiche Wolken, gleiche Fische, gleiche Staubsauger.',
  'Jeder hat <b>3 Versuche</b>, der höchste zählt. Wer höher kommt, holt den Punkt für die Duell-Bilanz – auch wenn ihr allein spielt.',
  '🐟 Drei Fische → Oscar bekommt Zoomies und trägt dich ein Stück hoch. Oscars Kissen schleudern dich weit nach oben.',
  'Staubsauger: von oben draufspringen ist okay, seitlich dagegen – eingesaugt! Rosa Pustewolken halten nur einen Sprung.',
  'Die Flagge zeigt die Bestmarke des anderen, der durchsichtige Geist hüpft seinen besten Versuch nach.',
];
const REC = 'jumpRecord';

// Modus: zu zweit wie in der Lobby gewählt; allein mit Code „Weit weg“ (der andere hüpft später am eigenen Handy), sonst auf diesem Handy
function modeFor() {
  if (isSolo()) return prefs.get('code') ? 'remote' : 'couch';
  return prefs.get('mode') === 'remote' ? 'remote' : 'couch';
}
const halfSVG = (p, cls = '') => `<svg class="jp-half ${p} ${cls}" viewBox="${p === 'jos' ? '8 12 126 200' : '106 12 126 200'}" aria-hidden="true"><path d="${p === 'jos' ? HEART.left : HEART.right}"/></svg>`;

// Bild oben: Wolkentreppe, hüpfende Herzhälfte, Fisch und Flagge
function hero(p) {
  const q = other(p);
  return `<div class="jp-hero" aria-hidden="true">
    <span class="jp-cl c1"></span><span class="jp-cl c2"></span><span class="jp-cl c3"></span><span class="jp-cl c4"></span>
    <span class="jp-fish">🐟</span>
    <span class="jp-flag ${q}"><i></i></span>
    <span class="jp-hop">${halfSVG(p)}</span>
  </div>`;
}

export function setup(root) {
  const p = me.get();
  const mode = modeFor();
  const solo = isSolo();
  const { body, cleanup } = shell({ root, game: 'jump', rules: RULES, mode });
  let first = p;
  const rec = get(REC, 0) || 0;
  const q = other(p);
  const lead = solo
    ? `Allein hüpfen – und trotzdem fürs Duell: ${esc(nameOf(q))} hüpft später denselben Himmel${mode === 'remote' ? ' an ' + (q === 'jos' ? 'ihrem' : 'seinem') + ' Handy' : ' auf diesem Handy'}. Wer höher kommt, holt den Punkt.`
    : mode === 'remote'
      ? 'Ihr hüpft denselben Himmel – jeder an seinem Handy, wann ihr wollt. Wer höher kommt, holt den Punkt.'
      : 'Ihr hüpft denselben Himmel auf einem Handy: erst drei Versuche für den einen, dann für den anderen.';
  body.innerHTML = `
    <div class="setup stack jp-setup">
      ${hero(p)}
      <p class="lead measure">${lead}</p>
      <ul class="jp-how">
        <li><span class="jp-how-ic">${icon('swap')}</span><span><b>Links oder rechts tippen</b> zum Steuern – oder das Handy neigen.</span></li>
        <li><span class="jp-how-ic fish">🐟</span><span><b>Drei Fische</b> und Oscar trägt dich mit Zoomies nach oben.</span></li>
        <li><span class="jp-how-ic vac"><svg class="jp-vac" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6c3-3 7-1 6 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="9" width="14" height="9" rx="4" fill="currentColor"/><circle cx="7" cy="19.5" r="2" fill="currentColor"/><circle cx="13" cy="19.5" r="2" fill="currentColor"/></svg></span><span><b>Staubsauger</b> nur von oben anspringen – sonst eingesaugt!</span></li>
        <li><span class="jp-how-ic">${icon('flag')}</span><span><b>3 Versuche</b>, der höchste zählt. Die Flagge zeigt, wie hoch ${esc(nameOf(q))} kam.</span></li>
      </ul>
      ${mode === 'couch' && !solo ? '<section class="setup-sec stack"><h2 class="setup-h">Wer hüpft zuerst?</h2><div data-slot="first"></div></section>' : ''}
      ${rec ? `<p class="jp-rec">${icon('trophy')}<span>Dein Rekord: <b>${rec} m</b></span></p>` : ''}
      ${partnerNote(mode)}
      <button class="btn quiet block jp-practice" type="button" data-a="practice">${halfSVG(p, 'ic')}<span>Erst mal üben (zählt nicht)</span></button>
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  body.querySelector('[data-slot="first"]')?.append(whoSeg({ label: 'Wer hüpft zuerst?', value: first, onChange: (v) => { first = v; } }));
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    const id = createSession('jump', mode, { seed: uid(8), first: resolveWho(first) });
    nav('#/spiel/' + id, { replace: true });
  });
  let prac = null; // Üben-Bühne: beim Verlassen des Bildschirms (z. B. Zurück-Taste) mit wegräumen
  body.querySelector('[data-a="practice"]').addEventListener('click', () => {
    sfx.pop();
    prac = stage({ p, practice: true, seed: uid(8), onAgain: (next) => { prac = next; } });
  });
  return () => { prac?.close(); cleanup(); };
}

// =====================================================================
// Hüpf-Bühne (Vollbild): Countdown, Hüpfen, Ergebnis
// =====================================================================
function stage({ p, practice = false, seed, n = 1, best = 0, flag = null, ghost = null, onDone, onAgain }) {
  const el = h('div', { class: `jp-stage ${p}`, role: 'dialog', 'aria-label': 'Himmelhüpfer' });
  el.innerHTML = `
    <div class="jp-field"></div>
    <div class="jp-hud">
      <div class="jp-height" aria-live="off"><b class="tnum">0</b><small>m</small></div>
      <div class="jp-fishes" aria-label="Fische für Oscar"><i></i><i></i><i></i></div>
      <button class="iconbtn jp-pause" type="button" aria-label="Pause">${icon('pause')}</button>
    </div>
    <p class="jp-try">${practice ? 'Üben' : `Versuch ${n} von ${TRIES}`}</p>
    <div class="jp-banner" aria-live="polite"></div>
    <div class="jp-start">
      <p class="jp-count" aria-live="assertive"></p>
      <p class="jp-help">Links oder rechts tippen zum Steuern</p>
      ${'DeviceOrientationEvent' in window ? '<button class="btn small jp-tilt" type="button">📱 <span>Lieber neigen</span></button>' : ''}
    </div>
    <div class="jp-over" hidden></div>`;
  document.body.append(el);
  document.documentElement.classList.add('jp-open');
  const field = el.querySelector('.jp-field');
  const hEl = el.querySelector('.jp-height b');
  const fishEls = [...el.querySelectorAll('.jp-fishes i')];
  const banner = el.querySelector('.jp-banner');
  const over = el.querySelector('.jp-over');
  let bannerT = 0;
  const say = (text, cls = '') => {
    banner.className = 'jp-banner show ' + cls;
    banner.textContent = text;
    clearTimeout(bannerT);
    bannerT = setTimeout(() => { banner.className = 'jp-banner'; }, 1900);
  };
  let closed = false;
  const api = startRun(field, {
    input: el, seed, theme: currentTheme(), me: p, best, flag, ghost, tilt: !!get('jumpTilt', false),
    onHud: ({ h: m, meter, boost }) => {
      hEl.textContent = m;
      fishEls.forEach((f, i) => f.classList.toggle('on', boost || i < meter));
      el.classList.toggle('boost', boost);
    },
    onEvent: (k, d) => {
      if (k === 'hop') sfx.hop();
      else if (k === 'spring') { sfx.spring(); haptic(10); }
      else if (k === 'puff') sfx.puff();
      else if (k === 'fish') { sfx.fish(); haptic(6); }
      else if (k === 'stomp') { sfx.stamp(); haptic(14); say('Plopp! Staubsauger erledigt', 'good'); }
      else if (k === 'oscar') { sfx.meow(); haptic([10, 30, 10]); say('Zoomies! Oscar trägt dich 🐾', 'oscar'); }
      else if (k === 'zone') say(d.name, 'zone');
      else if (k === 'pass') {
        sfx.win(); haptic([20, 40, 20]);
        say(`Überholt! Höher als ${flag.name} 🏁`, 'pass');
        if (motionOK()) { const r = field.getBoundingClientRect(); burst(r.width * 0.82, r.height * 0.3, { count: 26 }); }
      } else if (k === 'record') { sfx.sparkle(); say('Neuer Rekord!', 'rec'); }
      else if (k === 'pause') showPause();
      else if (k === 'dead') {
        if (d === 'vacuum') { sfx.suck(); haptic([30, 30, 60]); say('Eingesaugt! 🙀', 'bad'); } else { sfx.bad(); say('Runtergefallen …', 'bad'); }
      }
    },
    onEnd: (res) => showResult(res),
  });
  // Neigen (iPhone fragt erst um Erlaubnis)
  el.querySelector('.jp-tilt')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch { return; }
    const on_ = !get('jumpTilt', false);
    set('jumpTilt', on_);
    api.setTilt(on_);
    e.currentTarget.querySelector('span').textContent = on_ ? 'Lieber tippen' : 'Lieber neigen';
    toast(on_ ? 'Neigen ist an – kipp das Handy nach links oder rechts.' : 'Tippen ist an.', { icon: 'info', key: 'jp' });
  });
  const tiltBtn = el.querySelector('.jp-tilt span');
  if (tiltBtn && get('jumpTilt', false)) tiltBtn.textContent = 'Lieber tippen';

  // Countdown
  (async () => {
    const c = el.querySelector('.jp-count');
    const steps = motionOK() ? ['3', '2', '1', 'Hüpf!'] : ['Los!'];
    for (const x of steps) {
      if (closed) return;
      c.textContent = x;
      c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
      sfx.tick();
      await sleep(x.length > 1 ? 450 : 620);
    }
    if (closed) return;
    el.querySelector('.jp-start').classList.add('gone');
    api.go();
  })();

  function showPause() {
    if (closed || !over.hidden) return;
    api.pause();
    over.hidden = false;
    over.innerHTML = `<div class="jp-card"><h2>Pause</h2><p class="soft">Atme kurz durch.</p>
      <button class="btn primary big block" type="button" data-a="go">${icon('next')}<span>Weiterhüpfen</span></button>
      <button class="btn quiet block" type="button" data-a="stop">${icon('flag')}<span>${practice ? 'Üben beenden' : 'Versuch beenden (zählt)'}</span></button></div>`;
  }
  el.querySelector('.jp-pause').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); showPause(); });
  over.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') { over.hidden = true; api.resume(); }
    else if (a === 'stop') { over.hidden = true; if (practice) close(); else { const st_ = api.stats(); api.destroy(); showResult({ h: st_.h, fish: st_.fish, g: '', why: 'stop' }); } }
    else if (a === 'again') { close(); onAgain?.(stage({ p, practice: true, seed: uid(8), onAgain })); }
    else if (a === 'close') close();
    else if (a === 'next') { close(); onDone?.(resRef, true); }
    else if (a === 'board') { close(); onDone?.(resRef, false); }
  });
  let resRef = null;
  function showResult(res) {
    resRef = res;
    const isRec = !practice && res.h > best;
    const allTime = get(REC, 0) || 0;
    if (res.h > allTime) set(REC, res.h);
    // Ergebnis zuerst speichern, damit es nicht verloren geht
    if (!practice) onDone?.(res, null);
    const left = practice ? 0 : TRIES - n;
    const vsFlag = flag ? (res.h > flag.h ? `Höher als ${esc(flag.name)} (${flag.h} m)! 🏁` : `${esc(flag.name)} liegt bei ${flag.h} m – noch ${flag.h - res.h + 1} m bis vorbei.`) : '';
    over.hidden = false;
    over.innerHTML = `<div class="jp-card ${isRec ? 'rec' : ''}">
      <p class="jp-res-k">${res.why === 'vacuum' ? 'Eingesaugt!' : res.why === 'stop' ? 'Versuch beendet' : 'Runtergefallen'}</p>
      <p class="jp-res-h"><b class="tnum">${res.h}</b><span>m</span></p>
      ${isRec ? `<p class="jp-res-rec">${icon('trophy')}<span>${n > 1 ? 'Neuer Bestwert!' : 'Dein erster Wert!'}</span></p>` : best ? `<p class="soft">Dein Bestwert bleibt ${best} m.</p>` : ''}
      ${res.fish ? `<p class="soft">🐟 × ${res.fish} gefangen</p>` : ''}
      ${vsFlag ? `<p class="jp-res-vs">${vsFlag}</p>` : ''}
      ${res.h > allTime && allTime ? `<p class="jp-res-all">${icon('crown')}<span>Allzeit-Rekord auf diesem Handy!</span></p>` : ''}
      <div class="jp-res-acts">
        ${practice ? `<button class="btn primary big block" type="button" data-a="again">${icon('refresh')}<span>Nochmal üben</span></button>
          <button class="btn quiet block" type="button" data-a="close">${icon('back')}<span>Zurück</span></button>`
        : `${left > 0 ? `<button class="btn primary big block" type="button" data-a="next">${icon('refresh')}<span>Noch ${left === 1 ? 'ein Versuch' : left + ' Versuche'}</span></button>` : ''}
          <button class="btn ${left > 0 ? 'quiet' : 'primary big'} block" type="button" data-a="board">${icon('bars')}<span>Zur Höhentafel</span></button>`}
      </div></div>`;
    if (isRec && motionOK()) setTimeout(() => celebrate(), 200);
    over.querySelector('.btn.primary')?.focus({ preventScroll: true });
  }
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(bannerT);
    api.destroy();
    el.remove();
    document.documentElement.classList.remove('jp-open');
  }
  return { close };
}

// =====================================================================
// Partie: Höhentafel und Versuche
// =====================================================================
export function play(root, sid) {
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'jump', sid, rules: RULES });
  const remote = mode === 'remote';
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  let open = null;
  const offs = [];
  const box = h('div', { class: 'jp-play stack' });
  body.append(box);

  // Wer hüpft (Nebeneinander: der Reihe nach; Weit weg: ich)
  const player = () => (remote ? p : activeOf(st));

  function towerHTML() {
    const a = st.best.jos?.h || 0, b = st.best.joh?.h || 0;
    const top = Math.max(50, a, b) * 1.12;
    const col = (q) => {
      const hgt = st.best[q]?.h;
      const pct = hgt ? Math.max(4, (hgt / top) * 100) : 0;
      return `<div class="jp-col ${q} ${hgt == null ? 'empty' : ''} ${st.phase === 'end' && st.winner === q ? 'win' : ''}">
        <div class="jp-sky"><span class="jp-mark" style="--y:${pct}%">${halfSVG(q)}<b class="tnum">${hgt != null ? `${hgt} m` : '–'}</b></span></div>
        <p class="jp-name">${miniHalf(q)}<b>${esc(nameOf(q))}</b></p>
        <ol class="jp-tries" aria-label="Versuche von ${esc(nameOf(q))}">${Array.from({ length: TRIES }, (_, i) => {
          const r = st.runs[q][i];
          return `<li class="${r ? (st.best[q]?.n === i + 1 ? 'best' : 'done') : st.done[q] ? 'skip' : ''}">${r ? `<b class="tnum">${r.h}</b><small>m</small>` : st.done[q] ? '–' : `<small>${i + 1}.</small>`}</li>`;
        }).join('')}</ol>
      </div>`;
    };
    return `<div class="jp-tower">${col('jos')}${col('joh')}</div>`;
  }

  function render() {
    if (open) return; // Während des Hüpfens nichts umbauen
    st = compute();
    if (st.phase === 'end') { renderEnd(); return; }
    const who = player();
    const left = triesLeft(st, who);
    const mine = !remote || who === p;
    const q = other(who);
    let act = '';
    if (remote && st.done[p]) {
      act = '';
      box.innerHTML = `${towerHTML()}`;
      box.append(waitCard(`Warte auf ${nameOf(other(p))}`, `${nameOf(other(p))} hat noch ${triesLeft(st, other(p))} Versuch${triesLeft(st, other(p)) === 1 ? '' : 'e'}. Dein Bestwert: ${st.best[p]?.h ?? 0} m.`));
      box.insertAdjacentHTML('beforeend', partnerNote(mode));
      return;
    }
    const n = TRIES - left + 1;
    const handover = !remote && who !== st.first && !st.runs[who].length;
    act = `
      ${!remote ? `<p class="jp-turn ${who}">${miniHalf(who)}<span><b>${esc(nameOf(who))}</b> ist dran${handover ? ` – gib das Handy an ${esc(nameOf(who))}!` : ''}</span></p>` : ''}
      ${st.best[q]?.h != null ? `<p class="jp-goal">${icon('flag')}<span>Ziel: höher als <b>${st.best[q].h} m</b> – ${esc(nameOf(q))}s Geist hüpft mit.</span></p>` : ''}
      <button class="btn primary big block jp-go" type="button" data-a="go">${halfSVG(who, 'ic')}<span>${n === 1 ? 'Ersten Versuch starten' : `Versuch ${n} von ${TRIES} starten`}</span></button>
      ${st.runs[who].length ? `<button class="btn quiet block" type="button" data-a="done">${icon('check')}<span>Fertig – ${st.best[who].h} m reichen ${mine && remote ? 'mir' : ''}</span></button>` : ''}`;
    box.innerHTML = `${towerHTML()}<div class="jp-acts stack">${act}</div>${partnerNote(mode)}`;
  }

  function startTry() {
    const who = player();
    const q = other(who);
    const n = st.runs[who].length + 1;
    const gb = st.best[q];
    open = stage({
      p: who, seed: st.seed, n, best: st.best[who]?.h || 0,
      flag: gb ? { h: gb.h, p: q, name: nameOf(q) } : null,
      ghost: gb?.g ? { pts: decodeGhost(gb.g), p: q, name: nameOf(q) } : null,
      onDone: (res, again) => {
        if (again === null) {
          // Versuch speichern (der Geist nur, wenn er der neue Bestwert ist)
          const cur = compute();
          const better = !cur.best[who] || res.h > cur.best[who].h;
          addEvent(sid, 'run', { ...(remote ? {} : { p: who }), h: res.h, fish: res.fish, ...(better && res.g ? { g: res.g } : {}) });
          return;
        }
        open = null;
        st = compute();
        if (again && st.phase !== 'end' && triesLeft(st, who) > 0 && player() === who) { startTry(); return; }
        render();
      },
    });
  }

  function renderEnd() {
    const w = st.winner;
    const a = st.best.jos?.h ?? 0, b = st.best.joh?.h ?? 0;
    const title = st.aborted ? 'Partie beendet' : w === 'draw' ? 'Gleich hoch!' : remote && w === p ? 'Du hüpfst höher!' : `${nameOf(w)} hüpft höher!`;
    const lines = st.aborted ? [`${esc(nameOf(st.abortBy))} hat die Partie beendet.`] : [`${esc(nameOf('jos'))} ${a} m · ${esc(nameOf('joh'))} ${b} m`, w === 'draw' ? 'Ein Punkt für niemanden – aber Respekt!' : `Ein Punkt für ${esc(nameOf(w))} in der Duell-Bilanz.`];
    box.innerHTML = towerHTML();
    box.append(resultCard({
      winner: st.aborted ? null : w, title, aborted: st.aborted, sad: remote && w !== p && w !== 'draw', game: 'jump', lines,
      rematchLabel: 'Neuer Himmel',
      onRematch: () => { const id = createSession('jump', mode, { seed: uid(8), first: other(st.first) }); nav('#/spiel/' + id, { replace: true }); },
    }));
  }

  box.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') { sfx.pop(); haptic(12); startTry(); }
    if (a === 'done') {
      const who = player();
      const ok = await confirmBox({ title: 'Schon fertig?', text: `Dann zählt ${st.best[who]?.h ?? 0} m als ${remote ? 'dein' : nameOf(who) + 's'} Bestwert. Die übrigen Versuche verfallen.`, ok: 'Fertig' });
      if (ok) { addEvent(sid, 'done', remote ? {} : { p: who }); sfx.good(); }
    }
  });

  let lastId = st.last?.id;
  offs.push(on('session', ({ id }) => {
    if (id !== sid) return;
    const prev = st;
    const cur = compute();
    if (cur.last?.id !== lastId) {
      lastId = cur.last?.id;
      // Der andere hat (am eigenen Handy) gehüpft
      if (remote && cur.last?.kind === 'run' && cur.last.by !== p && !open) {
        toast(`${nameOf(cur.last.by)} ist ${cur.last.h} m hoch gehüpft${cur.last.record ? ' – neuer Bestwert!' : '.'}`, { icon: 'flag', key: 'jp' });
      }
      if (cur.phase === 'end' && prev.phase !== 'end') {
        setTimeout(() => { if (!cur.aborted) finale(sid, { winner: cur.winner, iWon: cur.winner === p, couch: !remote }); }, open ? 1800 : 600);
        announce(cur.aborted ? 'Partie beendet.' : cur.winner === 'draw' ? 'Gleich hoch!' : `${nameOf(cur.winner)} hüpft höher.`);
      }
    }
    render();
  }));
  if (st.phase === 'end') markCelebrated(sid);
  render();
  return () => { open?.close(); offs.forEach((f) => f()); shellOff(); };
}
