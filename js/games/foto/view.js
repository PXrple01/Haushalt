// Fotojagd – Oberfläche. Vier Spielarten (siehe logic.js). Nebeneinander wird das Handy weitergereicht,
// weit weg jagt jeder am eigenen Handy und die Fotos fliegen direkt hinüber (js/core/photos.js).
// Der große Moment: Beim Aufdecken „entwickeln“ sich die Fotos wie Sofortbilder.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { miniHalf } from '../../art/heart.js';
import { mascot } from '../../art/mascots.js';
import { me, on, get, set } from '../../core/store.js';
import { nameOf, other, uid, pick } from '../../core/util.js';
import { handoff, announce, toast, sheet, segmented } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, stamp, flash } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession, sendFx } from '../../core/sync.js';
import { isSolo } from '../../core/solo.js';
import { takePhoto, savePhoto, getPhoto, sharePhoto, wantPhotos } from '../../core/photos.js';
import {
  reduce, KIND, KINDS, DURS, ZOOMS, taskText, twistText, colorOf, zoomIdea, copyIdea, sampleColor, matchOf, photoIds, avgMatch,
} from './logic.js';
import { OSCAR } from './tasks.js';
import { shell, partnerNote, whoSeg, resolveWho, radioCards, resultCard, finale, markCelebrated, waitCard, reactionBar, onReactions } from '../common.js';

const RULES = [
  '<b>Blitzjagd ⚡</b> – Beide bekommen dieselbe Aufgabe und jagen los. Danach entscheidet der andere, ob dein Foto zählt (2 Punkte). Das schnellere gültige Foto bekommt +1. Einmal pro Partie darfst du ein goldenes Herz verschenken (+2 für den anderen).',
  '<b>Farbjagd 🎨</b> – Findet die Farbe! Tippt nach dem Foto auf die Stelle mit der Farbe – die App misst, wie nah ihr dran seid. Näher dran: 3 Punkte, der andere 1. Ab 95 % gibt’s +1. Geht auch allein.',
  '<b>Zoom-Rätsel 🔍</b> – Einer fotografiert etwas und wählt eine Stelle. Der andere sieht es ganz nah und rät. Jede falsche Antwort zoomt eine Stufe raus. Raten: 5, 4, 3, 2 oder 1 Punkt. Der Fotograf bekommt so viele Punkte, wie Stufen gebraucht wurden – aber nur, wenn es am Ende erraten wird.',
  '<b>Nachstellen 🪞</b> – Einer macht ein Vorbild-Foto, der andere stellt es so genau wie möglich nach. Das Vorbild vergibt 1 bis 5 Sterne. Die Rollen wechseln jede Runde.',
  'Eure Fotos bleiben auf euren zwei Handys. Weit weg werden sie direkt hinübergeschickt, nichts wird in einer Cloud gespeichert. Am Ende gibt’s ein kleines Album zum Speichern.',
];
const BEST = (n) => `foto:best:farbe:${n}`;
const CAM = '<svg class="fj-cam-svg" viewBox="0 0 64 52" aria-hidden="true"><rect class="b" x="3" y="12" width="58" height="37" rx="9"/><path class="t" d="M20 12l4-7h16l4 7"/><rect class="f" x="47" y="17" width="9" height="6" rx="2"/><circle class="l1" cx="32" cy="30" r="13"/><circle class="l2" cx="32" cy="30" r="8"/><circle class="l3" cx="28.5" cy="26.5" r="2.6"/></svg>';
export const HERO = `<span class="fj-hp a"><i></i><b>Etwas Rundes</b></span><span class="fj-hp b"><i></i><b>Flamingo-Rosa</b></span><span class="fj-hp c"><i></i><b>Was ist das?</b></span><span class="fj-hcam">${CAM}<i class="fj-hflash"></i></span>`;

// ======================================================================
export function setup(root) {
  const p = me.get();
  const solo = isSolo();
  const { body, mode, cleanup } = shell({ root, game: 'foto', rules: RULES, mode: solo ? 'couch' : undefined, solo });
  let kind = solo ? 'farbe' : (KINDS.includes(get('foto:kind', 'blitz')) ? get('foto:kind', 'blitz') : 'blitz');
  let rounds = KIND[kind].rounds[1], dur = 60, first = p;
  const remote = mode === 'remote';
  body.innerHTML = `
    <div class="setup stack">
      <div class="fj-hero" aria-hidden="true">${HERO}</div>
      <p class="lead measure">${solo
        ? 'Oscar nennt dir Farben, du jagst sie mit der Kamera. Wie nah kommst du ran?'
        : remote
          ? 'Jeder jagt mit seiner eigenen Kamera – die Fotos fliegen direkt zum anderen Handy.'
          : 'Ein Handy, zwei Jäger: Ihr reicht es hin und her und jagt abwechselnd.'}</p>
      ${solo ? '' : '<section class="setup-sec stack fj-kinds"><h2 class="setup-h">Welche Jagd?</h2><div data-slot="kind"></div></section>'}
      <section class="setup-sec stack"><h2 class="setup-h">Wie viele Runden?</h2><div data-slot="rounds"></div></section>
      <section class="setup-sec stack" data-slot="dur-sec"><h2 class="setup-h">Zeit pro Foto</h2><div data-slot="dur"></div></section>
      ${solo ? '' : '<section class="setup-sec stack" data-slot="first-sec"><h2 class="setup-h" data-slot="first-h">Wer fängt an?</h2><div data-slot="first"></div></section>'}
      ${solo ? '' : partnerNote(mode)}
      <p class="note">${icon('lock')}<span>Eure Fotos bleiben auf euren zwei Handys${remote ? ' – sie werden nur direkt hinübergeschickt' : ''}.</span></p>
      <button class="btn primary big block" type="button" data-a="start">${icon('camera')}<span>Los geht’s</span></button>
    </div>`;
  const best = (n) => get(BEST(n), null);
  const paintRounds = () => {
    const slot = body.querySelector('[data-slot="rounds"]');
    if (!KIND[kind].rounds.includes(rounds)) rounds = KIND[kind].rounds[1];
    slot.replaceChildren(radioCards({
      label: 'Wie viele Runden?', value: rounds,
      options: KIND[kind].rounds.map((n, i) => ({ value: n, title: ['Kurz', 'Normal', 'Lang'][i], sub: `${n} Runden${solo && best(n) != null ? ` · Rekord ${best(n)} %` : ''}` })),
      onChange: (v) => { rounds = v; },
    }));
    body.querySelector('[data-slot="dur-sec"]').hidden = !KIND[kind].timed;
    const fs = body.querySelector('[data-slot="first-sec"]');
    if (fs) {
      fs.hidden = remote && KIND[kind].timed;
      body.querySelector('[data-slot="first-h"]').textContent = kind === 'zoom' ? 'Wer fotografiert zuerst?' : kind === 'kopie' ? 'Wer macht das erste Vorbild?' : 'Wer fängt an?';
    }
  };
  if (!solo) {
    body.querySelector('[data-slot="kind"]').append(radioCards({
      label: 'Welche Jagd?', value: kind,
      options: KINDS.map((k) => ({ value: k, title: `${KIND[k].e} ${KIND[k].title}`, sub: KIND[k].sub })),
      onChange: (v) => { kind = v; set('foto:kind', v); paintRounds(); },
    }));
    body.querySelector('[data-slot="first"]').append(whoSeg({ label: 'Wer fängt an?', value: first, random: true, onChange: (v) => { first = v; } }));
  }
  body.querySelector('[data-slot="dur"]').append(segmented({
    label: 'Zeit pro Foto', value: dur,
    options: DURS.map((s) => ({ value: s, label: `${s} s` })),
    onChange: (v) => { dur = +v; },
  }));
  paintRounds();
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    const id = createSession('foto', solo ? 'couch' : mode, { kind, rounds, seed: uid(8), first: resolveWho(first), dur, ...(solo ? { solo: p } : {}) }, { noCpu: true });
    nav('#/spiel/' + id, { replace: true });
  });
  return cleanup;
}

// ======================================================================
export function play(root, sid) {
  const p = me.get();
  const st0 = (() => { const s = getSession(sid); return reduce(s.meta, s.evs); })();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'foto', sid, rules: RULES, solo: !!st0.solo });
  const remote = mode === 'remote';
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = st0;
  let seen = st.phase === 'end' ? st.rounds : st.r; // Runde, deren Bild gerade gezeigt wird
  let draft = null;           // eigenes Foto, noch nicht abgeschickt: { data, w, h, canvas, q, r, x, y, c, m }
  let holder = st.solo || null; // Nebeneinander: wer das Handy gerade hat
  let handing = false, handedKey = '';
  let shooting = false, pendingUp = false;
  let partnerCam = 0;         // weit weg: wann der andere zuletzt die Kamera geöffnet hat
  let ideaShift = 0, heartFor = null;
  let timer = 0;
  let zf = null;              // Zoom-Rahmen der laufenden Runde (bleibt stehen, damit das Rauszoomen gleitet)
  const developed = new Set();
  const offs = [];
  const timed = () => KIND[st.kind].timed;

  const box = h('div', { class: `fj-play fj-k-${st.kind} stack`, style: { '--gap': '14px' } });
  box.innerHTML = '<div class="fj-head" data-slot="head"></div><div class="fj-main stack" data-slot="main"></div>';
  body.replaceChildren(box);
  const headEl = box.querySelector('[data-slot="head"]');
  const mainEl = box.querySelector('[data-slot="main"]');

  // ---------- Kopf: Art, Runden, Punkte ----------
  function paintHead() {
    const k = KIND[st.kind];
    const dots = Array.from({ length: st.rounds }, (_, i) => `<i class="${i < seen ? 'done' : i === seen && st.phase !== 'end' ? 'now' : ''}"></i>`).join('');
    const sc = st.solo
      ? `<span class="fj-sc solo"><b class="tnum">${avgMatch(st)}</b><small>%</small></span>`
      : `<span class="fj-sc" aria-label="${esc(nameOf('jos'))} ${st.score.jos}, ${esc(nameOf('joh'))} ${st.score.joh}">${miniHalf('jos')}<b class="tnum">${st.score.jos}</b><span class="fj-colon">:</span><b class="tnum">${st.score.joh}</b>${miniHalf('joh')}</span>`;
    headEl.innerHTML = `<span class="fj-kind">${k.e} ${esc(k.title)}</span><span class="fj-dots" aria-label="Runde ${Math.min(seen + 1, st.rounds)} von ${st.rounds}">${dots}</span>${sc}`;
  }

  // ---------- Fotos ----------
  const polHTML = (pid, { cap = '', cls = '' } = {}) => `<figure class="fj-pol ${cls}"><div class="fj-img" data-pid="${pid || ''}">${pid ? '<span class="fj-wait" aria-label="Foto kommt"><i></i></span>' : `<span class="fj-none">${icon('cross')}<span>kein Foto</span></span>`}</div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  async function hydrate(scope = mainEl) {
    const els = [...scope.querySelectorAll('.fj-img[data-pid]:not(.has)')].filter((x) => x.dataset.pid);
    const miss = [];
    for (const el of els) {
      const pid = el.dataset.pid;
      const ph = await getPhoto(pid);
      if (!el.isConnected || el.classList.contains('has')) continue;
      if (!ph) { miss.push(pid); continue; }
      const img = new Image();
      img.alt = ''; img.draggable = false; img.decoding = 'async';
      img.src = ph.data;
      el.replaceChildren(img);
      el.classList.add('has');
      if (ph.w && ph.h) { el.style.setProperty('--ar', `${ph.w} / ${ph.h}`); el.style.setProperty('--arn', (ph.w / ph.h).toFixed(4)); if (el.classList.contains('base')) el.parentElement.style.setProperty('--arn', (ph.w / ph.h).toFixed(4)); }
      if (el.closest('.develop') && !developed.has(pid) && motionOK()) { developed.add(pid); el.classList.add('dev'); }
    }
    if (miss.length && remote) wantPhotos(miss);
  }
  const arStyle = () => `--ar:${draft.w} / ${draft.h};--arn:${(draft.w / draft.h).toFixed(4)}`;
  const draftImg = () => `<img src="${draft.data}" alt="Dein Foto" draggable="false">`;
  function flashShot() {
    sfx.click(); haptic(18);
    if (motionOK()) flash('#fff', 0.85);
  }

  // ---------- Zeit (Blitz- und Farbjagd) ----------
  const tKey = (r, q) => `fj:t:${sid}:${r}:${q}`;
  function startOf(r, q) {
    let t = +sessionStorage.getItem(tKey(r, q));
    if (!t) { t = Date.now(); sessionStorage.setItem(tKey(r, q), String(t)); }
    return t;
  }
  const stopTimer = () => { clearInterval(timer); timer = 0; };
  function runTimer(el, r, q) {
    stopTimer();
    const t0 = startOf(r, q), total = st.dur * 1000;
    const bar = el.querySelector('.fj-tbar i'), num = el.querySelector('.fj-tnum');
    let last = -1;
    const tick = () => {
      const left = Math.max(0, total - (Date.now() - t0));
      const sec = Math.ceil(left / 1000);
      bar.style.transform = `scaleX(${(left / total).toFixed(4)})`;
      if (sec !== last) {
        last = sec; num.textContent = String(sec);
        el.classList.toggle('hurry', sec <= 10);
        if (sec <= 5 && sec > 0 && !shooting) sfx.tick();
      }
      if (left <= 0) { stopTimer(); timeUp(r, q); }
    };
    timer = setInterval(tick, 200);
    tick();
  }
  const timerHTML = '<div class="fj-timer" role="timer"><span class="fj-tbar"><i></i></span><b class="fj-tnum tnum"></b><small>s</small></div>';
  function timeUp(r, q) {
    if (shooting) { pendingUp = true; return; }
    st = compute();
    const R = st.R[r];
    if (st.phase !== 'play' || st.r !== r || !R || R.snaps[q]) return;
    if (draft && draft.r === r && draft.q === q) { submit(); toast('Zeit um – dein Foto ist abgeschickt.', { icon: 'camera' }); return; }
    sfx.bad(); haptic([30, 30]);
    addEvent(sid, 'snap', { r, pid: null, ms: st.dur * 1000, ...(remote ? {} : { p: q }) });
    toast(`Zeit um${remote ? '' : ` für ${nameOf(q)}`} 😿`, { icon: 'pause' });
  }

  // ---------- Fotografieren ----------
  async function shoot(q, r) {
    if (shooting) return;
    shooting = true; pendingUp = false;
    if (remote) sendFx({ kind: 'foto', sid, s: 'cam' });
    haptic(8);
    // Kommt man ohne Foto zurück (Abbrechen in älteren Browsern), nicht ewig warten
    const back = () => setTimeout(() => { if (!shooting) return; shooting = false; if (pendingUp) { pendingUp = false; timeUp(r, q); } }, 2500);
    window.addEventListener('focus', back, { once: true });
    const ph = await takePhoto();
    window.removeEventListener('focus', back);
    const wasUp = pendingUp;
    shooting = false; pendingUp = false;
    st = compute();
    const R = st.R[r];
    const late = timed() && ph && ph.taken - startOf(r, q) > st.dur * 1000 + 2500;
    if (!ph || !R || st.r !== r || (timed() && R.snaps[q]) || late) {
      if (ph) toast('Zu spät – die Zeit war schon um 😿', { icon: 'pause' });
      if (wasUp) timeUp(r, q);
      return;
    }
    flashShot();
    draft = { ...ph, q, r, x: 0.5, y: 0.5 };
    if (st.kind === 'farbe') { prepSample(); sample(); }
    if (wasUp) { submit(); return; }
    render();
  }
  function prepSample() {
    const ctx = draft.canvas.getContext('2d', { willReadFrequently: true });
    draft.pix = ctx.getImageData(0, 0, draft.w, draft.h).data;
  }
  function sample() {
    const R = st.R[draft.r];
    const rad = Math.max(3, Math.min(draft.w, draft.h) * 0.035);
    draft.c = sampleColor(draft.pix, draft.w, draft.h, draft.x * draft.w, draft.y * draft.h, rad);
    draft.m = matchOf(draft.c, colorOf(R.color).c);
  }
  async function submit(extra = {}) {
    if (!draft) return;
    const d = draft;
    draft = null;
    stopTimer();
    const pid = uid(10);
    await savePhoto(pid, { data: d.data, w: d.w, h: d.h, sid, by: d.q });
    const ev = { r: d.r, pid, ...(remote ? {} : { p: d.q }), ...extra };
    if (timed()) ev.ms = Date.now() - startOf(d.r, d.q);
    if (st.kind === 'farbe') ev.c = d.c;
    if (st.kind === 'zoom') { ev.x = +d.x.toFixed(4); ev.y = +d.y.toFixed(4); }
    sfx.send(); haptic(12);
    addEvent(sid, 'snap', ev);
    if (remote) sharePhoto(pid);
  }
  const shootBtn = (label = 'Foto machen') => `<div class="fj-shootwrap"><button class="fj-shoot" type="button" data-a="shoot" aria-label="${esc(label)}"><span class="fj-sh-ring" aria-hidden="true"></span><span class="fj-sh-in">${icon('camera')}</span></button><p class="fj-shoot-l">${esc(label)}</p></div>`;
  const pstat = () => {
    if (!remote) return '';
    const o = other(p);
    const R = st.R[st.r];
    if (R && timed() && R.snaps[o]) return `<p class="fj-pstat done">⚡ ${esc(nameOf(o))} hat schon abgedrückt!</p>`;
    if (Date.now() - partnerCam < 90e3) return `<p class="fj-pstat">📸 ${esc(nameOf(o))} ist auf der Jagd …</p>`;
    return '';
  };
  const oscarSays = (lines) => `<p class="fj-osc">${mascot('kuro', 'happy', 'fj-osc-m')}<span>${esc(pick(lines))}</span></p>`;

  // Nebeneinander: Handy übergeben (einmal je Schritt)
  function want(q, key, o) {
    if (holder === q) return true;
    if (handing) return false;
    if (handedKey === key) { holder = q; return true; }
    handedKey = key; handing = true;
    stopTimer();
    mainEl.replaceChildren();
    handoff({ to: q, button: `Ich bin ${nameOf(q)} – los!`, ...o }).then(() => { handing = false; holder = q; render(); });
    return false;
  }

  // ======================================================================
  function render() {
    stopTimer();
    paintHead();
    if (st.phase === 'end' && (seen >= st.R.length || st.aborted)) { renderEnd(); return; }
    const R = st.R[seen];
    if (!R) { renderEnd(); return; }
    if (R.done) { renderResult(R); return; }
    if (st.kind === 'blitz' || st.kind === 'farbe') renderHunt(R);
    else if (st.kind === 'zoom') renderZoom(R);
    else renderCopy(R);
    hydrate();
  }

  // ---------- Blitz- und Farbjagd ----------
  function renderHunt(R) {
    let q = p;
    if (!remote) {
      const order = st.solo ? [st.solo] : [R.lead, other(R.lead)];
      q = order.find((x) => !R.snaps[x]);
      if (!q) { renderJudge(R); return; }
      if (!st.solo && !want(q, `h${R.r}${q}`, {
        kicker: `Runde ${R.r + 1} von ${st.rounds}`, title: `${nameOf(q)} ist dran`,
        text: q === R.lead ? 'Die Zeit läuft los, sobald du tippst!' : `Dieselbe Aufgabe – jetzt du. ${nameOf(other(q))} darf nicht helfen!`,
      })) return;
    } else if (R.snaps[p]) {
      if (st.players.every((x) => R.snaps[x])) renderJudge(R); else renderWaitHunt(R);
      return;
    }
    if (draft && draft.r === R.r && draft.q === q) { renderDraft(R, q); return; }
    const card = h('div', { class: 'fj-task' });
    const c = st.kind === 'farbe' ? colorOf(R.color) : null;
    card.innerHTML = `
      <div class="fj-vf">
        <i class="fj-c tl"></i><i class="fj-c tr"></i><i class="fj-c bl"></i><i class="fj-c br"></i>
        <p class="fj-kick">${remote || st.solo ? 'Runde' : esc(nameOf(q)) + ' · Runde'} ${R.r + 1}</p>
        ${c
          ? `<p class="fj-ttext sm">Finde diese Farbe:</p><div class="fj-swatch" style="--c:${c.c}"><span>${esc(c.n)}</span></div>`
          : `<h2 class="fj-ttext">${esc(taskText(R.task))}</h2>${R.twist >= 0 ? `<p class="fj-twist">🌀 <b>Dreh:</b> ${esc(twistText(R.twist))}</p>` : ''}`}
      </div>
      ${timerHTML}
      ${shootBtn()}
      <div data-slot="pstat">${pstat()}</div>`;
    card.querySelector('[data-a="shoot"]').addEventListener('click', () => shoot(q, R.r));
    mainEl.replaceChildren(card);
    runTimer(card.querySelector('.fj-timer'), R.r, q);
    if (remote) card.append(reactionBar(sid));
  }

  function renderDraft(R, q) {
    const wrap = h('div', { class: 'fj-draft stack', style: { '--gap': '12px' } });
    if (st.kind === 'farbe') {
      const c = colorOf(R.color);
      wrap.innerHTML = `
        ${timerHTML}
        <p class="fj-say">Tippe auf die Stelle mit der Farbe <b>${esc(c.n)}</b>.</p>
        <div class="fj-sample" style="${arStyle()}">${draftImg()}<i class="fj-ring" aria-hidden="true"></i></div>
        <div class="fj-meter">
          <span class="fj-chip" style="--c:${c.c}" title="Ziel"></span>
          <span class="fj-vs">↔</span>
          <span class="fj-chip mine" data-slot="mine"></span>
          <b class="fj-pct tnum" data-slot="pct"></b>
        </div>
        <div class="fj-bar"><i data-slot="bar"></i></div>
        <div class="row fj-acts"><button class="btn quiet" type="button" data-a="again">${icon('refresh')}<span>Nochmal</span></button><button class="btn primary grow" type="button" data-a="send">${icon('send')}<span>Diese Stelle zählt</span></button></div>`;
      const frame = wrap.querySelector('.fj-sample');
      const paint = () => {
        frame.style.setProperty('--x', `${draft.x * 100}%`);
        frame.style.setProperty('--y', `${draft.y * 100}%`);
        wrap.querySelector('[data-slot="mine"]').style.setProperty('--c', draft.c);
        wrap.querySelector('[data-slot="pct"]').textContent = `${draft.m} %`;
        wrap.querySelector('[data-slot="bar"]').style.transform = `scaleX(${draft.m / 100})`;
        wrap.classList.toggle('hot', draft.m >= 85);
      };
      let raf = 0;
      const move = (e) => {
        const r = frame.getBoundingClientRect();
        draft.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        draft.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!draft) return; sample(); paint(); });
      };
      frame.addEventListener('pointerdown', (e) => { frame.setPointerCapture(e.pointerId); move(e); });
      frame.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
      frame.addEventListener('pointerup', () => sfx.tick());
      paint();
    } else {
      wrap.innerHTML = `
        ${timerHTML}
        <figure class="fj-pol big tilt">${draftImg()}<figcaption>${esc(taskText(R.task))}</figcaption></figure>
        <div class="row fj-acts"><button class="btn quiet" type="button" data-a="again">${icon('refresh')}<span>Nochmal</span></button><button class="btn primary grow" type="button" data-a="send">${icon('send')}<span>Abschicken</span></button></div>`;
    }
    wrap.querySelector('[data-a="again"]').addEventListener('click', () => { draft = null; shoot(q, R.r); render(); });
    wrap.querySelector('[data-a="send"]').addEventListener('click', () => submit());
    mainEl.replaceChildren(wrap);
    runTimer(wrap.querySelector('.fj-timer'), R.r, q);
  }

  function renderWaitHunt(R) {
    const o = other(p);
    const mine = R.snaps[p];
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    wrap.innerHTML = `${polHTML(mine.pid, { cls: 'tilt', cap: mine.pid ? 'Dein Foto' : 'Zeit um' })}`;
    wrap.append(waitCard(`Warte auf ${nameOf(o)}`, Date.now() - partnerCam < 90e3 ? `${nameOf(o)} ist gerade auf der Jagd 📸` : 'Gleich werden beide Fotos entwickelt.'), reactionBar(sid));
    mainEl.replaceChildren(wrap);
  }

  // Blitzjagd: beide Fotos da – „zählt das?“
  function renderJudge(R) {
    const wrap = h('div', { class: 'stack', style: { '--gap': '14px' } });
    const pair = h('div', { class: 'fj-pair develop' });
    const sec = (q) => (R.snaps[q].pid ? `nach ${Math.max(1, Math.round(R.snaps[q].ms / 1000))} s` : 'Zeit um');
    pair.innerHTML = ['jos', 'joh'].map((q) => `<div class="fj-side ${q}">${polHTML(R.snaps[q].pid, { cap: `${miniHalf(q)}${esc(nameOf(q))} · ${sec(q)}`, cls: q })}<div class="fj-verdict" data-slot="v-${q}"></div></div>`).join('');
    wrap.append(h('p', { class: 'fj-task-mini' }, `${taskText(R.task)}${R.twist >= 0 ? ` · Dreh: ${twistText(R.twist)}` : ''}`), pair);
    for (const q of ['jos', 'joh']) {
      const slot = pair.querySelector(`[data-slot="v-${q}"]`);
      const s = R.snaps[q];
      const judge = other(q);
      if (!s.pid) { slot.innerHTML = '<span class="fj-stamp no">kein Foto</span>'; continue; }
      if (typeof R.judge[q] === 'boolean') { slot.innerHTML = `<span class="fj-stamp ${R.judge[q] ? 'ok' : 'no'}">${R.judge[q] ? '✓ zählt' : '✗ zählt nicht'}</span>${R.heart === q ? '<span class="fj-gold">💛 +2</span>' : ''}`; continue; }
      if (remote && judge !== p) { slot.innerHTML = `<span class="fj-await">${esc(nameOf(judge))} entscheidet …</span>`; continue; }
      const canHeart = st.hearts[judge] == null;
      slot.innerHTML = `
        <p class="fj-ask">${remote ? 'Zählt das?' : `${esc(nameOf(judge))}: Zählt das?`}</p>
        <div class="fj-jbtns">
          <button class="fj-j no" type="button" data-a="no" aria-label="Zählt nicht">${icon('cross')}</button>
          <button class="fj-j ok" type="button" data-a="ok" aria-label="Zählt">${icon('check')}</button>
        </div>
        ${canHeart ? `<button class="fj-heart${heartFor === q ? ' on' : ''}" type="button" data-a="heart" aria-pressed="${heartFor === q}">💛 <span>Goldenes Herz dazu (+2, nur einmal)</span></button>` : ''}`;
      slot.querySelector('[data-a="no"]').addEventListener('click', () => { sfx.bad(); haptic([20, 20]); addEvent(sid, 'judge', { r: R.r, of: q, ok: false }); });
      slot.querySelector('[data-a="ok"]').addEventListener('click', (e) => {
        const c = centerOf(e.currentTarget);
        sfx.good(); haptic(14);
        const heart = heartFor === q;
        if (heart) { burst(c.x, c.y, { count: 30, emoji: true }); sfx.heart?.(); }
        heartFor = null;
        addEvent(sid, 'judge', { r: R.r, of: q, ok: true, ...(heart ? { heart: true } : {}) });
      });
      slot.querySelector('[data-a="heart"]')?.addEventListener('click', (e) => { heartFor = heartFor === q ? null : q; const on_ = heartFor === q; e.currentTarget.classList.toggle('on', on_); e.currentTarget.setAttribute('aria-pressed', String(on_)); sfx.tap(); });
    }
    if ([...pair.querySelectorAll('.fj-img')].some((x) => x.dataset.pid && !developed.has(x.dataset.pid))) sfx.whoosh();
    mainEl.replaceChildren(wrap);
    if (remote) wrap.append(reactionBar(sid));
  }

  // ---------- Zoom-Rätsel ----------
  function renderZoom(R) {
    const lead = R.lead, g = other(lead);
    if (!R.snaps.orig) {
      if (!remote && !want(lead, `z${R.r}a`, { kicker: `Runde ${R.r + 1} von ${st.rounds}`, title: `${nameOf(lead)} fotografiert`, text: `${nameOf(g)}, nicht hinschauen!` })) return;
      if (remote && lead !== p) {
        const w = waitCard(`${nameOf(lead)} sucht etwas Kniffliges`, 'Gleich siehst du es – aber gaaanz nah.');
        mainEl.replaceChildren(w);
        if (Date.now() - partnerCam < 90e3) w.insertAdjacentHTML('beforeend', pstat());
        mainEl.append(reactionBar(sid));
        return;
      }
      if (draft && draft.r === R.r) { renderZoomPick(R); return; }
      renderIdea(R, `Fotografiere etwas – ${esc(nameOf(g))} sieht es gleich ganz nah und muss raten. Kniffelig, aber erratbar!`, zoomIdea(R.idea + ideaShift), lead);
      return;
    }
    if (!remote && !want(g, `z${R.r}b`, { kicker: 'Zoom-Rätsel', title: `Jetzt rät ${nameOf(g)}`, text: 'Ganz nah dran – was ist das?' })) return;
    renderZoomPlay(R);
  }

  function renderIdea(R, lead, idea, q, kick = 'Tipp') {
    const card = h('div', { class: 'fj-task' });
    card.innerHTML = `
      <div class="fj-vf">
        <i class="fj-c tl"></i><i class="fj-c tr"></i><i class="fj-c bl"></i><i class="fj-c br"></i>
        <p class="fj-kick">Runde ${R.r + 1}${remote ? '' : ` · ${esc(nameOf(q))}`}</p>
        <p class="fj-ttext sm">${lead}</p>
        <p class="fj-idea"><span>${esc(kick)}:</span> <b>${esc(idea)}</b></p>
        <button class="btn small quiet" type="button" data-a="idea">${icon('refresh')}<span>Andere Idee</span></button>
      </div>
      ${shootBtn()}`;
    card.querySelector('[data-a="idea"]').addEventListener('click', () => { ideaShift++; sfx.flip(); render(); });
    card.querySelector('[data-a="shoot"]').addEventListener('click', () => shoot(q, R.r));
    mainEl.replaceChildren(card);
  }

  function renderZoomPick(R) {
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    wrap.innerHTML = `
      <p class="fj-say">Tippe auf die Stelle, bei der das Rätsel anfängt. So nah sieht ${esc(nameOf(other(R.lead)))} es zuerst:</p>
      <div class="fj-pick" style="${arStyle()}">
        <div class="fj-sample">${draftImg()}<i class="fj-cross" aria-hidden="true"></i></div>
        <div class="fj-zprev" aria-hidden="true">${draftImg()}</div>
      </div>
      <div class="row fj-acts"><button class="btn quiet" type="button" data-a="again">${icon('refresh')}<span>Nochmal</span></button><button class="btn primary grow" type="button" data-a="send">${icon('send')}<span>Rätsel abschicken</span></button></div>`;
    const frame = wrap.querySelector('.fj-sample');
    const prev = wrap.querySelector('.fj-zprev');
    prev.style.setProperty('--z', ZOOMS[0]);
    const paint = () => {
      for (const el of [frame, prev]) { el.style.setProperty('--x', `${draft.x * 100}%`); el.style.setProperty('--y', `${draft.y * 100}%`); }
    };
    const move = (e) => {
      const r = frame.getBoundingClientRect();
      draft.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      draft.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      paint();
    };
    frame.addEventListener('pointerdown', (e) => { frame.setPointerCapture(e.pointerId); move(e); });
    frame.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
    paint();
    wrap.querySelector('[data-a="again"]').addEventListener('click', () => { draft = null; shoot(R.lead, R.r); render(); });
    wrap.querySelector('[data-a="send"]').addEventListener('click', () => submit());
    mainEl.replaceChildren(wrap);
  }

  function zoomFrame(R) {
    if (!zf || zf.r !== R.r) {
      const el = h('div', { class: 'fj-zoom' });
      el.innerHTML = `<div class="fj-img" data-pid="${R.snaps.orig.pid}"><span class="fj-wait"><i></i></span></div><span class="fj-zlvl" data-slot="lvl"></span>`;
      el.style.setProperty('--x', `${R.snaps.orig.x * 100}%`);
      el.style.setProperty('--y', `${R.snaps.orig.y * 100}%`);
      el.style.setProperty('--z', ZOOMS[R.step]);
      zf = { r: R.r, el, step: R.step };
    }
    const el = zf.el;
    const z = R.done ? 1 : ZOOMS[R.step];
    el.querySelector('[data-slot="lvl"]').innerHTML = `${icon('zoom')}<span>${R.done ? 'ganzes Bild' : `Stufe ${R.step + 1} von ${ZOOMS.length}`}</span>`;
    if (zf.step !== R.step || R.done) {
      zf.step = R.step;
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.setProperty('--z', z); }));
      if (motionOK()) sfx.whoosh();
    } else el.style.setProperty('--z', z);
    return el;
  }

  function renderZoomPlay(R) {
    const lead = R.lead, g = other(lead);
    const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
    wrap.append(zoomFrame(R));
    const hist = R.guesses.filter((x) => x.ok === false).map((x) => `<li>✗ ${esc(x.text)}</li>`).join('');
    const ctl = h('div', { class: 'fj-zctl stack', style: { '--gap': '10px' } });
    const lastStep = R.step >= ZOOMS.length - 1;
    if (!remote) {
      ctl.innerHTML = `
        <p class="fj-say">${esc(nameOf(g))}, sag laut, was du siehst. ${esc(nameOf(lead))} sagt, ob’s stimmt.</p>
        <div class="row fj-acts">
          <button class="btn quiet grow" type="button" data-a="wrong">${icon('zoom')}<span>${lastStep ? 'Falsch – auflösen' : 'Falsch – rauszoomen'}</span></button>
          <button class="btn primary grow" type="button" data-a="right">${icon('check')}<span>Richtig!</span></button>
        </div>
        <button class="btn small quiet" type="button" data-a="giveup">${icon('flag')}<span>Aufgeben</span></button>`;
      ctl.querySelector('[data-a="wrong"]').addEventListener('click', () => { sfx.bad(); haptic(10); addEvent(sid, 'verdict', { r: R.r, ok: false }); });
      ctl.querySelector('[data-a="right"]').addEventListener('click', () => { addEvent(sid, 'verdict', { r: R.r, ok: true }); });
      ctl.querySelector('[data-a="giveup"]').addEventListener('click', () => { sfx.flip(); addEvent(sid, 'giveup', { r: R.r }); });
    } else if (p === g) {
      if (R.pending != null) ctl.innerHTML = `<div class="fj-bub mine">„${esc(R.pending)}“</div><p class="soft center">Mal sehen, ob ${esc(nameOf(lead))} das gelten lässt …</p>`;
      else {
        ctl.innerHTML = `
          <form class="row fj-gform" autocomplete="off"><input class="field grow" maxlength="40" placeholder="Was ist das?" aria-label="Deine Antwort" enterkeyhint="send"><button class="btn primary square" type="submit" aria-label="Raten">${icon('send')}</button></form>
          <div class="row fj-acts">
            ${lastStep ? '' : `<button class="btn quiet grow" type="button" data-a="out">${icon('zoom')}<span>Rauszoomen</span></button>`}
            <button class="btn quiet grow" type="button" data-a="giveup">${icon('flag')}<span>Aufgeben</span></button>
          </div>`;
        const f = ctl.querySelector('form');
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const t = f.querySelector('input').value.trim();
          if (!t) { f.querySelector('input').focus(); return; }
          sfx.send(); haptic(10);
          addEvent(sid, 'guess', { r: R.r, text: t });
        });
        ctl.querySelector('[data-a="out"]')?.addEventListener('click', () => { sfx.flip(); addEvent(sid, 'zoomout', { r: R.r }); });
        ctl.querySelector('[data-a="giveup"]').addEventListener('click', () => { sfx.flip(); addEvent(sid, 'giveup', { r: R.r }); });
      }
    } else if (R.pending != null) {
      ctl.innerHTML = `<p class="fj-say">${esc(nameOf(g))} rät:</p><div class="fj-bub">„${esc(R.pending)}“</div>
        <div class="row fj-acts">
          <button class="btn quiet grow" type="button" data-a="wrong">${icon('cross')}<span>Falsch</span></button>
          <button class="btn primary grow" type="button" data-a="right">${icon('check')}<span>Richtig!</span></button>
        </div>`;
      ctl.querySelector('[data-a="wrong"]').addEventListener('click', () => { sfx.bad(); haptic(10); addEvent(sid, 'verdict', { r: R.r, ok: false }); });
      ctl.querySelector('[data-a="right"]').addEventListener('click', () => addEvent(sid, 'verdict', { r: R.r, ok: true }));
    } else {
      ctl.innerHTML = `<p class="soft center">Du siehst, was ${esc(nameOf(g))} sieht. ${esc(nameOf(g))} überlegt …</p>${oscarSays(OSCAR.zoom)}`;
    }
    if (hist) ctl.insertAdjacentHTML('beforeend', `<ul class="fj-hist" aria-label="Falsche Antworten">${hist}</ul>`);
    wrap.append(ctl);
    if (remote) wrap.append(reactionBar(sid));
    mainEl.replaceChildren(wrap);
    if (remote && p === g && R.pending == null) setTimeout(() => ctl.querySelector('input')?.focus({ preventScroll: true }), 80);
  }

  // ---------- Nachstellen ----------
  function renderCopy(R) {
    const lead = R.lead, c = other(lead);
    if (!R.snaps.orig) {
      if (!remote && !want(lead, `k${R.r}a`, { kicker: `Runde ${R.r + 1} von ${st.rounds}`, title: `${nameOf(lead)} macht das Vorbild`, text: `${nameOf(c)}, kurz wegschauen – Überraschung!` })) return;
      if (remote && lead !== p) {
        mainEl.replaceChildren(waitCard(`${nameOf(lead)} baut ein Vorbild`, 'Gleich musst du es nachstellen 🪞'), reactionBar(sid));
        return;
      }
      if (draft && draft.r === R.r) {
        const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
        wrap.innerHTML = `<figure class="fj-pol big tilt">${draftImg()}<figcaption>Vorbild</figcaption></figure>
          <div class="row fj-acts"><button class="btn quiet" type="button" data-a="again">${icon('refresh')}<span>Nochmal</span></button><button class="btn primary grow" type="button" data-a="send">${icon('send')}<span>Vorbild abschicken</span></button></div>`;
        wrap.querySelector('[data-a="again"]').addEventListener('click', () => { draft = null; shoot(lead, R.r); render(); });
        wrap.querySelector('[data-a="send"]').addEventListener('click', () => submit());
        mainEl.replaceChildren(wrap);
        return;
      }
      const idea = copyIdea(R.idea + ideaShift);
      renderIdea(R, `Mach ein Foto, das ${esc(nameOf(c))} nachstellen muss.`, idea.t, lead, idea.k);
      return;
    }
    if (!R.snaps.copy) {
      if (!remote && !want(c, `k${R.r}b`, { kicker: 'Nachstellen', title: `Jetzt stellt ${nameOf(c)} nach`, text: 'Schau dir das Vorbild genau an!' })) return;
      if (remote && c !== p) {
        const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
        wrap.innerHTML = polHTML(R.snaps.orig.pid, { cls: 'tilt', cap: 'Dein Vorbild' });
        wrap.append(waitCard(`${nameOf(c)} stellt nach`, 'Bin gespannt 🙈'), reactionBar(sid));
        mainEl.replaceChildren(wrap);
        return;
      }
      if (draft && draft.r === R.r) {
        const wrap = h('div', { class: 'stack', style: { '--gap': '12px' } });
        wrap.innerHTML = `<div class="fj-pair">${polHTML(R.snaps.orig.pid, { cap: 'Vorbild' })}<figure class="fj-pol">${draftImg()}<figcaption>Deins</figcaption></figure></div>
          <div class="row fj-acts"><button class="btn quiet" type="button" data-a="again">${icon('refresh')}<span>Nochmal</span></button><button class="btn primary grow" type="button" data-a="send">${icon('send')}<span>Abschicken</span></button></div>`;
        wrap.querySelector('[data-a="again"]').addEventListener('click', () => { draft = null; shoot(c, R.r); render(); });
        wrap.querySelector('[data-a="send"]').addEventListener('click', () => submit());
        mainEl.replaceChildren(wrap);
        return;
      }
      const wrap = h('div', { class: 'fj-task' });
      wrap.innerHTML = `<p class="fj-say">${remote ? 'Stell' : `${esc(nameOf(c))}, stell`} dieses Foto so genau wie möglich nach!</p>${polHTML(R.snaps.orig.pid, { cls: 'big tilt', cap: `Vorbild von ${esc(nameOf(lead))}` })}${shootBtn('Nachstellen')}`;
      wrap.querySelector('[data-a="shoot"]').addEventListener('click', () => shoot(c, R.r));
      mainEl.replaceChildren(wrap);
      return;
    }
    // Beide Fotos da: Sterne vergeben
    const wrap = h('div', { class: 'stack', style: { '--gap': '14px' } });
    wrap.append(wipe(R));
    const rate = h('div', { class: 'fj-rate' });
    if (remote && p !== lead) rate.innerHTML = `<p class="fj-await">${esc(nameOf(lead))} vergibt Sterne …</p>`;
    else {
      const words = ['Hä?', 'Naja …', 'Okay!', 'Richtig gut', 'Zwilling!'];
      rate.innerHTML = `<p class="fj-ask">${remote ? 'Wie gut nachgestellt?' : `${esc(nameOf(lead))}, wie gut nachgestellt?`}</p><div class="fj-stars" role="group" aria-label="Sterne">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="fj-star" data-n="${n}" aria-label="${n} ${n === 1 ? 'Stern' : 'Sterne'}: ${words[n - 1]}"><span>★</span><small>${words[n - 1]}</small></button>`).join('')}</div>`;
      rate.querySelectorAll('.fj-star').forEach((b) => b.addEventListener('click', (e) => {
        const n = +b.dataset.n;
        const cc = centerOf(e.currentTarget);
        if (n >= 4) burst(cc.x, cc.y, { count: n * 6, emoji: currentTheme() === 'baby' });
        sfx.good(); haptic(14);
        addEvent(sid, 'stars', { r: R.r, n });
      }));
    }
    wrap.append(rate);
    if (remote) wrap.append(reactionBar(sid));
    mainEl.replaceChildren(wrap);
  }
  // Vorbild und Nachgestelltes übereinander – Regler schiebt die Grenze
  function wipe(R) {
    const el = h('div', { class: 'fj-wipe develop' });
    el.innerHTML = `
      <div class="fj-img base" data-pid="${R.snaps.orig.pid}"><span class="fj-wait"><i></i></span></div>
      <div class="fj-img top" data-pid="${R.snaps.copy.pid}"><span class="fj-wait"><i></i></span></div>
      <span class="fj-wl l">Vorbild</span><span class="fj-wl r">Nachgestellt</span>
      <input class="fj-wr" type="range" min="0" max="100" value="50" aria-label="Vergleich verschieben">`;
    const r = el.querySelector('input');
    const upd = () => el.style.setProperty('--cut', `${r.value}%`);
    r.addEventListener('input', upd);
    // Auch direkt auf dem Bild ziehen (der Regler bleibt für die Tastatur)
    const drag = (e) => { const b = el.getBoundingClientRect(); r.value = String(Math.round(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * 100)); upd(); };
    el.addEventListener('pointerdown', (e) => { if (e.target === r) return; el.setPointerCapture(e.pointerId); drag(e); });
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) drag(e); });
    upd();
    return el;
  }

  // ---------- Ergebnis einer Runde ----------
  function renderResult(R) {
    const wrap = h('div', { class: 'fj-res stack', style: { '--gap': '14px' } });
    const pts = (q) => (R.pts[q] ? `<b class="fj-pts ${q}">+${R.pts[q]}</b>` : '<b class="fj-pts zero">+0</b>');
    if (st.kind === 'blitz' || st.kind === 'farbe') {
      const c = st.kind === 'farbe' ? colorOf(R.color) : null;
      if (c) wrap.insertAdjacentHTML('beforeend', `<div class="fj-target"><span class="fj-chip" style="--c:${c.c}"></span><b>${esc(c.n)}</b></div>`);
      else wrap.insertAdjacentHTML('beforeend', `<p class="fj-task-mini">${esc(taskText(R.task))}</p>`);
      const pair = h('div', { class: `fj-pair${st.solo ? ' one' : ''} develop` });
      pair.innerHTML = st.players.map((q) => {
        const s = R.snaps[q];
        let badge = '';
        if (st.kind === 'blitz') badge = s.pid ? `<span class="fj-stamp ${R.judge[q] ? 'ok' : 'no'}">${R.judge[q] ? '✓' : '✗'}</span>${R.fast === q ? '<span class="fj-tag">⚡ schneller</span>' : ''}${R.heart === q ? '<span class="fj-tag gold">💛 Herz</span>' : ''}` : '<span class="fj-stamp no">Zeit um</span>';
        else badge = s.pid ? `<span class="fj-dot" style="--c:${s.c}"></span><b class="fj-m tnum">${s.m} %</b>${R.best === q ? '<span class="fj-tag">👑 näher dran</span>' : ''}${R.bull?.includes(q) ? '<span class="fj-tag gold">🎯 Volltreffer</span>' : ''}` : '<span class="fj-stamp no">Zeit um</span>';
        return `<div class="fj-side ${q}">${polHTML(s.pid, { cls: q, cap: `${miniHalf(q)}${esc(nameOf(q))}` })}<div class="fj-badges">${badge}${st.solo ? '' : pts(q)}</div></div>`;
      }).join('');
      wrap.append(pair);
    } else if (st.kind === 'zoom') {
      wrap.append(zoomFrame(R));
      const g = other(R.lead);
      const hit = R.guesses.find((x) => x.ok);
      wrap.insertAdjacentHTML('beforeend', `<p class="fj-zres ${R.solved ? 'ok' : 'no'}">${R.solved ? `Erraten bei Stufe ${R.step + 1}${hit ? `: „${esc(hit.text)}“` : ''} 🎉` : 'Nicht erraten 🙈'}</p>
        <div class="fj-ptsrow"><span>${miniHalf(g)}${esc(nameOf(g))} ${pts(g)}</span><span>${miniHalf(R.lead)}${esc(nameOf(R.lead))} ${pts(R.lead)}</span></div>`);
    } else {
      wrap.append(wipe(R));
      wrap.insertAdjacentHTML('beforeend', `<div class="fj-starsres" aria-label="${R.stars} von 5 Sternen">${'★'.repeat(R.stars)}<span>${'★'.repeat(5 - R.stars)}</span></div>
        <div class="fj-ptsrow"><span>${miniHalf(other(R.lead))}${esc(nameOf(other(R.lead)))} ${pts(other(R.lead))}</span></div>`);
    }
    wrap.insertAdjacentHTML('beforeend', oscarSays(R.heart ? OSCAR.heart : st.kind === 'blitz' && Object.values(R.judge).includes(false) ? OSCAR.veto : OSCAR.snap));
    const last = seen >= st.rounds - 1;
    const go = h('button', { class: 'btn primary big block', type: 'button' });
    go.innerHTML = `${icon('next')}<span>${last ? 'Zum Album' : 'Nächste Runde'}</span>`;
    go.addEventListener('click', () => { sfx.whoosh(); seen++; draft = null; ideaShift = 0; render(); window.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' }); });
    wrap.append(go);
    mainEl.replaceChildren(wrap);
    hydrate();
    // kleiner Jubel für den, der vorn liegt
    const top = st.solo ? (R.snaps[st.solo]?.m >= 85 ? st.solo : null) : R.pts.jos === R.pts.joh ? null : R.pts.jos > R.pts.joh ? 'jos' : 'joh';
    if (!celebratedRounds.has(R.r)) {
      celebratedRounds.add(R.r);
      if (top) { sfx.good(); setTimeout(() => { const el = wrap.querySelector(`.fj-side.${top} .fj-pol`) || wrap.querySelector('.fj-zoom, .fj-wipe'); if (el && el.isConnected) { const c = centerOf(el); burst(c.x, c.y, { count: 22, emoji: currentTheme() === 'baby' }); } }, motionOK() ? 1200 : 0); }
      announce(`Runde ${R.r + 1}: ${st.solo ? `${R.snaps[st.solo]?.m || 0} Prozent` : `${nameOf('jos')} ${R.pts.jos}, ${nameOf('joh')} ${R.pts.joh} Punkte`}.`);
    }
  }
  const celebratedRounds = new Set();

  // ---------- Ende: Ergebnis + Album ----------
  function renderEnd() {
    paintHead();
    if (st.aborted) {
      mainEl.replaceChildren(resultCard({ title: 'Partie beendet', aborted: true, game: 'foto', lines: [`${esc(nameOf(st.abortBy))} hat die Partie beendet.`], onRematch: rematch }), album());
      hydrate();
      return;
    }
    let card;
    if (st.solo) {
      const avg = avgMatch(st);
      const prev = get(BEST(st.rounds), null);
      const record = prev == null || avg > prev;
      if (record) set(BEST(st.rounds), avg);
      card = resultCard({
        title: avg >= 85 ? 'Farb-Profi!' : avg >= 70 ? 'Gutes Auge!' : avg >= 50 ? 'Ganz ordentlich' : 'Farbenblind? 😹', game: 'foto', sad: avg < 50,
        lines: [`<b>${avg} %</b> Treffer im Schnitt`, record && prev != null ? 'Neuer Rekord! 🎉' : prev != null ? `Dein Rekord: ${prev} %` : ''].filter(Boolean),
        onRematch: rematch,
      });
      if (avg >= 50) finale(sid, { winner: null, iWon: true, couch: true });
    } else {
      const w = st.winner;
      card = resultCard({
        winner: w === 'draw' ? null : w, game: 'foto',
        title: w === 'draw' ? 'Unentschieden!' : `${nameOf(w)} gewinnt!`,
        lines: [`<b>${esc(nameOf('jos'))} ${st.score.jos} : ${st.score.joh} ${esc(nameOf('joh'))}</b>`, w === 'draw' ? 'Gleich gute Fotojäger.' : `Ein Punkt für ${esc(nameOf(w))} in der Duell-Bilanz.`],
        onRematch: rematch,
      });
      finale(sid, { winner: w, iWon: w === p, couch: !remote });
    }
    mainEl.replaceChildren(card, album());
    hydrate();
  }
  function album() {
    const list = [];
    for (const R of st.R) {
      const cap = st.kind === 'blitz' ? taskText(R.task) : st.kind === 'farbe' ? colorOf(R.color).n : st.kind === 'zoom' ? (R.solved ? 'Zoom-Rätsel ✓' : 'Zoom-Rätsel') : '';
      if (st.kind === 'kopie') {
        if (R.snaps.orig?.pid) list.push({ pid: R.snaps.orig.pid, cap: `Vorbild · ${nameOf(R.lead)}` });
        if (R.snaps.copy?.pid) list.push({ pid: R.snaps.copy.pid, cap: `${'★'.repeat(R.stars)} · ${nameOf(other(R.lead))}` });
      } else if (st.kind === 'zoom') {
        if (R.snaps.orig?.pid) list.push({ pid: R.snaps.orig.pid, cap: `${cap} · ${nameOf(R.lead)}` });
      } else for (const q of st.players) if (R.snaps[q]?.pid) list.push({ pid: R.snaps[q].pid, cap: `${cap} · ${nameOf(q)}` });
    }
    const el = h('section', { class: 'fj-album panel' });
    if (!list.length) { el.innerHTML = '<p class="soft center">Keine Fotos in dieser Partie.</p>'; return el; }
    el.innerHTML = `<h2 class="fj-ah">${icon('camera')}<span>Euer Album</span></h2><div class="fj-agrid">${list.map((x, i) => `<button class="fj-aitem" type="button" data-i="${i}" style="--k:${i}">${polHTML(x.pid, { cap: esc(x.cap) })}</button>`).join('')}</div><p class="soft small center">Antippen zum Ansehen und Speichern.</p>`;
    el.querySelectorAll('.fj-aitem').forEach((b) => b.addEventListener('click', () => viewer(list[+b.dataset.i])));
    return el;
  }
  async function viewer(x) {
    const ph = await getPhoto(x.pid);
    if (!ph) { toast('Das Foto ist noch unterwegs …', { icon: 'camera' }); if (remote) wantPhotos([x.pid]); return; }
    const body = h('div', { class: 'stack fj-view', style: { '--gap': '12px' } });
    body.innerHTML = `<figure class="fj-pol big"><img src="${ph.data}" alt="${esc(x.cap)}"><figcaption>${esc(x.cap)}</figcaption></figure>`;
    const save = h('button', { class: 'btn primary block', type: 'button' });
    save.innerHTML = `${icon('send')}<span>Speichern oder teilen</span>`;
    save.addEventListener('click', () => savePic(ph, x.cap));
    body.append(save);
    sheet({ title: 'Foto', body });
  }
  async function savePic(ph, cap) {
    const name = `kicherkiste-fotojagd-${new Date().toISOString().slice(0, 10)}.jpg`;
    try {
      const blob = await (await fetch(ph.data)).blob();
      const file = new File([blob], name, { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: cap }); return; }
    } catch { /* abgebrochen oder nicht möglich → Download */ }
    const a = h('a', { href: ph.data, download: name });
    document.body.append(a); a.click(); a.remove();
  }
  const rematch = () => {
    const id = createSession('foto', st.solo ? 'couch' : mode, { kind: st.kind, rounds: st.rounds, seed: uid(8), first: other(st.first), dur: st.dur, ...(st.solo ? { solo: st.solo } : {}) }, { noCpu: true });
    nav('#/spiel/' + id, { replace: true });
  };

  // ---------- Updates ----------
  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    if (st.phase === 'end' && prev.phase !== 'end' && st.aborted && st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' });
    if (remote && !d.local && st.last?.kind === 'snap' && st.last.by !== p && st.last.id !== prev.last?.id) {
      sfx.click(); haptic(10);
      const R = st.R[prev.r];
      if (timed() && R && !R.snaps[p] && prev.r === st.r) toast(`⚡ ${nameOf(other(p))} hat abgedrückt!`, { icon: 'camera', key: 'fj' });
    }
    if (st.aborted) { seen = st.R.length; render(); return; }
    if (handing || shooting) return;
    // Mitten im Auswählen (Farbe/Stelle) nicht stören – nur Kopf und Hinweis auffrischen
    if (draft && st.r === draft.r && st.phase === 'play') { paintHead(); return; }
    // Partner fertig, ich bin noch auf der Jagd → nur den Hinweis zeigen
    const R = st.R[st.r];
    if (remote && timed() && R && seen === st.r && !R.snaps[p] && prev.r === st.r && mainEl.querySelector('.fj-task')) {
      paintHead();
      const ps = mainEl.querySelector('[data-slot="pstat"]');
      if (ps) ps.innerHTML = pstat();
      return;
    }
    render();
  }));
  offs.push(on('fx', (d) => {
    if (d.sid !== sid || d.kind !== 'foto') return;
    partnerCam = Date.now();
    const ps = mainEl.querySelector('[data-slot="pstat"]');
    if (ps) ps.innerHTML = pstat();
  }));
  offs.push(on('photo', () => hydrate()));
  offs.push(on('photo-check', () => { if (remote) wantPhotos(photoIds(st)); }));
  offs.push(onReactions(sid));

  if (st.phase === 'end') markCelebrated(sid);
  render();
  if (remote) wantPhotos(photoIds(st));
  return () => { stopTimer(); shellOff(); offs.forEach((f) => f()); };
}
