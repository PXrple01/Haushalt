// Erzeugt die Film-, Serien- und Anime-Daten für die Blind-Rangliste aus dem Soulwatch-Katalog.
//  1. js/games/blind/media.js  – feste Themen (beliebte Filme, Serien, Animes) mit Jahr und Wertung
//  2. data/soulwatch-titel.json – Titel zu allen Soulwatch-IDs, damit eure gesehenen Titel Namen bekommen
// Der Katalog ist öffentlich (Repo PXrple01/soulwatch12). Persönliche Daten stehen darin nicht.
// Aufruf: node tests/blind-daten.mjs [pfad-zum-soulwatch12-ordner]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SW = process.argv[2] || '../pxrple01/soulwatch12';
const html = readFileSync(join(SW, 'index.html'), 'utf8');
const kat = readFileSync(join(SW, 'katalog.js'), 'utf8');
const K = new Function(`${kat};return {ANIME2,AMETA,FILMS,SERIES}`)();
// Ein Array aus index.html lesen: von „const NAME=[“ bis zur passenden Klammer (Zeichenketten werden übersprungen)
const arr = (name) => {
  const i = html.indexOf(`const ${name}=[`) + `const ${name}=`.length;
  let depth = 0, str = null;
  for (let j = i; j < html.length; j++) {
    const c = html[j];
    if (str) { if (c === '\\') j++; else if (c === str) str = null; continue; }
    if (c === '"' || c === "'") str = c;
    else if (c === '[' || c === '{') depth++;
    else if ((c === ']' || c === '}') && --depth === 0) return new Function(`return ${html.slice(i, j + 1)}`)();
  }
  throw new Error(`${name} nicht gefunden`);
};
const BASE = arr('BASE'), CAND = arr('CAND'), BULK = arr('BULK'), FILMS_NEU = arr('FILMS_NEU');

const clean = (s) => String(s || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const num = (x) => { const n = parseFloat(x); return Number.isFinite(n) ? Math.round(n * 10) / 10 : ''; };
const meta = (slug) => (K.AMETA[slug] || '').split('|'); // anilist|jahr|wertung|…

// ---------- Alle Titel ----------
const film = new Map(), serie = new Map(), anime = new Map();
for (const x of K.FILMS) { const [id, name, , y, r, v, , , tags] = x.split('|'); film.set(id, { t: clean(name), y, v: num(r), n: +v || 0, tags }); }
for (const o of FILMS_NEU) if (!film.has(o.id)) film.set(o.id, { t: clean(o.name), y: o.y, v: num(o.r), n: +o.v || 0, tags: (o.tags || []).join(' ') });
for (const x of K.SERIES) { const [id, name, , y, r, v, , , tags] = x.split('|'); serie.set(id, { t: clean(name), y, v: num(r), n: +v || 0, tags }); }
for (const b of BASE.concat(CAND)) { const m = meta(b[0]); anime.set(b[0], { t: clean(b[1]), y: m[1] || '', v: num(m[2]) }); }
for (const x of BULK) {
  const [n] = x.split('|'); const id = 'b_' + n.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!anime.has(id)) { const m = meta(id); anime.set(id, { t: clean(n), y: m[1] || '', v: num(m[2]) }); }
}
for (const x of K.ANIME2) { const [al, name, y, r] = x.split('|'); anime.set('al' + al, { t: clean(name), y, v: num(r) }); }

const line = (id, o) => `${id}|${o.t}|${o.y || ''}|${o.v}`;
mkdirSync('data', { recursive: true });
const snap = { film: [...film].map(([id, o]) => line(id, o)), serie: [...serie].map(([id, o]) => line(id, o)), anime: [...anime].map(([id, o]) => line(id, o)) };
writeFileSync('data/soulwatch-titel.json', JSON.stringify(snap));
console.log('data/soulwatch-titel.json:', snap.film.length, 'Filme,', snap.serie.length, 'Serien,', snap.anime.length, 'Animes');

// ---------- Feste Themen ----------
const item = (o) => `${o.t}|${o.y || ''}|${o.v}`;
const top = (map, n, tag, not) => [...map.values()]
  .filter((o) => o.v && o.y >= 1960 && (!tag || o.tags.split(' ').includes(tag)) && (!not || !o.tags.split(' ').includes(not)))
  .sort((a, b) => b.n - a.n).slice(0, n).map(item);

// Bekannte Animes (Serien und Filme), Namen genau wie in Soulwatch
const ANIME = [
  'Naruto', 'One Piece', 'Attack on Titan', 'Death Note', 'Demon Slayer: Kimetsu no Yaiba', 'Jujutsu Kaisen', 'My Hero Academia',
  'Fullmetal Alchemist: Brotherhood', 'Hunter x Hunter (2011)', 'One Punch Man', 'Spy x Family', 'Mob Psycho 100', 'Chainsaw Man',
  "Frieren: Beyond Journey's End", 'Your Name', 'Spirited Away', 'Princess Mononoke', 'My Neighbor Totoro', 'Howl\'s Moving Castle',
  'Ponyo', 'Kiki’s Delivery Service', 'Grave of the Fireflies', 'A Silent Voice', 'Weathering With You', 'Suzume', 'Wolf Children',
  'Akira', 'Ghost in the Shell', 'Cowboy Bebop', 'Neon Genesis Evangelion', 'Code Geass: Lelouch of the Rebellion', 'Steins;Gate',
  'Tokyo Ghoul', 'Sword Art Online', 'Bleach', 'Sailor Moon', 'Pokémon', 'Detektiv Conan', 'Haikyu!!', 'Violet Evergarden',
  'Your Lie in April', 'Toradora!', 'Fruits Basket (2019)', 'Kaguya-sama: Love is War', 'Horimiya', 'Bocchi the Rock!', 'Oshi no Ko',
  'Solo Leveling', 'Vinland Saga', 'Made in Abyss', 'Re:Zero', 'KonoSuba', 'Black Clover', 'Dr. Stone', 'The Promised Neverland',
  'Erased', 'Parasyte', 'Psycho-Pass', 'Berserk (1997)', 'Monster', 'Fairy Tail', 'Soul Eater', 'InuYasha', 'Ouran High School Host Club',
  'Clannad', 'Angel Beats!', 'Darling in the Franxx', 'Assassination Classroom', 'Tokyo Revengers', 'Blue Lock', 'Sakamoto Days',
  'The Apothecary Diaries', 'Gurren Lagann', 'Samurai Champloo', 'Mushoku Tensei', 'Overlord', 'Yuri!!! on Ice', 'Beastars',
  'Noragami', 'Hyouka', 'Gintama', 'Nana', 'Kaiju No. 8', 'Yu-Gi-Oh!', 'Digimon: Digital Monsters', 'Laputa: Castle in the Sky',
  'Akame ga Kill!', 'Hellsing', 'Claymore', 'Trigun', 'Baccano!', 'Durarara!!', 'Kill la Kill', 'Spice and Wolf', "Natsume's Book of Friends",
  'Laid-Back Camp', 'K-On!', 'Barakamon', 'Chihayafuru', 'Great Pretender', 'Lycoris Recoil', 'Ranking of Kings', 'Delicious in Dungeon',
  'Bungo Stray Dogs', 'Tower of God', 'Zom 100', 'Mashle', 'Call of the Night', 'Skip and Loafer', 'Land of the Lustrous', 'Black Butler',
  'Blue Exorcist', 'Shaman King', 'Seraph of the End', 'Classroom of the Elite', 'No Game No Life', 'Log Horizon', 'Eden of the East', 'Planetes',
  "Wolf's Rain", "Kino's Journey", 'Saga of Tanya the Evil', 'Yu Yu Hakusho', 'Food Wars', '86 Eighty-Six', 'Rascal Does Not Dream of Bunny Girl Senpai',
  'Grand Blue', 'Orange', 'Toilet-Bound Hanako-kun', 'Kakegurui', 'Elfen Lied', 'Another', 'Higurashi', 'Kingdom', 'Dorohedoro', 'Devilman Crybaby',
  'Puella Magi Madoka Magica', 'Ping Pong the Animation', 'Hajime no Ippo', 'Initial D', 'Slam Dunk', 'Golden Kamuy', 'Rurouni Kenshin',
  'Hokuto no Ken', 'Kaiji', 'Mushi-shi', 'Haibane Renmei', 'Serial Experiments Lain', 'Paprika', 'Perfect Blue', 'Redline', 'Promare',
  'Nausicaä', 'Akudama Drive', 'Cyberpunk: Edgerunners', 'Dororo', 'Kabaneri', 'Ajin', 'Gantz', 'Black Lagoon', 'Darker than Black',
  'Ergo Proxy', 'Paranoia Agent', 'Megalo Box', 'Baki', 'Vampire Hunter D', 'Jin-Roh', 'Ghost in the Shell: Stand Alone Complex',
];
const byName = new Map();
for (const o of anime.values()) { const k = o.t.toLowerCase(); if (!byName.has(k)) byName.set(k, o); }
const findAnime = (n) => byName.get(n.toLowerCase()) || [...anime.values()].find((o) => o.t.toLowerCase().startsWith(n.toLowerCase()));
const animeList = [...new Set(ANIME.map(findAnime).filter((o) => o && o.v).map(item))];

const MEDIA = {
  'film-hits': top(film, 320),
  'film-comedy': top(film, 140, 'comedy', 'animation'),
  'film-anim': top(film, 110, 'animation'),
  'film-horror': top(film, 120, 'horror'),
  'film-love': top(film, 120, 'romance'),
  'film-scifi': top(film, 120, 'scifi'),
  'film-action': top(film, 140, 'action'),
  'film-crime': top(film, 140, 'crime'),
  'film-fantasy': top(film, 120, 'fantasy'),
  'serie-hits': top(serie, 240),
  'serie-comedy': top(serie, 120, 'comedy', 'animation'),
  'serie-crime': top(serie, 120, 'crime'),
  'serie-fantasy': [...new Set(top(serie, 80, 'fantasy').concat(top(serie, 80, 'scifi')))],
  'anime-hits': animeList,
};
const out = `// Automatisch erzeugt mit: node tests/blind-daten.mjs – nicht von Hand ändern.
// Beliebte Filme, Serien und Animes aus dem Soulwatch-Katalog: „Titel|Jahr|Wertung“ (IMDb, bei Animes AniList).
export const MEDIA = ${JSON.stringify(MEDIA, null, 1).replace(/\n\s*/g, '\n')};
`;
writeFileSync('js/games/blind/media.js', out);
for (const [k, v] of Object.entries(MEDIA)) console.log(k.padEnd(14), v.length, v.slice(0, 4).map((s) => s.split('|')[0]).join(', '));
const miss = ANIME.filter((n) => !findAnime(n)?.v);
if (miss.length) console.log('Anime ohne Treffer:', miss.join(' '));
