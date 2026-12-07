// Euer Garten und Oscars Laune im Browser: sammelt aus Bilanz und Partien, speichert („garden“) und gleicht
// mit dem anderen Handy ab (Partien nebeneinander oder gegen Oscar/Kiki entstehen ja nur auf einem Handy).
// Die eigentliche Logik steht in garden-logic.js (ohne Browser testbar).
import { freshHurdles } from './fresh.js';
import { get, set, on, emit } from './store.js';
import { send, onMsg } from './net.js';
import { allSessions } from './sync.js';
import { messages } from './chat.js';
import { emptyGarden, activityOf, addActivity, addCounts, addHurdles, mergeGarden, hurdleCount, wornGifts, moodOf, flowerDays } from './garden-logic.js';

const KEEP = 400; // so viele Tage werden abgeglichen (gespeichert bleibt alles)

function load() {
  const v = get('garden');
  return v && typeof v === 'object' && v.days && v.hurdles ? v : emptyGarden();
}
let g = load();

let shareT = 0;
function share() {
  clearTimeout(shareT);
  shareT = setTimeout(() => {
    const days = {};
    for (const k of flowerDays(g.days).slice(-KEEP)) days[k] = g.days[k];
    send('garden', { days, hurdles: g.hurdles });
  }, 600);
}

function changed() {
  set('garden', g);
  emit('garden');
  share();
}

// Neu einsammeln (nach jeder Partie und jedem Bilanz-Eintrag; leicht verzögert, damit Serien nur einmal rechnen)
let refreshT = 0;
export function refresh(now = false) {
  clearTimeout(refreshT);
  const run = () => {
    const recs = get('stats', []) || []; // auch Einträge vor einem Zurücksetzen der Bilanz: der Garten bleibt
    let ch = addActivity(g.days, activityOf(recs, allSessions()));
    if (addCounts(g.days, recs)) ch = true;
    if (addHurdles(g.hurdles, recs)) ch = true;
    if (ch) changed();
  };
  if (now) run(); else refreshT = setTimeout(run, 300);
}

onMsg('garden', (m) => { if (mergeGarden(g, m.d)) { set('garden', g); emit('garden'); } });
on('stats', () => refresh());
on('session', () => refresh());
on('partner-join', share);
on('net-online', share);
refresh(true);

export const garden = () => g;
export const giftPoints = () => hurdleCount(freshHurdles(g.hurdles)); // Meilensteine zählen ab dem Neustart (fresh.js)
export const worn = () => wornGifts(giftPoints());
export const lastChat = () => messages().reduce((a, m) => Math.max(a, m.t || 0), 0);
export const oscarMood = (now = Date.now()) => moodOf(g.days, now, lastChat());
