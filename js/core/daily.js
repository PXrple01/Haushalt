// Spiel des Tages: Jeden Tag ist ein anderes Spiel dran – dort zählt jeder Duell-Punkt doppelt.
// Rein und ohne Browser (testbar). Beide Handys rechnen aus dem Datum dasselbe aus – kein Abgleich nötig.
// Reihenfolge: Die Spiele werden in Blöcken gemischt (jedes kommt einmal dran, bevor sich etwas wiederholt),
// und nie ist zweimal hintereinander dasselbe Spiel dran (auch nicht über die Blockgrenze).
import { dayKey } from '../games/hurdle.js';

// Nur Spiele mit Gewinner bzw. Duell-Punkten (gemeinsame Spiele wie Escape, Krimi, Gleiches Wort, Gleiche Welle nicht)
export const DAILY_GAMES = ['hangman', 'whoami', 'number', 'mime', 'draw', 'ships', 'cutepresso', 'blind', 'ttt', 'jump', 'block', 'bells', 'flap'];

// „2026-12-07“ → fortlaufende Tagesnummer
const dayNo = (day) => { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

function rng(seed) { // kleiner, fester Zufall (mulberry32)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Mischung eines Blocks (jedes Spiel genau einmal)
function shuffled(b) {
  const r = rng(b * 2654435761 + 7);
  const a = DAILY_GAMES.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const cache = new Map();
function block(b) {
  if (cache.has(b)) return cache.get(b);
  const a = shuffled(b);
  const prev = shuffled(b - 1); // am Blockende nie dasselbe Spiel zweimal hintereinander
  if (a[0] === prev[prev.length - 1]) [a[0], a[1]] = [a[1], a[0]];
  if (cache.size > 64) cache.clear();
  cache.set(b, a);
  return a;
}

// Zum Ausprobieren und für Tests: ?daily=<spiel> erzwingt ein Spiel, ?daily=none schaltet es ab
const FORCE = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search).get('daily') : null;

export function dailyGame(day = dayKey()) {
  if (FORCE != null) return FORCE === 'none' ? '' : FORCE;
  const n = dayNo(day), N = DAILY_GAMES.length;
  const b = Math.floor(n / N);
  return block(b)[n - b * N];
}

// Zählt ein Ergebnis dieses Spiels zu diesem Zeitpunkt doppelt?
export const isDaily = (game, ts = Date.now()) => dailyGame(dayKey(new Date(ts))) === game;
export const weightOf = (game, ts = Date.now()) => (isDaily(game, ts) ? 2 : 1);
