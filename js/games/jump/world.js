// Himmelhüpfer – der Himmel aus dem Startwert. Rein und ohne Browser (testbar): Beide Handys bekommen exakt dieselben
// Wolken, Fische, Kissen und Staubsauger. Erzeugt wird von unten nach oben, immer der Reihe nach (dadurch gleich).
// Einheiten: x von 0 bis 100 (Bildschirmbreite), y nach oben; 8 Einheiten = 1 Meter.
import { makeRng } from '../escape/rng.js';

export const U = 8;            // Einheiten pro Meter
export const G = 270;          // Schwerkraft (Einheiten/s²)
export const JUMP = 168;       // Absprung → ca. 52 Einheiten (6,5 m) hoch
export const SPRING = 310;     // Oscars Kissen → ca. 178 Einheiten (22 m)
export const MAXGAP = 44;      // größter Abstand zwischen zwei Wolken (sicher erreichbar)

// Höhen-Zonen (Meter): Garten → Wolken → Regenbogen → Sterne → Mond
export const ZONES = [
  { from: 0, id: 'garten', name: 'Im Garten' },
  { from: 60, id: 'wolken', name: 'Über den Wolken' },
  { from: 250, id: 'regenbogen', name: 'Am Regenbogen' },
  { from: 500, id: 'sterne', name: 'Zwischen den Sternen' },
  { from: 900, id: 'mond', name: 'Auf dem Weg zum Mond' },
];
export const zoneAt = (m) => ZONES.reduce((a, z) => (m >= z.from ? z : a), ZONES[0]);

const lerp = (a, b, t) => a + (b - a) * t;
const wrapDist = (a, b) => { const d = Math.abs(a - b) % 100; return Math.min(d, 100 - d); };
export const difficulty = (y) => Math.min(1, Math.max(0, y / U / 600));

// Welt: { plats, fish, foes, top, ensure(y) } – ensure baut weiter, bis mindestens bis y Wolken da sind
export function makeWorld(seed) {
  const rng = makeRng(`hops:${seed}`);
  const W = { plats: [], fish: [], foes: [], top: 0, ensure };
  let id = 0;
  let y = 0, x = 50;
  W.plats.push({ id: id++, x: 50, y: 0, w: 200, kind: 'ground' });
  // die ersten Wolken: leicht und breit, damit man reinkommt
  function step() {
    const d = difficulty(y);
    const prevX = x;
    const gap = Math.min(MAXGAP, lerp(19, 41, d) * (0.66 + rng() * 0.38));
    y += gap;
    x = 9 + rng() * 82;
    // nicht zu weit seitlich vom letzten (mit Rand-Umlauf): so bleibt jeder Sprung schaffbar
    const w = lerp(19, 12, d);
    let kind = 'n';
    if (y > 80 && rng() < 0.05 + 0.32 * d) kind = 'm';
    const p = { id: id++, x, y, w, kind };
    if (kind === 'm') { p.amp = 8 + rng() * (14 + 16 * d); p.sp = 0.55 + rng() * (0.6 + 0.7 * d); p.ph = rng() * Math.PI * 2; }
    if (kind === 'n' && y > 120 && rng() < 0.055) p.spring = true;
    W.plats.push(p);
    // Fisch über der Wolke (für Oscar: drei Fische → Zoomies!)
    if (rng() < 0.16) W.fish.push({ id: id++, x: (x + (rng() - 0.5) * 18 + 100) % 100, y: y + 12 + rng() * 10 });
    // Pustewolke als Köder dazwischen: hält genau einen Sprung lang
    if (rng() < 0.12 + 0.3 * d) W.plats.push({ id: id++, x: 9 + rng() * 82, y: y - gap * (0.35 + rng() * 0.3), w: lerp(19, 14, d), kind: 'b' });
    // Staubsauger (Oscars Albtraum) – weit weg vom Weg, damit man immer drumherum kommt
    if (y > 80 * U && rng() < 0.03 + 0.08 * d) {
      for (let i = 0; i < 6; i++) {
        const fx = 8 + rng() * 84;
        if (wrapDist(fx, x) > 26 && wrapDist(fx, prevX) > 26) {
          W.foes.push({ id: id++, x: fx, y: y - gap * 0.5 + 6, amp: 6 + rng() * 10, sp: 0.8 + rng() * 0.8, ph: rng() * Math.PI * 2, alive: true });
          break;
        }
      }
    }
  }
  function ensure(toY) {
    while (y < toY) step();
    W.top = y;
    return W;
  }
  // Alte Sachen weit unten aufräumen (spart Rechenzeit), die Welt bleibt gleich
  W.trim = (belowY) => {
    const keep = (o) => o.y >= belowY;
    W.plats = W.plats.filter(keep);
    W.fish = W.fish.filter(keep);
    W.foes = W.foes.filter(keep);
  };
  return ensure(400);
}

// Wo ist eine bewegte Wolke / ein Staubsauger zur Zeit t (Sekunden seit Start)?
export const xAt = (o, t) => (o.amp ? (o.x + Math.sin(t * o.sp + o.ph) * o.amp + 100) % 100 : o.x);
export { wrapDist };
