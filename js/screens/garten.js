// Euer Garten: jede Blume ist ein Tag, an dem ihr gespielt habt (das erste Spiel des Tages bestimmt die Blume,
// ein Herzblatt heißt: ihr wart beide da). Dazu Oscar in seinen Sachen und mit seiner Laune,
// welches Meilenstein-Teil als Nächstes kommt und welches Spiel welche Blume pflanzt.
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { mascot, setMood, itemArt } from '../art/mascots.js';
import { flowerSVG, flowerOf, FLOWERS } from '../art/flowers.js';
import { on } from '../core/store.js';
import { nameOf, pick } from '../core/util.js';
import { currentTheme } from '../core/theme.js';
import { buildScene } from '../core/scene.js';
import { sfx, haptic } from '../core/sound.js';
import { burst } from '../core/fx.js';
import { goBack, nav } from '../core/router.js';
import { setWhere } from '../core/net.js';
import { garden, giftPoints, oscarMood } from '../core/garden.js';
import { flowerDays } from '../core/garden-logic.js';
import { ITEMS } from '../core/wardrobe-logic.js';
import { look, wardrobe, pending, poke } from '../core/wardrobe.js';
import { isNight } from '../core/night.js';
import { GAMES, gameTitle } from '../games/info.js';

const MOOD = {
  purr: { say: 'Ihr wart heute beide da. *schnurr* 💗', txt: 'Oscar schnurrt: Ihr habt heute beide gespielt.' },
  happy: { say: 'Ich pass auf eure Blumen auf!', txt: 'Oscar ist gut gelaunt: In den letzten zwei Tagen war jemand da.' },
  sulk: { say: 'Hmpf. Zwei Tage kein Spiel … 😾', txt: 'Oscar ist beleidigt: Seit zwei Tagen hat niemand gespielt oder geschrieben.' },
  sleep: { say: 'Zzz … 💤', txt: 'Oscar schläft. Ab 6 Uhr ist er wieder wach.' },
};
const MS = ITEMS.filter((x) => x.src === 'ms').sort((a, b) => a.at - b.at);
const POKE = ['*schnurr*', 'Steht mir, oder? 😼', 'Mehr Blumen! 🌷', 'Ihr zwei seid süß 🥰', '*kopfstups*'];
const fmtDay = (d) => new Date(`${d}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
const fmtMonth = (d) => new Date(`${d}T12:00`).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const whoOf = (w) => (w === 3 ? 'ihr beide' : w === 1 ? nameOf('jos') : nameOf('joh'));
const hurdles = (n) => `${n} ${n === 1 ? 'Hürde' : 'Hürden'}`;

export function mount(root) {
  buildScene(currentTheme());
  setWhere('lobby');
  const s = h('section', { class: 'screen gdn stack' });
  root.append(s);

  function render() {
    const G = garden();
    const days = flowerDays(G.days);
    const night = isNight();
    const mood = night ? 'sleep' : oscarMood();
    const pts = giftPoints();
    const W = wardrobe();
    const nParts = Object.keys(W.own).length;
    const nx = MS.find((x) => pts < x.at) || null;
    const pk = pending().length;
    const hearts = days.filter((d) => G.days[d].w === 3).length;
    // Blumen nach Monaten
    let beds = '';
    let month = '';
    for (const d of days) {
      const m = d.slice(0, 7);
      if (m !== month) { beds += `${month ? '</div>' : ''}<h3 class="gdn-month">${esc(fmtMonth(d))}</h3><div class="gdn-row">`; month = m; }
      const e = G.days[d];
      const f = flowerOf(e.g);
      beds += `<button class="gdn-f" type="button" data-d="${d}" aria-label="${esc(`${fmtDay(d)}: ${f.name} von ${gameTitle(e.g)}, ${whoOf(e.w)}`)}">${flowerSVG(e.g, { both: e.w === 3 })}</button>`;
    }
    if (month) beds += '</div>';
    const prev = nx ? MS[MS.indexOf(nx) - 1]?.at || 0 : 0;
    const share = nx ? Math.max(0, Math.min(1, (pts - prev) / (nx.at - prev))) : 1;
    s.innerHTML = `
      <header class="g-top">
        <button class="iconbtn" type="button" data-a="back" aria-label="Zur Lobby">${icon('back')}</button>
        <div class="g-head"><h1 class="g-title">Euer Garten</h1></div>
        <span class="slot" aria-hidden="true"></span>
      </header>
      <div class="gdn-hero m-${mood}">
        <button class="gdn-oscar" type="button" data-a="oscar" aria-label="Oscar antippen">${mascot('kuro', mood === 'happy' ? 'idle' : mood, 'gdn-masc live', { look: look({ live: true }), base: mood === 'happy' ? 'idle' : mood })}</button>
        <div class="gdn-say bubble" role="status">${esc(MOOD[mood].say)}</div>
        <ul class="gdn-chips">
          <li><b class="tnum">${days.length}</b> ${days.length === 1 ? 'Blume' : 'Blumen'}</li>
          <li><b class="tnum">${hearts}</b> ${hearts === 1 ? 'Herzblatt' : 'Herzblätter'}</li>
          <li><b class="tnum">${nParts}</b> ${nParts === 1 ? 'Teil' : 'Teile'}</li>
        </ul>
      </div>
      <section class="panel gdn-bed" aria-label="Eure Blumen">
        ${days.length ? beds : `<p class="gdn-empty">${flowerSVG('hangman', { cls: 'sprout-big' })}<span>Noch keine Blume. Spielt etwas zusammen – dann wächst hier eure erste.</span></p>`}
        <p class="gdn-info" data-slot="info" aria-live="polite">${days.length ? 'Tippt eine Blume an: Wann war das, und was habt ihr gespielt?' : ''}</p>
      </section>
      <section class="panel gdn-gifts stack">
        <h2 class="gdn-h">Oscars Schrank</h2>
        <p class="soft">Für eure Tages-Hürden (Himmelhüpfer, Kuschelblock, Glöckchenregen, Flatterherz) gibt’s Meilenstein-Teile – ihr sammelt zusammen. Dazu bringt die Brieftaube Pakete, und in Oscars Laden gibt’s jeden Tag Neues.</p>
        <div class="gdn-next">
          ${nx ? `<div class="gdn-nx"><span class="gdn-gift">${itemArt(nx.id, 'sil')}</span><p><b>${hurdles(pts)}</b> geschafft · noch <b>${hurdles(nx.at - pts)}</b> bis: ${esc(nx.name)}</p></div>` : `<p><b>${hurdles(pts)}</b> geschafft – alle Meilensteine erreicht! 👑</p>`}
          <div class="gdn-bar" role="progressbar" aria-label="Weg zum nächsten Meilenstein" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(share * 100)}"><i style="width:${(share * 100).toFixed(1)}%"></i></div>
        </div>
        <button class="btn primary" type="button" data-a="schrank"><span aria-hidden="true">${pk ? '📦' : '🧥'}</span> ${pk ? `Zum Schrank – ${pk} ${pk === 1 ? 'Paket wartet' : 'Pakete warten'}` : 'Zum Schrank'}</button>
      </section>
      <section class="panel gdn-legend stack">
        <h2 class="gdn-h">Welches Spiel pflanzt welche Blume?</h2>
        <p class="soft">Das erste Spiel des Tages bestimmt die Blume. Habt ihr beide gespielt, wächst ein Herzblatt dran.</p>
        <ul class="gdn-leg">${Object.keys(FLOWERS).filter((g) => GAMES[g]).map((g) => `<li>${flowerSVG(g)}<span><b>${esc(FLOWERS[g].name)}</b>${esc(gameTitle(g))}</span></li>`).join('')}</ul>
      </section>
      <section class="panel gdn-moods stack">
        <h2 class="gdn-h">Oscars Laune</h2>
        <ul class="gdn-ml">
          ${['purr', 'happy', 'sulk', 'sleep'].map((m) => `<li class="${m === mood ? 'now' : ''}">${mascot('kuro', m === 'happy' ? 'idle' : m, 'gdn-ml-m')}<span>${esc(MOOD[m].txt)}</span></li>`).join('')}
        </ul>
      </section>`;
  }
  render();

  s.addEventListener('click', (e) => {
    const f = e.target.closest('.gdn-f');
    if (f) {
      const d = f.dataset.d;
      const g = garden().days[d];
      if (!g) return;
      sfx.tap(); haptic(6);
      s.querySelectorAll('.gdn-f.on').forEach((x) => x.classList.remove('on'));
      f.classList.add('on');
      s.querySelector('[data-slot="info"]').innerHTML = `<b>${esc(fmtDay(d))}</b> · ${esc(flowerOf(g.g).name)} von ${esc(gameTitle(g.g))} · ${esc(whoOf(g.w))}${g.w === 3 ? ' 💗' : ''}`;
      return;
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'back') { sfx.tap(); goBack('#/lobby'); }
    else if (a === 'schrank') { sfx.pop(); haptic(10); nav('#/schrank', { origin: e.target.closest('[data-a]') }); }
    else if (a === 'oscar') {
      poke();
      const m = s.querySelector('.gdn-masc');
      const r = m.getBoundingClientRect();
      const mood = isNight() ? 'sleep' : oscarMood();
      setMood(m, mood === 'sleep' ? 'happy' : 'cheer', 1400);
      burst(r.left + r.width / 2, r.top + r.height * .3, { count: 14, emoji: true });
      sfx.meow(); haptic(10);
      s.querySelector('.gdn-say').textContent = mood === 'sulk' ? pick(['Hmpf. 😾', 'Na gut … ein bisschen streicheln darfst du.', 'Spielt lieber was zusammen!']) : mood === 'sleep' ? pick(['*gähn* …', 'Zzz … Fisch … 💤']) : pick(POKE);
    }
  });
  const offs = [on('garden', render), on('night', render), on('ward', render)];
  return () => offs.forEach((f) => f());
}
