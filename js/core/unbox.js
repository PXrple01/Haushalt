// Pakete auspacken: dreimal antippen – es wackelt immer stärker, beim zweiten Mal leuchtet schon die Farbe
// der Seltenheit durch, beim dritten platzt es auf (Strahlen, Funken) und das neue Teil erscheint.
// Dazu die Brieftaube, die ein Paket in die Lobby bringt.
import { esc } from './dom.js';
import { sfx, haptic } from './sound.js';
import { burst, confetti, flash, shake } from './fx.js';
import { motionOK } from './theme.js';
import { nameOf } from './util.js';
import { me } from './store.js';
import { itemArt } from '../art/mascots.js';
import { ITEM, RARITY, SLOTS } from './wardrobe-logic.js';
import { takePackage, equip, together, pending } from './wardrobe.js';

const SLOT = Object.fromEntries(SLOTS.map((s) => [s.id, s]));

// Woher kommt das Paket?
export function fromLine(x) {
  const by = x.by && x.by !== me.get() ? nameOf(x.by) : '';
  if (x.id === 'coins') return 'Die Brieftaube bringt Fischmünzen';
  if (x.up) return by ? `${by} hat etwas zum Schillern gebracht` : 'Ein alter Bekannter – diesmal schillernd';
  switch (x.src) {
    case 'start': return 'Ein Willkommensgeschenk von Oscar';
    case 'ms': return 'Für eure geschafften Tages-Hürden';
    case 'secret': return by ? `Geheimnis gelüftet – dank ${by}` : 'Geheimnis gelüftet!';
    case 'shop': return by ? `${by} hat in Oscars Laden eingekauft` : 'Frisch aus Oscars Laden';
    default: return by ? `Die Brieftaube hatte ein Paket für ${by}` : 'Die Brieftaube bringt ein Paket';
  }
}

// Das Paket als Bild (Farbe nach Theme, Schleife in der Seltenheits-Farbe, sobald sie durchschimmert)
const BOX = `<svg class="ub-box" viewBox="0 0 120 120" aria-hidden="true">
  <path class="ub-lid" d="M14 40 H106 V56 H14 Z" />
  <path class="ub-body" d="M20 56 H100 V108 Q100 112 96 112 H24 Q20 112 20 108 Z" />
  <rect class="ub-band" x="53" y="40" width="14" height="72" />
  <path class="ub-bow" d="M60 40 Q42 18 34 30 Q30 42 60 40 Q78 18 86 30 Q90 42 60 40 Z" />
  <circle class="ub-knot" cx="60" cy="40" r="6" />
</svg>`;

let openNow = null;
export const isOpen = () => !!openNow;

// Paket öffnen (das erste wartende oder ein bestimmtes). onDone(x, equipped) danach.
export function unbox(id, onDone) {
  if (openNow) return;
  const x = takePackage(id);
  if (!x) return;
  const item = ITEM[x.id];
  const r = item ? RARITY[item.r] : null;
  const calm = !motionOK();
  const root = document.createElement('div');
  root.className = 'ub-root';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Paket auspacken');
  root.style.setProperty('--rc', r ? r.col : '#FFD36E');
  root.innerHTML = `
    <div class="ub-rayc" aria-hidden="true"><div class="ub-rays"></div></div>
    <p class="ub-from">${esc(fromLine(x))}</p>
    <button class="ub-pkg" type="button" aria-label="Paket öffnen – ${calm ? 'einmal' : 'dreimal'} antippen">${BOX}</button>
    <p class="ub-hint" aria-live="polite">${calm ? 'Antippen zum Öffnen' : 'Dreimal antippen'}</p>
    <div class="ub-dots" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="ub-reveal" hidden></div>`;
  document.body.append(root);
  document.documentElement.classList.add('ub-open');
  openNow = root;
  const pkg = root.querySelector('.ub-pkg');
  const hint = root.querySelector('.ub-hint');
  const dots = root.querySelectorAll('.ub-dots i');
  requestAnimationFrame(() => root.classList.add('in'));
  setTimeout(() => pkg.focus({ preventScroll: true }), 60);
  let taps = 0;

  pkg.addEventListener('click', () => {
    taps++;
    dots[taps - 1]?.classList.add('on');
    if (calm || taps >= 3) return reveal();
    if (taps === 1) {
      sfx.tap(); haptic(12); shake(pkg, 6);
      hint.textContent = 'Noch zweimal …';
    } else {
      sfx.whoosh(); haptic([14, 40, 14]); shake(pkg, 12);
      root.classList.add('glow'); // die Seltenheit schimmert durch
      hint.textContent = 'Noch einmal!';
    }
  });

  function reveal() {
    pkg.disabled = true;
    root.classList.add('open', 'glow');
    const rc = pkg.getBoundingClientRect();
    const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    flash(r ? r.col : '#FFE27A', .35);
    haptic(item?.r === 'l' || x.s ? [20, 50, 20, 50, 40] : [18, 40, 22]);
    const rare = item?.r || 'c';
    burst(cx, cy, { count: rare === 'l' ? 60 : rare === 'e' ? 44 : 30, speed: [160, rare === 'l' ? 640 : 480], colors: r ? [r.col, '#fff', '#FFE27A'] : undefined, shapes: ['sparkle', 'star', 'circle'] });
    if (rare === 'l' || x.s) { confetti(); sfx.win(); } else if (rare === 'e') { sfx.unlock(); sfx.sparkle(); } else if (rare === 'r') { sfx.good(); sfx.sparkle(); } else sfx.good();
    const box = root.querySelector('.ub-reveal');
    if (x.id === 'coins') {
      box.innerHTML = `<div class="ub-coins" aria-hidden="true">🐟</div>
        <p class="ub-rar">Alles gesammelt!</p>
        <h2 class="ub-name">+${x.coins} Fischmünzen</h2>
        <p class="ub-desc">Ihr habt schon jedes Teil, das die Brieftaube bringen kann. Dafür gibt’s Münzen für Oscars Laden.</p>
        <div class="ub-btns"><button class="btn primary" type="button" data-a="ok">Juhu!</button></div>`;
    } else {
      const slot = SLOT[item.slot];
      box.innerHTML = `<div class="ub-art${x.s ? ' shiny' : ''}">${itemArt(x.id, 'ub-it', { shiny: !!x.s, live: true, me: me.get(), joined: together() })}</div>
        <p class="ub-rar"><span class="ub-chip">${esc(r.name)}</span>${x.s ? '<span class="ub-chip sh">✨ Schillernd</span>' : ''}<span class="ub-slot">${slot.e} ${esc(slot.name)}</span></p>
        <h2 class="ub-name">${esc(item.name)}</h2>
        <p class="ub-desc">${esc(x.up ? `Dein ${item.name} schillert jetzt in allen Farben!` : item.d)}</p>
        <div class="ub-btns">
          <button class="btn primary" type="button" data-a="wear">Anziehen</button>
          <button class="btn quiet" type="button" data-a="ok">In den Schrank</button>
        </div>`;
    }
    box.hidden = false;
    hint.textContent = '';
    setTimeout(() => box.querySelector('.btn')?.focus({ preventScroll: true }), 400);
  }

  function close(wear) {
    if (wear && item) equip(x.id);
    sfx.pop();
    root.classList.remove('in');
    root.classList.add('out');
    document.documentElement.classList.remove('ub-open');
    openNow = null;
    setTimeout(() => root.remove(), calm ? 0 : 260);
    onDone?.(x, !!wear);
  }
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'wear') close(true);
    else if (a === 'ok') close(false);
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.querySelector('.ub-reveal').hidden) close(false); });
}

// Brieftaube fliegt in die Lobby und lässt das Paket über einer Stelle fallen (target: Element)
export function pigeonFly(target, onLand) {
  if (!target || !motionOK()) { onLand?.(); return; }
  const r = target.getBoundingClientRect();
  const bird = document.createElement('div');
  bird.className = 'ub-pigeon';
  bird.setAttribute('aria-hidden', 'true');
  bird.innerHTML = PIGEON_SVG;
  document.body.append(bird);
  const tx = r.left + r.width / 2 - 36, ty = r.top + r.height / 2 - 50;
  const a = bird.animate([
    { transform: `translate(${innerWidth + 40}px, ${ty - 120}px) rotate(-6deg)` },
    { transform: `translate(${tx + 60}px, ${ty - 30}px) rotate(4deg)`, offset: .55 },
    { transform: `translate(${tx}px, ${ty}px) rotate(0deg)`, offset: .75 },
    { transform: `translate(${-120}px, ${ty - 160}px) rotate(-10deg)` },
  ], { duration: 2600, easing: 'cubic-bezier(.3,.1,.3,1)' });
  setTimeout(() => {
    // Schon zu einer anderen Seite gewechselt? Dann fliegt die Taube still weg (das Paket bleibt in der Lobby)
    if (!target.isConnected) { a.cancel(); bird.remove(); return; }
    bird.classList.add('drop');
    sfx.pop(); haptic(10);
    burst(r.left + r.width / 2, r.top + r.height / 2, { count: 14, speed: [80, 220], shapes: ['sparkle', 'star'] });
    onLand?.();
  }, 1950);
  a.onfinish = () => bird.remove();
  addEventListener('hashchange', () => { a.cancel(); bird.remove(); }, { once: true });
}
const PIGEON_SVG = `<svg viewBox="0 0 72 72" width="72" height="72">
  <g class="pg-pack"><path d="M33 52 V60" stroke="#8B7FA8" stroke-width="1.6"/><rect x="25" y="58" width="16" height="13" rx="2.5" fill="#FF8CC6" stroke="#D94F92" stroke-width="1.6"/><path d="M33 58 V71 M25 64 H41" stroke="#FFE27A" stroke-width="2.4"/></g>
  <ellipse cx="36" cy="40" rx="18" ry="12" fill="#F1ECFF" stroke="#8B7FA8" stroke-width="2"/>
  <path d="M18 40 L6 34 L10 44 Z" fill="#D9CCFF" stroke="#8B7FA8" stroke-width="1.6" stroke-linejoin="round"/>
  <circle cx="52" cy="30" r="9" fill="#F1ECFF" stroke="#8B7FA8" stroke-width="2"/>
  <path d="M60 29 L67 31 L60 33 Z" fill="#FFB547"/>
  <circle cx="54" cy="28" r="1.8" fill="#2A1A3E"/><ellipse cx="50" cy="34" rx="2.6" ry="1.6" fill="#FF8CC6" opacity=".6"/>
  <path class="pg-wing" d="M30 36 Q22 14 40 8 Q42 24 40 36 Z" fill="#E2D8FF" stroke="#8B7FA8" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;

// Wie viele Pakete warten?
export const waiting = () => pending().length;
