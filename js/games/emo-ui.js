// Emoji-Pantomime gegen den Computer (Pantomime): die Bühne mit Oscars Gesten bzw. deinen Emojis,
// die Emoji-Auswahl zum Vorspielen und die Liste der Fehlversuche.
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { nameOf } from '../core/util.js';
import { sfx, haptic } from '../core/sound.js';
import { shake } from '../core/fx.js';
import { addEvent, getSession } from '../core/sync.js';
import { termItems } from '../data/terms.js';
import { emojisFor } from '../cpu/emoji.js';
import { shownBy, catIdOf } from './mime/cpu.js';

const GENERIC = ['❤️', '😂', '😢', '😠', '😱', '🏃', '💤', '🔥', '💧', '👆', '🙌', '🎉', '⬆️', '⬇️', '🔄', '❓'];

// Emojis zum Vorspielen: die des Begriffs, die seiner Kategorie und ein paar allgemeine – bunt gemischt
function paletteFor(R, game) {
  const cid = catIdOf(game, R.cat);
  const own = emojisFor(R.term);
  const set = new Set(own);
  for (const t of termItems(game, [cid || 'all'], 'alle')) { for (const e of emojisFor(t.text)) set.add(e); if (set.size > 34) break; }
  GENERIC.forEach((e) => set.add(e));
  let seed = [...R.term].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  return [...set].map((e) => [e, rnd()]).sort((a, b) => a[1] - b[1]).map(([e]) => e);
}

// Wort-Form mit aufgedeckten Buchstaben: „K _ _ _ e   t _ _ _ _ _“
function wordShape(term, open) {
  return [...term].map((c, i) => (c === ' ' ? '<i class="eg-sp"></i>' : /[a-zäöüß]/i.test(c) ? `<b class="eg-ch${open.has(i) ? ' on' : ''}">${open.has(i) ? esc(c.toUpperCase()) : ''}</b>` : `<b class="eg-ch on">${esc(c)}</b>`)).join('');
}

function stageHTML(R, gs) {
  if (!gs.length) return '<p class="eg-wait">Gleich geht’s los …</p>';
  const open = new Set(gs.filter((g) => g.k === 'letter').map((g) => g.i));
  const parts = [];
  for (const g of gs) {
    if (g.k === 'cat') parts.push(`<span class="eg cat"><span>${esc(g.e || '✨')}</span><small>${esc(R.cat)}</small></span>`);
    else if (g.k === 'e') parts.push(`<span class="eg emo">${esc(g.e)}</span>`);
  }
  const shape = gs.some((g) => g.k === 'shape') ? `<div class="eg-word" aria-label="Wort mit ${open.size} aufgedeckten Buchstaben">${wordShape(R.term, open)}</div>` : '';
  return `<div class="eg-row">${parts.join('')}</div>${shape}`;
}

// Bühne für eine Live-Runde gegen den Computer. Gibt { el, refresh } zurück.
export function cpuStage({ sid, st, p, actor, game = 'mime' }) {
  const R = st.rounds[st.r];
  const r = st.r;
  const cpuName = nameOf(actor === p ? (p === 'jos' ? 'joh' : 'jos') : actor);
  const el = h('div', { class: 'emo-live stack', style: { '--gap': '12px' } });
  const mine = actor === p;
  if (mine) {
    const pal = paletteFor(R, game);
    el.innerHTML = `<p class="soft small center">Dein Begriff: <b>${esc(R.term)}</b> – zeig ihn ${esc(cpuName)} mit Emojis!</p>
      <div class="emo-stage mine" aria-live="polite"></div>
      <div class="emo-pal" role="group" aria-label="Emojis zum Vorspielen">${pal.map((e) => `<button class="emo-key" type="button" data-e="${esc(e)}" aria-label="Emoji ${esc(e)} zeigen">${esc(e)}</button>`).join('')}</div>
      <ul class="emo-tries" aria-live="polite"></ul>`;
    el.querySelector('.emo-pal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-e]');
      if (!b || b.disabled) return;
      const s = getSession(sid);
      if (shownBy(s.evs, r, p).length >= 10) return;
      b.disabled = true;
      sfx.tap(); haptic(8);
      addEvent(sid, 'emo', { r, k: 'e', e: b.dataset.e });
    });
  } else {
    el.innerHTML = `<div class="emo-stage" aria-live="polite"></div>
      <form class="row emo-guess" autocomplete="off"><input class="field grow" maxlength="60" placeholder="Was zeigt ${esc(cpuName)}?" aria-label="Dein Tipp" enterkeyhint="send"><button class="btn primary square" type="submit" aria-label="Tipp abgeben">${icon('send')}</button></form>
      <ul class="emo-tries" aria-live="polite"></ul>`;
    const f = el.querySelector('form');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = f.querySelector('input');
      const g = inp.value.trim();
      if (!g) { inp.focus(); return; }
      inp.value = '';
      sfx.send(); haptic(8);
      addEvent(sid, 'guess', { r, g });
    });
    setTimeout(() => f.querySelector('input')?.focus({ preventScroll: true }), 120);
  }
  let seenTries = 0;
  const refresh = (cur) => {
    const R2 = cur.rounds[r];
    if (!R2) return;
    const s = getSession(sid);
    el.querySelector('.emo-stage').innerHTML = mine
      ? (shownBy(s.evs, r, p).map((d) => `<span class="eg emo">${esc(d.e)}</span>`).join('') || `<p class="eg-wait">Tipp Emojis an – ${esc(cpuName)} schaut zu.</p>`)
      : stageHTML(R2, shownBy(s.evs, r, actor));
    const wrong = R2.guesses.filter((g) => !g.ok);
    el.querySelector('.emo-tries').innerHTML = wrong.slice(-6).reverse().map((g) => `<li>${esc(mine ? `${cpuName}: „${g.g}“?` : `„${g.g}“`)} <span>✗</span></li>`).join('');
    if (wrong.length > seenTries) { seenTries = wrong.length; if (!mine) shake(el.querySelector('.emo-guess'), 6); }
  };
  refresh(st);
  return { el, refresh };
}
