// Router: Adressen wie #/wer, #/lobby, #/abenteuer, #/neu/hangman, #/spiel/<id> → Bildschirm-Module.
// Jedes Modul exportiert mount(root, ...params) und gibt optional eine Aufräum-Funktion zurück.
//
// Verlauf: Jeder Eintrag merkt sich seine Nummer (i), woher man kam (from) und welche Karte ihn geöffnet hat (sel).
// Damit weiß der Router, ob es vorwärts oder zurück geht, und kann beim Zurückgehen in die Karte „zurückschrumpfen“.
// Übergänge (View Transitions, nur Masken auf der ganzen Seite – der Hintergrund ist vorher und nachher gleich
// und bleibt deshalb ruhig): Karte → Seite wächst aus der Karte, sonst öffnet sich ein Kreis am Tipp-Punkt.
import { me } from './store.js';
import { motionOK } from './theme.js';
import { clearOverlays } from './ui.js';

const ROUTES = [
  { re: /^#\/wer$/, load: () => import('../screens/wer.js') },
  { re: /^#\/lobby$/, load: () => import('../screens/lobby.js') },
  { re: /^#\/abenteuer$/, load: () => import('../screens/abenteuer.js') },
  { re: /^#\/neu\/(hangman|whoami|number|mime|draw|ships|escape|krimi|cutepresso)$/, load: () => import('../screens/setup.js') },
  { re: /^#\/spiel\/([a-z0-9]+)$/, load: () => import('../screens/game.js') },
  { re: /^#\/dev$/, load: () => import('../screens/dev.js') },
];

const root = document.documentElement;
let app = null;
let current = null;
let token = 0;
let idx = 0;                 // Nummer des aktuellen Verlaufseintrags
let curSel = null;           // Karte, aus der die aktuelle Seite geöffnet wurde
const scrollMem = new Map(); // Scroll-Position je Verlaufseintrag

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const stateNow = () => history.state || {};

// nav(hash, { replace, origin: Element, sel: 'CSS-Selektor der Karte', vt: false })
export async function nav(hash, o = {}) {
  const st = stateNow();
  if (o.replace) {
    // ersetzt den Eintrag, behält aber Herkunft und Karte (z. B. Einstellungen → Partie)
    const keep = o.dir !== 'back';
    history.replaceState({ i: idx, from: keep ? st.from ?? null : null, sel: o.sel ?? (keep ? st.sel ?? null : null) }, '', hash);
  } else if (location.hash !== hash) {
    scrollMem.set(idx, window.scrollY);
    idx += 1;
    history.pushState({ i: idx, from: location.hash, sel: o.sel ?? null }, '', hash);
  }
  await render({ dir: o.dir || (o.replace ? 'swap' : 'fwd'), origin: o.origin, vt: o.vt });
}

// Zurück zu einer Seite: war sie der vorige Eintrag, echter Schritt zurück (sonst stapelt sich der Verlauf
// und die Zurück-Geste des Handys führt wieder hinein). Sonst den aktuellen Eintrag ersetzen.
export function goBack(target = '#/lobby') {
  if (stateNow().from === target && idx > 0) { history.back(); return; }
  nav(target, { replace: true, dir: 'back' });
}

export const currentHash = () => location.hash;

async function render(o = {}) {
  const my = ++token;
  let hash = location.hash || '#/wer';
  let route = ROUTES.find((r) => r.re.test(hash));
  if (!route || (!me.get() && !/^#\/(wer|dev)$/.test(hash))) {
    hash = '#/wer';
    history.replaceState({ i: idx, from: null, sel: null }, '', hash);
    route = ROUTES[0];
  }
  const params = hash.match(route.re).slice(1);
  let mod;
  try {
    mod = await route.load();
  } catch (e) {
    console.error(e);
    app.innerHTML = '<div class="screen center"><p class="panel">Das hat nicht geklappt. Bitte die Seite neu laden.</p></div>';
    return;
  }
  if (my !== token) return; // inzwischen woanders hin navigiert

  const dir = o.dir || 'fwd';
  const leavingSel = curSel;
  curSel = stateNow().sel ?? null;
  const restore = dir === 'back' ? scrollMem.get(idx) ?? 0 : 0;

  const swap = async () => {
    try { current?.(); } catch (e) { console.error(e); }
    current = null;
    clearOverlays();
    app.replaceChildren();
    let res = null;
    try { res = await mod.mount(app, ...params); } catch (e) { console.error(e); }
    current = typeof res === 'function' ? res : null;
    window.scrollTo(0, restore);
    // Tastatur und Screenreader: der angetippte Knopf ist weg – Fokus an den Anfang der neuen Seite
    if (!app.contains(document.activeElement)) app.focus({ preventScroll: true });
  };

  const useVT = o.vt !== false && !!document.startViewTransition && motionOK() && app.childElementCount > 0;
  if (!useVT) { await swap(); return; }

  // Art des Übergangs: Karte → Seite wächst aus der Karte; sonst öffnet sich ein Kreis dort, wo getippt wurde.
  // Zurück: die Seite schrumpft in ihre Karte zurück, sonst schließt sich der Kreis zum Zurück-Knopf.
  const from = o.origin?.isConnected ? o.origin.getBoundingClientRect() : null;
  const tap = tapPoint();
  let kind = dir === 'back' ? (leavingSel ? 'shrink' : 'close') : (from ? 'expand' : 'open');
  root.classList.add('vt-' + kind);
  try {
    const t = document.startViewTransition(swap);
    await t.ready;
    if (kind === 'expand') {
      clip('new', rectInset(from), FULL, 600);
    } else if (kind === 'shrink') {
      const card = app.querySelector(leavingSel);
      const r = card?.getBoundingClientRect();
      if (r && r.bottom > 40 && r.top < window.innerHeight - 40) {
        clip('old', FULL, rectInset(r), 520);
        card.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1.03)', offset: .6 }, { transform: 'none' }], { duration: 640, delay: 360, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      } else {
        clip('old', circle(tap, 1), circle(tap, 0), 480);
      }
    } else if (kind === 'close') {
      clip('old', circle(tap, 1), circle(tap, 0), 480);
    } else {
      clip('new', circle(tap, 0), circle(tap, 1), 560);
    }
    await t.finished.catch(() => {});
  } catch { /* Übergang abgebrochen – Inhalt ist trotzdem getauscht */ }
  finally {
    root.classList.remove('vt-open', 'vt-close', 'vt-expand', 'vt-shrink');
  }
}

// ---------- Hilfen für die Übergänge ----------
const FULL = 'inset(0px 0px 0px 0px round 0px)';
let lastTap = null;
window.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
function tapPoint() {
  if (lastTap && performance.now() - lastTap.t < 2500) return lastTap;
  const f = document.activeElement?.getBoundingClientRect?.();
  if (f && f.width) return { x: f.left + f.width / 2, y: f.top + f.height / 2 };
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}
// Kreis um den Tipp-Punkt: k = 0 (zu) bis 1 (ganzer Bildschirm)
function circle(p, k) {
  const r = Math.hypot(Math.max(p.x, window.innerWidth - p.x), Math.max(p.y, window.innerHeight - p.y));
  return `circle(${k ? r : 0}px at ${p.x}px ${p.y}px)`;
}
// Rechteck → clip-path inset() mit runden Ecken
function rectInset(r) {
  const W = window.innerWidth, H = window.innerHeight;
  const t = Math.max(0, r.top), l = Math.max(0, r.left);
  const b = Math.max(0, H - r.bottom), rt = Math.max(0, W - r.right);
  return `inset(${t}px ${rt}px ${b}px ${l}px round 26px)`;
}
function clip(which, a, b, duration) {
  root.animate({ clipPath: [a, b] }, {
    duration, easing: which === 'new' ? 'cubic-bezier(.2,.9,.1,1)' : 'cubic-bezier(.55,0,.75,.2)', fill: 'both', pseudoElement: `::view-transition-${which}(root)`,
  });
}

export function startRouter(el) {
  app = el;
  idx = stateNow().i ?? 0;
  if (stateNow().i == null) history.replaceState({ i: 0, from: null, sel: null }, '', location.hash || '#/wer');
  curSel = stateNow().sel ?? null;
  window.addEventListener('popstate', () => {
    const ni = stateNow().i ?? 0;
    const dir = ni < idx ? 'back' : 'fwd';
    scrollMem.set(idx, window.scrollY);
    idx = ni;
    render({ dir });
  });
  return render({ vt: false });
}
