// Tages-Hürde für Einzelspiele (Himmelhüpfer, Kuschelblock, Glöckchenregen). Rein und ohne Browser (testbar).
// Erste Hürde `first`, jede weitere `step` höher – immer in einem einzigen Lauf. Jede geschaffte Hürde ist ein Punkt
// in der Duell-Bilanz. Unbegrenzt viele Läufe und Punkte; jeden Tag beginnt es wieder bei `first`.
// Eintrag in der Bilanz: { id: '<spiel>:<person>:<JJJJ-MM-TT>:<n>', game, winner: person, ts, mode: 'solo' }
// Ab einer Marke (`doubleAt`) zählt jede Hürde doppelt: dann kommt ein zweiter Eintrag dazu ('<spiel>2:<person>:<Tag>:<n>').
// So bleiben Bilanz, Archiv und Abgleich unverändert. Er ist nur ein Zusatzpunkt, keine eigene Partie (`isBonus`).
// – die feste ID sorgt dafür, dass ein Punkt nie doppelt zählt (auch wenn er von beiden Handys kommt).

export const dayKey = (d = new Date()) => d.toLocaleDateString('sv'); // „2026-12-06“ (Ortszeit)

export const isBonus = (r) => typeof r?.id === 'string' && r.id.startsWith(`${r.game}2:`);

export function makeHurdle(game, first, step, unit = 'Punkte', doubleAt = Infinity) {
  const at = (n) => first + step * Math.max(0, n | 0);
  const id = (p, day, n) => `${game}:${p}:${day}:${n}`;
  const bonusId = (p, day, n) => `${game}2:${p}:${day}:${n}`;
  const factor = (v) => (v >= doubleAt ? 2 : 1); // Duell-Punkte für die Hürde v (ohne „Spiel des Tages“)
  const count = (list, p, pre) => {
    const seen = new Set();
    for (const r of list || []) if (r && r.game === game && r.winner === p && typeof r.id === 'string' && r.id.startsWith(pre)) seen.add(r.id);
    return seen.size;
  };
  // Hürden heute (aus der ganzen Bilanz-Liste, auch nach einem Zurücksetzen: die Hürde soll nicht wieder bei vorne anfangen)
  const today = (list, p, day = dayKey()) => count(list, p, `${game}:${p}:${day}:`);
  // Duell-Punkte heute: Hürden + Zusatzpunkte der doppelten Hürden
  const points = (list, p, day = dayKey()) => today(list, p, day) + count(list, p, `${game}2:${p}:${day}:`);
  // Level-Hürden (ein Lauf kann über mehrere Tage gehen): Bringt genau dieses Level einen Punkt, wenn heute schon n geschafft sind?
  const isMark = (v, n) => v >= at(n) && (v - first) % step === 0;
  // Die nächste Marke über v, die heute noch zählt
  const nextMark = (v, n) => Math.max(at(n), v < first ? first : first + step * (Math.floor((v - first) / step) + 1));
  // Welche Hürden liegen zwischen n (schon geschafft) und dem Wert v? (ein Sprung über mehrere Hürden auf einmal)
  function cleared(v, n) {
    const out = [];
    while (v >= at(n + out.length)) out.push(at(n + out.length));
    return out;
  }
  const label = (v) => `${Math.round(v).toLocaleString('de-DE')} ${unit}`;
  return { game, first, step, unit, doubleAt, at, id, bonusId, factor, today, points, isMark, nextMark, cleared, label };
}

// Die Hürden der Einzelspiele (eingestellt mit Probe-Läufen, siehe tests/logic.test.mjs)
export const HURDLES = {
  jump: makeHurdle('jump', 100, 50, 'm'),          // Himmelhüpfer: Meter
  block: makeHurdle('block', 8000, 4000),          // Kuschelblock: Punkte in einem Lauf (seit „Oscars Gespür“ höher, gleich viele Punkte wie vorher)
  bells: makeHurdle('bells', 10, 5, 'Level', 40),  // Glöckchenregen: geschaffte Level in einem Lauf, ab Level 40 zählt jede Hürde doppelt
  flap: makeHurdle('flap', 16, 8, 'Tore'),         // Flatterherz: Tore in einem Flug
};
