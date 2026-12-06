// „Wer bin ich?“ – Wissen des Computer-Gegners: rund 150 bekannte Figuren mit Eigenschaften und die Fragen dazu.
// Kürzel einer Figur = Eigenschaften, die zutreffen; „?X“ = nicht eindeutig (Antwort „Vielleicht“). Alles andere: „Nein“.
// Bei weiblich/männlich gilt: steht keins von beiden da, heißt die Antwort „Vielleicht“.

export const CPU_QUESTIONS = [
  ['Bin ich ein Mensch?', 'M'], ['Bin ich ein Tier?', 'T'], ['Bin ich echt?', 'E'],
  ['Bin ich weiblich?', 'W'], ['Bin ich männlich?', 'MA'], ['Bin ich ein Kind?', 'K'],
  ['Bin ich von Disney?', 'D'], ['Bin ich aus einem Anime?', 'A'], ['Bin ich aus einem Videospiel?', 'G'],
  ['Bin ich aus einem Märchen?', 'MC'], ['Bin ich aus einem Film?', 'F'], ['Bin ich aus einer Serie?', 'S'],
  ['Bin ich aus einem Buch?', 'BU'], ['Bin ich aus einem Superhelden-Film oder -Comic?', 'SH'],
  ['Habe ich Superkräfte?', 'SK'], ['Kann ich zaubern?', 'Z'], ['Kann ich fliegen?', 'FL'], ['Habe ich Flügel?', 'FG'],
  ['Bin ich ein Bösewicht?', 'B'], ['Mache ich Musik?', 'MU'], ['Mache ich Sport?', 'SP'], ['Bin ich aus der Geschichte?', 'GS'],
  ['Bin ich eine Prinzessin oder ein Prinz?', 'PR'], ['Habe ich Fell?', 'FE'], ['Lebe ich im Wasser?', 'WA'],
  ['Bin ich gelb?', 'GE'], ['Bin ich grün?', 'GR'], ['Bin ich ein Roboter oder eine Maschine?', 'RO'], ['Komme ich aus Japan?', 'JP'],
  ['Komme ich aus Deutschland?', 'DE'], ['Komme ich aus Amerika?', 'US'], ['Lebe ich noch?', 'L'], ['Habe ich Kinder?', 'KI'],
  ['Bin ich jünger als 30?', 'J'], ['Bin ich größer als ein Mensch?', 'GRO'], ['Trage ich eine Maske?', 'MK'],
  ['Bin ich aus Harry Potter?', 'HP'], ['Bin ich aus Star Wars?', 'SW'], ['Bin ich ein Pokémon?', 'PO'], ['Bin ich aus Nintendo-Spielen?', 'NI'],
].map(([q, k]) => ({ q, k }));

// Für die Auswahl-Liste: Fragen nach Art gruppiert
export const Q_GROUPS = [
  { t: 'Wer oder was bin ich?', ks: ['M', 'T', 'E', 'W', 'MA', 'K', 'B', 'PR', 'RO', 'L', 'KI', 'J'] },
  { t: 'Woher komme ich?', ks: ['D', 'F', 'S', 'A', 'G', 'MC', 'BU', 'SH', 'HP', 'SW', 'PO', 'NI', 'GS', 'JP', 'DE', 'US'] },
  { t: 'Was kann ich?', ks: ['SK', 'Z', 'FL', 'FG', 'MU', 'SP'] },
  { t: 'Wie sehe ich aus?', ks: ['FE', 'GE', 'GR', 'GRO', 'MK', 'WA'] },
];

const RAW = `
disney|Micky Maus|T MA D S ?F
disney|Minnie Maus|T W D S ?F
disney|Donald Duck|T MA D S ?F FG
disney|Goofy|T MA D S ?F
disney|Elsa|M W D F Z ?PR
disney|Anna|M W D F PR
disney|Olaf|MA D F
disney|Simba|T MA D F FE PR ?K
disney|Arielle|?M W D F PR WA ?MC
disney|Belle|M W D F ?PR ?MC
disney|Cinderella|M W D F MC ?PR
disney|Rapunzel|M W D F MC PR
disney|Vaiana|M W D F ?PR
disney|Mulan|M W D F
disney|Aladdin|M MA D F ?PR ?MC
disney|Stitch|MA D F S ?T
disney|Nemo|T MA D F WA K
disney|Dorie|T W D F WA
disney|Woody|MA D F ?M
disney|Buzz Lightyear|MA D F ?M ?FL ?RO
disney|WALL-E|MA D F RO
disney|Baymax|D F RO ?FL ?MA GRO
disney|Maleficent|W D F Z B ?FL ?M ?MC
disney|Ursula|W D F Z B WA
disney|Hades|MA D F B ?Z ?SK
disney|Winnie Puuh|T MA D S ?F FE GE BU
disney|Bambi|T MA D F FE K ?BU
disney|Dumbo|T MA D F FL K
disney|Lightning McQueen|MA D F RO
disney|Tinker Bell|W D F FL FG Z ?BU
disney|Käpt’n Hook|M MA D F B ?BU
anime|Pikachu|T A S G PO JP GE NI ?F ?FE ?SK
anime|Ash Ketchum|M MA A S JP K ?G
anime|Naruto|M MA A S JP SK
anime|Son Goku|M MA A S JP SK FL ?SP
anime|Vegeta|M MA A S JP SK FL PR ?B
anime|Ruffy|M MA A S JP SK
anime|Sailor Moon|M W A S JP SK ?Z
anime|Totoro|A F JP FE ?T ?FL GRO
anime|Doraemon|A S JP RO ?MA
anime|Detektiv Conan|M MA A S JP K
anime|Light Yagami|M MA A S JP ?B
anime|Tanjiro|M MA A S JP
anime|Nezuko|W A S JP SK ?M
anime|Frieren|W A S JP Z ?M
anime|Ponyo|W A F JP WA K ?T ?Z
anime|Chihiro|M W A F JP K
filme|Harry Potter|M MA F Z HP BU ?K
filme|Hermine Granger|M W F Z HP BU ?K
filme|Ron Weasley|M MA F Z HP BU ?K
filme|Dumbledore|M MA F Z HP BU
filme|Voldemort|M MA F Z HP BU B ?FL
filme|Hagrid|M MA F HP BU ?Z GRO
filme|Gandalf|M MA F Z BU
filme|Frodo|MA F BU ?M
filme|Gollum|MA F BU ?M ?B
filme|Yoda|MA F SW SK GR ?S ?T
filme|Darth Vader|M MA F SW SK B ?S ?RO MK
filme|Luke Skywalker|M MA F SW SK ?S
filme|Prinzessin Leia|M W F SW PR ?S ?SK
filme|Jack Sparrow|M MA F ?B
filme|Shrek|MA F GR ?M ?MC ?PR
filme|Barbie|W F ?M ?S
filme|Sherlock Holmes|M MA F S BU
filme|Homer Simpson|M MA S GE ?F KI
filme|Bart Simpson|M MA S GE K ?F
filme|SpongeBob|MA S GE WA ?F ?T
filme|Patrick Star|MA S WA ?F ?T
filme|Pumuckl|MA S K ?F ?Z DE
filme|Minion|F GE ?MA
filme|Grinch|MA F GR FE BU ?B
filme|Eleven|M W S SK K
filme|Wednesday Addams|M W S K ?F
filme|Sheldon Cooper|M MA S
filme|Mr. Bean|M MA S F
filme|Paddington|T MA F FE BU
filme|E.T.|MA F ?T ?FL
maerchen|Rotkäppchen|M W MC K ?BU DE
maerchen|Der böse Wolf|T MA MC FE B ?BU
maerchen|Hänsel|M MA MC K ?BU DE
maerchen|Gretel|M W MC K ?BU DE
maerchen|Schneewittchen|M W MC PR ?D ?BU ?F DE
maerchen|Dornröschen|M W MC PR ?D ?BU ?F DE
maerchen|Rumpelstilzchen|MA MC Z ?M ?B ?BU DE
maerchen|Der Froschkönig|T MA MC PR ?WA ?BU DE
maerchen|Pinocchio|MA MC K BU ?D ?F
maerchen|Peter Pan|M MA FL K BU ?D ?F
maerchen|Pippi Langstrumpf|M W K BU ?SK ?F ?S
maerchen|Heidi|M W K BU ?S ?F ?DE
maerchen|Biene Maja|T W S FL FG GE BU ?F ?DE
maerchen|Der Weihnachtsmann|M MA ?FL ?Z
maerchen|Die Zahnfee|W FL FG Z ?M
maerchen|Robin Hood|M MA ?F ?D ?BU
promis|Taylor Swift|M E W MU US L
promis|Beyoncé|M E W MU US L KI
promis|Billie Eilish|M E W MU US L J
promis|Ed Sheeran|M E MA MU L KI
promis|Michael Jackson|M E MA MU US KI
promis|Elvis Presley|M E MA MU ?GS US KI
promis|Helene Fischer|M E W MU DE L KI
promis|Albert Einstein|M E MA GS DE KI
promis|Marie Curie|M E W GS KI
promis|Leonardo da Vinci|M E MA GS
promis|Mozart|M E MA MU GS
promis|Napoleon|M E MA GS KI
promis|Kleopatra|M E W GS ?PR KI
promis|Angela Merkel|M E W DE L
promis|Barack Obama|M E MA US L KI
promis|Elon Musk|M E MA L KI ?US
promis|Cristiano Ronaldo|M E MA SP L KI
promis|Lionel Messi|M E MA SP L KI
promis|Thomas Müller|M E MA SP DE L
promis|Usain Bolt|M E MA SP L KI
promis|Michael Schumacher|M E MA SP DE L KI
promis|Serena Williams|M E W SP US L KI
promis|Heidi Klum|M E W ?S DE L KI ?US
promis|Leonardo DiCaprio|M E MA ?F US L
promis|Keanu Reeves|M E MA ?F L
promis|Charlie Chaplin|M E MA GS ?F KI ?US
gaming|Mario|M MA G NI ?F
gaming|Luigi|M MA G NI ?GR
gaming|Prinzessin Peach|M W G NI PR
gaming|Bowser|MA G NI B ?T
gaming|Yoshi|T G NI GR ?MA
gaming|Link|M MA G NI ?GR
gaming|Zelda|M W G NI PR Z
gaming|Kirby|G NI FL ?MA
gaming|Sonic|T MA G ?SK ?FE ?S ?F
gaming|Pac-Man|G GE ?MA
gaming|Lara Croft|M W G ?F
gaming|Steve aus Minecraft|M MA G
gaming|Creeper|G GR ?B
helden|Spider-Man|M MA SH SK F ?S MK
helden|Batman|M MA SH F ?S MK
helden|Superman|M MA SH SK FL F
helden|Wonder Woman|M W SH SK F PR ?FL
helden|Iron Man|M MA SH FL F ?SK ?RO MK
helden|Captain America|M MA SH SK F
helden|Hulk|M MA SH SK F GR GRO
helden|Thor|MA SH SK FL F ?M ?PR
helden|Loki|MA SH Z B F S ?M ?PR
helden|Black Panther|M MA SH SK F ?PR MK
helden|Joker|M MA SH B F
helden|Harley Quinn|M W SH B F
helden|Deadpool|M MA SH SK F MK
helden|Groot|SH F ?SK ?MA GRO
helden|Thanos|MA SH SK B F GRO
helden|Asterix|M MA ?SK ?F ?BU
helden|Obelix|M MA SK ?F ?BU
helden|Garfield|T MA FE ?S ?F ?BU
helden|Snoopy|T MA ?FE ?S
tiere|Giraffe|T FE ?GE GRO
tiere|Pinguin|T FG ?WA
tiere|Elefant|T GRO
tiere|Löwe|T FE ?GE
tiere|Hai|T WA ?GRO
tiere|Delfin|T WA
tiere|Koala|T FE
tiere|Panda|T FE
tiere|Eule|T FL FG
tiere|Igel|T
tiere|Fuchs|T FE
tiere|Frosch|T GR ?WA
tiere|Biene|T FL FG GE
tiere|Schmetterling|T FL FG
tiere|Krokodil|T GR ?WA GRO
tiere|Einhorn|?T ?Z ?FE ?MC
tiere|Drache|FL FG ?T ?B ?MC GRO`;

export const KB = RAW.trim().split('\n').map((line) => {
  const [cat, name, codes] = line.split('|');
  const yes = new Set(), maybe = new Set();
  for (const c of codes.trim().split(/\s+/)) (c.startsWith('?') ? maybe : yes).add(c.replace('?', ''));
  return { cat, name, yes, maybe };
});

// Antwort einer Figur auf eine Eigenschaft: 'ja' | 'nein' | 'vielleicht'
// Herkunft, Leben, Kinder und Alter kennt er nur bei echten Menschen sicher
const REAL_ONLY = new Set(['DE', 'US', 'L', 'KI', 'J']);
export function truth(entry, k) {
  if (REAL_ONLY.has(k) && !entry.yes.has('E') && !entry.yes.has(k) && !entry.maybe.has(k)) return 'vielleicht';
  if (k === 'W' || k === 'MA') {
    if (!entry.yes.has('W') && !entry.yes.has('MA')) return 'vielleicht';
  }
  if (entry.yes.has(k)) return 'ja';
  if (entry.maybe.has(k)) return 'vielleicht';
  return 'nein';
}

const normQ = (q) => String(q || '').trim().replace(/\?+$/, '').toLowerCase();
export const questionOf = (q) => CPU_QUESTIONS.find((x) => normQ(x.q) === normQ(q)) || null;
export const kbEntry = (name) => KB.find((x) => x.name.toLowerCase() === String(name || '').trim().toLowerCase()) || null;
