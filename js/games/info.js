// Spiele-Übersicht: Titel und kurze Beschreibungen (für Lobby, Einladungen, Bilanz).
export const GAMES = {
  hangman: { id: 'hangman', title: 'Galgenmännchen', sub: 'Einer versteckt ein Wort, der andere rät Buchstabe für Buchstabe.' },
  whoami: { id: 'whoami', title: 'Wer bin ich?', sub: 'Ihr denkt euch gegenseitig eine Figur aus und erfragt, wer ihr seid.' },
  number: { id: 'number', title: 'Zahl erraten', sub: '1 bis 100 – wer braucht weniger Fragen?' },
  mime: { id: 'mime', title: 'Pantomime', sub: 'Darstellen ohne Worte – der andere rät laut.' },
  draw: { id: 'draw', title: 'Kritzelspiel', sub: 'Einer kritzelt, der andere rät.' },
  ships: { id: 'ships', title: 'Herzchen versenken', sub: 'Versteckt Einhörner, Wolken und Katzen – und findet die des anderen.' },
  escape: { id: 'escape', title: 'Escape-Abenteuer', sub: 'Befreit euch gemeinsam – jeder sieht etwas anderes.', coop: true },
  cutepresso: { id: 'cutepresso', title: 'Cutepresso', sub: 'Erratet die Redewendung – grün, gelb und lila helfen.' },
  blind: { id: 'blind', title: 'Blind-Rangliste', sub: 'Zahlen, Essen, Filme oder eure Soulwatch-Liste – blind sortieren, zu zweit oder allein.' },
  meld: { id: 'meld', title: 'Gleiches Wort', sub: 'Sagt gleichzeitig ein Wort, bis es dasselbe ist.', coop: true },
  wave: { id: 'wave', title: 'Gleiche Welle', sub: 'Ein Hinweis, ein Zeiger: Wie gut kennt ihr euch?', coop: true },
  ttt: { id: 'ttt', title: 'Super-Tic-Tac-Toe', sub: 'Neun Felder in einem – jeder Zug schickt den anderen weiter.' },
  jump: { id: 'jump', title: 'Himmelhüpfer', sub: 'Hüpf so hoch du kannst – ab 100 m gibt’s Punkte fürs Duell.', solo: true },
  block: { id: 'block', title: 'Kuschelblock', sub: 'Kissen aufs Sofa, Reihen abräumen – ab 8.000 Punkten gibt’s Punkte fürs Duell.', solo: true },
  bells: { id: 'bells', title: 'Glöckchenregen', sub: 'Oscar wirft Wollknäuel, du sammelst Fähigkeiten. Ab Level 10 gibt’s Punkte fürs Duell.', solo: true },
  flap: { id: 'flap', title: 'Flatterherz', sub: 'Tippen zum Flattern – ab 16 Toren gibt’s Punkte fürs Duell.', solo: true },
  krimi: { id: 'krimi', title: 'Krimi für zwei', sub: 'Ein blutiger Fall, zwei Handys, eine lange Nacht.', coop: true },
  foto: { id: 'foto', title: 'Fotojagd', sub: 'Blitzjagd, Farbjagd, Zoom-Rätsel und Nachstellen – mit eurer Kamera.' },
  stars: { id: 'stars', title: 'Sterne verbinden', sub: 'Das Gute-Nacht-Spiel: Tippt abwechselnd, bis ein Sternbild leuchtet.', coop: true, night: true },
};
export const gameTitle = (id) => GAMES[id]?.title ?? 'Spiel';
// Abenteuer (lang, zwei Handys) wohnen hinter der Tür in #/abenteuer, alle anderen in der Lobby
export const ADVENTURES = ['escape', 'krimi'];
export const homeOf = (id) => (ADVENTURES.includes(id) ? '#/abenteuer' : '#/lobby');
export const homeLabel = (id) => (ADVENTURES.includes(id) ? 'Zu den Abenteuern' : 'Zur Lobby');
