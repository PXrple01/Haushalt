// Oscars Kleiderschrank – reine Logik ohne Browser (testbar).
//
// Fächer: Kopf, Gesicht, Hals, Rücken, Pfote, Aura, Fell, Platz – je Fach trägt Oscar genau ein Teil (nichts überlappt).
// Seltenheit: gewöhnlich · selten · episch · legendär. Jedes neue Teil kann „schillernd“ kommen (1 zu 40).
// Woher: ms = Meilenstein (Tages-Hürden, wie die bisherigen Geschenke), drop = Brieftaube oder Oscars Laden,
//        secret = Geheimnis (versteckte Tat), start = Willkommensgeschenk. season: nur zu bestimmten Zeiten zu finden.
// Fischmünzen: aus dem Garten berechnet (Spieltage, Herzblätter, Partien, Hürden) minus Einkäufe – beide Handys
// kommen so auf denselben Kontostand. Sammlung, Outfit und Einkäufe werden abgeglichen (Vereinigung).
import { GIFTS, hurdleCount } from './garden-logic.js';
import { isBonus } from '../games/hurdle.js';

export const SLOTS = [
  { id: 'kopf', name: 'Kopf', e: '🎩' },
  { id: 'gesicht', name: 'Gesicht', e: '👓' },
  { id: 'hals', name: 'Hals', e: '🎀' },
  { id: 'ruecken', name: 'Rücken', e: '🦸' },
  { id: 'pfote', name: 'Pfote', e: '🧶' },
  { id: 'aura', name: 'Aura', e: '✨' },
  { id: 'fell', name: 'Fell', e: '🐾' },
  { id: 'platz', name: 'Platz', e: '🛋️' },
];
export const SLOT_IDS = SLOTS.map((s) => s.id);

export const RARITY = {
  c: { id: 'c', name: 'Gewöhnlich', col: '#B8C2D9', w: 55, price: 30 },
  r: { id: 'r', name: 'Selten', col: '#4DA3FF', w: 30, price: 60 },
  e: { id: 'e', name: 'Episch', col: '#B06BFF', w: 12, price: 120 },
  l: { id: 'l', name: 'Legendär', col: '#FFC23D', w: 3, price: 240 },
};
export const SHINY_CHANCE = 1 / 40;

export const SEASONS = {
  dez: { name: 'Weihnachten', when: 'im Dezember', on: (d) => d.getMonth() === 11 },
  feb: { name: 'Valentinstag', when: 'im Februar', on: (d) => d.getMonth() === 1 },
  ostern: { name: 'Ostern', when: 'rund um Ostern', on: (d) => (d.getMonth() === 2 && d.getDate() >= 20) || d.getMonth() === 3 },
  sommer: { name: 'Sommer', when: 'im Juli und August', on: (d) => d.getMonth() === 6 || d.getMonth() === 7 },
  okt: { name: 'Halloween', when: 'im Oktober', on: (d) => d.getMonth() === 9 },
};
const dayAfter = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
// Wie viele Tage läuft die Saison noch (inkl. heute)? 0 = gerade keine Saison
export function seasonDaysLeft(id, now = new Date()) {
  let n = 0;
  while (n < 400 && SEASONS[id].on(dayAfter(now, n))) n++;
  return n;
}
// In wie vielen Tagen beginnt sie wieder?
export function seasonStartsIn(id, now = new Date()) {
  for (let i = 0; i < 400; i++) if (SEASONS[id].on(dayAfter(now, i))) return i;
  return null;
}
export const seasonOn = (id, now = new Date()) => !id || SEASONS[id].on(now);

const AT = Object.fromEntries(GIFTS.map((g) => [g.id, g.at]));
const I = (id, slot, name, r, d, more = {}) => ({ id, slot, name, r, d, src: 'drop', ...more, ...(more.src === 'ms' ? { at: AT[id] } : {}) });

export const ITEMS = [
  // ---------- Kopf ----------
  I('schleife', 'kopf', 'Rosa Schleifchen', 'c', 'Das allererste Geschenk. Oscar tut so, als wäre es ihm egal.', { src: 'ms' }),
  I('huetchen', 'kopf', 'Partyhütchen', 'c', 'Jeder Tag mit euch ist eine kleine Party.', { src: 'ms' }),
  I('kochmuetze', 'kopf', 'Kochmütze', 'c', 'Er kocht nicht. Er bestellt nur sehr bestimmt.', { set: 'barista' }),
  I('pilz', 'kopf', 'Pilzhut', 'c', 'Riecht leicht nach Wald. Oscar findet das gut.'),
  I('erdbeere', 'kopf', 'Erdbeermütze', 'c', 'Süßer als jede echte Erdbeere.'),
  I('kranz', 'kopf', 'Blumenkranz', 'r', 'Aus Blumen, die in eurem Garten gewachsen sind.', { src: 'ms' }),
  I('piratenhut', 'kopf', 'Piratenhut', 'r', 'Arrr! Der Schatz ist eine Dose Thunfisch.', { set: 'pirat' }),
  I('detektiv', 'kopf', 'Detektivmütze', 'r', 'Der Fall des verschwundenen Leckerlis ist gelöst.', { set: 'detektiv' }),
  I('stirnband', 'kopf', 'Genervt-Stirnband', 'r', 'Ihr habt ihn ein bisschen zu oft angestupst.', { src: 'secret' }),
  I('zauberhut', 'kopf', 'Zauberhut', 'e', 'Hokus Pokus, Fischfilet.', { src: 'ms', set: 'zauberer' }),
  I('helm', 'kopf', 'Astronautenhelm', 'e', 'Kleiner Schritt für eine Katze, großer Sprung fürs Sofa.', { set: 'astronaut' }),
  I('heiligenschein', 'kopf', 'Fischgräten-Heiligenschein', 'e', 'Ein Engel. Meistens.'),
  I('krone', 'kopf', 'Krone', 'l', 'Er wusste schon immer, dass er König ist.', { src: 'ms', set: 'koenig' }),
  I('horn', 'kopf', 'Kikis Horn', 'l', 'Ausgeliehen. Kiki weiß nichts davon.'),
  I('weihnachtsmuetze', 'kopf', 'Weihnachtsmütze', 'r', 'Ho ho hooo … wo sind die Leckerlis?', { season: 'dez', set: 'weihnachten' }),
  I('geweih', 'kopf', 'Rentiergeweih', 'e', 'Mit roter Leuchtnase für Nebelnächte.', { season: 'dez' }),
  I('herzreif', 'kopf', 'Herz-Haarreif', 'r', 'Zwei wackelnde Herzen – eins für jeden von euch.', { season: 'feb' }),
  I('hasenohren', 'kopf', 'Hasenohren', 'r', 'Vier Ohren hören mehr als zwei.', { season: 'ostern' }),
  I('kuerbis', 'kopf', 'Kürbishut', 'r', 'Süßes oder Kratzer!', { season: 'okt' }),
  // ---------- Gesicht ----------
  I('herzbrille', 'gesicht', 'Herzbrille', 'c', 'Seit er die trägt, sieht er nur noch euch.'),
  I('sonnenbrille', 'gesicht', 'Sonnenbrille', 'c', 'Zu cool für diese Welt.'),
  I('schnurrbart', 'gesicht', 'Schnurrbart', 'c', 'Sehr vornehm. Sehr kitzelig.'),
  I('pflaster', 'gesicht', 'Trostpflaster', 'c', 'Nach einer Pechsträhne pustet Oscar drauf.', { src: 'secret' }),
  I('monokel', 'gesicht', 'Monokel', 'r', 'Ganz offensichtlich, mein lieber Watson.', { set: 'detektiv' }),
  I('dreid', 'gesicht', '3D-Brille', 'r', 'Jetzt fliegen ihm die Fische direkt entgegen.'),
  I('augenklappe', 'gesicht', 'Augenklappe', 'r', 'Darunter ist alles in Ordnung. Ehrlich.', { set: 'pirat' }),
  I('schlafmaske', 'gesicht', 'Morgenmuffel-Schlafmaske', 'r', 'Vor sieben Uhr? Wirklich?', { src: 'secret' }),
  I('sternbrille', 'gesicht', 'Sternchenbrille', 'e', 'Für Auftritte, die man nicht vergisst.'),
  I('nachteule', 'gesicht', 'Nachteulen-Brille', 'e', 'Für alle, die spielen, wenn alle schlafen.', { src: 'secret' }),
  I('visier', 'gesicht', 'Laser-Visier', 'l', 'Scannt die Umgebung nach Leckerlis. Ergebnis: 0.'),
  I('taucherbrille', 'gesicht', 'Taucherbrille', 'r', 'Katzen und Wasser? Nur mit Stil.', { season: 'sommer' }),
  // ---------- Hals ----------
  I('fliege', 'hals', 'Fliege', 'c', 'Für ganz besondere Abende.', { src: 'ms' }),
  I('glocke', 'hals', 'Goldglöckchen', 'c', 'Klingelt, wenn er sich anschleicht. Er findet das unfair.'),
  I('krawatte', 'hals', 'Krawatte', 'c', 'Bereit für das wichtige Meeting im Wäschekorb.'),
  I('bandana', 'hals', 'Halstuch', 'c', 'Abenteurer-Look, ohne aufzustehen.'),
  I('schal', 'hals', 'Kuschelschal', 'r', 'Selbst gestrickt. Von wem, bleibt geheim.', { src: 'ms' }),
  I('perlen', 'hals', 'Perlenkette', 'r', 'Jede Perle ist ein gemeinsamer Abend.'),
  I('schuerze', 'hals', 'Barista-Schürze', 'r', 'Heute im Angebot: Milchschaum mit Herz.', { set: 'barista' }),
  I('medaille', 'hals', 'Goldmedaille', 'e', 'Für herausragende Leistungen im Schnurren.', { src: 'ms', set: 'koenig' }),
  I('goldstern', 'hals', 'Goldener Stern', 'e', 'Dreimal am richtigen Tag gewonnen.', { src: 'secret' }),
  I('herz', 'hals', 'Halbes Herz', 'l', 'Jeder von euch hat eine Hälfte. Seid ihr beide da, wird es ganz.', { src: 'start' }),
  I('lichterkette', 'hals', 'Lichterkette', 'r', 'Blinkt, sobald jemand „Fisch“ sagt.', { season: 'dez', set: 'weihnachten' }),
  // ---------- Rücken ----------
  I('rucksack', 'ruecken', 'Mini-Rucksack', 'c', 'Inhalt: ein Leckerli, noch ein Leckerli.'),
  I('feenfluegel', 'ruecken', 'Feenflügel', 'r', 'Fliegen kann er damit nicht. Aber glitzern.'),
  I('panzer', 'ruecken', 'Schildkrötenpanzer', 'r', 'Für Tage, an denen man sich verstecken will.'),
  I('umhang', 'ruecken', 'Superhelden-Umhang', 'e', 'Superkraft: überall einschlafen.', { src: 'ms' }),
  I('engelsfluegel', 'ruecken', 'Engelsflügel', 'e', 'Hat nie etwas umgeworfen. Nie.'),
  I('jetpack', 'ruecken', 'Jetpack', 'e', 'Höchstgeschwindigkeit: Futternapf.', { set: 'astronaut' }),
  I('sternumhang', 'ruecken', 'Sternenumhang', 'e', 'Genäht aus einem Stück Nachthimmel.', { set: 'zauberer' }),
  I('drachenfluegel', 'ruecken', 'Drachenflügel', 'l', 'Speit kein Feuer. Nur sehr warme Luft.'),
  I('fledermaus', 'ruecken', 'Fledermausflügel', 'r', 'Gruselig süß.', { season: 'okt' }),
  I('amor', 'ruecken', 'Amor-Flügel', 'e', 'Trifft immer. Meistens euch beide.', { season: 'feb' }),
  // ---------- Pfote ----------
  I('wolle', 'pfote', 'Wollknäuel', 'c', 'Seine erste große Liebe.', { src: 'ms' }),
  I('maus', 'pfote', 'Spielzeugmaus', 'c', 'Heißt Herbert. Herbert hat Angst.', { src: 'ms' }),
  I('lupe', 'pfote', 'Lupe', 'c', 'Untersucht gerade sehr genau seinen Napf.', { set: 'detektiv' }),
  I('tasse', 'pfote', 'Kaffeetasse', 'c', 'Mit Latte-Art-Herz. Er trinkt nur den Schaum.', { set: 'barista' }),
  I('ballon', 'pfote', 'Herzballon', 'r', 'Bitte nicht mit Krallen anfassen.'),
  I('zauberstab', 'pfote', 'Zauberstab', 'r', 'Zaubert Fische herbei. Theoretisch.', { set: 'zauberer' }),
  I('mikrofon', 'pfote', 'Plaudertaschen-Mikrofon', 'r', 'Für alle, die sich viel zu erzählen haben.', { src: 'secret' }),
  I('giesskanne', 'pfote', 'Gießkanne', 'r', 'Für einen Garten mit dreißig Blumen.', { src: 'secret' }),
  I('papagei', 'pfote', 'Papagei', 'e', 'Kann nur ein Wort: „Futter!“', { set: 'pirat' }),
  I('federschwert', 'pfote', 'Feder-Lichtschwert', 'e', 'Möge die Feder mit dir sein.'),
  I('goldfisch', 'pfote', 'Goldfisch im Glas', 'l', 'Sein bester Freund. Er schwört, er frisst ihn nicht.'),
  I('zuckerstange', 'pfote', 'Zuckerstange', 'c', 'Zum Anlecken, nicht zum Essen.', { season: 'dez' }),
  // ---------- Aura ----------
  I('seifenblasen', 'aura', 'Seifenblasen', 'c', 'Er versucht jede einzelne zu fangen.'),
  I('noten', 'aura', 'Musiknoten', 'c', 'Schnurren in Dur.'),
  I('herzregen', 'aura', 'Herzchenregen', 'r', 'Es regnet Liebe. Schirm nicht nötig.'),
  I('gewitter', 'aura', 'Gewitterwölkchen', 'r', 'Für Montage.'),
  I('pixel', 'aura', 'Pixel-Glitzer', 'r', 'Level up!'),
  I('glitzer', 'aura', 'Glitzersternchen', 'e', 'Er glitzert. Einfach so.', { src: 'ms' }),
  I('gluehwuermchen', 'aura', 'Glühwürmchen', 'e', 'Kleine Lichter, die ihm überallhin folgen.'),
  I('sternenstaub', 'aura', 'Sternenstaub', 'e', 'Mitgebracht vom letzten Weltraumflug.', { set: 'astronaut' }),
  I('regenbogen', 'aura', 'Regenbogen', 'l', 'Am Ende des Regenbogens: ein Napf voller Gold.'),
  I('sternschnuppe', 'aura', 'Sternschnuppen', 'l', 'Für alle, die jedes Sternbild kennen.', { src: 'secret' }),
  I('schnee', 'aura', 'Schneeflocken', 'r', 'Jede Flocke ist einzigartig. Wie ihr.', { season: 'dez' }),
  // ---------- Fell ----------
  I('herzfleck', 'fell', 'Herzfleck', 'c', 'Ein Herz auf der Brust – war schon immer da, sagt er.'),
  I('tiger', 'fell', 'Tigerstreifen', 'r', 'Rawr. (sehr leise)'),
  I('kuh', 'fell', 'Kuhflecken', 'r', 'Muh? Miau!'),
  I('neonohren', 'fell', 'Neon-Ohren', 'r', 'Hört jetzt auch im Dunkeln.'),
  I('zwillingssocken', 'fell', 'Zwillingssocken', 'r', 'Zwei Handys, ein Spiel – bis zum Schluss.', { src: 'secret' }),
  I('goldpfoten', 'fell', 'Goldpfoten', 'e', 'Hinterlässt goldene Abdrücke auf dem Sofa.'),
  I('regenbogenschwanz', 'fell', 'Regenbogenschwanz', 'e', 'Wedelt in allen Farben.'),
  I('galaxie', 'fell', 'Galaxie-Fell', 'l', 'In seinem Fell wohnen Sterne.'),
  // ---------- Platz ----------
  I('karton', 'platz', 'Karton', 'c', 'Das teuerste Bett der Welt war zu klein. Der Karton passt.'),
  I('waeschekorb', 'platz', 'Wäschekorb', 'c', 'Frisch gewaschen. Jetzt mit Katzenhaaren.'),
  I('kissen', 'platz', 'Kuschelkissen', 'r', 'Sein Kissen. Nicht eures. Nie wieder.'),
  I('pizza', 'platz', 'Pizzakarton', 'r', 'Die Pizza ist weg. Der Karton bleibt.'),
  I('wolke', 'platz', 'Wölkchen', 'e', 'Weicher als jedes Sofa.'),
  I('thron', 'platz', 'Thron', 'l', 'Endlich ein Platz, der ihm gerecht wird.', { set: 'koenig' }),
  I('ufo', 'platz', 'Ufo', 'l', 'Kommt in Frieden. Will Leckerlis.'),
  I('geschenk', 'platz', 'Geschenkkarton', 'r', 'Das schönste Geschenk sitzt drin.', { season: 'dez', set: 'weihnachten' }),
  I('schwimmring', 'platz', 'Schwimmring', 'r', 'Sicherheit geht vor.', { season: 'sommer' }),
];
export const ITEM = Object.fromEntries(ITEMS.map((x) => [x.id, x]));

export const SETS = [
  { id: 'pirat', name: 'Pirat', items: ['piratenhut', 'augenklappe', 'papagei'], bonus: 'Oscar schaukelt wie auf hoher See.' },
  { id: 'astronaut', name: 'Astronaut', items: ['helm', 'jetpack', 'sternenstaub'], bonus: 'Oscar schwebt schwerelos.' },
  { id: 'detektiv', name: 'Detektiv', items: ['detektiv', 'monokel', 'lupe'], bonus: 'Oscar wittert überall Rätsel.' },
  { id: 'barista', name: 'Barista', items: ['kochmuetze', 'schuerze', 'tasse'], bonus: 'Aus der Tasse steigen Herzchen auf.' },
  { id: 'zauberer', name: 'Zauberer', items: ['zauberhut', 'sternumhang', 'zauberstab'], bonus: 'Der Zauberstab sprüht Funken.' },
  { id: 'koenig', name: 'König', items: ['krone', 'medaille', 'thron'], bonus: 'Oscar leuchtet golden.' },
  { id: 'weihnachten', name: 'Weihnachten', items: ['weihnachtsmuetze', 'lichterkette', 'geschenk'], bonus: 'Um Oscar schneit es, die Lichter blinken.' },
];
// Welches Set ist komplett angezogen?
export const setOf = (ids) => SETS.find((s) => s.items.every((i) => ids.includes(i))) || null;

// ---------- Geheimnisse ----------
// c: Zähler und Beobachtungen (siehe wardrobe.js) → welche Geheimnisse sind gelüftet?
export const SECRETS = [
  { id: 'stirnband', hint: 'Wer Oscar ständig anstupst …', ok: (c) => c.pokes >= 50 },
  { id: 'nachteule', hint: 'Für alle, die spielen, wenn eigentlich alle schlafen.', ok: (c) => c.night },
  { id: 'schlafmaske', hint: 'Für Frühaufsteher – noch vor sieben.', ok: (c) => c.early },
  { id: 'pflaster', hint: 'Nach einer richtigen Pechsträhne gibt’s Trost.', ok: (c) => c.losses >= 5 },
  { id: 'zwillingssocken', hint: 'Zwei Handys, ein Spiel, gemeinsam bis zum Schluss.', ok: (c) => c.remote },
  { id: 'mikrofon', hint: 'Wer viel zu erzählen hat …', ok: (c) => c.chat >= 100 },
  { id: 'giesskanne', hint: 'Ein Garten mit dreißig Blumen braucht Pflege.', ok: (c) => c.flowers >= 30 },
  { id: 'sternschnuppe', hint: 'Wer alle Sternbilder kennt …', ok: (c) => c.stars >= 7 },
  { id: 'goldstern', hint: 'Dreimal am richtigen Tag gewonnen.', ok: (c) => c.daily >= 3 },
];
export const secretsMet = (c) => SECRETS.filter((s) => s.ok(c)).map((s) => s.id);
export const SECRET = Object.fromEntries(SECRETS.map((s) => [s.id, s]));

// Aus der Bilanz: Nachteule (1–5 Uhr), Frühaufsteher (5–7 Uhr), Pechsträhne (5 Duelle in Folge verloren),
// Partie über zwei Handys, Siege am Spiel des Tages. records: Einträge, an denen p beteiligt war
export function recordFacts(records, p) {
  const f = { night: false, early: false, losses: 0, remote: false, daily: 0 };
  let streak = 0;
  for (const r of [...records].sort((a, b) => a.ts - b.ts)) {
    const solo = r.mode === 'solo';
    if (solo && r.winner !== p) continue;
    const hr = new Date(r.ts).getHours();
    if (hr >= 1 && hr < 5) f.night = true;
    if (hr >= 5 && hr < 7) f.early = true;
    if (!solo && r.mode === 'remote') f.remote = true;
    if (r.x2 && r.winner === p && !isBonus(r)) f.daily++;
    if (!solo && r.winner !== 'draw') { streak = r.winner === p ? 0 : streak + 1; f.losses = Math.max(f.losses, streak); }
  }
  return f;
}

// ---------- Glückssträhne ----------
// Tage in Folge mit einer Blume (bis heute; ist heute noch nichts gespielt, zählt bis gestern)
export function streakOf(days, today) {
  const key = (d) => d.toLocaleDateString('sv');
  const [y, m, dd] = today.split('-').map(Number);
  let d = new Date(y, m - 1, dd, 12);
  if (!days[today]) d = new Date(y, m - 1, dd - 1, 12);
  let n = 0;
  while (days[key(d)] && n < 999) { n++; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12); }
  return n;
}
export const flameTier = (streak) => (streak >= 14 ? 3 : streak >= 7 ? 2 : streak >= 3 ? 1 : 0);

// ---------- Fischmünzen ----------
// je Spieltag 5, Herzblatt-Tag (beide gespielt) +5, je Partie/Hürde 3 (höchstens 40 am Tag), je Hürde +2, dazu Boni
export const COIN_RULES = { day: 5, both: 5, game: 3, gameCap: 40, hurdle: 2 };
export function coinsEarned(G, bonus = {}) {
  let c = 0;
  for (const e of Object.values(G?.days || {})) c += COIN_RULES.day + (e.w === 3 ? COIN_RULES.both : 0) + COIN_RULES.game * Math.min(e.n || 0, COIN_RULES.gameCap);
  c += COIN_RULES.hurdle * hurdleCount(G?.hurdles);
  for (const n of Object.values(bonus || {})) c += n;
  return c;
}
export const spent = (buy) => Object.values(buy || {}).reduce((a, b) => a + (b.c || 0), 0);

// ---------- Oscars Laden ----------
// Jeden Tag 3 Teile (gleich auf beiden Handys): aus allen Brieftauben-Teilen, die gerade zu haben sind.
// Das erste ist das Angebot des Tages (25 % günstiger).
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
export const dropPool = (now = new Date()) => ITEMS.filter((x) => x.src === 'drop' && seasonOn(x.season, now));
export function shopFor(day, owned = {}, now = new Date()) {
  const rnd = seeded('laden:' + day);
  const pool = dropPool(now).slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.filter((x) => !owned[x.id]).slice(0, 3).map((x, i) => ({ id: x.id, price: priceOf(x, i === 0) }));
}
export const priceOf = (x, deal = false) => (deal ? Math.round((RARITY[x.r].price * 0.75) / 5) * 5 : RARITY[x.r].price);

// ---------- Brieftaube ----------
// Wie wahrscheinlich bringt sie nach einer Partie/Hürde etwas? (Glückssträhne macht’s wahrscheinlicher)
export const PIGEON = { chance: 0.15, perStreakDay: 0.01, maxStreak: 10, perDay: 2 };
export const pigeonChance = (streak) => PIGEON.chance + Math.min(streak, PIGEON.maxStreak) * PIGEON.perStreakDay;
// Seltenheit würfeln: mit Glückssträhne werden episch/legendär häufiger
export function rarityWeights(streak) {
  const k = 1 + Math.min(streak, 10) * 0.1;
  return { c: RARITY.c.w, r: RARITY.r.w, e: RARITY.e.w * k, l: RARITY.l.w * k };
}
// Ein Paket packen. rnd: Zufall 0..1. Gibt { id, s } (neues Teil, s = schillernd), { id, s: true, up: true }
// (schillernde Version eines vorhandenen Teils) oder { coins } (alles gesammelt) zurück.
export function rollDrop(rnd, owned = {}, streak = 0, now = new Date()) {
  const pool = dropPool(now).filter((x) => !owned[x.id]);
  const shiny = rnd() < SHINY_CHANCE;
  if (pool.length) {
    const w = rarityWeights(streak);
    const have = Object.keys(w).filter((r) => pool.some((x) => x.r === r));
    const total = have.reduce((a, r) => a + w[r], 0);
    let roll = rnd() * total, r = have[0];
    for (const k of have) { if (roll < w[k]) { r = k; break; } roll -= w[k]; }
    const list = pool.filter((x) => x.r === r);
    return { id: list[Math.floor(rnd() * list.length)].id, s: shiny };
  }
  const plain = Object.keys(owned).filter((id) => ITEM[id] && !owned[id].s);
  if (plain.length) return { id: plain[Math.floor(rnd() * plain.length)], s: true, up: true };
  return { coins: 40 };
}

// ---------- Abgleich ----------
const PIDS = ['jos', 'joh'];
const SRC = ['ms', 'drop', 'shop', 'secret', 'start'];
export const emptyWard = () => ({ own: {}, fit: {}, buy: {}, bonus: {} });
// Nur was ab t0 (Zeit) bzw. day0 (Tag) dazukam – für den Neustart des Schranks. Das Halbe Herz bleibt immer.
export function wardSince(W, t0, day0) {
  const pick = (o, ok) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => ok(k, v)));
  return {
    own: pick(W?.own, (id, o) => id === 'herz' || (o && o.t >= t0)),
    fit: pick(W?.fit, (slot, f) => f && (f.t >= t0 || f.id === 'herz')),
    buy: pick(W?.buy, (id, b) => b && b.t >= t0),
    bonus: pick(W?.bonus, (k) => { const m = /^dup-(\d{4}-\d{2}-\d{2})-/.exec(k); return !m || m[1] >= day0; }),
  };
}
export function validWard(w) {
  return w && typeof w === 'object' && w.own && w.fit && w.buy && w.bonus ? w : null;
}
// Fremden Schrank übernehmen: Sammlung und Einkäufe vereinigen, je Fach gilt die neueste Wahl.
// Gibt { ch, added: [{ id, s, src, by, up }] } zurück – added = neue Pakete für dieses Handy
export function mergeWard(L, R) {
  const added = [];
  let ch = false;
  for (const [id, o] of Object.entries(R?.own || {})) {
    if (!ITEM[id] || !o || !Number.isFinite(o.t)) continue;
    const by = PIDS.includes(o.by) ? o.by : null;
    const src = SRC.includes(o.src) ? o.src : 'drop';
    const mine = L.own[id];
    if (!mine) {
      L.own[id] = { t: o.t, src, ...(by ? { by } : {}), ...(o.s ? { s: 1 } : {}) };
      added.push({ id, s: !!o.s, src, by });
      ch = true;
    } else {
      if (o.s && !mine.s) {
        mine.s = 1;
        added.push({ id, s: true, src, by, up: true });
        ch = true;
      }
      // beide hatten es schon: das frühere gilt (so werden beide Handys gleich)
      if (o.t < mine.t) {
        mine.t = o.t; mine.src = src;
        if (by) mine.by = by; else delete mine.by;
        ch = true;
      }
    }
  }
  for (const [slot, f] of Object.entries(R?.fit || {})) {
    if (!SLOT_IDS.includes(slot) || !f || !Number.isFinite(f.t)) continue;
    if (f.id !== null && (!ITEM[f.id] || ITEM[f.id].slot !== slot)) continue;
    const mine = L.fit[slot];
    if (!mine || f.t > mine.t) { L.fit[slot] = { id: f.id, t: f.t }; ch = true; }
  }
  for (const [id, b] of Object.entries(R?.buy || {})) {
    if (!ITEM[id] || !b || !Number.isInteger(b.c) || b.c < 0 || b.c > 1000) continue;
    const t = Number.isFinite(b.t) ? b.t : 0;
    // beide haben dasselbe gekauft, bevor sie sich gesehen haben: der frühere Kauf gilt (bezahlt wird einmal)
    if (L.buy[id] && !(t < L.buy[id].t)) continue;
    L.buy[id] = { c: b.c, t };
    ch = true;
  }
  for (const [k, n] of Object.entries(R?.bonus || {})) {
    if (!/^[a-z0-9-]{1,40}$/.test(k) || !Number.isInteger(n) || n < 1 || n > 500 || L.bonus[k]) continue;
    L.bonus[k] = n;
    ch = true;
  }
  return { ch, added };
}

// Was Oscar gerade trägt (nur Teile, die ihr habt; je Fach eins)
export function fitIds(W) {
  const out = [];
  for (const slot of SLOT_IDS) {
    const id = W.fit[slot]?.id;
    if (id && W.own[id] && ITEM[id]?.slot === slot) out.push(id);
  }
  return out;
}

// Erster Start: vorhandene Geschenke (Meilensteine) übernehmen und so anziehen wie bisher
export function initWard(points, worn = [], now = Date.now()) {
  const W = emptyWard();
  for (const x of ITEMS) if (x.src === 'ms' && points >= x.at) W.own[x.id] = { t: now, src: 'ms' };
  for (const id of worn) if (W.own[id]) W.fit[ITEM[id].slot] = { id, t: 1 };
  return W;
}
// Neue Meilensteine (Hürden-Punkte erreicht)
export const newMilestones = (W, points) => ITEMS.filter((x) => x.src === 'ms' && points >= x.at && !W.own[x.id]).map((x) => x.id);
