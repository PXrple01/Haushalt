// Cutepresso – Oberfläche: Einstellungen, Start-Karte, Rätselbrett mit Tastatur, Maskottchen mit Sprüchen, Ergebnis.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { mascot, setMood } from '../../art/mascots.js';
import { me, on } from '../../core/store.js';
import { nameOf, other, pick, uid } from '../../core/util.js';
import { handoff, toast, announce, segmented, confirmBox } from '../../core/ui.js';
import { currentTheme, motionOK } from '../../core/theme.js';
import { burst, shake } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession } from '../../core/sync.js';
import { LINES } from '../../data/redewendungen.js';
import { reduce, MAX, LEVELS, couchTurn, keyColors, knownGreens, dayKey, splitLike } from './logic.js';
import { shell, partnerNote, whoSeg, resolveWho, radioCards, resultCard, finale, markCelebrated, waitCard, onReactions, reactionBar, cpuRival } from '../common.js';

const RULES = [
  'Findet die geheime <b>Redewendung</b> in höchstens 6 Versuchen. Wie viele Wörter und Buchstaben sie hat, seht ihr an den Kästchen.',
  '<b class="cp-c g">Grün</b>: Buchstabe steht genau richtig.',
  '<b class="cp-c y">Gelb</b>: kommt in <i>diesem</i> Wort vor, aber an einer anderen Stelle.',
  '<b class="cp-c p">Lila</b>: steckt in der Redewendung, aber in einem <i>anderen</i> Wort.',
  '<b class="cp-c x">Grau</b>: kommt nicht (mehr) vor.',
  'Ein Kästchen antippen, um genau diesen Buchstaben zu ändern. ß schreibt ihr als SS.',
  '<b>Grüne einsetzen</b> trägt alle schon grünen Buchstaben in die Eingabe ein – ihr tippt nur noch die Lücken.',
  'Beide raten dieselbe Redewendung. Wer sie löst und schneller ist, gewinnt die Runde – die Uhr läuft ab „Start“.',
];
const KB = ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', '⏎YXCVBNM⌫'];
const VOWEL = /[AEIOUÄÖÜY]/;

// ---------- Sprüche ----------
function line(cat, ctx, day) {
  let list = LINES[cat] || [];
  if (!day) list = list.filter((l) => !/Mitternacht|Morgen gibt|morgen/i.test(l)) ;
  if (!list.length) list = LINES[cat] || [''];
  return pick(list).replace(/\{n\}/g, ctx.n).replace(/\{o\}/g, ctx.o).replace(/\{t\}/g, ctx.t || '');
}
const fmtTime = (ms) => {
  if (ms == null || !isFinite(ms)) return '–';
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// ---------- Kästchen ----------
function rowHTML(words, colors, o = {}) {
  let k = 0;
  return `<div class="cp-row${o.cls ? ' ' + o.cls : ''}">${words.map((w, wi) => `<span class="cp-word">${[...w].map((c, j) => {
    const col = colors ? colors[wi][j] : '';
    const idx = k++;
    return `<i class="cp-t${c ? ' f' : ''}${col ? ' ' + col : ''}${o.cursor === idx ? ' cur' : ''}${colors && o.flip ? ' flip' : ''}" data-k="${idx}" style="--d:${idx}">${c ? esc(c) : ''}</i>`;
  }).join('')}</span>`).join('')}</div>`;
}
const blankWords = (ans) => ans.map((w) => Array(w.length).fill(''));

// ======================================================================
export function setup(root) {
  const { body, mode, cleanup } = shell({ root, game: 'cutepresso', rules: RULES });
  let kind = 'runden', rounds = 3, level = 'mittel', first = me.get();
  body.innerHTML = `
    <div class="setup stack cp-setup">
      <div class="cp-hero" aria-hidden="true">${rowHTML([['H', 'A', 'L', 'S'], ['Ü', 'B', 'E', 'R'], ['K', 'O', 'P', 'F']], [['g', 'x', 'y', 'g'], ['p', 'g', 'x', 'x'], ['g', 'g', 'y', 'p']])}</div>
      <p class="lead measure">${cpuRival() ? `Du und ${cpuRival().name} ratet gleichzeitig dieselbe Redewendung. Wer schneller löst, holt die Runde – grün, gelb und lila helfen.`
        : mode === 'remote'
        ? 'Ihr ratet beide dieselbe Redewendung – jeder auf seinem Handy. Grün, gelb und lila helfen euch.'
        : 'Ihr ratet nacheinander dieselbe Redewendung. Der andere schaut weg!'}</p>
      <section class="setup-sec stack"><h2 class="setup-h">Was spielen wir?</h2><div data-slot="kind"></div></section>
      <section class="setup-sec stack" data-slot="opts">
        <h2 class="setup-h">Runden</h2><div data-slot="rounds"></div>
        <h2 class="setup-h">Schwierigkeit</h2><div data-slot="level"></div>
      </section>
      ${mode === 'remote' ? '' : '<section class="setup-sec stack"><h2 class="setup-h">Wer fängt an?</h2><div data-slot="first"></div></section>'}
      ${partnerNote(mode)}
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  const opts = body.querySelector('[data-slot="opts"]');
  body.querySelector('[data-slot="kind"]').append(radioCards({
    label: 'Spielart', value: kind,
    options: [
      { value: 'runden', title: 'Runden-Duell', sub: '1, 3 oder 5 zufällige Redewendungen' },
      { value: 'tag', title: 'Redewendung des Tages', sub: 'Jeden Tag eine neue – für euch beide gleich' },
    ],
    onChange: (v) => { kind = v; opts.hidden = v === 'tag'; },
  }));
  body.querySelector('[data-slot="rounds"]').append(segmented({ label: 'Runden', value: rounds, options: [1, 3, 5].map((n) => ({ value: n, label: String(n) })), onChange: (v) => { rounds = Number(v); } }));
  body.querySelector('[data-slot="level"]').append(segmented({ label: 'Schwierigkeit', value: level, options: LEVELS.map((l) => ({ value: l.id, label: l.label })), onChange: (v) => { level = v; } }));
  body.querySelector('[data-slot="first"]')?.append(whoSeg({ label: 'Wer fängt an?', value: first, random: true, onChange: (v) => { first = v; } }));
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    const d = kind === 'tag' ? { day: dayKey(), first: resolveWho(first) } : { seed: uid(12), rounds, level, first: resolveWho(first) };
    const id = createSession('cutepresso', mode, d);
    nav('#/spiel/' + id, { replace: true });
  });
  return cleanup;
}

// ======================================================================
export function play(root, sid) {
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'cutepresso', sid, rules: RULES });
  const remote = mode === 'remote';
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  let view = '';
  let busy = false;
  let draft = null;          // { key, cur: [], pos }
  let shownRows = {};        // key → Anzahl gezeigter Zeilen (für die Dreh-Animation)
  let doneShown = new Set(); // Runden, deren Ergebnis schon bestätigt wurde
  let handed = '';
  let tick = 0;
  let oppOpen = false;      // Gegner-Kästchen aufgeklappt?
  let known = [];          // sicher grüne Buchstaben der aktuellen Runde
  let ro = null;           // hält den Verlauf unten fest, wenn sich die Höhe ändert
  const offs = [];

  // Wer ist dran, welche Runde?
  const active = () => {
    if (remote) return { p, r: st.cur[p] };
    const t = couchTurn(st);
    return t || { p, r: st.rounds };
  };
  const ctx = (q) => ({ n: nameOf(q), o: nameOf(other(q)) });

  // ---------- Maskottchen ----------
  function mascotBox(q, mini = false) {
    const box = h('div', { class: 'cp-buddy' + (mini ? ' mini' : '') });
    box.innerHTML = `${mascot(currentTheme(), 'idle', 'cp-masc')}<p class="cp-say" role="status" aria-live="polite"></p>`;
    box.querySelector('.cp-masc').addEventListener('click', (e) => {
      sfx.heart(); haptic(10);
      burst(e.clientX, e.clientY, { count: 10, emoji: true });
      say(box, Math.random() < .4 ? 'love' : 'poke', 'happy', q);
    });
    return box;
  }
  function say(box, cat, mood, q) {
    if (!box) return;
    const t = box.querySelector('.cp-say');
    t.textContent = line(cat, ctx(q), st.day);
    if (motionOK()) t.animate([{ transform: 'scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    setMood(box.querySelector('.cp-masc'), mood || 'happy', 2200);
    // Kleines Maskottchen beim Raten: Sprechblase schwebt kurz über dem Verlauf und verschwindet wieder
    if (box.classList.contains('mini')) {
      const opp = box.closest('.cp-play')?.querySelector('[data-slot="opp"]');
      if (opp) t.style.top = (opp.offsetTop + opp.offsetHeight + 4) + 'px';
      clearTimeout(box._hide);
      t.classList.remove('gone');
      box._hide = setTimeout(() => t.classList.add('gone'), 3800);
    }
  }

  // ---------- Start-Karte ----------
  function renderReady(q, r) {
    view = `ready:${q}:${r}`;
    const ph = st.list[r];
    const box = h('div', { class: 'stack cp-ready' });
    const buddy = mascotBox(q);
    box.innerHTML = `<div class="phase-head"><h2>${st.day ? 'Redewendung des Tages' : `Runde ${r + 1} von ${st.rounds}`}</h2>
      <p class="soft">${remote ? '' : `${esc(nameOf(q))} ist dran. `}${ph.words.length} ${ph.words.length === 1 ? 'Wort' : 'Wörter'}, ${ph.words.join('').length} Buchstaben. Die Uhr startet mit dem Knopf.</p></div>
      <div class="cp-board cp-preview">${rowHTML(blankWords(ph.words), null)}</div>`;
    box.prepend(buddy);
    if (remote) box.append(oppStatus(r));
    const go = h('button', { class: 'btn primary big block', type: 'button' });
    go.innerHTML = `${icon('sparkle')}<span>Start – die Uhr läuft</span>`;
    go.addEventListener('click', () => { sfx.pop(); haptic(14); go.disabled = true; addEvent(sid, 'start', { p: q, r }); });
    box.append(go);
    body.replaceChildren(box);
    say(buddy, r === 0 ? 'greet' : 'start', 'happy', q);
    fit();
  }

  // ---------- Gegner (Weit weg) ----------
  function oppStatus(r, slim = false) {
    const o = other(p);
    const pr = st.pl[o][r];
    const rows = pr?.rows || [];
    const txt = !pr ? '' : pr.status === 'idle' ? (st.cur[o] < r ? `ist noch bei Runde ${st.cur[o] + 1}` : 'hat noch nicht angefangen')
      : pr.status === 'playing' ? `rät gerade · Versuch ${pr.guesses.length + 1}/${MAX}`
        : pr.status === 'won' ? `hat’s gelöst in ${pr.guesses.length}/${MAX}` : 'hat’s nicht geschafft';
    const minis = `<span class="cp-mini" aria-hidden="true">${rows.map((row) => `<span>${row.flat().map((c) => `<i class="${c}"></i>`).join('')}</span>`).join('')}</span>`;
    if (!slim) {
      const box = h('div', { class: 'cp-opp panel' });
      box.innerHTML = `<span class="cp-opp-name ${o}">${esc(nameOf(o))}</span><span class="cp-opp-txt">${esc(txt)}</span>${minis}`;
      return box;
    }
    // Schmale Leiste beim Raten; die Kästchen des anderen klappen erst beim Antippen auf
    const box = h('button', { class: 'cp-opp panel slim' + (oppOpen && rows.length ? ' open' : ''), type: 'button' });
    box.innerHTML = `<span class="cp-opp-line"><span class="cp-opp-name ${o}">${esc(nameOf(o))}</span><span class="cp-opp-txt">${esc(txt)}</span>${rows.length ? `<span class="cp-opp-more" aria-hidden="true">${oppOpen ? 'zu' : 'Kästchen'}</span>` : ''}</span>${oppOpen && rows.length ? minis : ''}`;
    if (rows.length) box.setAttribute('aria-expanded', String(oppOpen));
    else box.disabled = true;
    box.addEventListener('click', () => { oppOpen = !oppOpen; sfx.tap(); box.replaceWith(oppStatus(r, true)); });
    return box;
  }

  // ---------- Rätselbrett ----------
  const el = {};
  function renderBoard(q, r) {
    view = `board:${q}:${r}`;
    const key = `${q}:${r}`;
    const ph = st.list[r];
    const n = ph.words.join('').length;
    if (!draft || draft.key !== key) draft = { key, cur: Array(n).fill(''), pos: 0 };
    const box = h('div', { class: 'cp-play' });
    box.innerHTML = `
      <div class="cp-top">
        <span class="cp-round">${st.day ? 'Heute' : `Runde ${r + 1}/${st.rounds}`}</span>
        <span class="cp-clock" aria-label="Zeit">${icon('star')}<b>0:00</b></span>
        <button class="btn quiet small cp-giveup" type="button" data-a="giveup" aria-label="Aufgeben">${icon('flag')}<span>Aufgeben</span></button>
      </div>
      <div data-slot="opp"></div>
      <div class="cp-board cp-hist" data-slot="board" aria-label="Bisherige Versuche"></div>
      <div class="cp-bottom">
        <div class="cp-board cp-inbox" data-slot="in"></div>
        <div class="kb cp-kb" data-slot="kb"></div>
      </div>`;
    const buddy = mascotBox(q, true);
    box.querySelector('.cp-top').prepend(buddy);
    if (remote) box.querySelector('.cp-bottom').append(reactionBar(sid));
    Object.assign(el, { box, buddy, board: box.querySelector('[data-slot="board"]'), inbox: box.querySelector('[data-slot="in"]'), kb: box.querySelector('[data-slot="kb"]'), opp: box.querySelector('[data-slot="opp"]'), clock: box.querySelector('.cp-clock b') });
    el.kb.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) press(b.dataset.k);
    });
    el.inbox.addEventListener('click', (e) => {
      if (e.target.closest('[data-a="fill"]')) { fillGreens(); return; }
      const t = e.target.closest('.cp-row.in .cp-t');
      if (!t) return;
      draft.pos = Number(t.dataset.k); sfx.tap(); paintInput();
    });
    box.querySelector('[data-a="giveup"]').addEventListener('click', async () => {
      const ok = await confirmBox({ title: 'Aufgeben?', text: 'Die Runde zählt dann als nicht gelöst.', ok: 'Aufgeben', danger: true });
      if (ok) addEvent(sid, 'giveup', { p: q, r });
    });
    // Verlauf bleibt unten „kleben“, auch wenn sich seine Höhe ändert (z. B. Gegner-Leiste klappt auf)
    el.stick = true;
    el.board.addEventListener('scroll', () => { el.stick = el.board.scrollHeight - el.board.scrollTop - el.board.clientHeight < 12; }, { passive: true });
    ro?.disconnect();
    ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (el.stick) el.board.scrollTop = el.board.scrollHeight; }) : null;
    ro?.observe(el.board);
    body.replaceChildren(box);
    if (remote) el.opp.replaceChildren(oppStatus(r, true));
    paintBoard(q, r, false);
    say(buddy, 'start', 'happy', q);
    fit();
    clock();
  }

  function paintBoard(q, r, animate = true) {
    const pr = st.pl[q][r];
    const ans = st.list[r].words;
    const key = `${q}:${r}`;
    const before = shownRows[key] ?? pr.rows.length;
    // Alte Versuche stehen oben und rutschen nach oben weg; die Eingabe bleibt direkt über der Tastatur
    let html = '';
    pr.guesses.forEach((g, i) => { html += rowHTML(splitLike(g, ans), pr.rows[i], { flip: animate && motionOK() && i >= before }); });
    el.board.innerHTML = html || '<p class="cp-hist-empty">Deine Versuche erscheinen hier – die neuesten unten.</p>';
    known = knownGreens(pr, draft.cur.length);
    el.inbox.innerHTML = pr.status === 'playing'
      ? `<div class="cp-tryline"><p class="cp-try">Versuch ${pr.guesses.length + 1} von ${MAX}</p>${known.some(Boolean) ? `<button class="btn quiet small cp-fill" type="button" data-a="fill">${icon('wand')}<span>Grüne einsetzen</span></button>` : ''}</div>${rowHTML(splitLike(draft.cur, ans), null, { cls: 'in', cursor: draft.pos })}`
      : '';
    const grew = pr.rows.length > before;
    if (grew) el.stick = true;
    if (el.stick) {
      el.board.scrollTo({ top: el.board.scrollHeight, behavior: grew && motionOK() ? 'smooth' : 'auto' });
      // nach der Dreh-Animation sicherheitshalber nochmal ganz nach unten
      if (grew) setTimeout(() => { if (el.stick !== false && el.board.isConnected) el.board.scrollTo({ top: el.board.scrollHeight }); }, 900);
    }
    shownRows[key] = pr.rows.length;
    paintInput();
    paintKeys(pr);
  }
  // Eingabezeile: die Buchstaben stehen im Entwurf an fester Stelle (Lücken möglich)
  function paintInput() {
    const tiles = el.inbox?.querySelectorAll('.cp-row.in .cp-t');
    if (!tiles?.length) return;
    tiles.forEach((t, i) => {
      const c = draft.cur[i] || '';
      t.textContent = c;
      t.classList.toggle('f', !!c);
      t.classList.toggle('kg', !!c && known[i] === c);
      t.classList.toggle('cur', i === draft.pos);
    });
    // Knopf nur aktiv, wenn noch grüne Buchstaben fehlen
    const fill = el.inbox.querySelector('[data-a="fill"]');
    if (fill) fill.disabled = known.every((c, i) => !c || draft.cur[i] === c);
  }

  // Alle sicher grünen Buchstaben in die Eingabe eintragen; Cursor springt in die erste Lücke
  function fillGreens() {
    const a = active();
    const pr = st.pl[a.p]?.[a.r];
    if (!view.startsWith('board:') || pr?.status !== 'playing' || busy) return;
    const put = [];
    known.forEach((c, i) => { if (c && draft.cur[i] !== c) { draft.cur[i] = c; put.push(i); } });
    if (!put.length) return;
    const gap = draft.cur.findIndex((c) => !c);
    if (gap >= 0) draft.pos = gap;
    sfx.pop(); haptic(10);
    paintInput();
    if (motionOK()) put.forEach((i, n) => el.inbox.querySelector(`.cp-row.in .cp-t[data-k="${i}"]`)?.animate([{ transform: 'scale(.6)', opacity: .3 }, { transform: 'scale(1.12)' }, { transform: 'none', opacity: 1 }], { duration: 260, delay: n * 25, easing: 'ease-out', fill: 'backwards' }));
  }
  function paintKeys(pr) {
    const k = keyColors(pr);
    el.kb.innerHTML = KB.map((row) => `<div class="kb-row">${[...row].map((c) => {
      if (c === '⏎') return `<button class="key cp-wide" type="button" data-k="Enter" aria-label="Abschicken">${icon('check')}</button>`;
      if (c === '⌫') return `<button class="key cp-wide" type="button" data-k="Backspace" aria-label="Löschen">${icon('back')}</button>`;
      return `<button class="key${k[c] ? ' ' + k[c] : ''}" type="button" data-k="${c}" aria-label="${c}">${c}</button>`;
    }).join('')}</div>`).join('');
  }

  function press(k) {
    const a = active();
    const pr = st.pl[a.p]?.[a.r];
    if (!view.startsWith('board:') || !pr || pr.status !== 'playing' || busy) return;
    const n = draft.cur.length;
    if (k === 'Enter') return submit(a.p, a.r);
    if (k === 'Backspace') {
      if (draft.cur[draft.pos]) draft.cur[draft.pos] = '';
      else {
        // rückwärts löschen, dabei richtige grüne Buchstaben stehen lassen
        let i = draft.pos - 1;
        while (i >= 0 && known[i] && draft.cur[i] === known[i]) i--;
        if (i >= 0) { draft.pos = i; draft.cur[i] = ''; }
      }
      sfx.tap();
    } else if (/^[A-ZÄÖÜ]$/.test(k)) {
      draft.cur[draft.pos] = k;
      sfx.key();
      const next = draft.cur.findIndex((c, i) => i > draft.pos && !c);
      const any = draft.cur.findIndex((c) => !c);
      draft.pos = next >= 0 ? next : any >= 0 ? any : Math.min(draft.pos + 1, n - 1);
      if (Math.random() < .04) say(el.buddy, 'type', 'happy', a.p);
      const t = el.inbox.querySelector(`.cp-row.in .cp-t[data-k="${draft.cur.lastIndexOf(k)}"]`);
      if (t && motionOK()) t.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 140 });
    } else if (k === 'Left') draft.pos = Math.max(0, draft.pos - 1);
    else if (k === 'Right') draft.pos = Math.min(n - 1, draft.pos + 1);
    haptic(5);
    paintInput();
  }

  function submit(q, r) {
    const ans = st.list[r].words;
    const gap = draft.cur.findIndex((c) => !c);
    const row = el.inbox.querySelector('.cp-row.in');
    const nope = (msg) => { toast(msg, { key: 'game', icon: 'info' }); sfx.bad(); if (row && motionOK()) shake(row, 6); };
    if (gap >= 0) { draft.pos = gap; paintInput(); return nope('Da fehlen noch Buchstaben! 🥺'); }
    const g = draft.cur.join('');
    const words = splitLike(g, ans).map((w) => w.join(''));
    if (words.some((w) => !VOWEL.test(w))) return nope('Jedes Wort braucht mindestens einen Vokal.');
    if (st.pl[q][r].guesses.includes(g)) return nope('Das hattest du schon!');
    sfx.send(); haptic(12);
    draft.cur = draft.cur.map(() => ''); draft.pos = 0;
    addEvent(sid, 'guess', { p: q, r, g });
  }

  // ---------- Uhr ----------
  function clock() {
    clearInterval(tick);
    tick = setInterval(() => {
      if (!el.clock?.isConnected) { clearInterval(tick); return; }
      const a = active();
      const pr = st.pl[a.p]?.[a.r];
      if (pr?.status === 'playing') el.clock.textContent = fmtTime(Date.now() - pr.start);
    }, 500);
  }

  // ---------- Runde vorbei ----------
  function renderDone(q, r, quiet = false) {
    view = `done:${q}:${r}`;
    const ph = st.list[r];
    const pr = st.pl[q][r];
    const box = h('div', { class: 'stack cp-done' });
    const buddy = mascotBox(q);
    const ok = pr.status === 'won';
    box.innerHTML = `<div class="cp-reveal panel ${ok ? 'won' : 'lost'}">
        <p class="cp-kicker">${ok ? `Gelöst in ${pr.guesses.length}/${MAX} · ${fmtTime(pr.end - pr.start)}` : pr.gaveUp ? 'Aufgegeben' : 'Nicht geschafft'}</p>
        <h2 class="cp-phrase">${esc(ph.p)}</h2>
        <p class="cp-mean">Bedeutung: ${esc(ph.m)}</p>
      </div>`;
    box.prepend(buddy);
    if (remote) box.append(oppStatus(r));
    const last = r + 1 >= st.rounds;
    const btn = h('button', { class: 'btn primary big block', type: 'button' });
    btn.innerHTML = `${icon('next')}<span>${st.phase === 'end' ? 'Zum Ergebnis' : remote ? 'Nächste Runde' : 'Weiter'}</span>`;
    btn.addEventListener('click', () => { sfx.pop(); doneShown.add(`${q}:${r}`); render(); });
    if (!(remote && last && st.phase !== 'end')) box.append(btn);
    else box.append(waitCard(`Warte auf ${nameOf(other(p))}`, 'Dann seht ihr, wer gewonnen hat.'));
    body.replaceChildren(box);
    if (!quiet) say(buddy, ok ? (pr.end - pr.start < 60000 ? 'winfast' : 'win') : 'lose', ok ? 'cheer' : 'sad', q);
  }

  // ---------- Ende ----------
  function renderEnd() {
    view = 'end';
    clearInterval(tick);
    const w = st.winner;
    const title = st.aborted ? 'Partie beendet' : w === 'draw' ? 'Unentschieden!' : remote ? (w === p ? 'Gewonnen!' : `${nameOf(w)} gewinnt!`) : `${nameOf(w)} gewinnt!`;
    const res = (q, r) => { const x = st.pl[q][r]; return x.status === 'won' ? `${x.guesses.length}/${MAX} · ${fmtTime(x.end - x.start)}` : x.status === 'lost' ? '✗' : '–'; };
    const card = resultCard({
      winner: w, title, aborted: st.aborted, sad: remote && w !== p && w !== 'draw',
      lines: st.aborted ? [`${esc(nameOf(st.abortBy))} hat die Partie beendet.`]
        : st.rounds > 1 ? [`${esc(nameOf('jos'))}: ${st.wins.jos} · ${esc(nameOf('joh'))}: ${st.wins.joh}`] : [],
      rematchLabel: 'Nochmal spielen',
      onRematch: () => {
        const d = st.day ? { seed: uid(12), rounds: 3, level: 'mittel', first: other(st.first) } : { seed: uid(12), rounds: st.rounds, level: st.level, first: other(st.first) };
        const id = createSession('cutepresso', mode, d); nav('#/spiel/' + id, { replace: true });
      },
    });
    const list = h('div', { class: 'cp-sum stack' });
    list.innerHTML = st.list.map((ph, r) => `<div class="cp-sum-item panel">
        <p class="cp-phrase small">${esc(ph.p)}</p><p class="soft small">${esc(ph.m)}</p>
        <p class="cp-sum-res"><span class="jos${st.results[r] === 'jos' ? ' win' : ''}">${esc(nameOf('jos'))}: ${res('jos', r)}</span>
        <span class="joh${st.results[r] === 'joh' ? ' win' : ''}">${esc(nameOf('joh'))}: ${res('joh', r)}</span></p></div>`).join('');
    body.replaceChildren(card, list);
  }

  // ---------- Was zeigen? ----------
  async function render() {
    if (busy) return;
    const upd = (key, fn) => { if (view === key) fn(true); else fn(false); };
    if (st.aborted) { if (view !== 'end') renderEnd(); return; }
    if (remote) {
      // gerade beendete eigene Runde zuerst zeigen (mit Bedeutung), dann weiter
      const r0 = st.cur[p] - 1;
      if (r0 >= 0 && !doneShown.has(`${p}:${r0}`)) { upd(`done:${p}:${r0}`, (same) => renderDone(p, r0, same)); return; }
      if (st.phase === 'end') { if (view !== 'end') renderEnd(); return; }
      const r = st.cur[p];
      if (r >= st.rounds) { if (view !== 'wait') { view = 'wait'; body.replaceChildren(waitCard(`Warte auf ${nameOf(other(p))}`, 'Dann seht ihr, wer gewonnen hat.')); } return; }
      const pr = st.pl[p][r];
      if (pr.status === 'idle') {
        if (view === `ready:${p}:${r}`) body.querySelector('.cp-opp')?.replaceWith(oppStatus(r));
        else renderReady(p, r);
        return;
      }
      if (view !== `board:${p}:${r}`) { renderBoard(p, r); return; }
      el.opp.replaceChildren(oppStatus(r, true));
      paintBoard(p, r);
      return;
    }
    // Nebeneinander: wer gerade fertig wurde, sieht zuerst die Auflösung
    const L = st.last;
    if (L && (L.kind === 'guess' || L.kind === 'giveup') && ['won', 'lost'].includes(st.pl[L.by][L.r]?.status) && !doneShown.has(`${L.by}:${L.r}`)) {
      upd(`done:${L.by}:${L.r}`, (same) => renderDone(L.by, L.r, same));
      return;
    }
    if (st.phase === 'end') { if (view !== 'end') renderEnd(); return; }
    const a = active();
    const pr = st.pl[a.p][a.r];
    if (pr.status === 'idle') {
      if (handed !== `${a.p}:${a.r}`) {
        busy = true;
        view = 'handoff';
        body.replaceChildren();
        await handoff({ to: a.p, kicker: st.day ? 'Redewendung des Tages' : `Runde ${a.r + 1} von ${st.rounds}`, title: `${nameOf(a.p)} ist dran`, text: `${nameOf(other(a.p))}, nicht aufs Handy schauen!`, button: `Ich bin ${nameOf(a.p)} – los!` });
        busy = false;
        handed = `${a.p}:${a.r}`;
      }
      if (view !== `ready:${a.p}:${a.r}`) renderReady(a.p, a.r);
      return;
    }
    if (view !== `board:${a.p}:${a.r}`) { renderBoard(a.p, a.r); return; }
    paintBoard(a.p, a.r);
  }

  // Reaktionen auf neue Ereignisse (Sprüche, Feier)
  function react(prev, cur) {
    const L = cur.last;
    if (!L || L === prev.last || L.id === prev.last?.id) return;
    const mineBoard = (!remote || L.by === p) && (view === `board:${L.by}:${L.r}` || view === `done:${L.by}:${L.r}`);
    if (L.kind === 'guess' && mineBoard) {
      const pr = cur.pl[L.by][L.r];
      const row = pr.rows.at(-1).flat();
      const cnt = (c) => row.filter((x) => x === c).length;
      if (L.won) {
        sfx.win(); haptic([20, 40, 60]);
        const c = centerOf(body);
        burst(c.x, c.y, { count: 36, emoji: true });
        announce('Gelöst!');
      } else if (pr.status === 'lost') { sfx.lose(); }
      else {
        if (!view.startsWith('board:')) return;
        if (cnt('g') >= row.length * .6) say(el.buddy, 'goodrow', 'cheer', L.by);
        else if (cnt('g')) say(el.buddy, 'green', 'happy', L.by);
        else if (cnt('p')) say(el.buddy, 'purple', 'shock', L.by);
        else if (cnt('y')) say(el.buddy, 'yellow', 'happy', L.by);
        else say(el.buddy, 'miss', 'sad', L.by);
        if (cnt('g')) sfx.good(); else sfx.flip();
      }
    }
    if (remote && L.by !== p && (L.kind === 'guess' || L.kind === 'giveup')) {
      const o = cur.pl[L.by][L.r];
      if (o.status === 'won' && view.startsWith('board:') && cur.pl[p][L.r]?.status === 'playing') { say(el.buddy, 'oppahead', 'shock', p); toast(`${nameOf(L.by)} hat die Redewendung gelöst!`, { key: 'opp', icon: 'sparkle' }); }
    }
    if (remote && L.kind === 'start' && L.by !== p) toast(`${nameOf(L.by)} hat losgelegt!`, { key: 'opp', icon: 'sparkle' });
  }

  // ---------- Kachelgröße ----------
  function fit() {
    const boards = [...body.querySelectorAll('.cp-board')];
    if (!boards.length) return;
    const a = active();
    const ans = st.list[Math.min(a.r, st.rounds - 1)]?.words || [];
    const W = (boards.at(-1).clientWidth || 340) - 4;
    const L = ans.join('').length, n = ans.length;
    let size = Math.floor((W - (L - n) * 3 - (n - 1) * 12) / Math.max(L, 1));
    let wrap = false;
    if (size < 24) { wrap = true; const mw = Math.max(...ans.map((w) => w.length)); size = Math.min(34, Math.floor((W - (mw - 1) * 3) / mw)); }
    for (const b of boards) { b.style.setProperty('--cp-t', Math.min(size, 46) + 'px'); b.classList.toggle('wrap', wrap); }
    // Spielfläche genau so hoch wie der Bildschirm: Versuche scrollen in sich, Eingabe + Tastatur bleiben unten
    const play = body.querySelector('.cp-play');
    if (play) {
      const top = play.getBoundingClientRect().top + scrollY;
      const vh = window.visualViewport?.height || innerHeight;
      // Abstände darunter mitrechnen (z. B. Rand unten fürs iPhone), sonst ist die Seite ein Stück zu lang und verrutscht
      let below = 0;
      for (let n = play; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        below += parseFloat(cs.marginBottom) || 0;
        if (n !== play) below += (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
      }
      play.style.height = Math.max(400, Math.floor(vh - top - below)) + 'px';
      if (scrollY > 0 && top + 400 + below <= vh) scrollTo(0, 0);
      if (el.board) { el.stick = true; el.board.scrollTo({ top: el.board.scrollHeight }); }
    }
  }
  const onResize = () => fit();
  addEventListener('resize', onResize);
  offs.push(() => removeEventListener('resize', onResize));

  // ---------- Tastatur am Computer ----------
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !view.startsWith('board:') || e.target.matches?.('input, textarea')) return;
    if (e.key === 'Enter' || e.key === 'Backspace') { e.preventDefault(); press(e.key); return; }
    if (e.key === 'ArrowLeft') { press('Left'); return; }
    if (e.key === 'ArrowRight') { press('Right'); return; }
    if (e.key === 'ß') { press('S'); press('S'); return; }
    const k = e.key.toUpperCase();
    if (/^[A-ZÄÖÜ]$/.test(k)) press(k);
  };
  document.addEventListener('keydown', onKey);
  offs.push(() => document.removeEventListener('keydown', onKey));

  let shown = st;
  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = shown;
    st = compute(); shown = st;
    render().then(() => react(prev, st));
    if (st.phase === 'end' && prev.phase !== 'end' && !st.aborted) setTimeout(() => finale(sid, { winner: st.winner, iWon: st.winner === p, couch: !remote }), 900);
    else if (st.aborted && !prev.aborted && st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' });
  }));
  offs.push(onReactions(sid));

  // Beim Öffnen: schon fertige Runden nicht noch einmal einzeln zeigen
  for (const q of ['jos', 'joh']) for (let r = 0; r < st.rounds; r++) if (['won', 'lost'].includes(st.pl[q][r]?.status) && (remote ? r < st.cur[p] - 1 || q !== p : true)) doneShown.add(`${q}:${r}`);
  if (!remote) handed = '';
  if (st.phase === 'end') markCelebrated(sid);
  render();

  return () => { clearInterval(tick); ro?.disconnect(); shellOff(); offs.forEach((f) => f()); };
}
