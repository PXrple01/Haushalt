// Glöckchenregen: Welten und Bosse. Nur Daten und Reihenfolge – ihre Regeln rechnet logic.js, gemalt werden sie in scenes.js.
// Alle 10 Level wechselt die Welt, jedes 10. Level ist ein Boss. Die Reihenfolge kommt aus dem Startwert des Laufs:
// jeder Lauf ist anders, ein gespeicherter Lauf bleibt gleich. Los geht es immer im Wohnzimmer.
import { makeRng } from '../escape/rng.js';

export const WORLD_EVERY = 10;
export const WORLDS = [
  { id: 'wohn', n: 'Wohnzimmer', d: 'Alles ganz normal. Zum Warmwerden.' },
  { id: 'dach', n: 'Dachgarten', d: 'Hier weht Seitenwind. Er dreht sich immer wieder.' },
  { id: 'meer', n: 'Unterwasser', d: 'Alles fliegt langsamer. Blasen heben das Knäuel nach oben.' },
  { id: 'mond', n: 'Mond', d: 'Kaum Schwerkraft: Das Knäuel fliegt hoch und weit.' },
  { id: 'uhr', n: 'Uhrwerk', d: 'Die Glöckchen drehen sich auf Zahnrädern.' },
  { id: 'markt', n: 'Weihnachtsmarkt', d: 'Vereiste Glöckchen brauchen einen Treffer mehr: Erst bricht das Eis.' },
  { id: 'candy', n: 'Süßigkeitenland', d: 'Sirup bremst das Knäuel, Wackelpudding schleudert es weg.' },
  { id: 'geist', n: 'Geisterschloss', d: 'Manche Glöckchen verschwinden und tauchen wieder auf.' },
];
export const WORLD = new Map(WORLDS.map((w) => [w.id, w]));

// pink: so viel vom üblichen Anteil rosa Glöckchen hat das Boss-Level (manche Regeln sind schon schwer genug)
export const BOSSES = [
  { id: 'sauger', n: 'Der Staubsauger', d: 'Er zieht das Knäuel zur Seite, nach jedem Wurf zur anderen.', pink: 1 },
  { id: 'gurke', n: 'Die Gurke', d: 'Oscar erschrickt und wirft ein bisschen krumm.', pink: 1 },
  { id: 'wasser', n: 'Das Wassermonster', d: 'Es hat das Körbchen verschluckt. Kein Knäuel kommt zurück.', pink: 1 },
  { id: 'wecker', n: 'Der Wecker', d: 'Du hast nur 90 Sekunden. Klingelt er, ist der Lauf vorbei.', pink: 0.5 },
  { id: 'katze', n: 'Die Nachbarskatze', d: 'Triffst du das goldene Glöckchen nicht sofort, klaut sie es.', pink: 1.15 },
  { id: 'spiegel', n: 'Der Spiegel', d: 'Links und rechts sind beim Zielen vertauscht.', pink: 1 },
  { id: 'arzt', n: 'Der Tierarzt', d: 'Nur 4 Knäuel, egal wie viele du hast. Den Rest bekommst du danach zurück.', pink: 0.4 },
  { id: 'motten', n: 'Die Mottenbande', d: 'Nach jedem Wurf frisst sie blaue Glöckchen auf.', pink: 1 },
  { id: 'berg', n: 'Der Riesen-Wollberg', d: 'Ein einziges riesiges Glöckchen. Die Zahl zeigt, wie viele Treffer es noch braucht.', pink: 0 },
  { id: 'punkt', n: 'Der Rote Punkt', d: 'Nur das rosa Glöckchen mit dem roten Punkt zählt. Danach springt er weiter.', pink: 0.3 },
];
export const BOSS = new Map(BOSSES.map((b) => [b.id, b]));

// n-tes Stück einer endlosen Reihe: immer wieder neu gemischt, nie zweimal dasselbe hintereinander
function nth(seed, tag, list, n) {
  let before = null;
  for (let round = 0; ; round++, n -= list.length) {
    const l = makeRng(`${tag}:${seed}:${round}`).shuffle(list.slice());
    if (l[0] === before) l.push(l.shift());
    if (n < list.length) return l[n];
    before = l.at(-1);
  }
}
const REST = WORLDS.slice(1).map((w) => w.id), IDS = BOSSES.map((b) => b.id);
export function worldOf(seed, level) {
  const z = Math.floor((level - 1) / WORLD_EVERY);
  return z <= 0 ? 'wohn' : nth(seed, 'welt', REST, z - 1);
}
export const bossOf = (seed, level) => (level > 0 && level % WORLD_EVERY === 0 ? nth(seed, 'boss', IDS, level / WORLD_EVERY - 1) : null);
// Der nächste Boss, zwei Level vorher angekündigt: { id, in } (in: 2, 1 oder 0 = jetzt)
export function bossAhead(seed, level) {
  const left = (WORLD_EVERY - (level % WORLD_EVERY)) % WORLD_EVERY;
  return left <= 2 ? { id: bossOf(seed, level + left), in: left } : null;
}
