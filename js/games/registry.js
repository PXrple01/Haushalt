// Register der Spiele: Logik (sofort geladen, klein) und Oberfläche (erst bei Bedarf geladen).
import * as hangman from './hangman/logic.js';
import * as whoami from './whoami/logic.js';
import * as number from './number/logic.js';
import * as mime from './mime/logic.js';
import * as draw from './draw/logic.js';
import * as ships from './ships/logic.js';
import * as escape from './escape/logic.js';
import * as krimi from './krimi/logic.js';
import * as cutepresso from './cutepresso/logic.js';
import * as blind from './blind/logic.js';
import * as meld from './meld/logic.js';
import * as wave from './wave/logic.js';
import * as ttt from './ttt/logic.js';
import * as stars from './stars/logic.js';
import * as foto from './foto/logic.js';

export const LOGIC = { hangman, whoami, number, mime, draw, ships, escape, krimi, cutepresso, blind, meld, wave, ttt, stars, foto };

// Jedes Spiel bringt sein eigenes Aussehen mit: Die CSS-Datei lädt erst, wenn das Spiel geöffnet wird
// (vorher lud die Startseite alle 13 Dateien). Reihenfolge innerhalb eines Spiels bleibt erhalten.
const STYLES = { mime: ['rounds'], draw: ['rounds'], ships: ['ships'], escape: ['escape'], krimi: ['krimi', 'krimi2'], cutepresso: ['cutepresso'], blind: ['blind'], meld: ['meld'], wave: ['wave'], ttt: ['ttt'], jump: ['jump'], block: ['solo', 'block'], bells: ['solo', 'bells'], flap: ['solo', 'flap'], stars: ['stars'], foto: ['foto'] };
const sheets = new Map();
function style(name) {
  if (!sheets.has(name)) {
    sheets.set(name, new Promise((done) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = `css/${name}.css`;
      l.onload = l.onerror = () => done();
      document.head.append(l);
    }));
  }
  return sheets.get(name);
}
const withStyle = (game, load) => () => Promise.all([load(), ...(STYLES[game] || []).map(style)]).then(([m]) => m);

export const VIEW = {
  hangman: () => import('./hangman/view.js'),
  whoami: () => import('./whoami/view.js'),
  number: () => import('./number/view.js'),
  mime: withStyle('mime', () => import('./mime/view.js')),
  draw: withStyle('draw', () => import('./draw/view.js')),
  ships: withStyle('ships', () => import('./ships/view.js')),
  escape: withStyle('escape', () => import('./escape/view.js')),
  krimi: withStyle('krimi', () => import('./krimi/view.js')),
  cutepresso: withStyle('cutepresso', () => import('./cutepresso/view.js')),
  blind: withStyle('blind', () => import('./blind/view.js')),
  meld: withStyle('meld', () => import('./meld/view.js')),
  wave: withStyle('wave', () => import('./wave/view.js')),
  ttt: withStyle('ttt', () => import('./ttt/view.js')),
  jump: withStyle('jump', () => import('./jump/view.js')),
  block: withStyle('block', () => import('./block/view.js')),
  bells: withStyle('bells', () => import('./bells/view.js')),
  flap: withStyle('flap', () => import('./flap/view.js')),
  stars: withStyle('stars', () => import('./stars/view.js')),
  foto: withStyle('foto', () => import('./foto/view.js')),
};

// Spielstand einer gespeicherten Partie berechnen
export function stateOf(session) {
  const L = LOGIC[session?.meta?.game];
  return L ? L.reduce(session.meta, session.evs) : null;
}
