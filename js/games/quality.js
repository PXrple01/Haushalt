// Sparmodus für die Vollbild-Spiele (Flatterherz, Glöckchenregen, Himmelhüpfer):
// In den ersten Sekunden eines Laufs wird gemessen, wie gleichmäßig die Bilder kommen. Kommt das Handy nicht
// hinterher, zeichnet das Spiel etwas weniger scharf (2 → 1,5 → 1,25 Bildpunkte je Punkt) – das sieht man kaum,
// spart aber viel Rechenarbeit. Die Stufe wird eine Woche lang gemerkt, danach wird neu gemessen.
// Handys, die absichtlich gleichmäßig mit 30 Bildern pro Sekunde laufen (Stromsparen), werden nicht heruntergestuft.
import { get, set } from '../core/store.js';

const STEPS = [2, 1.5, 1.25];
const KEEP = 7 * 864e5;
const N = 120; // so viele Bilder werden gemessen

export function dprCap() {
  const v = get('gfxCap');
  return v && STEPS.includes(v.c) && Date.now() - v.t < KEEP ? v.c : 2;
}
export const canvasDpr = () => Math.min(dprCap(), window.devicePixelRatio || 1);

// Auswertung der Bildabstände (ms) – rein, ohne Browser testbar
export function verdict(ds) {
  if (ds.length < N) return 'wait';
  const d = ds.slice().sort((a, b) => a - b);
  const q = (k) => d[Math.min(d.length - 1, Math.floor(d.length * k))];
  const p10 = q(0.1), p50 = q(0.5), p90 = q(0.9);
  if (p10 > 30 && p90 < 36) return 'ok';   // feste 30 Bilder/s
  return p50 > 19 ? 'slow' : 'ok';
}

// In jeder Schleife tick(t) aufrufen. onDown(): es wurde heruntergestuft (Zeichenfläche neu anlegen).
export function frameWatch(onDown) {
  // (automatische Tests messen nicht – dort ist der Browser ohne Grafikkarte immer „langsam“)
  let last = 0, skip = 30, done = typeof navigator !== 'undefined' && navigator.webdriver && !/[?&]gfxtest/.test(location.search);
  let ds = [];
  return {
    tick(t) {
      if (done) return;
      const dt = last ? t - last : 0;
      last = t;
      if (!dt || skip-- > 0) return;
      if (dt < 250) ds.push(dt); // längere Lücken: Pause oder Hintergrund
      const v = verdict(ds);
      if (v === 'wait') return;
      ds = [];
      const i = STEPS.indexOf(dprCap());
      const next = STEPS[i + 1];
      if (v === 'ok' || !next || (window.devicePixelRatio || 1) <= next) { done = true; return; }
      set('gfxCap', { c: next, t: Date.now() });
      skip = 30;
      onDown?.();
    },
    // nach Pause/Neustart: die Lücke nicht mitzählen
    reset() { last = 0; skip = Math.max(skip, 10); },
  };
}
