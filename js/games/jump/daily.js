// Himmelhüpfer – die Tages-Hürde (rein, ohne Browser, testbar).
// Schaffst du in einem Lauf 100 m, gibt es einen Punkt für die Duell-Bilanz. Jede weitere Hürde liegt 50 m höher
// (150, 200, 250 …) und muss ebenfalls in einem einzigen Lauf geschafft werden. Beliebig viele Läufe und Punkte
// pro Tag; am nächsten Tag beginnt die Hürde wieder bei 100 m.
// Ein Punkt ist ein ganz normaler Eintrag der Duell-Bilanz (stats.js): { id: 'jump:<p>:<tag>:<n>', game: 'jump', winner: p }.
// Die ID ist eindeutig pro Person, Tag und Hürde – so zählt jede Hürde nur einmal, auch wenn beide Handys abgleichen.
export const FIRST = 100;
export const STEP = 50;

// Höhe der Hürde, wenn heute schon n Punkte geholt wurden
export const hurdleAt = (n) => FIRST + STEP * Math.max(0, n | 0);
// Tag als „JJJJ-MM-TT“ (Ortszeit)
export const dayKey = (d = new Date()) => d.toLocaleDateString('sv');
export const pointId = (p, day, n) => `jump:${p}:${day}:${n}`;

// Wie viele Hürden hat p an diesem Tag schon geschafft? (aus der Liste der Bilanz-Einträge)
export function pointsToday(list, p, day = dayKey()) {
  const pre = `jump:${p}:${day}:`;
  const seen = new Set();
  for (const r of list || []) if (r && r.game === 'jump' && r.winner === p && typeof r.id === 'string' && r.id.startsWith(pre)) seen.add(r.id);
  return seen.size;
}

// Welche Hürden schafft ein Lauf, der h Meter hoch kommt, wenn heute schon n Punkte da sind?
export function cleared(h, n) {
  const out = [];
  while (h >= hurdleAt(n + out.length)) out.push(hurdleAt(n + out.length));
  return out;
}
