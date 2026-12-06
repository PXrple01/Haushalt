// Himmelhüpfer – die Tages-Hürde (rein, ohne Browser, testbar). Gemeinsames System: ../hurdle.js
// Schaffst du in einem Lauf 100 m, gibt es einen Punkt für die Duell-Bilanz. Jede weitere Hürde liegt 50 m höher
// (150, 200, 250 …) und muss ebenfalls in einem einzigen Lauf geschafft werden. Beliebig viele Läufe und Punkte
// pro Tag; am nächsten Tag beginnt die Hürde wieder bei 100 m.
// Ein Punkt ist ein ganz normaler Eintrag der Duell-Bilanz (stats.js): { id: 'jump:<p>:<tag>:<n>', game: 'jump', winner: p }.
import { HURDLES, dayKey } from '../hurdle.js';

export const FIRST = 100;
export const STEP = 50;
export const H = HURDLES.jump;

export const hurdleAt = H.at;        // Höhe der Hürde, wenn heute schon n Punkte geholt wurden
export { dayKey };                   // Tag als „JJJJ-MM-TT“ (Ortszeit)
export const pointId = H.id;         // ID des n-ten Punkts von p an diesem Tag
export const pointsToday = H.today;  // Wie viele Hürden hat p an diesem Tag schon geschafft?
export const cleared = H.cleared;    // Welche Hürden schafft ein Lauf mit h Metern, wenn heute schon n Punkte da sind?
