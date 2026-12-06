// Tages-Hürde für Einzelspiele (Himmelhüpfer, Kuschelblock, Glöckchenregen). Rein und ohne Browser (testbar).
// Erste Hürde `first`, jede weitere `step` höher – immer in einem einzigen Lauf. Jede geschaffte Hürde ist ein Punkt
// in der Duell-Bilanz. Unbegrenzt viele Läufe und Punkte; jeden Tag beginnt es wieder bei `first`.
// Eintrag in der Bilanz: { id: '<spiel>:<person>:<JJJJ-MM-TT>:<n>', game, winner: person, ts, mode: 'solo' }
// – die feste ID sorgt dafür, dass ein Punkt nie doppelt zählt (auch wenn er von beiden Handys kommt).

export const dayKey = (d = new Date()) => d.toLocaleDateString('sv'); // „2026-12-06“ (Ortszeit)

export function makeHurdle(game, first, step, unit = 'Punkte') {
  const at = (n) => first + step * Math.max(0, n | 0);
  const id = (p, day, n) => `${game}:${p}:${day}:${n}`;
  // Punkte heute (aus der ganzen Bilanz-Liste, auch nach einem Zurücksetzen: die Hürde soll nicht wieder bei vorne anfangen)
  function today(list, p, day = dayKey()) {
    const pre = `${game}:${p}:${day}:`;
    const seen = new Set();
    for (const r of list || []) if (r && r.game === game && r.winner === p && typeof r.id === 'string' && r.id.startsWith(pre)) seen.add(r.id);
    return seen.size;
  }
  // Welche Hürden liegen zwischen n (schon geschafft) und dem Wert v? (ein Sprung über mehrere Hürden auf einmal)
  function cleared(v, n) {
    const out = [];
    while (v >= at(n + out.length)) out.push(at(n + out.length));
    return out;
  }
  const label = (v) => `${Math.round(v).toLocaleString('de-DE')} ${unit}`;
  return { game, first, step, unit, at, id, today, cleared, label };
}

// Die Hürden der Einzelspiele (eingestellt mit Probe-Läufen, siehe tests/logic.test.mjs)
export const HURDLES = {
  jump: makeHurdle('jump', 100, 50, 'm'),          // Himmelhüpfer: Meter
  block: makeHurdle('block', 8000, 4000),          // Kuschelblock: Punkte in einem Lauf (seit „Oscars Gespür“ höher, gleich viele Punkte wie vorher)
  bells: makeHurdle('bells', 20000, 10000),        // Glöckchenregen: Punkte in einem Lauf
  flap: makeHurdle('flap', 16, 8, 'Tore'),         // Flatterherz: Tore in einem Flug
};
