// Super-Tic-Tac-Toe – Oberfläche: neun kleine Felder in einem großen. Eure Zeichen sind eure Herzhälften.
// Ein Funke fliegt vom gesetzten Kästchen zum Feld, in dem der andere jetzt spielen muss.
import { h, esc, centerOf } from '../../core/dom.js';
import { icon } from '../../art/icons.js';
import { HEART } from '../../art/heart.js';
import { me, on } from '../../core/store.js';
import { nameOf, other } from '../../core/util.js';
import { announce, toast, confirmBox } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, ring } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { createSession, addEvent, getSession } from '../../core/sync.js';
import { reduce, legal, LINES } from './logic.js';
import { shell, partnerNote, whoSeg, resolveWho, turnBanner, resultCard, finale, markCelebrated, reactionBar, onReactions, cpuRival } from '../common.js';

const RULES = [
  'Neun kleine Tic-Tac-Toe-Felder bilden ein großes. Eure Zeichen sind eure Herzhälften.',
  'Wo du in einem kleinen Feld setzt, schickt den anderen ins passende Feld: Kästchen oben rechts → als Nächstes im Feld oben rechts.',
  'Ist dieses Feld schon gewonnen oder voll, darf der andere frei wählen.',
  'Drei in einer Reihe gewinnen ein kleines Feld. Drei gewonnene Felder in einer Reihe gewinnen das Spiel.',
  'Geht gar nichts mehr, gewinnt, wer mehr kleine Felder hat.',
];
const POS = ['oben links', 'oben Mitte', 'oben rechts', 'Mitte links', 'Mitte', 'Mitte rechts', 'unten links', 'unten Mitte', 'unten rechts'];
export const mark = (p, cls = '') => p === 'jos'
  ? `<svg class="tt-mk jos ${cls}" viewBox="6 8 142 204" aria-hidden="true"><path pathLength="1" d="${HEART.left}"/></svg>`
  : `<svg class="tt-mk joh ${cls}" viewBox="92 8 142 204" aria-hidden="true"><path pathLength="1" d="${HEART.right}"/></svg>`;

// ======================================================================
export function setup(root) {
  const p = me.get();
  const { body, mode, cleanup } = shell({ root, game: 'ttt', rules: RULES });
  let first = p;
  const hero = Array.from({ length: 9 }, (_, b) => `<span class="tth-b${b === 4 ? ' on' : ''}">${Array.from({ length: 9 }, (_, c) => {
    const m = { '0:0': 'jos', '0:4': 'joh', '2:2': 'jos', '4:4': 'jos', '4:0': 'joh', '6:6': 'joh', '8:8': 'jos', '4:8': 'joh' }[`${b}:${c}`];
    return `<i>${m ? mark(m) : ''}</i>`;
  }).join('')}</span>`).join('');
  body.innerHTML = `
    <div class="setup stack">
      <div class="tt-hero" aria-hidden="true">${hero}</div>
      <p class="lead measure">${cpuRival() ? `Tic-Tac-Toe, nur größer: Jeder Zug bestimmt, wo der andere weiterspielen muss. ${cpuRival().name} zieht nach dir, du siehst jeden Zug.` : mode === 'remote'
        ? 'Tic-Tac-Toe, nur größer: Jeder Zug bestimmt, wo der andere weiterspielen muss. Ihr zieht abwechselnd am eigenen Handy.'
        : 'Tic-Tac-Toe, nur größer: Jeder Zug bestimmt, wo der andere weiterspielen muss. Ihr zieht abwechselnd auf einem Handy.'}</p>
      <section class="setup-sec stack"><h2 class="setup-h">Wer fängt an?</h2><div data-slot="first"></div></section>
      ${partnerNote(mode)}
      <button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>
    </div>`;
  body.querySelector('[data-slot="first"]').append(whoSeg({ label: 'Wer fängt an?', value: first, random: true, onChange: (v) => { first = v; } }));
  body.querySelector('[data-a="start"]').addEventListener('click', () => {
    sfx.pop(); haptic(12);
    const id = createSession('ttt', mode, { first: resolveWho(first) });
    nav('#/spiel/' + id, { replace: true });
  });
  return cleanup;
}

// ======================================================================
export function play(root, sid) {
  const p = me.get();
  const { body, mode, cleanup: shellOff } = shell({ root, game: 'ttt', sid, rules: RULES });
  const remote = mode === 'remote';
  const compute = () => { const s = getSession(sid); return reduce(s.meta, s.evs); };
  let st = compute();
  let lastMove = null; // Nebeneinander: Rückgängig
  const offs = [];

  const box = h('div', { class: 'tt-play stack', style: { '--gap': '14px' } });
  const turn = turnBanner();
  box.append(turn);
  const big = h('div', { class: 'tt-big', role: 'grid', 'aria-label': 'Spielfeld' });
  big.innerHTML = Array.from({ length: 9 }, (_, b) => `
    <div class="tt-b" data-b="${b}" role="row" aria-label="Feld ${POS[b]}">
      ${Array.from({ length: 9 }, (_, c) => `<button class="tt-c" type="button" role="gridcell" data-b="${b}" data-c="${c}" aria-label="Feld ${POS[b]}, Kästchen ${POS[c]}, frei"></button>`).join('')}
      <span class="tt-won" aria-hidden="true"></span>
      <svg class="tt-line" viewBox="0 0 3 3" aria-hidden="true"><path pathLength="1" d=""/></svg>
    </div>`).join('') + '<svg class="tt-bigline" viewBox="0 0 3 3" aria-hidden="true"><path pathLength="1" d=""/></svg>';
  const tally = h('div', { class: 'tt-tally' });
  const foot = h('div', { class: 'stack', style: { '--gap': '12px' } });
  box.append(big, tally, foot);
  body.replaceChildren(box);
  const cells = [...big.querySelectorAll('.tt-c')];
  const cellAt = (b, c) => cells[b * 9 + c];
  const boardEl = (b) => big.querySelector(`.tt-b[data-b="${b}"]`);
  const lineD = (l) => { const [a, , c] = LINES[l]; const xy = (i) => [i % 3 + .5, Math.floor(i / 3) + .5]; const A = xy(a), C = xy(c); return `M${A[0]} ${A[1]} L${C[0]} ${C[1]}`; };

  function paint() {
    const mine = remote ? st.turn === p : true;
    const playing = st.phase === 'play';
    for (let b = 0; b < 9; b++) {
      const bEl = boardEl(b);
      const res = st.boards[b];
      const active = playing && !res && (st.force == null || st.force === b);
      bEl.className = `tt-b${active ? ' active ' + st.turn : ''}${res ? ' done ' + res : ''}`;
      const won = bEl.querySelector('.tt-won');
      if (res && res !== 'draw' && !won.dataset.p) { won.dataset.p = res; won.innerHTML = mark(res, 'big'); }
      if (!res && won.dataset.p) { delete won.dataset.p; won.innerHTML = ''; }
      const ln = bEl.querySelector('.tt-line path');
      ln.setAttribute('d', st.lines[b] != null ? lineD(st.lines[b]) : '');
      for (let c = 0; c < 9; c++) {
        const el = cellAt(b, c);
        const v = st.cells[b][c];
        if (v && el.dataset.p !== v) { el.dataset.p = v; el.innerHTML = mark(v); }
        if (!v && el.dataset.p) { delete el.dataset.p; el.innerHTML = ''; }
        const can = mine && legal(st, b, c);
        el.disabled = !can;
        el.classList.toggle('last', st.last?.b === b && st.last?.c === c);
        el.setAttribute('aria-label', `Feld ${POS[b]}, Kästchen ${POS[c]}, ${v ? nameOf(v) : can ? 'frei' : 'gesperrt'}`);
      }
    }
    const bl = big.querySelector('.tt-bigline path');
    bl.setAttribute('d', st.line != null ? lineD(st.line) : '');
    big.classList.toggle('over', st.phase === 'end');
    tally.innerHTML = `<span class="jos">${mark('jos')}<b>${esc(nameOf('jos'))}</b><i class="tnum">${st.won.jos}</i></span><span class="tt-tl">Felder</span><span class="joh"><i class="tnum">${st.won.joh}</i><b>${esc(nameOf('joh'))}</b>${mark('joh')}</span>`;
    if (playing) {
      const who = remote && st.turn === p ? 'Du bist dran' : remote ? `${nameOf(st.turn)} ist dran` : `${nameOf(st.turn)} ist dran`;
      const where = st.force == null ? 'Freie Wahl: irgendein offenes Feld' : `Spiel im Feld ${POS[st.force]}`;
      turn.set(st.turn, who, remote && st.turn !== p ? 'Warte auf den Zug' : where);
    }
    turn.hidden = !playing;
  }

  function renderFoot() {
    foot.replaceChildren();
    if (st.phase === 'end') { renderEnd(); return; }
    const row = h('div', { class: 'row center wrap' });
    if (!remote && lastMove) {
      const u = h('button', { class: 'btn small quiet', type: 'button' });
      u.innerHTML = `${icon('undo')}<span>Rückgängig</span>`;
      u.addEventListener('click', () => { const id = lastMove; lastMove = null; sfx.whoosh(); addEvent(sid, 'undo', { id }); });
      row.append(u);
    }
    const g = h('button', { class: 'btn small quiet', type: 'button' });
    g.innerHTML = `${icon('flag')}<span>${remote ? 'Aufgeben' : `${esc(nameOf(st.turn))} gibt auf`}</span>`;
    g.addEventListener('click', async () => {
      const who = remote ? p : st.turn;
      const ok = await confirmBox({ title: remote ? 'Aufgeben?' : `${nameOf(who)} gibt auf?`, text: `Dann gewinnt ${nameOf(other(who))}.`, ok: 'Aufgeben', danger: true });
      if (ok) addEvent(sid, 'giveup', { p: who });
    });
    row.append(g);
    foot.append(row);
    if (remote) foot.append(reactionBar(sid));
  }

  function renderEnd() {
    const w = st.winner;
    const title = st.aborted ? 'Partie beendet' : w === 'draw' ? 'Unentschieden!' : remote && w === p ? 'Gewonnen!' : `${nameOf(w)} gewinnt!`;
    const how = st.aborted ? `${esc(nameOf(st.abortBy))} hat die Partie beendet.`
      : st.gaveUp ? `${esc(nameOf(st.gaveUp))} hat aufgegeben.`
      : st.line != null ? 'Drei Felder in einer Reihe!'
      : w === 'draw' ? `Alle Felder entschieden – ${st.won.jos} : ${st.won.joh}.`
      : `Kein Zug mehr möglich – mehr Felder gewonnen (${st.won.jos} : ${st.won.joh}).`;
    foot.append(resultCard({
      winner: w, title, aborted: st.aborted, sad: remote && w !== p && w !== 'draw', game: 'ttt', lines: [how],
      onRematch: () => { const id = createSession('ttt', mode, { first: other(st.first) }); nav('#/spiel/' + id, { replace: true }); },
    }));
  }

  // Funke: vom gesetzten Kästchen zum nächsten Pflichtfeld
  function spark(from, to, p_) {
    if (!motionOK() || !from || !to) return;
    const a = centerOf(from), b = centerOf(to);
    const s = h('div', { class: `tt-spark ${p_}`, 'aria-hidden': 'true' });
    s.style.left = a.x + 'px'; s.style.top = a.y + 'px';
    document.body.append(s);
    const mx = (a.x + b.x) / 2 + (b.y - a.y) * .25, my = (a.y + b.y) / 2 - (b.x - a.x) * .25;
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${mx - a.x}px), calc(-50% + ${my - a.y}px)) scale(1.2)`, opacity: 1, offset: .45 },
      { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(.6)`, opacity: 0 },
    ], { duration: 520, easing: 'cubic-bezier(.45,0,.25,1)' }).onfinish = () => s.remove();
  }

  big.addEventListener('click', (e) => {
    const c = e.target.closest('.tt-c');
    if (!c || c.disabled) return;
    const b = +c.dataset.b, k = +c.dataset.c;
    if (!legal(st, b, k) || (remote && st.turn !== p)) return;
    haptic(10);
    const ev = addEvent(sid, 'move', { b, c: k });
    if (!remote && ev) lastMove = ev.id;
  });

  function react(prev) {
    const l = st.last;
    if (!l || l === prev.last || l.kind !== 'move') return;
    const cell = cellAt(l.b, l.c);
    sfx.pop();
    if (l.decided && l.decided !== 'draw') {
      const c = centerOf(boardEl(l.b));
      setTimeout(() => { sfx.stamp(); haptic([20, 30, 20]); burst(c.x, c.y, { count: 18, colors: l.decided === 'jos' ? ['#FF5FA8', '#FFB3D9', '#fff'] : ['#8B5CFF', '#B996FF', '#47E5FF'] }); }, motionOK() ? 260 : 0);
      announce(`${nameOf(l.decided)} gewinnt das Feld ${POS[l.b]}.`);
    } else if (l.decided === 'draw') sfx.flip();
    if (st.phase === 'play') {
      if (st.force != null) spark(cell, boardEl(st.force), l.by);
      else big.querySelectorAll('.tt-b.active').forEach((el) => { if (motionOK()) el.animate([{ filter: 'brightness(1.25)' }, { filter: 'none' }], { duration: 600 }); });
      if (!remote || l.by !== p) announce(`${nameOf(l.by)} setzt: Feld ${POS[l.b]}, Kästchen ${POS[l.c]}. ${st.force == null ? 'Freie Wahl.' : `Weiter im Feld ${POS[st.force]}.`}`);
      if (remote && st.turn === p) { sfx.join(); haptic(12); }
    }
  }

  function bigWin() {
    if (st.line == null) return;
    const [a, , c] = LINES[st.line];
    const A = centerOf(boardEl(a)), C = centerOf(boardEl(c));
    setTimeout(() => {
      ring((A.x + C.x) / 2, (A.y + C.y) / 2, { color: currentTheme() === 'lila' ? '#47E5FF' : '#fff', r1: 260, width: 8 });
    }, motionOK() ? 500 : 0);
  }

  offs.push(on('session', (d) => {
    if (d.id !== sid) return;
    const prev = st;
    st = compute();
    if (st.moves < prev.moves) lastMove = null;
    paint();
    react(prev);
    if (st.phase === 'end' && prev.phase !== 'end') {
      renderFoot();
      bigWin();
      if (!st.aborted) setTimeout(() => finale(sid, { winner: st.winner, iWon: st.winner === p, couch: !remote }), 900);
      else if (st.abortBy !== p) toast(`${nameOf(st.abortBy)} hat die Partie beendet.`, { key: 'game', icon: 'flag' });
      return;
    }
    renderFoot();
  }));
  offs.push(onReactions(sid));

  if (st.phase === 'end') markCelebrated(sid);
  paint();
  renderFoot();
  return () => { shellOff(); offs.forEach((f) => f()); };
}
