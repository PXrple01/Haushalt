// Updates sauber übernehmen.
// Problem: Bleibt die App offen (oder im Hintergrund), während eine neue Version live geht, holt sie Spiele, die
// erst später geöffnet werden, schon in der neuen Fassung – der Rest läuft noch alt. Passen die Teile nicht mehr
// zusammen, startet ein Spiel nicht.
// Lösung:
// 1. Neue Version erkennen: Der Service Worker übernimmt die Seite („controllerchange“). Damit das auch bei lange
//    offener App passiert, wird beim Zurückkommen in die App nach einer neuen Version gefragt, außerdem beim Start und alle 15 Minuten (höchstens alle 3 Minuten).
// 2. In einem ruhigen Moment neu laden: Lobby, Garten, Abenteuer-Auswahl – nie mitten im Spiel, nie beim Tippen,
//    nicht bei offenen Dialogen. Am liebsten, während die App im Hintergrund ist (dann sieht man es gar nicht).
//    Danach geht es direkt wieder dorthin, wo man war (nicht zurück zu „Wer spielt?“).
// 3. Sicherheitsnetz: Lässt sich ein Teil der App nicht laden (alte und neue Teile gemischt), einmal neu laden.
const BACK = 'kk-reload-to';   // sessionStorage: wohin nach dem Neuladen
const TRY = 'kk-reload-try';   // sessionStorage: Zeitpunkt des letzten Rettungs-Neuladens
const SAFE = /^(#\/(lobby|garten|schrank|tagebuch|abenteuer|wer)?)?$/;
const MODULE_ERR = /does not provide an export named|import not found|Importing binding name|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

let stale = false;
let lastCheck = 0;
const EVERY = 3 * 60e3; // höchstens alle 3 Minuten nachfragen (GitHub drosselt sonst)

const ss = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* egal */ } },
  del: (k) => { try { sessionStorage.removeItem(k); } catch { /* egal */ } },
};

export const isStale = () => stale;

// Gibt es gerade etwas, das ein Neuladen stören würde?
function busy() {
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return true;
  if (document.documentElement.classList.contains('news-open')) return true; // Update-Diashow läuft
  return !!document.querySelector('.chat-root.open, .sheet-wrap, .dialog-wrap, .handoff, .ub-root');
}

function reload(hash) {
  ss.set(BACK, hash || '#/lobby');
  location.reload();
}

// Neu laden, wenn es gerade passt. target: die Seite, die gleich kommt (der Router fragt vor dem Wechsel)
export function reloadIfStale(target = location.hash) {
  if (!stale || !SAFE.test(target || '') || busy()) return false;
  reload(target || '#/lobby');
  return true;
}

export function markStale() {
  stale = true;
  // Im Hintergrund sofort, sonst kurz warten (die neue Version speichert sich noch) und auf ruhiger Seite neu laden
  if (document.visibilityState === 'hidden') reloadIfStale();
  else setTimeout(() => reloadIfStale(), 1500);
}

// Teil der App ließ sich nicht laden → einmal neu laden (nie in einer Schleife)
export function recoverFrom(err) {
  if (!MODULE_ERR.test(String(err?.message || err || ''))) return false;
  const last = +(ss.get(TRY) || 0);
  if (Date.now() - last < 60e3) return false;
  ss.set(TRY, String(Date.now()));
  reload(location.hash);
  return true;
}

// Beim Start: Wurde die App gerade von uns neu geladen? Dann diese Adresse statt „Wer spielt?“
export function takeReturnHash() {
  const h = ss.get(BACK);
  ss.del(BACK);
  return h && /^#\/[a-z0-9/]+$/i.test(h) ? h : null;
}

// Nach einer neuen Version fragen (die App selbst lädt keine Seite neu – der Browser fragt sonst nur beim Öffnen)
function checkForUpdate() {
  if (stale) { reloadIfStale(); return; }
  if (!('serviceWorker' in navigator) || Date.now() - lastCheck < EVERY) return;
  lastCheck = Date.now();
  navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
}

export function watchUpdates() {
  if ('serviceWorker' in navigator) {
    // Beim allerersten Besuch übernimmt der Service Worker die Seite auch – das ist kein Update
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      markStale();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') reloadIfStale();
    else checkForUpdate();
  });
  // Gleich beim Start und dann alle 15 Minuten fragen, solange die App offen ist
  setTimeout(checkForUpdate, 5000);
  setInterval(() => { if (document.visibilityState === 'visible') checkForUpdate(); }, 15 * 60e3);
  window.addEventListener('focus', checkForUpdate);
  window.addEventListener('pageshow', checkForUpdate);
  window.addEventListener('unhandledrejection', (e) => recoverFrom(e.reason));
  window.addEventListener('error', (e) => recoverFrom(e.error || e.message));
}
