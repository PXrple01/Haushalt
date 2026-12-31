// Update-Bildschirm („Neuigkeiten“): kommt auf jedem Handy genau einmal nach einem Update.
// Für ein neues Update: OBEN einen neuen Eintrag mit NEUER id anlegen – nur der oberste wird gezeigt.
// Die Einleitung („HALLO …“, „nicht ausflippen!“, „Hier ist ein.....“, „NEUES UPDATEEEEE“) kommt automatisch davor.
// Schreibstil: laut, GROSS, Emojis, ‼️ – kleine Zeilen dürfen klein geschrieben sein.
// Folien-Arten (kind): 'text' (big + text), 'chat' (Bläschen-Vorschau), 'cards' (items: [{ e, t, s }]), 'points', 'end'.
// btn = Beschriftung des Weiter-Knopfs.
export const NEWS = [
  {
    id: '2026-12-gloeckchen-truhen',
    slides: [
      { kind: 'text', big: 'OSCARS GLÖCKCHEN SIND EXPLODIERT 🔔🤯‼️', text: 'der glöckchenregen ist jetzt RIESIG: unendlich viele level, kurz, knackig und immer schwerer 😈 wie weit kommst du??', small: 'dein lauf wird nach jedem wurf gespeichert – du kannst einfach später weiterspielen 💾', btn: 'ok wow 😳' },
      {
        kind: 'cards', big: 'NACH JEDEM 2. LEVEL: EINE TRUHE 🎁😻‼️',
        items: [
          { e: '👀', t: 'Such dir was aus', s: '1 von 3 fähigkeiten, die dir im lauf helfen' },
          { e: '⚡', t: 'Legendär', s: 'mit blitzen drumherum – richtig, richtig stark 😱' },
          { e: '🌙', t: 'Verflucht', s: 'stark, aber mit haken … und sie kleben fest 😼' },
          { e: '👑', t: 'Große Truhe', s: 'nach jedem 10. level, immer mit was legendärem' },
        ],
        btn: 'aufmachen!! 🎁',
      },
      { kind: 'text', big: '119 FÄHIGKEITEN 🧶💥🌸‼️', text: 'zwillingswolle, rosa lawine, silvester-explosionen … und manche passen perfekt zusammen 🤝 bau dir deine eigene kombi', small: 'jede hat ihr eigenes kleines bildchen 🥹', btn: 'ich brauch ALLE 😤' },
      { kind: 'text', big: 'ABER: OSCARS HALSBAND HAT NUR 12 PLÄTZE 🎀😼‼️', text: 'ist es voll, musst du für was neues was altes hergeben 💔 also überleg gut!!', small: 'dieselbe nochmal nehmen kostet keinen platz', btn: 'neeein, mein flummi 😭' },
      { kind: 'text', big: 'AM ENDE KOMMT DER RÜCKBLICK 🔎🏆‼️', text: 'da steht, welche fähigkeit dir wie viele punkte, knäuel und glöckchen gebracht hat – und ein tipp für deine nächste kombi 🧠', btn: 'schlau 🤓' },
      { kind: 'points', big: 'LEVEL 10 = 1 PUNKT FÜRS DUELL ‼️', text: 'danach alle 5 level noch einer – und ab level 40 zählt jede hürde DOPPELT 😱', btn: 'den hol ich mir 😤' },
      { kind: 'text', big: 'UND BEI HERZCHEN VERSENKEN: DEINE EIGENE FLOTTE 🐼🦌‼️', text: 'such dir deine figuren selbst aus – 49 stück, fast alles tiere 🥹 immer genau 18 felder', small: 'welche du versteckst, bleibt dein geheimnis 🤫', btn: 'kuschel-armee 🫡' },
      { kind: 'end', big: 'Zeig mir was du Kannst Gamergirl‼️🥹🫵', btn: 'LOS GEHT’S 💖' },
    ],
  },
  {
    id: '2026-12-schrank-foto-tagebuch',
    slides: [
      { kind: 'text', big: 'OSCAR HAT JETZT EINEN KLEIDERSCHRANK 🧥😻‼️', text: '92 teile in 8 fächern – hütchen, brillen, flügel, glitzer-auren, sogar ein ufo 🛸 du ziehst ihn an, wie du willst 💅', small: 'zu finden oben rechts in der garten-karte 🧥', btn: 'modenschau!! 💃' },
      {
        kind: 'cards', big: 'SO KRIEGT ER NEUE SACHEN 📦‼️',
        items: [
          { e: '🕊️', t: 'Brieftaube', s: 'bringt nach dem spielen manchmal ein paket 📦' },
          { e: '🐟', t: 'Fischmünzen', s: 'gibt’s fürs spielen – im laden warten jeden tag 3 neue teile' },
          { e: '🌈', t: 'Schillernd', s: 'ganz selten glitzert ein teil in allen farben' },
          { e: '🔍', t: 'Geheimnisse', s: 'manche teile gibt’s nur für versteckte aufgaben' },
        ],
        btn: 'ich will alles 😤',
      },
      { kind: 'text', big: 'UND DAS SÜSSESTE: DAS HALBE HERZ 💞🥹', text: 'jeder von euch trägt eine hälfte – ganz wird es nur, wenn ihr beide da seid 🫶', small: 'dazu kostüm-sets mit extra-tanz und eine flamme 🔥 an oscars schwanz, wenn ihr 3 tage am stück spielt', btn: 'wie süß 🥹' },
      {
        kind: 'cards', big: 'NEUES SPIEL: FOTOJAGD 📸‼️',
        items: [
          { e: '⚡', t: 'Blitzjagd', s: 'gleiche aufgabe – wer knipst zuerst das passende foto?' },
          { e: '🎨', t: 'Farbjagd', s: 'findet die farbe – die app misst, wer näher dran ist' },
          { e: '🔍', t: 'Zoom-Rätsel', s: 'ganz nah fotografiert – was ist das??' },
          { e: '🪞', t: 'Nachstellen', s: 'einer macht das vorbild, der andere stellt es nach' },
        ],
        btn: 'cheese 📸',
      },
      { kind: 'text', big: 'OSCAR SCHREIBT JETZT TAGEBUCH 📔🖋️‼️', text: 'jeden abend um 18 uhr schreibt er auf, was ihr so getrieben habt – mal als brief, mal als gedicht, wetterbericht, steckbrief oder beschwerde … 32 verschiedene arten 😱', small: 'über 1000 oscar-sätze, kein abend ist wie der andere. roter punkt in der garten-karte = neuer eintrag 🔴', btn: 'ich will lesen 👀' },
      { kind: 'text', big: 'UND SONNTAGS: DER KATER-KURIER 🗞️😼', text: 'jeden sonntag gibt’s eine richtige zeitung über eure woche – mit schlagzeile, zahlen, foto der woche, horoskop und kleinanzeigen 📰', small: 'preis: ein fisch 🐟', btn: 'extrablatt!! 🗞️' },
      { kind: 'points', big: 'EURE BILANZ VERGISST NIX MEHR 🧠‼️', text: 'früher sind ganz alte partien irgendwann rausgefallen – jetzt zählt jede einzelne für immer 💪', btn: 'gut so 😤' },
      { kind: 'end', big: 'Zeig mir was du Kannst Gamergirl‼️🥹🫵', btn: 'LOS GEHT’S 💖' },
    ],
  },
  {
    id: '2026-12-oscar-garten',
    slides: [
      { kind: 'text', big: 'OSCAR HAT JETZT GEFÜHLE 🐱💭‼️', text: 'spielt ihr zusammen, schnurrt er und ist voll verschmust 🥰 lasst ihr ihn zu lange allein, sitzt er beleidigt in der ecke 😾', small: 'also kümmert euch gut um ihn, ja?? 🥺', btn: 'ich pass auf ihn auf 🫶' },
      { kind: 'text', big: 'OSCAR KRIEGT GESCHENKE 🎀👑‼️', text: 'für jede geschaffte hürde gibt’s was für ihn: hütchen, schleifchen, spielzeug … und er trägt alles stolz in der lobby 😻', btn: 'modelkatze 💅' },
      { kind: 'text', big: 'EUER EIGENER GARTEN 🌷🌻‼️', text: 'jeder tag, an dem ihr spielt, lässt eine blume wachsen – jedes spiel eine andere 🌸 mit der zeit wird daraus ein ganzer garten nur von euch zwei 💗', btn: 'wie romantisch 🥹' },
      { kind: 'text', big: 'SPIEL DES TAGES 🎯✨‼️', text: 'jeden tag ist ein anderes spiel dran – und das gibt DOPPELTE punkte 😱 also schaut morgens rein!!', btn: 'doppelt?? 😤' },
      { kind: 'text', big: 'NACHTS WIRD’S MAGISCH 🌙✨', text: 'ab 22 uhr schläft oscar und die lobby wird ganz ruhig und sternig 💫 dann wartet ein kleines gute-nacht-spiel nur für euch zwei', small: 'perfekt zum einschlafen nebeneinander (oder am handy) 🥱💗', btn: 'gute nacht oscar 😴' },
      { kind: 'end', big: 'Zeig mir was du Kannst Gamergirl‼️🥹🫵', btn: 'LOS GEHT’S 💖' },
    ],
  },
  {
    id: '2026-12-gespuer-herz',
    slides: [
      { kind: 'text', big: 'ALLES LÄUFT VIEL FLÜSSIGER 🚀💨‼️', text: 'flatterherz, himmelhüpfer, glöckchenregen und kuschelblock ruckeln nicht mehr so – sieht genauso schön aus, nur schneller ✨', btn: 'endlich 😮‍💨' },
      { kind: 'text', big: 'UND NOCH WAS GANZ WICHTIGES 🥺💌', text: 'egal wie viele updates noch kommen – das schönste an dieser ganzen kiste bist immer noch du 💗 jedes spiel hier ist nur eine ausrede, noch ein bisschen mehr zeit mit dir zu verbringen 🫶', small: 'ich hab dich so unfassbar lieb, baby 🥹✨', btn: 'ich dich auch 🥹💗' },
      { kind: 'end', big: 'Zeig mir was du Kannst Gamergirl‼️🥹🫵', btn: 'LOS GEHT’S 💖' },
    ],
  },
  {
    id: '2026-12-chat-flatterherz',
    slides: [
      { kind: 'chat', big: 'IHR KÖNNT JETZT HIER DRIN CHATTEN 💬🥹‼️', text: 'kein hin und her mit whatsapp mehr!! unten links wohnt ab jetzt ein kleines bläschen – rote zahl = neue nachricht für dich 👀', small: 'das fenster ist nur halb so hoch, du siehst also weiter alles vom spiel. im spiel sitzt das bläschen oben neben dem ? ✨', btn: 'wie cute 🥹' },
      {
        kind: 'cards', big: 'UND DREI NEUE SPIELE 😱🎮‼️',
        items: [
          { e: '🛋️', t: 'Kuschelblock', s: 'kissen aufs sofa stapeln, reihen voll machen' },
          { e: '🔔', t: 'Glöckchenregen', s: 'oscar wirft wolle durch glöckchen' },
          { e: '💗', t: 'Flatterherz', s: 'tippen, flattern, bloß nicht bonk machen' },
        ],
        btn: 'uiiii 🎮',
      },
      { kind: 'points', big: 'DIE BRINGEN PUNKTE FÜRS DUELL 🏆‼️', text: 'jeden tag neue hürden – schaffst du sie, gibt’s nen punkt. wer holt mehr?? 😤', btn: 'ich natürlich 😤' },
      { kind: 'end', big: 'Zeig mir was du Kannst Gamergirl‼️🥹🫵', btn: 'LOS GEHT’S 💖' },
    ],
  },
];

export const latestNews = () => NEWS[0];
