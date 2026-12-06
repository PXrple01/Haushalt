// Update-Bildschirm („Neuigkeiten“): kommt auf jedem Handy genau einmal nach einem Update.
// Für ein neues Update: OBEN einen neuen Eintrag mit NEUER id anlegen – nur der oberste wird gezeigt.
// Die Einleitung („HALLO …“, „nicht ausflippen!“, „Hier ist ein.....“, „NEUES UPDATEEEEE“) kommt automatisch davor.
// Schreibstil: laut, GROSS, Emojis, ‼️ – kleine Zeilen dürfen klein geschrieben sein.
// Folien-Arten (kind): 'text' (big + text), 'chat' (Bläschen-Vorschau), 'cards' (items: [{ e, t, s }]), 'points', 'end'.
// btn = Beschriftung des Weiter-Knopfs.
export const NEWS = [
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
