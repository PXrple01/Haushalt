// Oscars Emoji-Wörterbuch: Für Pantomime und Kritzelspiel gegen den Computer.
// Ein Begriff bekommt Emojis über Wortteile („Zähne putzen“ → 🦷 🪥, „Eis essen“ → 🍦 🍽️) und seine Kategorie.
// Damit spielt Oscar Begriffe vor (Emoji-Pantomime), malt sie (Umriss eines Emojis) und errät deine Emoji-Pantomime.
import { normName } from '../core/util.js';

const RAW = `
zahn zähne:🦷 putz:🧽 dusch bad:🚿 staubsaug:🧹 fenster:🪟 koch:🍳 zwiebel:🧅 schneid messer:🔪 abwasch spül:🍽️ einkauf:🛒
auto:🚗 fahrrad rad:🚲 bus:🚌 zug bahn:🚆 flugzeug flieg pilot:✈️ schiff boot:⛵ rakete:🚀 taxi:🚕 motorrad:🏍️ traktor:🚜 hubschrauber:🚁
weck:⏰ schlaf müde verschlaf bett:😴 schuh:👟 haar föhn friseur:💇 schmink:💄 rasier:🪒 kaffee:☕ spaghetti nudel:🍝 eis:🍦 telefon handy:📱
selfie foto kamera fotograf:📸 fernseh tv:📺 schlüssel:🔑 wäsche:👕 geschenk:🎁 kerze:🕯️ niesen:🤧 gähn:🥱 schluckauf:😮 regen schirm:☔
koffer:🧳 zelt:⛺ blume gieß:🌷 brief:✉️ fußball:⚽ tennis:🎾 basketball:🏀 schwimm:🏊 surf:🏄 ski:⛷️ box:🥊 yoga:🧘 jogg lauf renn:🏃
gewicht hantel:🏋️ bogen:🏹 golf:⛳ bowling kegel:🎳 reit pferd:🐎 kletter:🧗 tauch:🤿 ruder:🚣 eiskunst schlittschuh:⛸️ seil:🪢 ballett tanz:💃
breakdance:🕺 fallschirm:🪂 angel:🎣 karate:🥋 trampolin:🤸 achterbahn:🎢 karaoke sing lied musik:🎤 sandburg sand strand:🏖️ drachen:🪁 schneeball schnee:❄️
hund:🐕 katze kater:🐈 elefant:🐘 affe gorilla:🐒 pinguin:🐧 känguru:🦘 giraffe:🦒 schlange:🐍 krokodil:🐊 frosch:🐸 huhn:🐔 flamingo:🦩 faultier:🦥
krake tintenfisch:🐙 hase kaninchen:🐇 kuh:🐄 schmetterling:🦋 biene:🐝 ente:🦆 löwe:🦁 robbe:🦭 eichhörnchen:🐿️ fisch:🐟 bär:🐻 kamel:🐫 einhorn:🦄
drache:🐉 spinne:🕷️ eule:🦉 chamäleon:🦎 maus:🐭 schwein:🐷 schaf:🐑 igel:🦔 fuchs:🦊 wolf:🐺 tiger:🐅 zebra:🦓 delfin:🐬 wal:🐋 hai:🦈 schildkröte:🐢
arzt doktor:🩺 feuerwehr feuer:🚒 polizei polizist:👮 kellner restaurant:🍽️ maler malen pinsel:🎨 lehrer schule:🏫 dirigent orchester:🎼 dj:🎧
zauber magie hexe:🪄 clown zirkus:🤡 bauarbeiter bau:👷 post:📮 gärtner garten:🌱 astronaut weltall:👨‍🚀 pirat:🏴‍☠️ detektiv lupe:🕵️ model:💃
schlagzeug trommel:🥁 gitarre:🎸 bäcker brot:🥖 tierpfleger zoo:🦓 ritter:🛡️ bademeister:🛟 verliebt liebe herz kuss:❤️ wütend sauer:😠 traurig wein:😢
glücklich fröhlich:😄 langweil:😐 nervös:😬 überrascht:😲 angst ängstlich:😨 stolz:😤 eifersüchtig:😒 verwirrt:😵‍💫 schüchtern:☺️ aufgeregt:🤩
beleidigt:😤 erleichtert:😮‍💨 ekel:🤢 lach:😂 heimweh haus zuhause:🏠 superman held:🦸 spider:🕷️ harry:⚡ elsa eiskönigin:❄️ vader:⚫ pikachu blitz:⚡
mario:🍄 tarzan dschungel:🌴 dracula vampir:🧛 zombie:🧟 roboter:🤖 meerjungfrau:🧜 pinocchio nase:🤥 prinz prinzessin krone könig:👑 geist gespenst:👻
pizza:🍕 burger:🍔 pommes:🍟 apfel:🍎 banane:🍌 erdbeer:🍓 kuchen torte:🎂 schokolade:🍫 käse:🧀 ei:🥚 suppe:🍲 salat:🥗 sushi:🍣 popcorn kino film:🍿
tee:🍵 wasser:💧 milch:🥛 bier:🍺 wein:🍷 honig:🍯 brezel:🥨 croissant:🥐 donut:🍩 keks:🍪 karotte möhre:🥕 tomate:🍅 avocado:🥑 zitrone:🍋 melone:🍉
sonne:☀️ mond:🌙 stern:⭐ wolke:☁️ gewitter:⛈️ regenbogen:🌈 baum wald:🌳 berg:⛰️ vulkan:🌋 meer welle:🌊 insel palme:🏝️ wüste:🏜️ blatt herbst:🍂
uhr zeit:⏰ buch lesen:📖 computer laptop:💻 brille:👓 lampe licht:💡 stuhl sofa:🛋️ tisch:🪑 tür:🚪 ball:⚽ ballon luftballon:🎈 party feier fest:🎉
weihnacht:🎄 ostern:🐣 geburtstag:🎂 hochzeit ring:💍 urlaub reise:🧳 strand:🏖️ hotel:🏨 burg schloss:🏰 kirche:⛪ stadt:🏙️ paris:🗼 brücke:🌉
krankenhaus:🏥 flughafen:🛫 bahnhof:🚉 park:🌳 spielplatz rutsche:🛝 schaukel:🛝 kino:🎬 museum:🏛️ zirkus:🎪 bauernhof:🚜 küche:🍳 pyjama:🛌 kuschel umarm:🤗
hand:✋ fuß:🦶 auge sehen:👀 ohr hören:👂 mund:👄 bauch:🤰 kopf:🧠 muskel stark:💪 geld:💶 diamant schatz:💎 krone:👑 hut:🎩 mütze:🧢 kleid:👗 jacke:🧥
`;

let MAP = null;
function map() {
  if (MAP) return MAP;
  MAP = [];
  // „wort wort:😀“ – Wörter ohne Doppelpunkt gehören zum nächsten Emoji
  let keys = [];
  for (const tok of RAW.trim().split(/\s+/)) {
    const i = tok.indexOf(':');
    if (i < 0) { keys.push(tok); continue; }
    keys.push(tok.slice(0, i));
    const e = tok.slice(i + 1);
    for (const k of keys.map((x) => normName(x).replace(/ /g, ''))) if (k.length >= 2) MAP.push([k, e]);
    keys = [];
  }
  MAP.sort((a, b) => b[0].length - a[0].length); // längere Wortteile zuerst
  return MAP;
}

const CAT = {
  alltag: '🏠', sport: '🏅', tiere: '🐾', berufe: '💼', gefuehle: '💭', figuren: '🦸', wir: '💑', knifflig: '🧩', essen: '🍽️',
  dinge: '📦', natur: '🌿', orte: '📍', szenen: '🎬', kueche: '🍳', urlaub: '🧳', musik: '🎵', maerchen: '🏰', redewendungen: '💬',
  kindheit: '🧸', party: '🎉', filme: '🎬', fahrzeuge: '🚗', kleidung: '👕', koerper: '🫀', fantasie: '🦄', feste: '🎊',
  weltall: '🚀', meer: '🌊', garten: '🌷', zuhause: '🛋️',
};
export const catEmoji = (cat) => CAT[cat] || '✨';

// Emojis zu einem Begriff (ohne Kategorie), höchstens 4, ohne Doppelte
export function emojisFor(text) {
  const words = normName(text).split(' ').filter(Boolean);
  const out = [];
  for (const w of words) {
    for (const [k, e] of map()) {
      // kurze Wortteile nur am Anfang/Ende („Fahrrad“ → rad), damit „bringen“ nicht nach „Ring“ klingt
      const hit = k.length < 3 ? w === k : k.length <= 4 ? w.startsWith(k) || w.endsWith(k) : w.includes(k);
      if (hit) { if (!out.includes(e)) out.push(e); break; }
    }
  }
  return out.slice(0, 4);
}

// Alle Emojis des Wörterbuchs (für die Auswahl beim Vorspielen), nach Häufigkeit sortiert ohne Doppelte
export function palette() {
  const seen = new Set();
  const out = [];
  for (const [, e] of [...map()].reverse()) if (!seen.has(e)) { seen.add(e); out.push(e); }
  return out;
}
