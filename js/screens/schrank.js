// Oscars Kleiderschrank (#/schrank): Oscar groß zum Anziehen, acht Fächer (je Fach trägt er ein Teil),
// Pakete auspacken, Oscars Laden (jeden Tag drei Teile für Fischmünzen), Kostüm-Sets und wie man an alles kommt.
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { mascot, setMood, itemArt } from '../art/mascots.js';
import { on, me } from '../core/store.js';
import { nameOf, pick, other } from '../core/util.js';
import { currentTheme } from '../core/theme.js';
import { buildScene } from '../core/scene.js';
import { sfx, haptic } from '../core/sound.js';
import { burst } from '../core/fx.js';
import { goBack } from '../core/router.js';
import { setWhere } from '../core/net.js';
import { toast } from '../core/ui.js';
import { giftPoints } from '../core/garden.js';
import {
  SLOTS, ITEMS, ITEM, RARITY, SETS, SEASONS, SHINY_CHANCE, COIN_RULES, PIGEON,
  seasonOn, seasonDaysLeft, seasonStartsIn, setOf,
} from '../core/wardrobe-logic.js';
import {
  wardrobe, look, coins, streak, shop, pending, newIds, equip, unequip, equipAll, buy, poke, secretHint, together, wornIn,
} from '../core/wardrobe.js';
import { unbox } from '../core/unbox.js';

let tab = 'kopf'; // zuletzt offenes Fach (bleibt, solange die App offen ist)
const hurdles = (n) => `${n} ${n === 1 ? 'Hürde' : 'Hürden'}`;
const days = (n) => `${n} ${n === 1 ? 'Tag' : 'Tagen'}`;
const LINES = ['Steht mir, oder? 😼', 'Ich bin bereit für den Laufsteg.', '*dreht sich einmal*', 'Mehr Pakete! 📦', 'Fisch wäre auch ein schönes Accessoire.', '*schnurr*'];

// Warum ist ein Teil noch nicht da – und wie kommt man dran?
function lockInfo(x) {
  if (x.src === 'ms') {
    const n = Math.max(1, x.at - giftPoints());
    return { short: `noch ${hurdles(n)}`, long: `Meilenstein: Bei ${hurdles(x.at)} bekommt Oscar das – noch ${hurdles(n)}. Tages-Hürden gibt’s in Himmelhüpfer, Kuschelblock, Glöckchenregen und Flatterherz.` };
  }
  if (x.src === 'secret') return { short: 'Geheimnis', long: `Geheimnis: ${secretHint(x.id)}` };
  if (x.season && !seasonOn(x.season)) {
    const d = seasonStartsIn(x.season);
    return { short: SEASONS[x.season].when, long: `${SEASONS[x.season].name}: nur ${SEASONS[x.season].when} zu finden – wieder in ${days(d)}.` };
  }
  if (x.season) {
    const d = seasonDaysLeft(x.season);
    return { short: `nur noch ${d} ${d === 1 ? 'Tag' : 'Tage'}`, long: `${SEASONS[x.season].name}: nur noch ${days(d)} zu finden – bei der Brieftaube oder in Oscars Laden.` };
  }
  return { short: 'Laden & Taube', long: 'Kommt mit der Brieftaube oder aus Oscars Laden.' };
}

const untilMidnight = () => {
  const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
  const min = Math.max(1, Math.round((m - n) / 60000));
  const h = Math.round(min / 60);
  if (min >= 60) return h === 1 ? 'einer Stunde' : `${h} Stunden`;
  return min === 1 ? 'einer Minute' : `${min} Minuten`;
};

export function mount(root) {
  buildScene(currentTheme());
  setWhere('lobby');
  const s = h('section', { class: 'screen wd stack' });
  root.append(s);
  const p = me.get();

  function heroNote(l) {
    const st = l.set && SETS.find((x) => x.id === l.set);
    if (st) return `<b>Set ${esc(st.name)}:</b> ${esc(st.bonus)}`;
    if (l.ids.includes('herz')) {
      return l.joined ? '<b>Ganzes Herz:</b> ihr seid gerade beide da 💞' : `<b>Halbes Herz:</b> Deine Hälfte leuchtet. Ganz wird es, wenn ${esc(nameOf(other(p)))} auch da ist.`;
    }
    return 'Tippe ein Teil an, um es Oscar anzuziehen. Je Fach trägt er eins.';
  }

  function hero() {
    const W = wardrobe();
    const l = look({ live: true });
    const st = streak();
    const n = Object.keys(W.own).filter((id) => ITEM[id]).length;
    const pk = pending().length;
    return `
      <div class="wd-stage">
        <button class="wd-oscar" type="button" data-a="oscar" aria-label="Oscar antippen">${mascot('kuro', 'idle', 'wd-masc live', { look: l })}</button>
      </div>
      <ul class="gdn-chips wd-chips">
        <li class="wd-coin"><span aria-hidden="true">🐟</span> <b class="tnum">${coins()}</b> Fischmünzen</li>
        <li class="${st >= 3 ? 'hot' : ''}"><span aria-hidden="true">🔥</span> <b class="tnum">${st}</b> ${st === 1 ? 'Tag' : 'Tage'} Glückssträhne</li>
        <li><b class="tnum">${n}</b> von ${ITEMS.length} Teilen</li>
      </ul>
      ${pk ? `<button class="btn primary wd-open" type="button" data-a="open"><span aria-hidden="true">📦</span> ${pk} ${pk === 1 ? 'Paket' : 'Pakete'} auspacken</button>` : ''}
      <p class="wd-note" aria-live="polite">${heroNote(l)}</p>`;
  }

  function tile(x, W, fresh) {
    const own = W.own[x.id];
    const worn = wornIn(x.slot) === x.id;
    const secret = !own && x.src === 'secret';
    const r = RARITY[x.r];
    let art;
    if (secret) art = '<span class="wd-q" aria-hidden="true">?</span>';
    else art = itemArt(x.id, own ? '' : 'sil', { shiny: !!own?.s, me: p, joined: together() });
    const status = fresh ? 'Paket!' : worn ? 'trägt er' : own ? (own.s ? '✨ schillernd' : r.name) : lockInfo(x).short;
    const label = secret ? `Geheimes Teil, ${r.name}. ${lockInfo(x).long}`
      : `${x.name}, ${r.name}${own?.s ? ', schillernd' : ''}. ${fresh ? 'Paket wartet – antippen zum Auspacken.' : worn ? 'Trägt er gerade. Antippen zum Ausziehen.' : own ? 'Antippen zum Anziehen.' : lockInfo(x).long}`;
    return `<li><button class="wd-it r-${x.r}${worn ? ' worn' : ''}${own ? '' : ' lock'}${own?.s ? ' sh' : ''}${fresh ? ' fresh' : ''}${x.season ? ' season' : ''}" type="button" data-id="${x.id}"${own ? ` aria-pressed="${worn}"` : ''} aria-label="${esc(label)}">
      <span class="wd-art">${art}</span>
      <span class="wd-n">${secret ? '???' : esc(x.name)}</span>
      <small class="wd-s">${esc(status)}</small>
    </button></li>`;
  }

  function fach() {
    const W = wardrobe();
    const fresh = newIds();
    const list = ITEMS.filter((x) => x.slot === tab);
    return `
      <div class="wd-tabs" role="tablist" aria-label="Fächer">
        ${SLOTS.map((sl) => {
          const all = ITEMS.filter((x) => x.slot === sl.id);
          const have = all.filter((x) => W.own[x.id]).length;
          const dot = all.some((x) => fresh.has(x.id));
          return `<button class="wd-tab${sl.id === tab ? ' on' : ''}" type="button" role="tab" id="wd-tab-${sl.id}" aria-controls="wd-grid" aria-selected="${sl.id === tab}" data-tab="${sl.id}">
            <span class="wd-te" aria-hidden="true">${sl.e}</span><span class="wd-tn">${esc(sl.name)}</span><small class="tnum">${have}/${all.length}</small>${dot ? '<i class="wd-dot" aria-label="neues Paket"></i>' : ''}</button>`;
        }).join('')}
      </div>
      <ul class="wd-grid" id="wd-grid" role="tabpanel" aria-labelledby="wd-tab-${tab}">
        ${list.map((x) => tile(x, W, fresh.has(x.id))).join('')}
      </ul>
      <p class="wd-info" data-slot="info" aria-live="polite"></p>`;
  }

  function laden() {
    const c = coins();
    const offers = shop();
    return `
      <div class="wd-shop-head"><h2 class="gdn-h">Oscars Laden</h2><span class="wd-purse"><span aria-hidden="true">🐟</span> <b class="tnum">${c}</b></span></div>
      <p class="soft">Jeden Tag drei Teile – das erste ist das Angebot des Tages. Neue Ware in ${untilMidnight()}.</p>
      ${offers.length ? `<ul class="wd-offers">${offers.map((o, i) => {
        const x = ITEM[o.id];
        const r = RARITY[x.r];
        const can = c >= o.price;
        return `<li class="wd-off r-${x.r}${i === 0 ? ' deal' : ''}">
          ${i === 0 ? '<span class="wd-deal">Angebot −25 %</span>' : ''}
          <span class="wd-art">${itemArt(x.id, '', { me: p, joined: together() })}</span>
          <span class="wd-on"><b>${esc(x.name)}</b><small><span class="wd-rc">${esc(r.name)}</span>${x.season ? ` · ${esc(SEASONS[x.season].name)}` : ''}</small></span>
          <button class="btn small${can ? ' primary' : ''}" type="button" data-buy="${x.id}"${can ? '' : ' aria-disabled="true"'} aria-label="${esc(`${x.name} für ${o.price} Fischmünzen kaufen`)}"><span aria-hidden="true">🐟</span> ${o.price}</button>
        </li>`;
      }).join('')}</ul>` : '<p class="wd-empty">Ausverkauft – ihr habt schon alles, was der Laden hat! 👑</p>'}`;
  }

  function sets() {
    const W = wardrobe();
    const on_ = setOf(look().ids)?.id;
    return `
      <h2 class="gdn-h">Kostüm-Sets</h2>
      <p class="soft">Alle drei Teile eines Sets zusammen angezogen – dann passiert etwas Besonderes.</p>
      <ul class="wd-sets">${SETS.map((st) => {
        const have = st.items.filter((id) => W.own[id]).length;
        const done = have === st.items.length;
        return `<li class="${done ? 'done' : ''}${on_ === st.id ? ' on' : ''}">
          <span class="wd-set-its">${st.items.map((id) => `<span class="wd-mini${W.own[id] ? '' : ' lock'}">${itemArt(id, W.own[id] ? '' : 'sil', { me: p })}</span>`).join('')}</span>
          <span class="wd-set-t"><b>${esc(st.name)}</b><small>${esc(st.bonus)}</small></span>
          ${on_ === st.id ? '<span class="wd-set-on">trägt er</span>' : done ? `<button class="btn small primary" type="button" data-set="${st.id}">Anziehen</button>` : `<span class="wd-set-n tnum">${have}/3</span>`}
        </li>`;
      }).join('')}</ul>`;
  }

  function wie() {
    return `
      <h2 class="gdn-h">So füllt sich der Schrank</h2>
      <ul class="wd-how">
        <li><span aria-hidden="true">🐟</span><span><b>Fischmünzen</b> – ${COIN_RULES.day} je Spieltag, ${COIN_RULES.both} extra, wenn ihr beide gespielt habt, ${COIN_RULES.game} je Partie und ${COIN_RULES.hurdle} je Tages-Hürde. Ihr spart zusammen.</span></li>
        <li><span aria-hidden="true">🕊️</span><span><b>Brieftaube</b> – nach einer Partie bringt sie manchmal ein Paket (höchstens ${PIGEON.perDay} am Tag je Handy). Was einer von euch bekommt, bekommt auch der andere.</span></li>
        <li><span aria-hidden="true">🔥</span><span><b>Glückssträhne</b> – Tage in Folge mit einer Blume im Garten. Je länger, desto öfter kommt die Taube und desto seltener die Teile. Ab 3 Tagen brennt Oscars Schwanzspitze.</span></li>
        <li><span aria-hidden="true">✨</span><span><b>Schillernd</b> – jedes neue Teil kann schillernd kommen (1 zu ${Math.round(1 / SHINY_CHANCE)}).</span></li>
        <li><span aria-hidden="true">🎁</span><span><b>Meilensteine</b> – für eure Tages-Hürden zusammen (bisher ${hurdles(giftPoints())}).</span></li>
        <li><span aria-hidden="true">🔍</span><span><b>Geheimnisse</b> – manche Teile bekommt nur, wer etwas Bestimmtes tut. Die Rätsel stehen bei den ???-Teilen.</span></li>
        <li><span aria-hidden="true">💞</span><span><b>Halbes Herz</b> – jeder von euch trägt eine Hälfte. Seid ihr beide da, wird es ganz.</span></li>
      </ul>`;
  }

  s.innerHTML = `
    <header class="g-top">
      <button class="iconbtn" type="button" data-a="back" aria-label="Zur Lobby">${icon('back')}</button>
      <div class="g-head"><h1 class="g-title">Oscars Schrank</h1></div>
      <span class="slot" aria-hidden="true"></span>
    </header>
    <div class="wd-hero" data-slot="hero"></div>
    <section class="panel wd-fach stack" data-slot="fach" aria-label="Oscars Sachen"></section>
    <section class="panel wd-shop stack" data-slot="shop" aria-label="Oscars Laden"></section>
    <section class="panel wd-setp stack" data-slot="sets" aria-label="Kostüm-Sets"></section>
    <section class="panel wd-wie stack" data-slot="wie" aria-label="So füllt sich der Schrank"></section>`;
  const slot = (k) => s.querySelector(`[data-slot="${k}"]`);
  let lastKey = '';
  function render() {
    const focusId = document.activeElement?.closest?.('.wd-it')?.dataset.id;
    const focusTab = document.activeElement?.closest?.('.wd-tab')?.dataset.tab;
    const l = look();
    const key = `${l.ids.join()}|${Object.keys(l.shiny).join()}|${l.joined}|${l.flame}|${coins()}|${pending().length}`;
    if (key !== lastKey) { slot('hero').innerHTML = hero(); lastKey = key; }
    slot('fach').innerHTML = fach();
    slot('shop').innerHTML = laden();
    slot('sets').innerHTML = sets();
    if (!slot('wie').innerHTML) slot('wie').innerHTML = wie();
    if (focusId) s.querySelector(`.wd-it[data-id="${focusId}"]`)?.focus({ preventScroll: true });
    if (focusTab) s.querySelector(`.wd-tab[data-tab="${focusTab}"]`)?.focus({ preventScroll: true });
  }
  render();

  const info = (html) => { const el = slot('fach').querySelector('[data-slot="info"]'); if (el) el.innerHTML = html; };
  const cheer = (ms = 1400) => setMood(s.querySelector('.wd-masc'), 'cheer', ms);
  function openPkg(id) {
    sfx.pop(); haptic(10);
    unbox(id, (x, wore) => {
      render();
      if (wore) cheer();
      if (pending().length) setTimeout(() => s.querySelector('[data-a="open"]')?.focus({ preventScroll: true }), 300);
    });
  }

  s.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) {
      if (t.dataset.tab === tab) return;
      tab = t.dataset.tab;
      sfx.tap(); haptic(6);
      slot('fach').innerHTML = fach();
      s.querySelector(`.wd-tab[data-tab="${tab}"]`)?.focus({ preventScroll: true });
      return;
    }
    const it = e.target.closest('.wd-it');
    if (it) {
      const x = ITEM[it.dataset.id];
      const W = wardrobe();
      if (newIds().has(x.id)) return openPkg(x.id);
      if (!W.own[x.id]) {
        sfx.tap(); haptic(6);
        const secret = x.src === 'secret';
        info(`<b>${secret ? '???' : esc(x.name)}</b> · ${esc(RARITY[x.r].name)} · ${esc(lockInfo(x).long)}`);
        return;
      }
      const r = it.getBoundingClientRect();
      if (wornIn(x.slot) === x.id) {
        unequip(x.slot);
        sfx.flip(); haptic(8);
        info(`<b>${esc(x.name)}</b> ausgezogen.`);
      } else {
        equip(x.id);
        sfx.pop(); haptic(10);
        burst(r.left + r.width / 2, r.top + r.height / 2, { count: x.r === 'l' ? 26 : 12, speed: [80, 240], colors: [RARITY[x.r].col, '#fff'], shapes: ['sparkle', 'star'] });
        cheer(1100);
        const st = setOf(look().ids);
        info(st && st.items.includes(x.id) ? `<b>Set ${esc(st.name)} komplett!</b> ${esc(st.bonus)}` : `<b>${esc(x.name)}</b> – ${esc(x.d)}`);
        if (st && st.items.includes(x.id)) { sfx.fever(); haptic([14, 40, 14, 40, 20]); }
      }
      return;
    }
    const b = e.target.closest('[data-buy]');
    if (b) {
      const id = b.dataset.buy;
      const offer = shop().find((o) => o.id === id);
      if (!offer) return;
      if (coins() < offer.price) {
        sfx.bad(); haptic([10, 30, 10]);
        toast(`Noch ${offer.price - coins()} Fischmünzen – spielt noch ein bisschen!`, { icon: 'info' });
        return;
      }
      if (buy(id)) { sfx.unlock(); openPkg(id); }
      return;
    }
    const set = e.target.closest('[data-set]');
    if (set) {
      const st = SETS.find((x) => x.id === set.dataset.set);
      equipAll(st.items);
      sfx.fever(); haptic([14, 40, 14, 40, 20]);
      const r = s.querySelector('.wd-oscar').getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { count: 34, speed: [120, 420], shapes: ['sparkle', 'star'] });
      cheer();
      s.querySelector('.wd-hero').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'back') { sfx.tap(); goBack('#/lobby'); }
    else if (a === 'open') openPkg();
    else if (a === 'oscar') {
      const m = s.querySelector('.wd-masc');
      const r = m.getBoundingClientRect();
      poke();
      setMood(m, 'cheer', 1300);
      burst(r.left + r.width / 2, r.top + r.height * .3, { count: 14, emoji: true });
      sfx.meow(); haptic(10);
      s.querySelector('.wd-note').textContent = pick(LINES);
    }
  });
  const offs = [on('ward', render), on('garden', render), on('partner-join', render), on('partner-leave', render), on('prefs', render)];
  const tick = setInterval(() => { slot('shop').innerHTML = laden(); }, 60000);
  return () => { offs.forEach((f) => f()); clearInterval(tick); };
}
