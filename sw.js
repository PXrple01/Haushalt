// Offline-Start für die Kicherkiste.
// Immer zuerst aus dem Netz laden (neue Versionen kommen sofort an). Ohne Netz startet die zuletzt gespeicherte Version.
// Die Dateiliste wird mit `node tests/update-sw.mjs` neu erzeugt (Version hochzählen bei jeder Veröffentlichung).
const CACHE = 'kicherkiste-v18';
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/base.css",
  "./css/blind.css",
  "./css/components.css",
  "./css/cutepresso.css",
  "./css/escape.css",
  "./css/fonts.css",
  "./css/games.css",
  "./css/jump.css",
  "./css/krimi.css",
  "./css/krimi2.css",
  "./css/meld.css",
  "./css/rounds.css",
  "./css/scene.css",
  "./css/screens.css",
  "./css/ships.css",
  "./css/themes.css",
  "./css/ttt.css",
  "./css/wave.css",
  "./js/art/heart.js",
  "./js/art/icons.js",
  "./js/art/mascots.js",
  "./js/core/dom.js",
  "./js/core/fx.js",
  "./js/core/net.js",
  "./js/core/notify.js",
  "./js/core/router.js",
  "./js/core/scene.js",
  "./js/core/solo.js",
  "./js/core/sound.js",
  "./js/core/stats.js",
  "./js/core/store.js",
  "./js/core/sync.js",
  "./js/core/theme.js",
  "./js/core/ui.js",
  "./js/core/util.js",
  "./js/cpu/bot.js",
  "./js/cpu/emoji.js",
  "./js/cpu/persona.js",
  "./js/cpu/trace.js",
  "./js/data/characters-more.js",
  "./js/data/characters.js",
  "./js/data/levels.js",
  "./js/data/questions-more.js",
  "./js/data/questions.js",
  "./js/data/redewendungen.js",
  "./js/data/terms-more.js",
  "./js/data/terms.js",
  "./js/data/words-more.js",
  "./js/data/words.js",
  "./js/games/blind/cpu.js",
  "./js/games/blind/logic.js",
  "./js/games/blind/media.js",
  "./js/games/blind/record.js",
  "./js/games/blind/soulwatch.js",
  "./js/games/blind/swlist.js",
  "./js/games/blind/topic-view.js",
  "./js/games/blind/topics.js",
  "./js/games/blind/view.js",
  "./js/games/blind/words.js",
  "./js/games/common.js",
  "./js/games/cutepresso/cpu.js",
  "./js/games/cutepresso/logic.js",
  "./js/games/cutepresso/view.js",
  "./js/games/draw/canvas.js",
  "./js/games/draw/cpu.js",
  "./js/games/draw/logic.js",
  "./js/games/draw/view.js",
  "./js/games/emo-ui.js",
  "./js/games/escape/art.js",
  "./js/games/escape/cpu.js",
  "./js/games/escape/logic.js",
  "./js/games/escape/puzzles.js",
  "./js/games/escape/rng.js",
  "./js/games/escape/rooms.js",
  "./js/games/escape/symbols.js",
  "./js/games/escape/themes.js",
  "./js/games/escape/view.js",
  "./js/games/hangman/cpu.js",
  "./js/games/hangman/logic.js",
  "./js/games/hangman/view.js",
  "./js/games/info.js",
  "./js/games/jump/daily.js",
  "./js/games/jump/engine.js",
  "./js/games/jump/view.js",
  "./js/games/jump/world.js",
  "./js/games/krimi/art.js",
  "./js/games/krimi/cpu.js",
  "./js/games/krimi/fall-orte.js",
  "./js/games/krimi/fall-personen.js",
  "./js/games/krimi/fall-spuren.js",
  "./js/games/krimi/fall.js",
  "./js/games/krimi/logic.js",
  "./js/games/krimi/puppe/art.js",
  "./js/games/krimi/puppe/logic.js",
  "./js/games/krimi/puppe/puzzles.js",
  "./js/games/krimi/puppe/story.js",
  "./js/games/krimi/puppe/view.js",
  "./js/games/krimi/tools.js",
  "./js/games/krimi/view.js",
  "./js/games/meld/cpu.js",
  "./js/games/meld/logic.js",
  "./js/games/meld/view.js",
  "./js/games/mime/cpu.js",
  "./js/games/mime/logic.js",
  "./js/games/mime/view.js",
  "./js/games/number/cpu.js",
  "./js/games/number/logic.js",
  "./js/games/number/view.js",
  "./js/games/registry.js",
  "./js/games/rounds-ui.js",
  "./js/games/rounds.js",
  "./js/games/secret.js",
  "./js/games/ships/art.js",
  "./js/games/ships/cpu.js",
  "./js/games/ships/logic.js",
  "./js/games/ships/view.js",
  "./js/games/ttt/cpu.js",
  "./js/games/ttt/logic.js",
  "./js/games/ttt/view.js",
  "./js/games/wave/cards.js",
  "./js/games/wave/cpu.js",
  "./js/games/wave/dial.js",
  "./js/games/wave/logic.js",
  "./js/games/wave/view.js",
  "./js/games/whoami/cpu.js",
  "./js/games/whoami/kb.js",
  "./js/games/whoami/logic.js",
  "./js/games/whoami/view.js",
  "./js/main.js",
  "./js/screens/abenteuer.js",
  "./js/screens/dev.js",
  "./js/screens/game.js",
  "./js/screens/lobby.js",
  "./js/screens/resume.js",
  "./js/screens/settings.js",
  "./js/screens/setup.js",
  "./js/screens/wer.js",
  "./assets/fonts/anton.woff2",
  "./assets/fonts/caveat.woff2",
  "./assets/fonts/mochiy-pop-one.woff2",
  "./assets/fonts/nunito.woff2",
  "./assets/fonts/space-grotesk.woff2",
  "./assets/icons/icon-180.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon.svg",
  "./vendor/realtime.js"
]; // AUTO

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // Live-Verbindung und fremde Server laufen direkt übers Netz
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Andere Seiten derselben Adresse (z. B. Soulwatch) gehören nicht in den Kicherkiste-Speicher
  if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true })
    .then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }
        if (r.status >= 500) return fromCache().then((x) => x || r);
        return r;
      })
      .catch(() => fromCache().then((x) => x || Response.error())),
  );
});
