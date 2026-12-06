// Die Persönlichkeit der Computer-Gegner: was sie sagen, wann und wie.
//
// Oscar Jesse ist euer schwarzer Kater (so wie auf eurer Beziehungsseite): riesig für sein Alter, aber ein kleiner
// Angsthase, der schnell mal ein Tränchen verdrückt. Er trägt eine blaue Brille (ohne sieht er nix), ein blaues
// Halsband mit Glöckchen, geht in den Katzengarten „Kleine Schnurrhaare“, malt gern, hat immer Hunger auf Fisch
// und rennt um 23 Uhr wild durch die Wohnung. Er nennt euch Mama und Papa.
// Kiki ist das Glitzer-Einhorn: kichert viel, glaubt an Regenbögen.
//
// Lagen: hello (Begrüßung), poke (angetippt), level (Stufe gewählt), think (überlegt), scared (du hast gepunktet),
// proud (er hat gepunktet), oops (er hat sich vertan), win / lose / draw / team / teamFail (Spielende aus seiner Sicht).
// {M} wird zu „Mama“ bzw. „Papa“, {n} zum Spitznamen.
import { nameOf } from '../core/util.js';

// Zufällig, aber nicht zweimal hintereinander derselbe Spruch
const last = new Map();
const pick = (a) => {
  let x = a[Math.floor(Math.random() * a.length)];
  if (a.length > 1 && last.get(a) === x) x = a[(a.indexOf(x) + 1 + Math.floor(Math.random() * (a.length - 1))) % a.length];
  last.set(a, x);
  return x;
};

// Mama ist Josefine, Papa ist Johann
export const parentOf = (p) => (p === 'jos' ? 'Mama' : 'Papa');

// 23-Uhr-Zoomies: kurz vor und um 23 Uhr ist Oscar hellwach und spielt schneller
export function zoomies(d = new Date()) {
  const h = d.getHours(), m = d.getMinutes();
  return h === 23 || (h === 22 && m >= 45);
}
const dayPart = (d = new Date()) => {
  const h = d.getHours();
  if (zoomies(d)) return 'zoom';
  if (h < 5) return 'night';
  if (h >= 6 && h < 10) return 'morning';
  return 'day';
};

const OSCAR = {
  hello: ['Hallo {M}! Ich spiel mit 😼', 'Miau! Brille ist geputzt 👓', 'Endlich spielt wer mit mir! 🐾'],
  poke: [
    'prrrr ♡', 'miau 🐾', 'Ich bin Oscar Jesse 😼', '{M}, ich hab Hunger 🐟', 'Ich bin schon sooo groß 📏',
    'Ich hab heute gemalt 🎨', 'Katzengarten war toll heute 🎒', 'Ich bin der Größte in der Gruppe. Mit Abstand.',
    'Mit Brille seh ich jeden deiner Züge 👓', 'Ich hab keine Angst. Fast keine. 🐰', 'Meine Füße sind sehr süß. Das ist nicht mein Problem. 🐾',
    'Die anderen sagen Brillenschlange. Ich sag: Ich seh alles 😎', 'Ich bin riesig. Und trotzdem ein kleiner Angsthase 🐰',
  ],
  morning: ['Gleich geht’s in den Katzengarten 🎒 Schnell noch eine Runde!'],
  night: ['{M} will schlafen. Ich will spielen. Rate mal, wer gewinnt 😼', 'Psst … eigentlich wollte ich in dein Bett 🛏️'],
  zoom: ['*rennt um 23 Uhr rum* 💨', 'ES IST 23 UHR! Ich bin HELLWACH! 💨', 'Zoomies! Ich spiel heute extra schnell 💨'],
  tail: '*erschreckt sich vor seinem eigenen Schwanz* 🙀',
  level: {
    leicht: 'Brille ab! Ohne Brille seh ich nix 😿 Leichtes Spiel für dich.',
    mittel: 'Brille wieder auf – jetzt seh ich alles 😎',
    schwer: 'Streber-Modus 🤓 Ich will fünf Sternchen im Zeugnis.',
  },
  think: ['überlegt', 'putzt seine Brille', 'schaut ganz genau hin', 'zählt seine Pfoten', 'denkt an Fisch 🐟', 'überlegt ganz doll'],
  thinkZoom: ['rennt im Kreis 💨', 'flitzt übers Sofa 💨'],
  scared: ['🙀 Hab mich erschreckt!', '🙀 Fast so schlimm wie der Staubsauger!', 'Huch! 🐰', 'Nicht so doll, {M} 😿', '🙀 Ich hab gar keine Angst. Gar nicht.', '*versteckt sich hinter der Brille* 🐰'],
  proud: ['Hihi 😼', 'Mit Brille seh ich alles 😎', 'Ich bin halt der Größte 📏', 'Das mal ich gleich auf 🎨', 'prrrr ♡ das lief gut'],
  oops: ['Mist 😿', 'Ohne Fisch kann ich nicht denken 🐟', '*putzt verlegen die Brille*', 'Das zählt nicht, da war ein Geräusch! 🙀'],
  win: ['Ich bin der Größte in der Gruppe – und jetzt auch beim Spielen 📏', 'Gewonnen! Gibt’s jetzt Fisch? 🐟', 'Das mal ich gleich für die Kittengärtnerin 🎨', 'Zwei Namen, doppelt so gut 😼'],
  lose: ['*kullert ein Tränchen* 💧 … aber Weinen ist okay, oder {M}?', 'Du warst besser. Ich renn jetzt kurz im Kreis, das hilft immer 💨', 'Gut gespielt, {M} 💙 Revanche?', 'Ich bin trotzdem der Größte. Nur heute nicht beim Spielen 🥺'],
  draw: ['Unentschieden! Wir sind beide die Größten 📏', 'Gleichstand. Teilen wir uns einen Fisch? 🐟'],
  team: ['Zusammen geschafft! Pfote drauf 🐾', 'Wir sind ein super Team, {M} 💙'],
  // Zusammen spielen (Escape, Krimi): Er hält das Buch, schnüffelt nach Spuren, freut sich mit dir
  paws: ['Ich halt das Buch. Mit beiden Pfoten! 📖🐾', 'Pfoten haben leider keine Daumen – du drehst, ich lese 🐾', 'Brille auf, Buch auf. Los! 👓', 'Ich les vor, du machst. Teamwork 💙', 'Ich pass auf, dass das Buch nicht wegläuft 📖'],
  nice: ['Pfote drauf! 🐾', 'Hab ich doch gesagt! Steht im Buch 📖😎', 'prrrr ♡ geschafft!', 'Das mal ich nachher für die Kittengärtnerin 🎨', 'Wir sind ein super Team, {M} 💙'],
  hmm: ['Hmm … laut Buch war das falsch 📖🙀', '*putzt die Brille und liest nochmal* 👓', 'Nicht schlimm, nochmal! 🐾', 'Ich glaub, ich hab das Buch falsch rum gehalten 🙈'],
  sleuth: ['*schnüffelt* Ich riech was … Fisch? Nein: eine Spur! 🕵️', 'Detektiv Oscar Jesse, mit Brille. Mir entgeht nichts 👓', 'Das schreib ich in meine Akte. Mit Pfote 🐾', 'Ich hab ein bisschen Angst. Aber nur ein bisschen 🐰'],
  agree: ['Ich bin dabei! 🐾', 'Pfote drauf 🐾', 'Wenn du das sagst, {M} 💙', 'Okay! *nickt mit Brille* 👓'],
  teamFail: ['Nicht schlimm, {M}. Nächstes Mal schaffen wir’s 💙', '*kuschelt sich an dich* Wir üben weiter 🐾'],
  school: 'Katzengarten „Kleine Schnurrhaare“',
  remark: {
    none: 'Noch keine Noten – Oscar wartet schon mit gespitzten Ohren auf das erste Spiel. 🐾',
    ahead: 'Oscar ist der Größte in der Gruppe – auch beim Spielen. Bitte nicht zu viel loben, sonst hebt er ab. 😼',
    behind: 'Oscar hat ein paar Tränchen verdrückt, aber das ist völlig okay. 💙 Er übt fleißig weiter.',
    even: 'Beide gleich stark! Fünf Sternchen für Teamgeist. ⭐',
  },
};

const KIKI = {
  hello: ['Kicher! Ich spiel mit!', 'Regenbogen-Alarm! 🌈', 'Hallo {n}! Glitzer ist dabei ✨'],
  poke: ['Kicher! Ich glaub an dich, {n}!', 'Psst … ich verrate nichts!', 'Regenbogen-Power! 🌈', 'Noch eine Runde? Bitte, bitte!', 'Ich hab Glitzer im Bauch ✨'],
  morning: ['Guten Morgen! Mein Horn glänzt schon ✨'],
  night: ['Einhörner schlafen nie. Fast nie. 🌙'],
  zoom: ['Noch eine Runde vor dem Schlafen? 🌙'],
  tail: 'Kicher! Mein Schweif ist so bunt 🌈',
  level: { leicht: 'Juhu, wir spielen nur zum Spaß!', mittel: 'Ich geb mir Mühe – versprochen!', schwer: 'Jetzt wird’s ernst. Glitzer-ernst.' },
  think: ['überlegt', 'kichert leise', 'poliert ihr Horn', 'zählt Glitzer'],
  thinkZoom: ['überlegt'],
  scared: ['Huch! 😱', 'Mein Glitzer! ✨😱', 'Oh nein, oh nein!'],
  proud: ['Kicher! 🦄', 'Regenbogen-Treffer! 🌈', 'Glitzer-Power ✨'],
  oops: ['Ups! 🙈', 'Das war der Wind!', 'Kicher … daneben 🙈'],
  win: ['Kicher! Gewonnen! 🦄✨', 'Regenbogen-Sieg! 🌈'],
  lose: ['Du warst toll, {n}! 💖', 'Oh nein … aber Glitzer hab ich noch ✨'],
  draw: ['Gleichstand! Wir teilen uns den Regenbogen 🌈'],
  team: ['Zusammen geschafft! Glitzer für alle ✨'],
  paws: ['Ich halt das Buch mit dem Horn! 🦄📖', 'Hufe können keine Knöpfe drücken – du machst! ✨', 'Ich les vor, du drehst. Glitzer-Team! 🌈'],
  nice: ['Glitzer-Teamwork! ✨', 'Geschafft! 🦄', 'Regenbogen-Klasse! 🌈'],
  hmm: ['Ups, nochmal! 🙈', 'Das Buch sagt was anderes 🦄', 'Kicher … fast!'],
  sleuth: ['Mein Horn kribbelt – eine Spur! 🦄', 'Psst … ich glaub, da ist was ✨'],
  agree: ['Bin dabei! 🦄', 'Glitzer-Ja! ✨'],
  teamFail: ['Nicht schlimm! Nächstes Mal klappt’s 💖'],
  school: 'Glitzerschule „Regenbogen“',
  remark: {
    none: 'Noch keine Noten – Kiki poliert schon ihr Horn.',
    ahead: 'Kiki glitzert vor Stolz. Ganz schön stark! ✨',
    behind: 'Kiki übt fleißig. Sie glaubt an sich! 🌈',
    even: 'Beide gleich stark – Regenbogen für beide! 🌈',
  },
};

const P = { kuro: OSCAR, kiki: KIKI };
export const personaOf = (kind) => P[kind] || OSCAR;

const fill = (t, p) => String(t).replaceAll('{M}', parentOf(p)).replaceAll('{n}', nameOf(p));

// Ein Spruch für eine Lage. p = der Mensch (für Mama/Papa).
export function say(kind, what, p) {
  const P_ = personaOf(kind);
  if (what === 'poke') {
    const part = dayPart();
    // ab und zu passt er zur Tageszeit (um 23 Uhr fast immer)
    if (part !== 'day' && P_[part] && Math.random() < (part === 'zoom' ? .7 : .35)) return fill(pick(P_[part]), p);
  }
  const v = P_[what];
  if (!v) return '';
  return fill(Array.isArray(v) ? pick(v) : v, p);
}
export const levelLine = (kind, lvl, p) => fill(personaOf(kind).level[lvl] || '', p);
// Kurzer Hinweis unter der Stufe (nur Oscar hat eigene)
const OSCAR_HINT = { leicht: 'Brille ab – er sieht fast nix', mittel: 'Brille auf, er denkt mit', schwer: 'Streber-Modus, er schenkt dir nichts' };
export const levelHint = (kind, lvl) => (kind === 'kuro' ? OSCAR_HINT[lvl] : '');
export const tailLine = (kind) => personaOf(kind).tail;
// „Oscar putzt seine Brille“
export function thinkLine(kind, name) {
  const P_ = personaOf(kind);
  const list = kind === 'kuro' && zoomies() ? P_.thinkZoom : Math.random() < .45 ? ['überlegt'] : P_.think;
  return `${name} ${pick(list)}`;
}
// Zeugnis-Bemerkung nach Gesamtbilanz (w = du gewinnst, l = er gewinnt)
export function remark(kind, t) {
  const r = personaOf(kind).remark;
  if (!t.w && !t.l && !t.d) return r.none;
  return t.l > t.w ? r.ahead : t.w > t.l ? r.behind : r.even;
}
export const schoolOf = (kind) => personaOf(kind).school;

// Stimmung des Maskottchens zu einer Lage
export const MOOD = { scared: 'shock', proud: 'cheer', oops: 'sad', win: 'cheer', lose: 'sad', draw: 'happy', team: 'cheer', teamFail: 'sad', paws: 'happy', nice: 'cheer', hmm: 'sad', sleuth: 'happy', agree: 'happy' };
