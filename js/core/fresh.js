// Neustart von Tagebuch und Kleiderschrank (7.12.2026, 21 Uhr): Was davor war, zählt dafür nicht mehr.
// Garten und Bilanz bleiben, wie sie sind. Tagebuch beginnt an diesem Tag mit „Mein allererster Eintrag!“,
// der Schrank beginnt leer (nur das Halbe Herz bleibt); Münzen, Meilensteine, Geheimnisse und Glückssträhne
// zählen ab diesem Tag. Tests schalten das mit ?fresh=0 ab (sie legen Daten aus früheren Tagen an).
const off = typeof location !== 'undefined' && new URLSearchParams(location.search).get('fresh') === '0';
export const FRESH_DAY = off ? '0000-00-00' : '2026-12-07';
export const FRESH_T = off ? 0 : Date.UTC(2026, 11, 7, 20, 0);
const dayOk = (k) => typeof k === 'string' && k >= FRESH_DAY;
// Garten-Tage ab dem Neustart
export const freshDays = (days) => Object.fromEntries(Object.entries(days || {}).filter(([k]) => dayOk(k)));
// Hürden ab dem Neustart (Schlüssel „spiel:person:JJJJ-MM-TT“)
export const freshHurdles = (h) => Object.fromEntries(Object.entries(h || {}).filter(([k]) => dayOk(String(k).split(':')[2])));
