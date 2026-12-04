# Übergabe für spätere Sitzungen – Kicherkiste

Stand: 04.12.2026, Version 3.5: Feinschliff – Titel ohne Trennstrich, kompaktere Lobby, Tür am PC links, ruhigere Karten, Verlauf hinter dem Start-Knopf (siehe 3b). Version 3.4: Design-Umbau – Abenteuer-Bereich, neue Lobby, Seitenübergänge, Bugfixes. Version 3.3: + Cutepresso (Redewendungs-Rätsel). Version 3.2: + Schwierigkeitsstufen pro Begriff (`js/data/levels.js`). Version 3.1: + Krimi-Fall 2 „Seid ihr alle da?“. Version 3.0: + Krimi für zwei (vorher: Pantomime, Kritzelspiel, Herzchen versenken, Escape-Abenteuer, riesige Pools). Cache-Version steht in `sw.js`. Bauplan mit Design-System und Etappen: `PLAN.md`.

## 1. Was das Projekt ist
- Private PWA mit acht Spielen für Johann (`joh`) und Josefine (`jos`), Sprache Deutsch: `hangman`, `whoami`, `number`, `mime` (Pantomime), `draw` (Kritzelspiel – nicht „Montagsmaler“ nennen!), `ships` (Herzchen versenken), `escape` (Escape-Abenteuer, kooperativ), `krimi` (Krimi für zwei, kooperativ, ab 16).
- **Anzeigename von Josefine ist „Baby“** (Wunsch des Nutzers). Echte Namen nur auf „Wer spielt?“ (`realName`), überall sonst `nameOf()` (Spitznamen, in den Einstellungen änderbar, `prefs.nicks`).
- Themes: `baby` (Cutecore-Stickerbuch, Einhorn **Kiki**) und `lila` (Neon-Nacht mit Manga-Akzenten, Katze **Kuro**). Standard je Person, umschaltbar.
- Modi: `couch` (Nebeneinander, ein Gerät, Übergabe-Bildschirme) und `remote` (Weit weg, zwei Geräte live).

## 2. Repo, Branches, Hosting
- Repo `PXrple01/Haushalt` (öffentlich, für kostenloses GitHub Pages). Live: **https://pxrple01.github.io/Haushalt/** (Pages aus `main`, Ordner `/`).
- Arbeiten auf einem `claude/…`-Branch; veröffentlichen mit `git push origin HEAD:main` (nach Freigabe durch den Nutzer).
- Alte Branches `haushaltsbuch` und `julipod` sind Altlasten (Nutzer wollte sie löschen; Claude darf das per Proxy nicht).
- Commit-Nachrichten auf Deutsch, mit den Attribution-Zeilen aus dem System-Hinweis. Keine Modellnamen in Commits/Code.
- Vor jeder Veröffentlichung: `node tests/update-sw.mjs --bump` (Dateiliste + Cache-Version in `sw.js`).

## 3. Aufbau
- Kein Build-Schritt. ES-Module, `index.html` lädt `js/main.js`.
- `js/core/`: `router` (Hash-Routen `#/wer`, `#/lobby`, `#/abenteuer`, `#/neu/<spiel>`, `#/spiel/<id>`, `#/dev`), `store` (localStorage mit Präfix `kk:`, Test-Namensraum `?ns=a`), `theme`, `scene` (Hintergründe), `fx` (Partikel-Leinwand), `sound` (Web Audio), `ui` (Toast/Blatt/Dialog/Übergabe/Segment), `net` (Supabase Realtime), `sync` (Ereignis-Protokoll), `stats` (Duell-Bilanz), `notify` (Einladungen, „Du bist dran“, Bilanz-Einträge), `util`.
- `js/games/<spiel>/logic.js` = reine Logik (`reduce(meta, evs)`, `todo`, `label`), `view.js` = Oberfläche (`setup(root)`, `play(root, sid)`). Gemeinsames in `js/games/common.js`.
- `js/data/`: Grundpools + große Erweiterungen in `*-more.js` (werden beim Laden zusammengeführt, Dopplungen fliegen raus): Wörter ~4000 (`words.js` + `words-more.js`), Figuren ~2300 (`characters.js` + `characters-more.js`), Begriffe Pantomime/Kritzelspiel je ~1200 (`terms.js` + `terms-more.js`, `!` = schwer, `~` = leicht), Fragen-Ideen 159 mit Regeln `test(n)` und Kategorien (`questions.js` + `questions-more.js`). `tests/logic.test.mjs` prüft alle Einträge (Galgenmännchen-Wörter nur Buchstaben/Leerzeichen/Bindestrich, keine Kommas in Namen).
- Neue Spiele hängen in `js/games/registry.js` (LOGIC/VIEW), `js/games/info.js` (Titel), `js/core/sync.js` (`GAMES` zur Prüfung), `js/core/router.js` (Route `#/neu/<spiel>`) und in der Lobby.
- Rundenspiele (Pantomime, Kritzelspiel): gemeinsame Logik `js/games/rounds.js`, Oberfläche `rounds-ui.js` (Einstellungen, Punkte-Leiste, Ring-Timer, 3-2-1, Vorhang). Leinwand `js/games/draw/canvas.js` (Koordinaten 0–1000, Striche vereinfacht), Kunstbuch lokal (`kunstbuch`).
- Herzchen versenken: `js/games/ships/` (8×8, Flotte verschleiert, Treffer = nochmal, Bombe 3×3), Figuren-SVGs in `art.js`. Zwei Flotten (`FLEETS`: klassisch/kurvig, im `setup`-Ereignis `fleet`). Figuren = Felder in Grundform (`SHAPES`), Lage `o` = Index in `orientsOf(id)` (Drehen + Spiegeln, mit `rot`/`flip` für die Grafik); alte Partien mit `dir: 'h'|'v'` gelten weiter. Achtung: `--cell` erst setzen, wenn das Meer im DOM ist (`setBody` räumt alte Meere weg).
- `vendor/realtime.js` = `@supabase/realtime-js` 2.119.1, mit esbuild gebündelt (nur `RealtimeClient`).

## 3b. Lobby, Abenteuer-Bereich, Übergänge (Version 3.4/3.5)
- **„Wer spielt?“** (`js/screens/wer.js`): volles Herz-Intro nur beim ersten Start des Tages (`introDay` im Speicher), danach steht das Herz sofort bereit.
- **Lobby** (`js/screens/lobby.js`): Begrüßung mit Bilanz-Knopf (`.score-pill`; am Handy öffnet er ein Blatt mit allen Spielen, der Bilanz-Kasten `.score` ist dort ausgeblendet; ab 960 px steht der Kasten links und der Knopf ist weg), Modus, laufende Partien, ein Raster aller Minispiele – ganz oben die Karte **Zuletzt gespielt** (`.toy.again`, `data-feat`, letztes beendetes Minispiel der letzten 14 Tage mit Stand in diesem Spiel; „Neu“ an Cutepresso verschwindet nach der ersten Partie), danach die Tür **Abenteuer** (`.toy.portal`, steht außerhalb von `.toys`: Flügel öffnen sich, Funken, dann `nav('#/abenteuer')`). Ab 960 px zweispaltig (links Begrüßung/Modus/Bilanz/Tür, rechts Minispiele; ab 1200 px breiter).
- **Kartentitel** (`.toy .t-title`) werden nie getrennt: Schriftgröße = `min(--tfs, 100cqi / --tw)` (Container-Einheiten). `--tfs` = Wunschgröße der Karte, `--tw` = Breite des längsten Wortes in em, je Karte und Design gemessen. Neue Karte mit langem Titel → `--tw` eintragen (Messung: längstes Wort ÷ Schriftgröße).
- **Ruhe:** Dauer-Animationen nur noch bei Maskottchen, Tür und (solange neu) Cutepresso; Krimi-Lupe glänzt nur bei Maus-Hover. Nebel im Lila-Hintergrund ohne `mix-blend-mode` (gleicher Look, weniger Rechenarbeit).
- **Abenteuer** (`js/screens/abenteuer.js`, Route `#/abenteuer`): Escape und Krimi, Verbindungs-Zeile (Code fehlt / Partner online …), laufende Abenteuer (`resumeList({ only, title })`). `ADVENTURES`, `homeOf(game)`, `homeLabel(game)` in `js/games/info.js`: Zurück aus Escape/Krimi führt in den Abenteuer-Bereich, sonst in die Lobby.
- **Router** (`js/core/router.js`): Verlaufseinträge tragen `{ i, from, sel }`. `nav(hash, { origin, sel })` merkt sich die angetippte Karte; `goBack(ziel)` macht `history.back()`, wenn man von dort kam (kein Verlaufs-Pingpong mehr). Beim Ersetzen eines Eintrags bleibt `from` immer erhalten (es beschreibt den Eintrag darunter) – sonst entstehen doppelte Lobby-Einträge. Übergänge sind reine Masken (kein Überblenden): vorwärts wächst die Seite aus der Karte (`expand`) oder öffnet sich als Kreis am Tipp-Punkt (`open`), zurück schrumpft sie in ihre Karte (`shrink`) bzw. schließt sich (`close`). Während des Wechsels (Klasse `vt-page`) sind `#scene`, `#app` und `#fx` eigene Ebenen: der Hintergrund läuft live weiter, alte und neue Seite teilen sich den Bildschirm über Pfad-Masken (`shape()` – eine zeigt die Form, die andere den Rest). Der Kartentitel (`.t-title`/`.r-text b`) fliegt als `kk-title` in die Kopfzeile (`.g-title`) und zurück. Vorher reagiert die Karte kurz (`anticipate()` in `fx.js`, CSS `.toy.<spiel>.go`). Scroll-Position wird beim Zurückgehen wiederhergestellt; Fokus springt nach dem Wechsel auf `#app`.
- **Spiel-CSS lädt mit dem Spiel** (`STYLES` in `js/games/registry.js`): `rounds`, `ships`, `escape`, `krimi`+`krimi2`, `cutepresso` stehen nicht mehr in `index.html`. Neue Spiel-CSS dort eintragen. `<link rel="modulepreload">` in `index.html` erzeugt `node tests/update-sw.mjs` aus den Importen.
- **Feststehender Start-Knopf:** `.setup > [data-a="start"]` und `.kr-setup > .kr-start` kleben unten (Daumen-Zone); dahinter ein weicher Verlauf (`.setup::after`), damit durchscrollender Inhalt nicht halb hervorschaut. „Zahl erraten“ hat eine feste Antwort-Leiste (`.ans-dock`).
- Hintergrund-Szenen heißen `.scn` (nicht `.sc` – das ist das Meer-Feld in Herzchen versenken). `tests/smoke.mjs` prüft, dass der Hintergrund eine Höhe hat.

## 4. Abgleich (wichtig!)
- Jede Partie = Liste von Ereignissen `{id, n (Lamport), by, t, ty, d}`; Zustand wird immer neu berechnet. Sortierung `(n, by, id)`.
- Fern-Modus: neue Ereignisse per Broadcast (`ev`), beim Verbinden `hello` (Anzahl je Partie + Bilanz) → fehlende Partien per `sync`. Flüchtig: `fx` (Reaktionen, tippt …, Anstupsen).
- Kanal = `kk-` + SHA-256(`kicherkiste:` + Code). Supabase-URL + öffentlicher Schlüssel (`sb_publishable_…`) stehen in `js/core/net.js` – derselbe öffentliche Schlüssel wie in der Watchlist, nur für Live-Kanäle. **Nichts wird in der Datenbank gespeichert.**
- Im Couch-Modus wird `e.by` nicht geprüft (alle Ereignisse kommen vom selben Gerät); Couch-„Rückgängig“ = Ereignis `undo {id}`.
- Geheimnisse (Wort/Figur/Zahl) werden mit `js/games/secret.js` verschleiert (kein echter Schutz).

## 4b. Escape-Abenteuer (`js/games/escape/`)
- Immer **zwei Handys** (Modus wird beim Öffnen auf „Weit weg“ gestellt, wenn ein Code da ist). Rollen je Raum: `handsOf(st, r)` = `r % 2 ? andere(first) : first`. Nur „Hände“ dürfen `act` senden (im Reducer geprüft).
- Rätsel entstehen aus dem Seed (`rng.js`, mulberry32) – beide Geräte rechnen dasselbe, nichts Geheimes wird verschickt. `puzzles.js` = 7 Arten (lock, wires, maze, echo, potion, safe, lineup) mit `gen/init/apply/hints/solution`.
- `themes.js` = 7 Geschichten (je 4 Räume, Texte, Farben `pal`, Symbole, Zutaten/Dinge/Figuren als „skin“). Grammatik: Geschlechter vermeiden (Nummern statt „der zweite Faden“), `goalTo` = „zum/zur …“.
- `logic.js`: Ereignisse `setup {theme,diff,seed,first}`, `ready`, `act {r,k,…}`, `hint {r,n}` (n verhindert Doppel-Tipps), `next {r}`, `cont`, `giveup`, `abort`. Zeit: `elapsed()` (Pause zwischen Räumen), Strafen 20 s/5 s/60 s, `timeUp()`, `starsOf()`.
- Oberfläche: `view.js` (Auswahl, Intro mit Schreibmaschine, Tür-Übergang, „Raum geschafft“, Zeit um, Finale, Rekorde `escapeRecords`), `rooms.js` (je Art Hände- und Wissen-Ansicht), `art.js` (Szenen, Figuren), `symbols.js` (30 Symbole, 9 Farben), Stil `css/escape.css`.

## 4c. Krimi für zwei (`js/games/krimi/`)
- Immer **zwei Handys**. Fall „Blutnacht im Hotel Edelweiß“ als Daten: `fall-orte.js` (4 Stockwerke, 23 Räume, 61 Fundstellen mit Bedingungen/Varianten, Grundriss-Rechtecke), `fall-spuren.js` (~180 Spuren: Spuren, Dokumente, Gegenstände, Aussagen, Funk-Antworten, Erkenntnisse, Fingerabdruck-Karten), `fall-personen.js` (8 Verdächtige: erstes Gespräch, Fragen, „Vorhalten“-Reaktionen, Fingerabdruck-Muster), `fall.js` (Einleitung, Ereignisse der Nacht, Erkenntnis-Kombinationen, Tipps, Anklagefragen, Ränge, Epiloge, Rekonstruktion, Chiffre/Tresor/Schachprotokoll). **Lösung:** Dr. Theodor Wendt (Skalpell, 21:52, Kerzen-Zeitzünder für das Klirren um 22:31, Rache für Elisabeth/Maries Erbe).
- Uhr = Minuten seit Mitternacht des 5. Jänner (23:00 = 1380, 06:00 = 1800), **eine Uhr für beide**: jede Handlung kostet Minuten, Spezialist ×1, sonst ×1,5 (`costFor`). Ereignisse der Nacht feuern minutengenau in `spend()` (00:05 Erpresserbrief, 00:21 Sauna, 00:30 Skistock, 01:00 Mord an Emil – oder nicht, 01:50 Fund, 03:00 Sturm vorbei, 03:30 Flucht, 05:00 Funk). Emil wird gerettet durch Vorhalten von Spiegel/Dienstbuch/Treppe/Durchdruck vor 1 Uhr oder Anwesenheit im Spa um 1 Uhr.
- Bedingungen (`test` in `logic.js`): `after/before`, `f/f2/nf/nf2` (Merker), `has/nhas/hasAny` (eigene Akte), `team…` (einer von beiden), `split` (Partner verhört Person X → Bluff), `together` (beide verhören dieselbe Person → „Zange“).
- Ereignisse: `setup {diff, spuren}`, `ready`, `go`, `search`, `talk`, `leave`, `ask`, `show`, `prints`, `radio`, `safe`, `cipher`, `rub`, `fp`, `pin/unpin/pmove`, `thread/unthread`, `hint {n}`, `aset {q,v}` (gemeinsame Anklageschrift, löscht Unterschriften), `sign {v}` (v = Formular-Version), `unsign`, `abort`. Der Zustand hat einen `feed` (ein Eintrag je Handlung/Ereignis) – die Oberfläche spielt nur neue Einträge ab (Fund-Blatt, Einblendungen, Laufband, Kosten).
- Oberfläche: `view.js` (Karte mit Grundriss, Akte, Tafel mit Ziehen/Fäden, Verhöre, Anklage, Einblendungen, Auflösung mit Rekonstruktion), `tools.js` (Chiffre Vigenère mit Schlüssel LISL, Tresor 120304, Durchdruck-Leinwand, Fingerabdruck-Vergleich, Schachprotokoll), `art.js` (Noir-Porträts, Symbole, Grundriss, Fingerabdrücke, Blutspritzer, Hotel im Sturm), Stil `css/krimi.css` (Variablen `--kr-*` auf `:root`, damit Blätter außerhalb des Spiels sie auch haben; Knöpfe im Krimi bewusst ohne Theme-Form). Lokales (Tab, Stockwerk, gesehene Spuren) in `kr_<sid>`, Bestwert in `krimiRecords`.

## 4c1. Cutepresso (`js/games/cutepresso/`, Daten `js/data/redewendungen.js`, Stil `css/cutepresso.css`)
- Übernommen aus dem eigenständigen Cutepresso-Spiel (Redewendungen + Maskottchen-Sprüche); Supabase/Push/Wörterbuch-Prüfung von dort sind **nicht** dabei – Abgleich läuft über die normale Kicherkiste-Verbindung.
- Ereignisse: `setup {seed, rounds, level} | {day}`, `start {p, r}` (Uhr startet), `guess {p, r, g}`, `giveup {p, r}`, `abort`. Bewertung `score()`: g/y/p/x. Runde: wer löst und ≥1 s schneller ist, gewinnt (sonst weniger Versuche). Tagesrätsel: `dailyIndex(dayKey)`, pro Durchgang der Liste neu gemischt.
- Weit weg: jeder spielt in seinem Tempo, sieht die Farben (ohne Buchstaben) des anderen. Nebeneinander: abwechselnd mit Übergabe, Reihenfolge wechselt je Runde (`orderOf`).
- Rätselbrett: Maskottchen klein in der Kopfzeile (Sprechblase schwebt ~4 s über dem Verlauf), Gegner als schmale Leiste (Kästchen per Antippen), Verlauf scrollt in sich und bleibt per `ResizeObserver` unten. `fit()` rechnet die Abstände unter der Spielfläche mit, damit die Seite nicht verrutscht.
- Knopf „Grüne einsetzen“: trägt `knownGreens()` in die Eingabe ein, Cursor springt in die erste Lücke; ⌫ rückwärts lässt richtige Grüne stehen.
- Tests: `node tests/fern-cutepresso.mjs [bilder]` (zwei Handys + Nebeneinander/Tagesrätsel), `node tests/cutepresso-layout.mjs [bilder]` (Handygrößen: kein Seiten-Scrollen, Grüne einsetzen, Gegner-Leiste).

## 4c2. Schwierigkeitsstufen der Pools (`js/data/levels.js`)
- Pantomime, Kritzelspiel und „Wer bin ich?“: pro Spiel und Kategorie `{ def, leicht, mittel, schwer }` (Komma-Listen). Reihenfolge: Eintrag dort → `!`/`~` im Begriff → `def` → Grundstufe der Kategorie. Neue Begriffe ohne Eintrag landen in `def`.
- „Wer bin ich?“ hat jetzt Stufen-Knöpfe im Figuren-Wähler (`CHAR_LEVELS`, `charItems(cat, level)`).
- Galgenmännchen: `levelOf` in `words.js` vergibt Punkte (mehrere Wörter, seltene Buchstaben J/Q/X/Y/V/ß/Umlaute, Länge, sehr kurz, viele verschiedene Buchstaben).
- Test „Schwierigkeit“ in `tests/logic.test.mjs` prüft, dass jede Stufe gut gefüllt ist und jede Zuordnung zu einem echten Begriff passt (Tippfehler fallen auf).

## 4d. Krimi Fall 2 „Seid ihr alle da?“ (`js/games/krimi/puppe/`)
- Eigener Fall mit eigener Logik, aber im selben Spiel `krimi`: Das `setup`-Ereignis trägt `case: 'puppe'`; `krimi/logic.js` und `krimi/view.js` leiten dann an `puppe/logic.js` bzw. `puppe/view.js` (`play2`) weiter. Fall-Auswahl im Setup (`krimiCase` lokal gemerkt), Bestwert in `krimiRecords.puppe`.
- Eigene Horror-Puppe (Kasperl aus dem Wiener Kasperltheater, „Seid ihr alle da?“) – bewusst KEINE Figuren oder Fallen aus Filmen nachbauen.
- `story.js`: Szenen (`SCENES`: puzzle/reveal/faden/tribunal/finale, je Rätsel zwei Rollen `[first, other]` und wer in Gefahr ist), Kasperl-Texte, Dokumente (Mappe, je Handy verschieden), Fäden, Tribunal (Frage 4: „Tobias“ = Wahrheit → Finale, „Brandl“ = was der Kasperl hören will → Ende „Applaus“), Finale, Enden. **Lösung:** Der zehnjährige Tobias hat 1998 mit der Krampusfackel das Feuer ausgelöst; Brandl, Haslinger und Pfeiffer haben es tödlich gemacht und vertuscht; der Brief des Vaters steckt im Kasperl.
- `puzzles.js`: fünf Rätsel mit `gen/init/apply/hint/auto` (Seed → beide Handys gleich): `marionette` (Fadenfarbe→Glied, Zielhaltung, Sicheln, sinkendes Seil), `blutspur` (Ursprung der Tropfen, Ansicht von oben gedreht), `drehbuehne` (7×7, Drehscheibe 3×3 dreht alle 3–4 Schritte samt Löchern und Person, Breitensuche prüft Lösbarkeit), `schatten` (Sieben-Segment-Ziffern auf 3–4 Karten verteilt, richtige Drehung je Karte), `orgel` (wandernde Takt-Zone, Kurbel-Ticks pro Sekunde vom Kurbel-Handy, Live-Nadel per `sendFx` an das andere Handy). Specs werden je Seed zwischengespeichert (`specsFor`).
- `logic.js`: Echtzeit-Uhr nur in Rätseln und Tribunal (`runT/usedMs/penaltyMs`), Blut je Spieler (5 L, 0 → Ende „blut“), Ereignisse `act/next/vote/votetimeout/pick/seam/hold/pullok/pullfail/hint/donate/timeup/overtime/giveup`. Zeit-Ereignisse (Nägel, Abstimmung 40 s, Vorhang 25 s, Zeit um) schickt das Handy, das es zuerst merkt; der Reducer prüft die Uhrzeit mit Toleranz.
- Oberfläche `puppe/view.js`, Grafiken `puppe/art.js` (Kasperl, Theater, Körper/Skizze, Boden, Bühne, Schatten, Orgel, Krokodil, Takt-Anzeige, Naht), Stil `css/krimi2.css` (Präfix `k2-`). Wenig Blut → `data-blood` am Bildschirm → verschwommen.

## 5. Testen
- Server: `python3 -m http.server 5178 --bind 127.0.0.1` im Repo. Chromium + Playwright sind vorinstalliert.
- `node tests/logic.test.mjs` (Spiellogik inkl. Escape: alle Rätsel lösbar und gleich auf beiden Geräten), `node tests/smoke.mjs [bilder]` (alle Bildschirme, beide Themes, 340/390/1280 px, ruhige Bewegung), `node tests/fern-galgenmaennchen.mjs`, `node tests/fern-werbinich-zahl.mjs`, `node tests/couch-werbinich-zahl.mjs`, `node tests/fern-herzchen.mjs`, `node tests/fern-pantomime.mjs`, `node tests/fern-kritzelspiel.mjs`, `node tests/couch-neue-spiele.mjs [bilder] [breite]` (Kritzelspiel, Pantomime, Herzchen versenken auf einem Handy, mit Neuladen).
- Escape: `node tests/fern-escape.mjs [bilder] [geschichte] [stufe]` spielt eine Geschichte komplett über die Oberfläche durch (mit Fehlern und Tipp, `RUHIG=1` für reduzierte Bewegung); `node tests/fern-escape-zeit.mjs` prüft Zeit um, Weiterspielen, Aufgeben, Beenden.
- Krimi: `node tests/fern-krimi.mjs [bilder]` (zwei Handys: Start, Durchsuchen, getrennte Akten, Bluff, Faden → Erkenntnis, Chiffre, Tresor, zweiter Mord, gemeinsame Anklage, Auflösung; `RUHIG=1`, `BREITE`/`HOEHE`). Die Fall-Daten prüft `tests/logic.test.mjs` (alle Verweise gültig, jede Spur erreichbar, Emil-Pfade, Bluff, Zange, Wertung).
- Krimi Fall 2: `node tests/fern-krimi2.mjs [bilder]` spielt alle Szenen über die Oberfläche durch (Kurbel per Ereignis), mit Sichel, Falle, Uneinigkeit beim Faden, falschem Urteil, Naht-Wischgeste und gemeinsamem Halten.
- Zwei Geräte lokal: `?net=local&ns=a` und `?net=local&ns=b` in **einem** Browser-Kontext (BroadcastChannel).
- Die echte WebSocket-Verbindung zu Supabase ist in der Cloud-Sandbox nicht testbar (Proxy blockt WebSockets). REST-Broadcast mit dem Schlüssel liefert 202 → Realtime ist freigeschaltet.
- Prüf-Seite `#/dev` zeigt alle Bausteine und Maskottchen-Stimmungen.

## 6. Bekannte Fallen
- Theme-Regeln immer mit `:where([data-theme=…])` schreiben (sonst Spezifitäts-Chaos).
- Inline-SVG-Pfade mit `pathLength="1"` + runden Enden zeigen ungezeichnet einen Punkt → `.part` ist bis zum Zeichnen unsichtbar.
- Updates in den Spielansichten laufen über eine Warteschlange (`schedule`), verglichen wird mit dem zuletzt angezeigten Stand (`shown`).
- `navigator.vibrate` erst nach der ersten Berührung (sonst Konsolen-Warnung).
- Neue Dateien → `tests/update-sw.mjs` laufen lassen, sonst fehlen sie offline.
- Overlays (Übergabe, Dialoge, Blätter, Vorhang, Countdown, Escape-Türen, Krimi-Einblendungen) räumt der Router bei jedem Bildschirmwechsel weg (`clearOverlays` in `ui.js`). Wartender Code in Spielansichten prüft `alive`, damit nach dem Verlassen nichts mehr auftaucht.
- View Transitions: Namen (`view-transition-name`) nie doppelt vergeben – sonst bricht der Übergang ab. Escape setzt `es-hero`/`es-sheet` nur für die Dauer des Karten-Übergangs.
- Seitenübergänge animieren nur `clip-path` auf `::view-transition-old/new(root)` (Klassen `vt-open/close/expand/shrink` an `<html>`). Kein Überblenden einbauen – sonst sieht man beide Seiten übereinander.
- Klassennamen vor dem Anlegen suchen (`grep`): `.sc` war doppelt vergeben und hat alle Hintergründe unsichtbar gemacht.

## 7. Ideen für später
- Weitere Krimi-Fälle: `CASE` in `fall.js` hat dieselbe Form – ein zweiter Fall bräuchte nur eigene Daten-Dateien und eine Auswahl im Setup.
- Weitere Spiele (z. B. „Wer kennt wen besser?“), weitere Escape-Geschichten (neues Objekt in `themes.js` mit 4 Räumen genügt) oder neue Rätsel-Arten (in `puzzles.js` + `rooms.js`).
- Eigene Wörter/Figuren-Listen speichern, Lieblingswörter.
- Bilanz-Verlauf mit Grafik, Abzeichen.
