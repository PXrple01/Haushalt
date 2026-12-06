// Blind-Rangliste – Oberfläche. Einstellungen mit Themenwahl; Zahlen-Duell: zwei Leitern, dazwischen die Kugelbahn.
// Themen (Begriffe, Filme, eure Soulwatch-Liste …) spielen in topic-view.js.
// Nebeneinander legt ihr dieselbe Zahl nacheinander auf eure eigene Leiter, weit weg spielt jeder für sich.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { miniHalf } from '../../art/heart.js';
import { me, on, get, set } from '../../core/store.js';
import { nameOf, other, uid } from '../../core/util.js';
import { segmented, announce, toast } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, shake, stamp } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession } from '../../core/sync.js';
import { reduce, validSlots, current, SLOTS, ROUNDS, KINDS } from './logic.js';
import { GROUPS, TOPICS, topicById, topicSets, deal } from './topics.js';
import { loadSoulwatch, ownCode, forgetCode } from './soulwatch.js';
import { playTopic } from './topic-view.js';
import { soloRecord, recLine } from './record.js';
import { shell, partnerNote, whoSeg, resolveWho, radioCards, resultCard, finale, markCelebrated, waitCard, cpuRival } from '../common.js';

const RULES = [
  'Zahlen 1–100: Zahlen kommen eine nach der anderen – blind, keiner weiß, was als Nächstes kommt.',
  'Jede Zahl muss sofort auf einen freien Platz eurer Leiter: oben klein, unten groß. Umlegen geht nicht.',
  'Passt eine Zahl nirgends mehr hin, ist die Runde für dich vorbei. Jede einsortierte Zahl ist ein Punkt.',
  'Ihr bekommt beide dieselben Zahlen. Nebeneinander legt ihr abwechselnd, weit weg spielt jeder in seinem Tempo.',
  'Wer nach allen Runden mehr Zahlen untergebracht hat, gewinnt.',
];
// Auf dem Einstellungs-Bildschirm: alle Arten auf einen Blick
const SETUP_RULES = [
  'Alles kommt einzeln und blind vom Stapel. Jeder Eintrag muss sofort auf einen freien Platz – Umlegen geht nicht.',
  'Zahlen 1–100: Die Leiter bleibt sortiert, oben klein, unten groß. Passt eine Zahl nirgends hin, ist die Runde vorbei. Wer mehr unterbringt, gewinnt.',
  'Vergleichen: Jeder sortiert ein Thema nach Geschmack. Danach seht ihr, wie ähnlich eure Listen sind.',
  'Erraten: Einer sortiert nach Geschmack, der andere errät die Reihenfolge. Jede Runde wechselt ihr.',
  'Wertung: Filme, Serien und Animes nach ihrer Bewertung sortieren. Wer näher dran ist, gewinnt.',
  'Eure Soulwatch: Titel, die ihr in Soulwatch als gesehen abgehakt habt. Der Haushalts-Code bleibt auf eurem Handy.',
];
const LEVELS = [
  { value: 5, title: 'Locker', sub: '5 Plätze' },
  { value: 7, title: 'Knifflig', sub: '7 Plätze' },
  { value: 10, title: 'Wahnsinn', sub: '10 Plätze' },
];
const SOLO_RULES = [
  'Zahlen 1–100 kommen eine nach der anderen – blind, du weißt nie, was als Nächstes kommt.',
  'Jede Zahl muss sofort auf einen freien Platz der Leiter: oben klein, unten groß. Umlegen geht nicht.',
  'Passt eine Zahl nirgends mehr hin, ist die Runde vorbei. Jede einsortierte Zahl ist ein Punkt.',
  'Allein spielst du gegen deinen eigenen Rekord.',
];
const ladderArt = (n) => `<span class="bl-art" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`;

// ======================================================================
const KIND_ART = {
  taste: '<svg class="bt-kart" viewBox="0 0 40 34" aria-hidden="true"><rect x="2" y="3" width="11" height="6" rx="3"/><rect x="2" y="14" width="11" height="6" rx="3"/><rect x="2" y="25" width="11" height="6" rx="3"/><rect x="27" y="3" width="11" height="6" rx="3"/><rect x="27" y="14" width="11" height="6" rx="3"/><rect x="27" y="25" width="11" height="6" rx="3"/><path d="M14 6 C20 6 20 17 26 17 M14 17 C20 17 20 6 26 6 M14 28 H26"/></svg>',
  guess: '<svg class="bt-kart" viewBox="0 0 40 34" aria-hidden="true"><rect x="2" y="3" width="11" height="6" rx="3"/><rect x="2" y="14" width="11" height="6" rx="3"/><rect x="2" y="25" width="11" height="6" rx="3"/><path d="M24 11 q0 -7 7 -7 q7 0 7 6 q0 5 -7 7 v4 M31 27 v.5"/></svg>',
  score: '<svg class="bt-kart" viewBox="0 0 40 34" aria-hidden="true"><path d="M20 3 l4.4 9 9.9 1.4 -7.2 7 1.7 9.8 -8.8 -4.6 -8.8 4.6 1.7 -9.8 -7.2 -7 9.9 -1.4 z"/></svg>',
};
const SECN = { film: 'Film', serie: 'Serie', anime: 'Anime' };

export function setup(root) {
  const p = me.get();
  const { body, mode, cleanup } = shell({ root, game: 'blind', rules: SETUP_RULES });
  const saved = get('blind:setup', {}) || {};
  let topic = topicById(saved.topic) ? saved.topic : 'zahlen';
  let kind = KINDS.includes(saved.kind) ? saved.kind : 'taste';
  let slots = SLOTS.includes(saved.slots) ? saved.slots : 7;
  let rounds = ROUNDS.includes(saved.rounds) ? saved.rounds : 3;
  let tog = saved.tog !== false;
  let solo = saved.solo === true;
  let first = p;
  let group = topicById(topic).g;
  // Soulwatch: idle → load → ok | code | err
  let sw = null, swState = 'idle', swMsg = '';
  let dead = false;

  body.innerHTML = `
    <div class="setup stack">
      <div class="bl-hero" aria-hidden="true">
        <span class="bl-hero-ball ball q">?</span>
        <span class="bl-hero-lad"><i><b>8</b></i><i></i><i><b>41</b></i><i></i><i><b>93</b></i></span>
      </div>
      <section class="setup-sec stack"><h2 class="setup-h">Wer spielt?</h2><div data-slot="who"></div></section>
      <section class="setup-sec stack"><h2 class="setup-h" data-slot="pick-h">Was sortiert ihr?</h2><div data-slot="pick"></div></section>
      <div data-slot="detail" class="stack"></div>
      <section class="setup-sec stack"><h2 class="setup-h">Wie viele Plätze?</h2><div data-slot="lvl"></div></section>
      <section class="setup-sec stack"><h2 class="setup-h">Wie viele Runden?</h2><div data-slot="rounds"></div></section>
      <div data-slot="duo" class="stack">
        ${mode === 'remote' ? '' : '<section class="setup-sec stack"><h2 class="setup-h" data-slot="first-h">Wer fängt an?</h2><div data-slot="first"></div></section>'}
        ${partnerNote(mode)}
      </div>
      <p class="hint bt-why" data-slot="why" role="status"></p>
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const $ = (sel) => body.querySelector(sel);
  const startBtn = $('[data-a="start"]');

  // ---------- Themenwahl: Gruppen als Reiter, darunter die Themen ----------
  const pick = h('div', { class: 'bt-pick' });
  pick.innerHTML = `<div class="bt-tabs" role="tablist" aria-label="Themengruppen">${GROUPS.map((g) => `<button class="bt-tab" type="button" role="tab" data-g="${g.id}">${esc(g.name)}</button>`).join('')}</div>
    <div class="bt-chips" role="radiogroup" aria-label="Thema"></div>`;
  $('[data-slot="pick"]').append(pick);
  const chips = pick.querySelector('.bt-chips');
  function paintPick() {
    pick.querySelectorAll('.bt-tab').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.g === group));
      b.tabIndex = b.dataset.g === group ? 0 : -1;
      b.classList.toggle('has', topicById(topic).g === b.dataset.g);
    });
    chips.innerHTML = TOPICS.filter((t) => t.g === group).map((t) => `<button class="bt-chip" type="button" role="radio" data-t="${t.id}" aria-checked="${t.id === topic}">${t.id === 'zufall' ? icon('dice') : t.sw ? icon('heart') : ''}<span>${esc(t.name)}</span></button>`).join('');
  }
  pick.addEventListener('click', (e) => {
    const tab = e.target.closest('.bt-tab');
    if (tab) { group = tab.dataset.g; sfx.tap(); paintPick(); tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); return; }
    const c = e.target.closest('.bt-chip');
    if (c) { topic = c.dataset.t; sfx.tap(); haptic(8); paintPick(); detail(); }
  });
  pick.querySelector('.bt-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = GROUPS.findIndex((g) => g.id === group);
    group = GROUPS[(i + (e.key === 'ArrowRight' ? 1 : -1) + GROUPS.length) % GROUPS.length].id;
    paintPick();
    pick.querySelector(`.bt-tab[data-g="${group}"]`).focus();
  });

  // ---------- Was gerade gewählt ist ----------
  const T = () => topicById(topic);
  const kinds = () => (T().media || T().sw ? ['taste', 'guess', 'score'] : ['taste', 'guess']).filter((k) => !solo || k !== 'guess');
  function swPool() {
    if (!sw) return [];
    const t = T();
    let pool = t.sw.flatMap((k) => sw[k] || []);
    if (tog) pool = pool.filter((x) => x.tog);
    return pool.map((x) => ({ t: x.t, ...(t.sw.length > 1 ? { s: `${SECN[x.sec]}${x.s ? ` ${x.s}` : ''}` } : x.s ? { s: x.s } : {}), ...(x.v ? { v: x.v } : {}) }));
  }
  function sample() {
    const t = T();
    if (t.items) return { n: t.items.length, ex: t.items.slice(0, 4) };
    if (t.media) return { n: t.list.length, ex: t.list.slice(0, 4).map((x) => x.split('|')[0]) };
    return null;
  }

  function detail() {
    const box = $('[data-slot="detail"]');
    const t = T();
    if (!kinds().includes(kind)) kind = 'taste';
    if (t.id === 'zahlen') {
      box.innerHTML = `<p class="lead measure">${solo
        ? 'Zahlen von 1 bis 100, eine nach der anderen. Wie viele bringst du unter, bevor eine nirgends mehr passt?'
        : cpuRival() ? `Zahlen von 1 bis 100: Du und ${cpuRival().name} bekommt dieselben Zahlen und sortiert gleichzeitig. Wer bringt mehr unter?`
        : mode === 'remote'
        ? 'Zahlen von 1 bis 100: Ihr bekommt dieselben Zahlen und sortiert jeder auf seinem Handy. Wer bringt mehr unter?'
        : 'Zahlen von 1 bis 100: Ihr legt abwechselnd dieselbe Zahl auf eure eigene Leiter. Wer bringt mehr unter?'}</p>`;
    } else {
      const sm = sample();
      const what = t.id === 'zufall' ? 'Jede Runde zieht ein anderes Thema – von Pizzabelägen bis Superkräfte.'
        : t.sw ? '' : `${sm.n} ${t.media ? 'Titel' : 'Begriffe'}, zum Beispiel ${sm.ex.map(esc).join(', ')} …`;
      box.innerHTML = `${what ? `<p class="bt-what soft">${what}</p>` : ''}
        ${t.sw ? '<div data-slot="sw" class="bt-sw panel stack" style="--gap:10px"></div>' : ''}
        <section class="setup-sec stack"><h2 class="setup-h">${solo ? 'Wie spielst du?' : 'Wie spielt ihr?'}</h2><div data-slot="kind"></div><p class="hint" data-slot="kind-tx"></p></section>`;
      const opts = [
        { value: 'taste', title: solo ? 'Meine Liste' : 'Vergleichen', sub: solo ? 'Nach Geschmack' : 'Wie ähnlich seid ihr?' },
        { value: 'guess', title: 'Erraten', sub: 'Wer kennt wen?' },
        { value: 'score', title: 'Wertung', sub: t.sw?.length > 1 ? 'Wertung schätzen' : t.id.includes('anime') ? 'AniList schätzen' : 'IMDb schätzen' },
      ].filter((o) => kinds().includes(o.value)).map((o) => ({ ...o, art: KIND_ART[o.value] }));
      box.querySelector('[data-slot="kind"]').append(radioCards({ label: solo ? 'Wie spielst du?' : 'Wie spielt ihr?', value: kind, options: opts, onChange: (v) => { kind = v; kindText(); check(); } }));
      kindText();
      if (t.sw) paintSw();
    }
    const fh = $('[data-slot="first-h"]');
    if (fh) fh.textContent = t.id !== 'zahlen' && kind === 'guess' ? 'Wer sortiert zuerst nach Geschmack?' : 'Wer fängt an?';
    check();
  }
  function kindText() {
    const el = $('[data-slot="kind-tx"]');
    if (!el) return;
    const src = T().id.includes('anime') ? 'AniList' : 'IMDb';
    el.textContent = solo ? {
      taste: 'Du sortierst blind nach Geschmack. Am Ende steht deine ganz persönliche Rangliste.',
      score: `Sortiere nach ${T().sw?.length > 1 ? 'Wertung (IMDb, Animes AniList)' : `${src}-Wertung`}, oben die beste. Wie nah kommst du ran?`,
    }[kind] : {
      taste: 'Jeder sortiert blind nach Geschmack. Am Ende seht ihr, wie ähnlich eure Listen sind.',
      guess: 'Einer sortiert nach Geschmack, der andere errät die Reihenfolge. Jede Runde wechselt ihr.',
      score: `Sortiert nach ${T().sw?.length > 1 ? 'Wertung (IMDb, Animes AniList)' : `${src}-Wertung`}, oben die beste. Wer näher dran ist, gewinnt.`,
    }[kind];
    const fh = $('[data-slot="first-h"]');
    if (fh) fh.textContent = kind === 'guess' ? 'Wer sortiert zuerst nach Geschmack?' : 'Wer fängt an?';
  }

  // ---------- Soulwatch ----------
  async function loadSw(code) {
    swState = 'load'; swMsg = ''; paintSw(); check();
    try {
      sw = await loadSoulwatch(code);
      swState = 'ok';
    } catch (e) {
      sw = null;
      if (e.code === 'code') { if (ownCode()) forgetCode(); swState = 'code'; swMsg = 'Dieser Code passt nicht. Probier es noch einmal.'; }
      else if (e.code === 'none') { swState = 'code'; swMsg = ''; }
      else { swState = 'err'; swMsg = 'Keine Verbindung zur Watchlist-Cloud. Bist du online?'; }
    }
    if (dead) return;
    paintSw(); check();
  }
  function paintSw() {
    const el = $('[data-slot="sw"]');
    if (!el) return;
    if (swState === 'idle') { loadSw(); return; }
    if (swState === 'load') { el.innerHTML = `<p class="bt-sw-line">${icon('refresh', 'bt-spin')}<span>Hole eure Liste aus Soulwatch …</span></p>`; return; }
    if (swState === 'code') {
      el.innerHTML = `<p class="bt-sw-line">${icon('lock')}<span>Gebt einmal euren Haushalts-Code aus Soulwatch ein. Er bleibt nur auf diesem Handy.</span></p>
        <form class="bt-sw-form row" autocomplete="off">
          <label class="sr-only" for="bt-code">Haushalts-Code</label>
          <input id="bt-code" class="field grow" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="Haushalts-Code">
          <button class="btn primary" type="submit">Verbinden</button>
        </form>
        ${swMsg ? `<p class="hint bad">${esc(swMsg)}</p>` : ''}`;
      el.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = el.querySelector('input').value.trim();
        if (v) loadSw(v);
      });
      return;
    }
    if (swState === 'err') {
      el.innerHTML = `<p class="bt-sw-line">${icon('offline')}<span>${esc(swMsg)}</span></p>`;
      const b = h('button', { class: 'btn small', type: 'button' }, 'Nochmal versuchen');
      b.addEventListener('click', () => loadSw());
      el.append(h('div', { class: 'row' }, b));
      return;
    }
    const t = T();
    const all = t.sw.reduce((a, k) => a + (sw[k]?.length || 0), 0);
    const both = t.sw.reduce((a, k) => a + (sw[k]?.filter((x) => x.tog).length || 0), 0);
    const what = t.sw.length > 1 ? 'Titel' : { film: 'Filme', serie: 'Serien', anime: 'Animes' }[t.sw[0]];
    el.innerHTML = `<p class="bt-sw-line">${icon('heart')}<span><b>${all}</b> gesehene ${what}, davon <b>${both}</b> zusammen.</span></p><div data-slot="tog"></div>`;
    el.querySelector('[data-slot="tog"]').append(segmented({
      label: 'Welche Titel?', value: tog ? 'tog' : 'all', cls: 'who-seg',
      options: [{ value: 'tog', label: `Zusammen (${both})` }, { value: 'all', label: `Alle (${all})` }],
      onChange: (v) => { tog = v === 'tog'; check(); },
    }));
    if (ownCode()) {
      const b = h('button', { class: 'btn small quiet', type: 'button' }, 'Anderen Code eingeben');
      b.addEventListener('click', () => { forgetCode(); sw = null; swState = 'code'; swMsg = ''; paintSw(); check(); });
      el.append(h('div', { class: 'row' }, b));
    }
  }

  // ---------- Kann es losgehen? ----------
  function check() {
    const t = T();
    let why = '';
    if (t.sw) {
      if (swState !== 'ok') why = swState === 'load' ? 'Einen Moment, eure Liste lädt.' : 'Verbindet erst Soulwatch.';
      else {
        const pool = swPool().filter((x) => kind !== 'score' || x.v);
        if (pool.length < slots) why = `Dafür braucht ihr mindestens ${slots} ${kind === 'score' ? 'Titel mit Wertung' : 'Titel'} – ihr habt ${pool.length}. Nehmt weniger Plätze${tog ? ' oder „Alle“' : ''}.`;
      }
    }
    $('[data-slot="why"]').textContent = why;
    startBtn.disabled = !!why;
  }

  $('[data-slot="who"]').append(segmented({
    label: 'Wer spielt?', value: solo ? 'solo' : 'duo', cls: 'who-seg',
    options: cpuRival() ? [{ value: 'duo', label: `Gegen ${cpuRival().name}` }, { value: 'solo', label: 'Nur ich' }] : [{ value: 'duo', label: 'Zu zweit' }, { value: 'solo', label: 'Allein' }],
    onChange: (v) => { solo = v === 'solo'; paintWho(); detail(); },
  }));
  function paintWho() {
    $('[data-slot="duo"]').hidden = solo;
    $('[data-slot="pick-h"]').textContent = solo ? 'Was sortierst du?' : 'Was sortiert ihr?';
  }
  paintWho();
  $('[data-slot="lvl"]').append(radioCards({
    label: 'Wie viele Plätze?', value: slots,
    options: LEVELS.map((l) => ({ ...l, art: ladderArt(l.value) })),
    onChange: (v) => { slots = v; check(); },
  }));
  $('[data-slot="rounds"]').append(segmented({
    label: 'Wie viele Runden?', value: rounds, cls: 'who-seg',
    options: [{ value: 1, label: 'Eine Runde' }, { value: 3, label: 'Drei Runden' }],
    onChange: (v) => { rounds = v; },
  }));
  $('[data-slot="first"]')?.append(whoSeg({ label: 'Wer fängt an?', value: first, random: true, onChange: (v) => { first = v; } }));
  paintPick();
  detail();
  requestAnimationFrame(() => pick.querySelector('.bt-tab[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }));

  startBtn.addEventListener('click', () => {
    if (startBtn.disabled) return;
    sfx.pop(); haptic(12);
    const t = T(), seed = uid(8), who = resolveWho(first);
    set('blind:setup', { topic, kind, slots, rounds, tog, solo });
    // Allein: immer auf diesem Handy
    const m = solo ? 'couch' : mode;
    const one = solo ? { solo: p } : {};
    let id;
    const noCpu = { noCpu: solo }; // „Nur ich“ spielt ohne Computer
    if (t.id === 'zahlen') id = createSession('blind', m, { slots, rounds, seed, first: solo ? p : who, ...one }, noCpu);
    else {
      const k = kinds().includes(kind) ? kind : 'taste';
      const sets = t.sw
        ? deal(swPool(), slots, rounds, seed, k === 'score').map((items) => ({ name: t.name, top: 'Am liebsten', bot: 'Am wenigsten', items }))
        : topicSets(t, slots, rounds, seed, k);
      if (k === 'score') sets.forEach((x) => { x.top = 'Beste Wertung'; x.bot = 'Schwächste Wertung'; });
      id = createSession('blind', m, { topic: t.id, kind: k, slots, rounds, first: solo ? p : who, seed, sets, ...one }, noCpu);
    }
    nav('#/spiel/' + id, { replace: true });
  });
  return () => { dead = true; cleanup(); };
}

// ======================================================================
export function play(root, sid) {
  const s0 = getSession(sid);
  if (s0 && reduce(s0.meta, s0.evs).topic) return playTopic(root, sid);
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'blind', sid, rules: s0.meta.mode === 'couch' && s0.evs[0]?.d?.solo ? SOLO_RULES : RULES, solo: !!(s0.meta.mode === 'couch' && s0.evs[0]?.d?.solo) });
  const remote = mode === 'remote';
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  const solo = st.solo || null;
  // Welche Runde gerade gezeigt wird: bleibt nach dem Rundenende stehen, bis ihr „Weiter“ tippt
  let seen = remote ? st.P[p]?.hist.length ?? 0 : solo ? st.P[solo].hist.length : Math.min(st.P.jos?.hist.length ?? 0, st.P.joh?.hist.length ?? 0);
  let fly = null;           // Kugel fliegt von der Bahn auf den Platz
  let lastPlace = null;     // Nebeneinander: letzter Zug (Rückgängig)
  let ballKey = '';
  const offs = [];

  const box = h('div', { class: 'bl-play stack', style: { '--gap': '14px' } });
  body.replaceChildren(box);

  // ---------- Daten einer Leiter ----------
  function ladder(q, D) {
    const P = st.P[q];
    if (P.hist.length > D) { const hh = P.hist[D]; return { board: hh.board, state: hh.full ? 'full' : 'stuck', stuckOn: hh.stuckOn, placed: hh.placed }; }
    return { board: P.board, state: 'play', placed: P.k };
  }
  const shownRound = () => Math.min(st.rounds - 1, st.phase === 'end' ? Infinity : remote ? Math.min(seen, st.P[p].r) : Math.min(seen, st.round));
  const totalBefore = (q, D) => st.P[q].hist.slice(0, D).reduce((a, x) => a + x.placed, 0);

  function ladderHTML(q, D, { active, n, mini }) {
    const L = ladder(q, D);
    const ok = active && n != null ? new Set(validSlots(L.board, n)) : new Set();
    const score = totalBefore(q, D) + L.placed;
    const slots = L.board.map((v, i) => {
      if (mini) return `<li><span class="bl-slot${v != null ? ' has' : ''}"></span></li>`;
      if (v != null) return `<li><span class="bl-slot has" data-i="${i}"><i class="bl-pos">${i + 1}</i><b class="bl-num ${q}">${v}</b></span></li>`;
      if (active) {
        const yes = ok.has(i);
        return `<li><button class="bl-slot ${yes ? 'ok' : 'no'}" type="button" data-slot="${i}" ${yes ? '' : 'disabled'} aria-label="Platz ${i + 1}${yes ? '' : ', passt nicht'}"><i class="bl-pos">${i + 1}</i></button></li>`;
      }
      return `<li><span class="bl-slot"><i class="bl-pos">${i + 1}</i></span></li>`;
    }).join('');
    const flag = mini ? '' : L.state === 'stuck' ? `<p class="bl-flag stuck">${icon('cross')}<span>Kein Platz für die ${L.stuckOn}</span></p>`
      : L.state === 'full' ? `<p class="bl-flag full">${icon('star')}<span>Perfekt!</span></p>` : '';
    const name = (remote || solo) && q === p ? 'Du' : nameOf(q);
    return `<section class="bl-lad ${q}${active ? ' active' : ''}${mini ? ' mini' : ''} s-${L.state}" aria-label="Leiter von ${esc(nameOf(q))}">
      <header class="bl-who">${miniHalf(q)}<b>${esc(name)}</b><span class="bl-pts tnum" aria-label="${score} Punkte">${score}</span></header>
      <div class="bl-rail"><span class="bl-end top">1</span><ol class="bl-slots">${slots}</ol><span class="bl-end bot">100</span></div>
      ${flag}
    </section>`;
  }

  function chuteHTML(q, n, left, D) {
    const qs = Array.from({ length: Math.min(left, 9) }, () => '<i class="bl-q">?</i>').join('');
    const dir = remote || solo ? 'l' : q === 'jos' ? 'l' : 'r';
    return `<div class="bl-chute ${q || ''}">
      <div class="bl-tube">
        ${n != null ? `<span class="bl-cur ball ${q}" aria-live="polite" aria-label="Aktuelle Zahl ${n}">${n}</span><span class="bl-arrow ${dir}" aria-hidden="true">${icon('back')}</span>` : `<span class="bl-cur ball q">${icon('check')}</span>`}
        <span class="bl-qs" aria-hidden="true">${qs}</span>
      </div>
      <p class="bl-left">${n != null ? `Runde ${D + 1}<br>noch ${left}` : `Runde ${D + 1}`}</p>
    </div>`;
  }

  // ---------- Zeichnen ----------
  function render() {
    const hadFocus = box.contains(document.activeElement);
    if (st.phase === 'end') { renderEnd(); return; }
    const D = shownRound();
    let active = null, n = null, left = 0;
    if (remote) {
      const P = st.P[p];
      if (!P.finished && P.r === D) { active = p; n = current(st, p); left = st.slots - P.k - 1; }
    } else if (st.round === D && st.turn) {
      active = st.turn; n = current(st, st.turn); left = st.slots - st.P[st.turn].k - 1;
    }
    const L = remote ? p : solo || 'jos', R = remote ? other(p) : 'joh';
    const partnerD = remote ? Math.min(st.P[R].r, st.rounds - 1) : D;
    box.innerHTML = `
      <div data-slot="turn"></div>
      <div class="bl-stage${remote ? ' remote' : ''}${solo ? ' solo' : ''}">
        ${ladderHTML(L, D, { active: active === L, n })}
        ${chuteHTML(active, n, Math.max(0, left), D)}
        ${solo ? '' : ladderHTML(R, partnerD, { active: active === R, n, mini: remote })}
      </div>
      <div data-slot="foot" class="stack" style="--gap:12px"></div>`;
    const turnEl = box.querySelector('[data-slot="turn"]');
    const foot = box.querySelector('[data-slot="foot"]');
    if (active) {
      turnEl.innerHTML = `<p class="bl-say ${active}">${miniHalf(active)}<span>${remote || solo ? 'Wohin mit der' : `${esc(nameOf(active))}, wohin mit der`} <b class="tnum">${n}</b>?</span></p>`;
      if (!remote && lastPlace) {
        const u = h('button', { class: 'btn small quiet', type: 'button' });
        u.innerHTML = `${icon('undo')}<span>Rückgängig</span>`;
        u.addEventListener('click', () => { const id = lastPlace; lastPlace = null; sfx.whoosh(); addEvent(sid, 'undo', { id }); });
        const row = h('div', { class: 'row center' }, u);
        foot.append(row);
      }
    } else if (remote && st.P[p].finished) {
      const q = other(p);
      foot.append(waitCard(`${nameOf(q)} sortiert noch`, `${nameOf(q)} ist in Runde ${Math.min(st.P[q].r + 1, st.rounds)} von ${st.rounds}.`));
    } else {
      // Runde vorbei: Zwischenstand und weiter
      const card = h('div', { class: 'bl-between panel' });
      const line = remote || solo
        ? `Du hast <b>${st.P[solo || p].hist[D].placed} von ${st.slots}</b> Zahlen einsortiert.`
        : ['jos', 'joh'].map((q) => `${esc(nameOf(q))} <b>${st.P[q].hist[D].placed}</b>`).join(' · ');
      card.innerHTML = `<h2 class="setup-h">Runde ${D + 1} vorbei</h2><p class="soft">${line}</p>`;
      const go = h('button', { class: 'btn primary big block', type: 'button' });
      go.innerHTML = `${icon('next')}<span>Weiter zu Runde ${D + 2}</span>`;
      go.addEventListener('click', () => { seen = D + 1; lastPlace = null; sfx.whoosh(); haptic(10); render(); });
      card.append(go);
      foot.append(card);
      setTimeout(() => go.focus({ preventScroll: true }), 60);
    }
    animate(active, n, D);
    // Tastatur: Fokus bleibt im Spiel (auf dem ersten passenden Platz)
    if (hadFocus) box.querySelector('button.bl-slot.ok, .bl-between .btn')?.focus({ preventScroll: true });
  }

  function animate(q, n, D) {
    const key = q && n != null ? `${q}:${st.P[q].r}:${st.P[q].k}` : '';
    const cur = box.querySelector('.bl-cur');
    if (key && key !== ballKey && cur && motionOK()) {
      cur.animate([{ transform: 'translateY(-46px) scale(.5)', opacity: 0 }, { transform: 'translateY(4px) scale(1.06)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
    ballKey = key;
    if (fly) {
      const f = fly; fly = null;
      const num = box.querySelector(`.bl-lad.${f.q} [data-i="${f.slot}"] .bl-num`);
      if (num && motionOK() && D === f.r) {
        const c = centerOf(num);
        num.animate([
          { transform: `translate(${f.x - c.x}px, ${f.y - c.y}px) scale(1.5)`, borderRadius: '50%' },
          { transform: 'translate(0,0) scale(.92)', offset: .78 },
          { transform: 'none' },
        ], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
  }

  // ---------- Antippen ----------
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button.bl-slot.ok');
    if (!b) return;
    const q = remote ? p : st.turn;
    const P = st.P[q];
    const slot = +b.dataset.slot;
    const cur = box.querySelector('.bl-cur');
    if (cur) { const c = centerOf(cur); fly = { x: c.x, y: c.y, q, slot, r: P.r }; }
    sfx.pop(); haptic(10);
    const ev = addEvent(sid, 'place', { p: q, r: P.r, k: P.k, slot });
    if (!remote && ev) lastPlace = ev.id;
  });

  // ---------- Ende ----------
  function renderEnd() {
    if (solo) { renderSoloEnd(); return; }
    const D = st.rounds - 1;
    box.innerHTML = `<div class="bl-stage end">${ladderHTML('jos', D, {})}${chuteHTML(null, null, 0, D)}${ladderHTML('joh', D, {})}</div>`;
    const w = st.winner;
    const title = st.aborted ? 'Partie beendet' : w === 'draw' ? 'Unentschieden!' : remote && w === p ? 'Gewonnen!' : `${nameOf(w)} gewinnt!`;
    const max = st.slots * st.rounds;
    const per = st.rounds > 1 ? `<p class="res-line bl-per">${st.P.jos.hist.map((x, i) => `<span>R${i + 1} ${x.placed}:${st.P.joh.hist[i]?.placed ?? '–'}</span>`).join('')}</p>` : '';
    const card = resultCard({
      winner: w, title, aborted: st.aborted, sad: remote && w !== p && w !== 'draw', game: 'blind',
      lines: st.aborted ? [`${esc(nameOf(st.abortBy))} hat die Partie beendet.`]
        : [`${esc(nameOf('jos'))} <b>${st.P.jos.total}</b> · ${esc(nameOf('joh'))} <b>${st.P.joh.total}</b> <span class="soft">von ${max}</span>`, per].filter(Boolean),
      onRematch: () => { const id = createSession('blind', mode, { slots: st.slots, rounds: st.rounds, seed: uid(8), first: other(st.first) }); nav('#/spiel/' + id, { replace: true }); },
    });
    box.append(card);
  }

  function renderSoloEnd() {
    const D = st.rounds - 1;
    const P = st.P[solo];
    box.innerHTML = `<div class="bl-stage solo end">${ladderHTML(solo, D, {})}${chuteHTML(null, null, 0, D)}</div>`;
    const max = st.slots * st.rounds;
    const rec = soloRecord(`blind:best:n${st.slots}x${st.rounds}`, P.total, sid, st.aborted);
    const title = st.aborted ? 'Partie beendet' : P.total === max ? 'Alles untergebracht!' : rec.isNew ? 'Neuer Rekord!' : `${P.total} von ${max}!`;
    const per = st.rounds > 1 ? `<p class="res-line bl-per">${P.hist.map((x, i) => `<span>R${i + 1} ${x.placed}</span>`).join('')}</p>` : '';
    const card = resultCard({
      winner: solo, title, aborted: st.aborted, game: 'blind',
      lines: st.aborted ? ['Du hast die Partie beendet.']
        : [`Du hast <b>${P.total}</b> <span class="soft">von ${max}</span> Zahlen einsortiert.`, per, recLine(rec, (v) => `${v} von ${max}`)].filter(Boolean),
      onRematch: () => { const id = createSession('blind', 'couch', { slots: st.slots, rounds: st.rounds, seed: uid(8), first: solo, solo }, { noCpu: true }); nav('#/spiel/' + id, { replace: true }); },
    });
    box.append(card);
  }

  // ---------- Updates ----------
  function react(prev) {
    const l = st.last;
    if (!l || l === prev.last || !['stuck', 'full'].includes(l.kind)) return;
    if (remote && l.by !== p) return;
    const lad = box.querySelector(`.bl-lad.${l.by}`);
    const c = lad ? centerOf(lad) : { x: innerWidth / 2, y: innerHeight / 2 };
    if (l.kind === 'stuck') {
      sfx.crack(); setTimeout(() => sfx.bad(), 120); haptic([30, 40, 30]);
      if (lad) shake(lad, 7);
      stamp(currentTheme() === 'lila' ? 'KEIN PLATZ!' : 'Kein Platz!', c.x, c.y - 40, { cls: currentTheme() === 'lila' ? 'manga' : '' });
      announce(`${nameOf(l.by)}: Kein Platz für die ${l.n}. Runde vorbei.`);
    } else {
      sfx.sparkle(); haptic([20, 30, 20]);
      burst(c.x, c.y, { count: 26, emoji: currentTheme() === 'baby' });
      stamp('Perfekt!', c.x, c.y - 40);
      announce(`${nameOf(l.by)}: Alle Plätze voll – perfekt!`);
    }
  }

  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    if (prev.phase !== 'end' && st.phase === 'end') {
      render();
      if (!st.aborted) setTimeout(() => finale(sid, { winner: st.winner, iWon: st.winner === p, couch: !remote }), 700);
      else if (st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' });
      return;
    }
    // Nebeneinander: nach „Rückgängig“ in eine schon abgeschlossene Runde zurück
    if (!remote) seen = Math.min(seen, st.round);
    render();
    react(prev);
    if (st.last?.kind === 'place' && st.last !== prev.last && (!remote || st.last.by === p)) announce(`${nameOf(st.last.by)} legt die ${st.last.n} auf Platz ${st.last.slot + 1}.`);
  }));

  if (st.phase === 'end') markCelebrated(sid);
  render();
  return () => { shellOff(); offs.forEach((f) => f()); };
}

export { SLOTS };
