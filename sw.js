// Offline-Start für die Kicherkiste.
// Immer zuerst aus dem Netz laden (neue Versionen kommen sofort an). Ohne Netz startet die zuletzt gespeicherte Version.
// Die Dateiliste wird mit `node tests/update-sw.mjs` neu erzeugt (Version hochzählen bei jeder Veröffentlichung).
const CACHE = 'kicherkiste-v42';
const FILES = {
  "./": "afc4bb744d",
  "./index.html": "afc4bb744d",
  "./manifest.webmanifest": "503e2c4004",
  "./css/base.css": "3eb45d3626",
  "./css/bells.css": "2c827e84aa",
  "./css/blind.css": "5be18651e3",
  "./css/block.css": "2b29552b13",
  "./css/chat.css": "934ee3e952",
  "./css/components.css": "6e4bc97e75",
  "./css/cutepresso.css": "b27a28d0a0",
  "./css/diary.css": "3861b8af87",
  "./css/escape.css": "925cabe3dd",
  "./css/flap.css": "d73a7271e1",
  "./css/fonts.css": "a01d2c126c",
  "./css/foto.css": "09722496e0",
  "./css/games.css": "5de3c6ac9a",
  "./css/garden.css": "5c3199a0f8",
  "./css/jump.css": "db835bd894",
  "./css/krimi.css": "cba74fdc5e",
  "./css/krimi2.css": "b235c13170",
  "./css/meld.css": "beb1801af0",
  "./css/news.css": "60879c9cc4",
  "./css/rounds.css": "72440888b9",
  "./css/scene.css": "c0b4b067f1",
  "./css/screens.css": "587437691b",
  "./css/ships.css": "446420b2fd",
  "./css/solo.css": "d0163c8391",
  "./css/stars.css": "9c22a3b431",
  "./css/themes.css": "269214387c",
  "./css/ttt.css": "eaad8feee8",
  "./css/wardrobe.css": "5a3eec75de",
  "./css/wave.css": "35dbecdb75",
  "./js/art/flowers.js": "019fcc1b66",
  "./js/art/heart.js": "5e23e74270",
  "./js/art/icons.js": "8b1e51f834",
  "./js/art/mascots.js": "95337507ce",
  "./js/art/oscar-items.js": "712cae78b2",
  "./js/art/shapes.js": "01cc5dcc8b",
  "./js/core/chat-ui.js": "ebf5937291",
  "./js/core/chat.js": "ceac84ee96",
  "./js/core/daily.js": "8e5f26dd5a",
  "./js/core/diary-logic.js": "bf68433074",
  "./js/core/diary.js": "7e1c1b1955",
  "./js/core/dom.js": "d6c06aa429",
  "./js/core/fresh.js": "708cc45623",
  "./js/core/fx.js": "8fca740d59",
  "./js/core/garden-logic.js": "50c4c0edf6",
  "./js/core/garden.js": "41eda01988",
  "./js/core/net.js": "26bbe5f7bc",
  "./js/core/night.js": "c7020fdb82",
  "./js/core/notify.js": "e9d1c7f699",
  "./js/core/photos.js": "363e899edd",
  "./js/core/router.js": "2ea32d8328",
  "./js/core/scene.js": "aa1a1e44c5",
  "./js/core/solo.js": "6806d5c525",
  "./js/core/sound.js": "b4696d6ff3",
  "./js/core/stats.js": "94447dda7d",
  "./js/core/store.js": "4afcadd707",
  "./js/core/sync.js": "2e3ff0321f",
  "./js/core/theme.js": "65e7aa43da",
  "./js/core/ui.js": "b3438d2de0",
  "./js/core/unbox.js": "c7f584a130",
  "./js/core/update.js": "01ceb530be",
  "./js/core/util.js": "26689a2806",
  "./js/core/wardrobe-logic.js": "9dfa624517",
  "./js/core/wardrobe.js": "b606e2268e",
  "./js/cpu/bot.js": "2d2309af05",
  "./js/cpu/emoji.js": "93debfcbce",
  "./js/cpu/persona.js": "be1fca5348",
  "./js/cpu/trace.js": "86659384cf",
  "./js/data/characters-more.js": "2b5e08e452",
  "./js/data/characters.js": "e0159b6205",
  "./js/data/diary.js": "2306f597a2",
  "./js/data/levels.js": "fb220b7564",
  "./js/data/news.js": "87dd076242",
  "./js/data/questions-more.js": "14f0a49009",
  "./js/data/questions.js": "0f5e362228",
  "./js/data/redewendungen.js": "5a416b9246",
  "./js/data/terms-more.js": "a9e1a436b9",
  "./js/data/terms.js": "162540867b",
  "./js/data/words-more.js": "34c43cfd00",
  "./js/data/words.js": "782e061a45",
  "./js/games/bells/abilities.js": "39bba733a7",
  "./js/games/bells/icon-art.js": "3dfe61ddfd",
  "./js/games/bells/icon-parts.js": "17d5adb89d",
  "./js/games/bells/icons.js": "a47f4686a5",
  "./js/games/bells/logic.js": "412a3046a6",
  "./js/games/bells/scenes.js": "1d83860673",
  "./js/games/bells/view.js": "1ec2abcb4f",
  "./js/games/bells/worlds.js": "d034583241",
  "./js/games/blind/cpu.js": "8a52840a75",
  "./js/games/blind/logic.js": "aaaccc6671",
  "./js/games/blind/media.js": "e6343f59b3",
  "./js/games/blind/record.js": "9a23663b94",
  "./js/games/blind/soulwatch.js": "5a4a12ad91",
  "./js/games/blind/swlist.js": "f595529904",
  "./js/games/blind/topic-view.js": "ca35c351f1",
  "./js/games/blind/topics.js": "c27bde92f8",
  "./js/games/blind/view.js": "a4ece204d3",
  "./js/games/blind/words.js": "1b9e24ee1a",
  "./js/games/block/logic.js": "6845860ed2",
  "./js/games/block/view.js": "814dce0440",
  "./js/games/common.js": "db1c11dedd",
  "./js/games/cutepresso/cpu.js": "ac1d27ba23",
  "./js/games/cutepresso/logic.js": "35c0c533bb",
  "./js/games/cutepresso/view.js": "b1d625441a",
  "./js/games/draw/canvas.js": "799af6e31d",
  "./js/games/draw/cpu.js": "6a7f2dfab0",
  "./js/games/draw/logic.js": "4bf488ea42",
  "./js/games/draw/view.js": "4b930c0a35",
  "./js/games/emo-ui.js": "1972cccc04",
  "./js/games/escape/art.js": "6b6c4a9fb9",
  "./js/games/escape/cpu.js": "232643a55d",
  "./js/games/escape/logic.js": "be0252872d",
  "./js/games/escape/puzzles.js": "59478661be",
  "./js/games/escape/rng.js": "255bf6d7cd",
  "./js/games/escape/rooms.js": "ef22203be2",
  "./js/games/escape/symbols.js": "3b70d384d2",
  "./js/games/escape/themes.js": "02f919f08c",
  "./js/games/escape/view.js": "5d6aa8fd13",
  "./js/games/flap/logic.js": "7a0880f4dd",
  "./js/games/flap/view.js": "1726d245b4",
  "./js/games/foto/logic.js": "60e9300320",
  "./js/games/foto/tasks.js": "f67a721f32",
  "./js/games/foto/view.js": "64e79517b1",
  "./js/games/glow.js": "79eb4226e1",
  "./js/games/hangman/cpu.js": "68ccbec01e",
  "./js/games/hangman/logic.js": "8d3cd2cbe9",
  "./js/games/hangman/view.js": "ffe89b20cf",
  "./js/games/hurdle.js": "9864f66139",
  "./js/games/info.js": "972ed39e52",
  "./js/games/jump/daily.js": "a181648d26",
  "./js/games/jump/engine.js": "a38020f913",
  "./js/games/jump/view.js": "d2bb3c8806",
  "./js/games/jump/world.js": "5b10d3852c",
  "./js/games/krimi/art.js": "daa82b609a",
  "./js/games/krimi/cpu.js": "59d08d8fcc",
  "./js/games/krimi/fall-orte.js": "0ba8d0df03",
  "./js/games/krimi/fall-personen.js": "d26bfdc970",
  "./js/games/krimi/fall-spuren.js": "bf0f384811",
  "./js/games/krimi/fall.js": "3353f9af16",
  "./js/games/krimi/logic.js": "b2dd823c60",
  "./js/games/krimi/puppe/art.js": "4109a7f994",
  "./js/games/krimi/puppe/logic.js": "c96810812a",
  "./js/games/krimi/puppe/puzzles.js": "b9dc838688",
  "./js/games/krimi/puppe/story.js": "15a3fc979d",
  "./js/games/krimi/puppe/view.js": "1adf08a6c4",
  "./js/games/krimi/tools.js": "1c4fbfe9b4",
  "./js/games/krimi/view.js": "fd73b8e4ad",
  "./js/games/meld/cpu.js": "841dfa6c0d",
  "./js/games/meld/logic.js": "1737190ed6",
  "./js/games/meld/view.js": "ac21e2415d",
  "./js/games/mime/cpu.js": "152cc3bfa1",
  "./js/games/mime/logic.js": "d5a199a03f",
  "./js/games/mime/view.js": "9ac2d98b7d",
  "./js/games/number/cpu.js": "8c6ca0320e",
  "./js/games/number/logic.js": "d8e90ccdaa",
  "./js/games/number/view.js": "284699cb34",
  "./js/games/quality.js": "4122c9246e",
  "./js/games/registry.js": "1bee3cd192",
  "./js/games/rounds-ui.js": "aacaad47e3",
  "./js/games/rounds.js": "fcc0b6426a",
  "./js/games/secret.js": "77096be7db",
  "./js/games/ships/art.js": "0f5164b224",
  "./js/games/ships/cpu.js": "45b0688f78",
  "./js/games/ships/logic.js": "6eb3222446",
  "./js/games/ships/view.js": "6d2b27d83e",
  "./js/games/solo-ui.js": "ff7e00df32",
  "./js/games/stars/logic.js": "a23c93ebb8",
  "./js/games/stars/view.js": "ac199c2565",
  "./js/games/ttt/cpu.js": "a3d076023a",
  "./js/games/ttt/logic.js": "280ffc3cab",
  "./js/games/ttt/view.js": "d062f28755",
  "./js/games/wave/cards.js": "39bb65fbb5",
  "./js/games/wave/cpu.js": "51c60af78c",
  "./js/games/wave/dial.js": "56fc5b8127",
  "./js/games/wave/logic.js": "b7120f6f6a",
  "./js/games/wave/view.js": "58816c414a",
  "./js/games/whoami/cpu.js": "32b3682135",
  "./js/games/whoami/kb.js": "3a07edbfd7",
  "./js/games/whoami/logic.js": "97fd73a55d",
  "./js/games/whoami/view.js": "9c298f22f7",
  "./js/main.js": "5ff52bb6f5",
  "./js/screens/abenteuer.js": "28d146e7db",
  "./js/screens/dev.js": "ffe3adfc03",
  "./js/screens/game.js": "d55b854da7",
  "./js/screens/garten.js": "0abd2dcf7b",
  "./js/screens/lobby.js": "2c5afb2f9d",
  "./js/screens/news.js": "b21f2cd5d1",
  "./js/screens/resume.js": "77aeba2d39",
  "./js/screens/schrank.js": "ceca5ba3aa",
  "./js/screens/settings.js": "2837119814",
  "./js/screens/setup.js": "74c11aeec9",
  "./js/screens/tagebuch.js": "c29be6e72d",
  "./js/screens/wer.js": "26c29df851",
  "./js/version.js": "abeb3baf77",
  "./assets/fonts/anton.woff2": "b9beea0804",
  "./assets/fonts/caveat.woff2": "e25ad33cc7",
  "./assets/fonts/mochiy-pop-one.woff2": "21e4d04218",
  "./assets/fonts/nunito.woff2": "76388dbfe3",
  "./assets/fonts/space-grotesk.woff2": "c0781ea2f2",
  "./assets/icons/icon-180.png": "31ba917086",
  "./assets/icons/icon-192.png": "f757dce1bd",
  "./assets/icons/icon-512.png": "49e19532a4",
  "./assets/icons/icon.svg": "b312107532",
  "./vendor/realtime.js": "294bd79e93"
}; // AUTO

// Installieren: alle Dateien der neuen Version speichern. Unveränderte Dateien (gleiche Prüfnummer) werden aus
// dem alten Speicher übernommen, nur geänderte kommen frisch von GitHub – und das in kleinen Gruppen,
// damit GitHub nicht zu viele Anfragen auf einmal sieht (sonst „Rate limit exceeded“).
const TAG = 'x-kk-hash';
async function tagged(r, h) {
  const hd = new Headers(r.headers);
  hd.set(TAG, h);
  return new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: hd });
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const old = await Promise.all((await caches.keys()).filter((k) => k !== CACHE).map((k) => caches.open(k)));
    const reuse = async (f, h) => {
      for (const o of old) { const r = await o.match(f); if (r && r.headers.get(TAG) === h) return r; }
      return null;
    };
    const list = Object.entries(FILES);
    for (let i = 0; i < list.length; i += 6) {
      await Promise.all(list.slice(i, i + 6).map(async ([f, h]) => {
        try {
          const r = (await reuse(f, h)) || await fetch(new Request(f, { cache: 'reload' }));
          if (r.ok) await c.put(f, await tagged(r, h));
        } catch { /* fehlt eine Datei, kommt sie später aus dem Netz */ }
      }));
    }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Laden: Die Startseite kommt frisch aus dem Netz (ohne Netz aus dem Speicher). Alle anderen Dateien kommen aus dem
// Speicher dieser Version – sie wurden beim Installieren genau für diese Version geholt. Neue Versionen erkennt der
// Browser an sw.js; dann wird oben neu installiert. So fragt ein App-Start nur ein, zwei Dateien bei GitHub an.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // Live-Verbindung und fremde Server laufen direkt übers Netz
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Andere Seiten derselben Adresse (z. B. Soulwatch) gehören nicht in den Kicherkiste-Speicher
  if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const fromCache = () => caches.match(e.request, { ignoreSearch: true })
    .then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }))
        .then((r) => (r.ok ? r : fromCache().then((x) => x || r)))
        .catch(() => fromCache().then((x) => x || Response.error())),
    );
    return;
  }
  e.respondWith(
    fromCache().then((x) => x || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    })),
  );
});
