// Blind-Rangliste – die Themen. Jedes Thema hat genug Begriffe für drei Runden mit zehn Plätzen.
// Zahlen: das ursprüngliche Duell. Soulwatch: eure gesehenen Titel (werden beim Start geladen).
// Filme, Serien, Animes: beliebte Titel aus dem Soulwatch-Katalog (media.js). Alles andere: Begriffe von hier.
import { MEDIA } from './media.js';
import { WORDS } from './words.js';
import { makeRng } from '../escape/rng.js';

export const GROUPS = [
  { id: 'zahl', name: 'Das Original' },
  { id: 'sw', name: 'Eure Soulwatch' },
  { id: 'film', name: 'Filme' },
  { id: 'serie', name: 'Serien und Animes' },
  { id: 'food', name: 'Essen und Trinken' },
  { id: 'life', name: 'Wir zwei' },
  { id: 'fun', name: 'Quatsch und Co.' },
];

const LIKE = ['Am liebsten', 'Am wenigsten'];

const media = (id, name, top = LIKE[0], bot = LIKE[1]) => ({ id, name, media: true, top, bot, list: MEDIA[id] });

export const TOPICS = [
  { id: 'zahlen', g: 'zahl', name: 'Zahlen 1–100' },
  { id: 'zufall', g: 'zahl', name: 'Überraschung', note: 'Jede Runde ein anderes Thema' },
  { id: 'sw-film', g: 'sw', name: 'Eure Filme', sw: ['film'] },
  { id: 'sw-serie', g: 'sw', name: 'Eure Serien', sw: ['serie'] },
  { id: 'sw-anime', g: 'sw', name: 'Eure Animes', sw: ['anime'] },
  { id: 'sw-all', g: 'sw', name: 'Alles Gesehene', sw: ['film', 'serie', 'anime'] },
  { g: 'film', ...media('film-hits', 'Die großen Hits') },
  { g: 'film', ...media('film-comedy', 'Komödien') },
  { g: 'film', ...media('film-anim', 'Animationsfilme') },
  { g: 'film', ...media('film-love', 'Liebesfilme') },
  { g: 'film', ...media('film-horror', 'Horror') },
  { g: 'film', ...media('film-scifi', 'Science-Fiction') },
  { g: 'film', ...media('film-action', 'Action') },
  { g: 'film', ...media('film-crime', 'Krimi und Thriller') },
  { g: 'film', ...media('film-fantasy', 'Fantasy') },
  { g: 'serie', ...media('serie-hits', 'Serien-Hits') },
  { g: 'serie', ...media('serie-comedy', 'Sitcoms und Comedy') },
  { g: 'serie', ...media('serie-crime', 'Krimiserien') },
  { g: 'serie', ...media('serie-fantasy', 'Fantasy und Sci-Fi') },
  { g: 'serie', ...media('anime-hits', 'Anime-Lieblinge') },
  ...['essen', 'suess', 'snack', 'eis', 'pizza', 'frueh', 'drink', 'fast', 'obst'].map((id) => ({ id, g: 'food', ...WORDS[id] })),
  ...['date', 'urlaub', 'kuschel', 'geschenk', 'sonntag', 'fest', 'zeit', 'zukunft', 'haus'].map((id) => ({ id, g: 'life', ...WORDS[id] })),
  ...['super', 'tier', 'nervt', 'kind', 'job', 'sport', 'musik', 'spiel', 'duft', 'monster'].map((id) => ({ id, g: 'fun', ...WORDS[id] })),
];
export const topicById = (id) => TOPICS.find((t) => t.id === id) || null;
// Themen, die die Überraschung ziehen darf (keine Zahlen, nichts Geladenes)
export const SURPRISE = TOPICS.filter((t) => t.items || t.media).map((t) => t.id);

// Ein Eintrag: „Titel|Jahr|Wertung“ → {t, s, v}
export const parseItem = (x) => {
  const [t, y, v] = String(x).split('|');
  return { t, ...(y ? { s: y } : {}), ...(v ? { v: +v } : {}) };
};

// Begriffe für alle Runden ziehen: pro Runde n verschiedene, über die Runden möglichst keine Wiederholung.
// pool: Liste von {t, s?, v?}. Bei „Wertung“ werden nur Einträge mit Wertung genommen.
export function deal(pool, n, rounds, seed, needScore = false) {
  const rng = makeRng(`blind-deal:${seed}`);
  const src = needScore ? pool.filter((x) => Number.isFinite(x.v)) : pool;
  const out = [];
  let bag = [];
  for (let r = 0; r < rounds; r++) {
    if (bag.length < n * 2) bag = bag.concat(rng.shuffle(src.filter((x) => !bag.includes(x))));
    const pick = [];
    // erst ohne doppelte Wertung (sonst gibt es keine eindeutige Reihenfolge), notfalls mit
    for (const strict of [true, false]) {
      for (let i = 0; i < bag.length && pick.length < n; i++) {
        const x = bag[i];
        if (pick.includes(x) || pick.some((p) => p.t === x.t)) continue;
        if (strict && needScore && pick.some((p) => p.v === x.v)) continue;
        pick.push(x);
      }
    }
    bag = bag.filter((x) => !pick.includes(x));
    out.push(pick);
  }
  return out;
}

// Die Runden für ein festes Thema (Begriffe oder Filme/Serien/Animes)
export function topicSets(topic, n, rounds, seed, kind) {
  if (topic.id === 'zufall') {
    const rng = makeRng(`blind-zufall:${seed}`);
    const ids = rng.sample(SURPRISE.filter((id) => !topicById(id).media), rounds);
    return ids.map((id, r) => topicSets(topicById(id), n, 1, `${seed}:${r}`, 'taste')[0]);
  }
  const pool = topic.media ? topic.list.map(parseItem) : topic.items.map((t) => ({ t }));
  return deal(pool, n, rounds, seed, kind === 'score').map((items) => ({ name: topic.name, top: topic.top || LIKE[0], bot: topic.bot || LIKE[1], items }));
}
