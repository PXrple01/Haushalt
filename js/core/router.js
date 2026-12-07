// Router: Adressen wie #/wer, #/lobby, #/abenteuer, #/neu/hangman, #/spiel/<id> → Bildschirm-Module.
// Jedes Modul exportiert mount(root, ...params) und gibt optional eine Aufräum-Funktion zurück.
//
// Verlauf: Jeder Eintrag merkt sich seine Nummer (i), woher man kam (from) und welche Karte ihn geöffnet hat (sel).
// Damit weiß der Router, ob es vorwärts oder zurück geht, und kann beim Zurückgehen in die Karte „zurückschrumpfen“.
// Übergänge (View Transitions): Karte → Seite wächst aus der Karte, sonst öffnet sich ein Kreis am Tipp-Punkt.
// Nur Masken, kein Überblenden: alte und neue Seite teilen sich den Bildschirm (die eine zeigt die Form, die andere
// alles außerhalb). Der Hintergrund (#scene) ist eine eigene, lebendige Ebene darunter – die Wolken ziehen weiter.
// Der Titel der angetippten Karte fliegt in die Kopfzeile der neuen Seite (und beim Zurückgehen wieder hinein).
import { me, emit } from './store.js';
import { motionOK } from './theme.js';
import { clearOverlays } from './ui.js';
import { reloadIfStale, recoverFrom } from './update.js';

const ROUTES = [
  { re: /^#\/wer$/, load: () => import('../screens/wer.js') },
  { re: /^#\/lobby$/, load: () => import('../screens/lobby.js') },
  { re: /^#\/abenteuer$/, load: () => import('../screens/abenteuer.js') },
  { re: /^#\/garten$/, load: () => import('../screens/garten.js') },
  { re: /^#\/schrank$/, load: () => import('../screens/schrank.js') },
  { re: /^#\/tagebuch$/, load: () => import('../screens/tagebuch.js') },
  { re: /^#\/neu\/(hangman|whoami|number|mime|draw|ships|escape|krimi|cutepresso|blind|meld|wave|ttt|jump|block|bells|flap|stars|foto)$/, load: () => import('../screens/setup.js') },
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
    // ersetzt den Eintrag. „from“ (die Seite darunter im Verlauf) bleibt immer gleich – sonst stapelt sich
    // z. B. Lobby → Abenteuer-Partie → zurück zu „Abenteuer“ → zurück zur Lobby zu einer doppelten Lobby.
    // Die Karte (sel) bleibt nur, wenn es vorwärts geht (z. B. Einstellungen → Partie).
    const keep = o.dir !== 'back';
    history.replaceState({ i: idx, from: st.from ?? null, sel: o.sel ?? (keep ? st.sel ?? null : null) }, '', hash);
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
  // Neue Version da und gerade ein ruhiger Moment (z. B. zurück in die Lobby)? Dann jetzt sauber neu laden
  if (reloadIfStale(hash)) return;
  let mod;
  try {
    mod = await route.load();
  } catch (e) {
    console.error(e);
    if (recoverFrom(e)) return;
    app.innerHTML = '<div class="screen center"><p class="panel">Das hat nicht geklappt. Bitte die Seite neu laden.</p></div>';
    return;
  }
  if (my !== token) return; // inzwischen woanders hin navigiert

  const dir = o.dir || 'fwd';
  const leavingSel = curSel;
  curSel = stateNow().sel ?? null;
  const restore = dir === 'back' ? scrollMem.get(idx) ?? 0 : 0;

  let afterMount = null;
  const swap = async () => {
    try { current?.(); } catch (e) { console.error(e); }
    current = null;
    clearOverlays();
    app.replaceChildren();
    let res = null;
    try { res = await mod.mount(app, ...params); } catch (e) { console.error(e); recoverFrom(e); }
    current = typeof res === 'function' ? res : null;
    window.scrollTo(0, restore);
    // Tastatur und Screenreader: der angetippte Knopf ist weg – Fokus an den Anfang der neuen Seite
    if (!app.contains(document.activeElement)) app.focus({ preventScroll: true });
    afterMount?.();
    emit('route', hash); // z. B. Chat-Bläschen: auf „Wer spielt?“ ausblenden
  };

  const useVT = o.vt !== false && !!document.startViewTransition && motionOK() && app.childElementCount > 0;
  if (!useVT) { await swap(); return; }

  // Art des Übergangs: Karte → Seite wächst aus der Karte; sonst öffnet sich ein Kreis dort, wo getippt wurde.
  // Zurück: die Seite schrumpft in ihre Karte zurück, sonst schließt sich der Kreis zum Zurück-Knopf.
  const from = o.origin?.isConnected ? o.origin.getBoundingClientRect() : null;
  const tap = tapPoint();
  const kind = dir === 'back' ? (leavingSel ? 'shrink' : 'close') : (from ? 'expand' : 'open');

  // Gemeinsamer Titel: Kartentitel ↔ Titel in der Kopfzeile
  const named = [];
  const nameIt = (el) => { if (el) { el.style.viewTransitionName = 'kk-title'; named.push(el); } };
  let card = null;
  if (kind === 'expand') nameIt(o.origin.querySelector(TITLE));
  if (kind === 'shrink') nameIt(app.querySelector('.g-title'));
  afterMount = () => {
    const had = named.length > 0;
    named.forEach((el) => { el.style.viewTransitionName = ''; });
    named.length = 0;
    if (kind === 'expand' && had) nameIt(app.querySelector('.g-title'));
    if (kind === 'shrink') {
      card = app.querySelector(leavingSel);
      const r = card?.getBoundingClientRect();
      if (!r || r.bottom < 40 || r.top > window.innerHeight - 40) card = null;
      else if (had) nameIt(card.querySelector(TITLE));
    }
  };

  root.classList.add('vt-page', 'vt-' + kind);
  try {
    const oldBox = app.getBoundingClientRect();
    const t = document.startViewTransition(swap);
    await t.ready;
    const boxes = { old: oldBox, new: app.getBoundingClientRect() };
    if (kind === 'expand') {
      shape('new', roundRect(from, 26), roundRect(VIEW(), 0), 600, boxes);
    } else if (kind === 'shrink' && card) {
      shape('old', roundRect(VIEW(), 0), roundRect(card.getBoundingClientRect(), 26), 520, boxes);
      card.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1.03)', offset: .6 }, { transform: 'none' }], { duration: 640, delay: 360, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    } else if (kind === 'shrink' || kind === 'close') {
      shape('old', circle(tap, 1), circle(tap, 0), 480, boxes);
    } else {
      shape('new', circle(tap, 0), circle(tap, 1), 560, boxes);
    }
    await t.finished.catch(() => {});
  } catch { /* Übergang abgebrochen – Inhalt ist trotzdem getauscht */ }
  finally {
    root.classList.remove('vt-page', 'vt-open', 'vt-close', 'vt-expand', 'vt-shrink');
    named.forEach((el) => { el.style.viewTransitionName = ''; });
  }
}

// ---------- Hilfen für die Übergänge ----------
const TITLE = '.t-title, .r-text b';
const VIEW = () => ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight });
let lastTap = null;
window.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
function tapPoint() {
  if (lastTap && performance.now() - lastTap.t < 2500) return lastTap;
  const f = document.activeElement?.getBoundingClientRect?.();
  if (f && f.width) return { x: f.left + f.width / 2, y: f.top + f.height / 2 };
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}
// Formen als SVG-Pfade (gleicher Aufbau in jedem Schritt, damit sie sich weich verwandeln).
// Jede Form ist eine Funktion (g, dx, dy): g verkleinert sie um g Pixel, dx/dy verschieben sie
// (die Aufnahmen von alter und neuer Seite haben eigene Koordinaten – die Seite kann gescrollt sein).
// Kreis um den Tipp-Punkt: k = 0 (zu) bis 1 (ganzer Bildschirm)
function circle(p, k) {
  const R = k ? Math.hypot(Math.max(p.x, window.innerWidth - p.x), Math.max(p.y, window.innerHeight - p.y)) : 0;
  return (g = 0, dx = 0, dy = 0) => {
    const r = Math.max(0, R - g), x = p.x + dx, y = p.y + dy;
    return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  };
}
// Rechteck mit runden Ecken (Bildschirm-Koordinaten)
function roundRect(b, rad) {
  return (g = 0, dx = 0, dy = 0) => {
    const l = b.left + g + dx, t = b.top + g + dy;
    const w = Math.max(0, b.right - b.left - 2 * g), h = Math.max(0, b.bottom - b.top - 2 * g);
    const k = Math.min(rad, w / 2, h / 2);
    return `M${l + k} ${t}H${l + w - k}A${k} ${k} 0 0 1 ${l + w} ${t + k}V${t + h - k}A${k} ${k} 0 0 1 ${l + w - k} ${t + h}H${l + k}A${k} ${k} 0 0 1 ${l} ${t + h - k}V${t + k}A${k} ${k} 0 0 1 ${l + k} ${t}Z`;
  };
}
// which = Seite, die die Form zeigt ('new' wächst, 'old' schrumpft). Die andere Seite zeigt alles außerhalb
// (Loch 1 px kleiner, damit an der Kante kein Spalt entsteht). Die alte Aufnahme bleibt dort stehen,
// wo die alte Seite war.
function shape(which, a, b, duration, boxes) {
  const other = which === 'new' ? 'old' : 'new';
  const W = window.innerWidth, H = window.innerHeight;
  const o = { duration, easing: which === 'new' ? 'cubic-bezier(.2,.9,.1,1)' : 'cubic-bezier(.55,0,.75,.2)', fill: 'both' };
  const pe = (w) => `::view-transition-${w}(kk-app)`;
  const off = (w) => ({ dx: -boxes[w].left, dy: -boxes[w].top });
  const outer = ({ dx, dy }) => `M${dx - 2} ${dy - 2}H${dx + W + 2}V${dy + H + 2}H${dx - 2}Z`;
  const s = off(which), t = off(other);
  root.animate({ clipPath: [`path('${a(0, s.dx, s.dy)}')`, `path('${b(0, s.dx, s.dy)}')`] }, { ...o, pseudoElement: pe(which) });
  root.animate({ clipPath: [`path(evenodd, '${outer(t)}${a(1, t.dx, t.dy)}')`, `path(evenodd, '${outer(t)}${b(1, t.dx, t.dy)}')`] }, { ...o, pseudoElement: pe(other) });
  // alte Aufnahme an ihren alten Platz (die Gruppe steht schon dort, wo die neue Seite ist)
  const shift = `translate(${boxes.old.left - boxes.new.left}px, ${boxes.old.top - boxes.new.top}px)`;
  root.animate({ transform: [shift, shift] }, { ...o, pseudoElement: pe('old') });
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
