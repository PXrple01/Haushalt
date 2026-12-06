// Gleiches Wort – der Computer spielt mit (gemeinsam, ohne Gewinner).
// Er hat ein kleines Wörter-Netz im Kopf: „Knoten“-Wörter (Meer, Kino, Weihnachten …) mit dem, was einem dazu
// einfällt, dazu die Themen-Listen der App (Tiere, Essen, Natur …). Nach jeder Runde sucht er ein Wort, das zu
// beiden letzten Wörtern passt: ein Knoten, an dem beide hängen, oder ein Wort, das beiden einfällt. Findet er
// keins, geht er auf dein Wort zu (das Naheliegendste dazu). Profi nimmt immer das beste, Clever eins der zwei
// besten, Verspielt ist sprunghafter. Er sieht dein aktuelles Wort nie, bevor beide aufgedeckt sind.
import { normName } from '../../core/util.js';
import { used } from './logic.js';
import { enc } from '../secret.js';
import { WORDS } from '../../data/words.js';

// Knoten → Einfälle (die ersten sind die naheliegendsten)
const NET = `
Meer: Strand, Wasser, Urlaub, Welle, Sand, Fisch, Sonne, Boot, Salz, Insel, Schwimmen, Blau, Muschel, Hai, Delfin
Strand: Meer, Sand, Sonne, Urlaub, Handtuch, Muschel, Sonnencreme, Eis, Welle, Palme, Liegestuhl
Urlaub: Reise, Strand, Meer, Koffer, Flugzeug, Sonne, Hotel, Sommer, Erholung, Ferien, Berge
Sommer: Sonne, Hitze, Eis, Urlaub, Strand, Ferien, Grillen, Schwimmbad, Sonnenbrille, Badesee
Winter: Schnee, Kälte, Weihnachten, Schlitten, Ski, Mütze, Handschuhe, Eis, Kakao, Schneemann
Weihnachten: Baum, Geschenk, Schnee, Familie, Plätzchen, Kerze, Lichterkette, Weihnachtsmann, Winter, Stern, Zimt
Schnee: Winter, Weiß, Kalt, Schneemann, Ski, Schlitten, Flocke, Eis, Weihnachten
Sonne: Sommer, Licht, Wärme, Gelb, Himmel, Strand, Hitze, Stern, Tag, Sonnenbrille
Mond: Nacht, Stern, Himmel, Weltall, Rakete, Vollmond, Schlafen, Dunkel
Nacht: Mond, Dunkel, Schlafen, Stern, Traum, Bett, Party, Eule
Weltall: Stern, Rakete, Planet, Mond, Astronaut, Sonne, Galaxie, Ufo, Erde
Liebe: Herz, Kuss, Partner, Hochzeit, Rot, Valentinstag, Romantik, Rose, Umarmung, Verliebt, Date
Herz: Liebe, Rot, Blut, Schlag, Gefühl, Valentinstag, Kuss
Hochzeit: Ring, Kleid, Liebe, Braut, Kirche, Feier, Torte, Tanz, Ehe
Kuss: Liebe, Lippen, Herz, Mund, Küssen, Umarmung, Date
Date: Liebe, Kino, Restaurant, Essen, Romantik, Blumen, Treffen, Abend
Kino: Film, Popcorn, Leinwand, Date, Ticket, Kinosaal, Schauspieler, Abend
Film: Kino, Serie, Schauspieler, Popcorn, Netflix, Fernseher, Regisseur, Hollywood
Serie: Netflix, Fernseher, Film, Folge, Staffel, Sofa, Binge
Musik: Lied, Song, Konzert, Gitarre, Klavier, Singen, Radio, Tanz, Band, Kopfhörer
Konzert: Musik, Band, Bühne, Ticket, Sänger, Festival, Publikum
Party: Feiern, Musik, Tanzen, Freunde, Geburtstag, Getränke, Disco, Nacht
Geburtstag: Kuchen, Geschenk, Party, Kerze, Feier, Torte, Luftballon, Alter
Geschenk: Geburtstag, Weihnachten, Überraschung, Schleife, Paket, Freude
Kuchen: Torte, Backen, Geburtstag, Kaffee, Schokolade, Zucker, Ofen, Sahne
Essen: Hunger, Kochen, Restaurant, Pizza, Nudeln, Teller, Lecker, Mahlzeit
Pizza: Italien, Käse, Tomate, Essen, Lieferdienst, Salami, Teig, Ofen
Italien: Pizza, Pasta, Rom, Urlaub, Eis, Venedig, Gelato
Kaffee: Morgen, Tasse, Koffein, Kuchen, Milch, Cafe, Bohne, Wach
Morgen: Frühstück, Kaffee, Aufstehen, Wecker, Sonnenaufgang, Müde
Frühstück: Morgen, Brötchen, Kaffee, Ei, Müsli, Marmelade, Toast
Schokolade: Süß, Kakao, Braun, Zucker, Ostern, Riegel, Kuchen
Ostern: Hase, Ei, Schokolade, Frühling, Nest, Suchen
Frühling: Blumen, Ostern, Sonne, Grün, Vögel, Blüte, Wärme
Herbst: Blätter, Regen, Wind, Kürbis, Drachen, Nebel, Bunt
Regen: Wasser, Schirm, Nass, Wolke, Gewitter, Pfütze, Herbst, Grau
Wasser: Meer, Trinken, Nass, Regen, Fluss, See, Schwimmen, Fisch, Blau
Fisch: Wasser, Meer, Angeln, Aquarium, Katze, Sushi, Hai, Schwimmen
Katze: Oscar, Miau, Fell, Haustier, Maus, Schnurren, Pfote, Tier, Hund, Fisch
Hund: Bellen, Haustier, Gassi, Katze, Knochen, Tier, Welpe, Leine
Tier: Hund, Katze, Zoo, Pferd, Vogel, Fisch, Bauernhof
Zoo: Tier, Löwe, Elefant, Affe, Giraffe, Käfig, Pinguin
Pferd: Reiten, Stall, Tier, Pony, Sattel, Bauernhof
Bauernhof: Kuh, Schwein, Pferd, Traktor, Huhn, Land, Milch
Garten: Blumen, Rasen, Baum, Gemüse, Gießkanne, Sommer, Grillen
Blume: Rose, Garten, Blüte, Frühling, Strauß, Biene, Duft
Baum: Wald, Holz, Blatt, Grün, Ast, Natur
Wald: Baum, Natur, Tiere, Pilze, Wandern, Grün, Holz
Berge: Wandern, Ski, Gipfel, Alpen, Schnee, Urlaub, Klettern
Sport: Fußball, Fitness, Laufen, Schwimmen, Tennis, Training, Ball
Fußball: Ball, Tor, Sport, Stadion, Mannschaft, Weltmeisterschaft
Schule: Lehrer, Lernen, Unterricht, Klasse, Hausaufgaben, Pause, Prüfung
Arbeit: Büro, Chef, Geld, Job, Kollegen, Computer, Montag
Geld: Euro, Bank, Arbeit, Reich, Sparen, Kaufen, Portemonnaie
Handy: Telefon, App, Nachricht, Smartphone, Akku, Internet, Instagram
Computer: Laptop, Internet, Tastatur, Bildschirm, Arbeit, Spiel
Spiel: Spielen, Brettspiel, Videospiel, Gewinnen, Würfel, Karten, Spaß
Auto: Fahren, Straße, Reifen, Führerschein, Stau, Tankstelle
Reise: Urlaub, Koffer, Flugzeug, Zug, Abenteuer, Welt
Flugzeug: Fliegen, Flughafen, Urlaub, Himmel, Pilot, Reise
Haus: Wohnung, Zuhause, Familie, Dach, Tür, Garten
Zuhause: Haus, Sofa, Familie, Gemütlich, Bett, Wohnung
Bett: Schlafen, Kissen, Decke, Nacht, Müde, Traum, Kuscheln
Schlafen: Bett, Nacht, Müde, Traum, Kissen, Decke
Märchen: Prinzessin, Drache, Hexe, Schloss, Einhorn, Zauber, Fee
Prinzessin: Krone, Schloss, Prinz, Märchen, Kleid, Disney
Farbe: Rot, Blau, Grün, Gelb, Malen, Regenbogen, Bunt
Malen: Farbe, Pinsel, Bild, Kunst, Zeichnen, Papier
Brille: Augen, Sehen, Oscar, Lesen, Glas, Optiker
Angst: Gruselig, Dunkel, Spinne, Horror, Schreck, Monster
Familie: Mama, Papa, Eltern, Kinder, Zuhause, Oma, Geschwister
`;

let IDX = null;
const key = (w) => normName(w).replace(/ /g, '');
function index() {
  if (IDX) return IDX;
  const hubs = new Map();   // key → { word, links: [Wort] }
  const back = new Map();   // key → Set(Knoten-Keys)
  const add = (from, to) => { const k = key(to); if (!back.has(k)) back.set(k, new Set()); back.get(k).add(key(from)); };
  for (const line of NET.trim().split('\n')) {
    const [h, rest] = line.split(':');
    const links = rest.split(',').map((x) => x.trim()).filter(Boolean);
    hubs.set(key(h), { word: h.trim(), links });
    for (const l of links) add(h, l);
  }
  // Themen-Listen der App: Wort → Themen-Knoten
  const CAT_HUB = { liebe: 'Liebe', tiere: 'Tier', essen: 'Essen', natur: 'Wald', freizeit: 'Spiel', orte: 'Reise', zuhause: 'Zuhause', fantasie: 'Märchen', meer: 'Meer', musik: 'Musik', sport: 'Sport', film: 'Film', weltall: 'Weltall', feste: 'Party', schule: 'Schule', verkehr: 'Auto', garten: 'Garten', technik: 'Computer', kleidung: 'Farbe', kindheit: 'Spiel' };
  for (const w of WORDS) { const hb = CAT_HUB[w.cat]; if (hb && !hubs.has(key(w.text))) add(hb, w.text); }
  IDX = { hubs, back };
  return IDX;
}
// Was fällt ihm zu einem Wort ein? (Knoten, an denen es hängt, und – wenn es selbst ein Knoten ist – seine Einfälle)
function thoughts(w) {
  const { hubs, back } = index();
  const k = key(w);
  const out = new Map(); // Wort → Nähe (höher = naheliegender)
  const put = (word, v) => { const kk = key(word); if (kk && kk !== k) out.set(word, Math.max(out.get(word) || 0, v)); };
  const own = hubs.get(k);
  if (own) own.links.forEach((l, i) => put(l, 3 - Math.min(2, i / 5)));
  for (const hk of back.get(k) || []) {
    const hub = hubs.get(hk);
    if (!hub) continue;
    put(hub.word, 3.2);
    hub.links.slice(0, 6).forEach((l, i) => put(l, 1.2 - i * .1));
  }
  // Wortteile: „Sonnenbrille“ → Sonne, Brille
  for (const [hk, hub] of hubs) if (hk.length >= 4 && k.includes(hk) && hk !== k) put(hub.word, 2.5);
  return out;
}

const STARTERS = ['Liebe', 'Sonne', 'Katze', 'Pizza', 'Urlaub', 'Meer', 'Musik', 'Herz', 'Schokolade', 'Sommer', 'Kaffee', 'Weihnachten', 'Fisch', 'Kino'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function chooseWord(st, me, level) {
  const last = st.rounds.at(-1);
  const free = (w) => w && !used(st, w);
  if (!last) {
    // Erste Runde: etwas, das vielen als Erstes einfällt (Oscar mag Fisch und Katzen)
    return pick(STARTERS.filter(free));
  }
  const human = me === 'jos' ? 'joh' : 'jos';
  const A = last[human], B = last[me];
  const ta = thoughts(A), tb = thoughts(B);
  const score = new Map();
  for (const [w, v] of ta) if (free(w)) score.set(w, (score.get(w) || 0) + v * 1.1); // dein Wort zählt etwas mehr
  for (const [w, v] of tb) if (free(w)) score.set(w, (score.get(w) || 0) + v);
  // Wörter, die zu beiden passen, bekommen einen Extra-Schub
  for (const [w] of score) if (ta.has(w) && tb.has(w)) score.set(w, score.get(w) + 3);
  const ranked = [...score].sort((a, b) => b[1] - a[1]).map(([w]) => w);
  if (!ranked.length) return pick(STARTERS.filter(free)) || 'Liebe';
  const top = level === 'schwer' ? 1 : level === 'mittel' ? 2 : 5;
  return pick(ranked.slice(0, top));
}

export function act(st, me, { level, meta }) {
  if (st.phase !== 'play' || st.cur[me]) return null;
  // Fast gleich (Tippfehler, Mehrzahl)? Dann zählt es für ihn – großzügig wie eine Katze
  const last = st.rounds.at(-1);
  if (last && last.same === 'close' && !last.ok && !st.cur.jos && !st.cur.joh) return { ty: 'judge', d: { r: st.rounds.length - 1 }, wait: 1800 };
  const w = chooseWord(st, me, level);
  return { ty: 'word', d: { r: st.rounds.length, w: enc(w, meta.id) }, wait: 2500 + Math.random() * 2500 };
}
