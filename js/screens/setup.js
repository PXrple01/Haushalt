// #/neu/<spiel>: Einstellungen vor dem Start (kommt aus dem jeweiligen Spiel-Modul).
// Allein gespielt heißt der Platz des Partners schon hier Oscar bzw. Kiki (z. B. „Wer fängt an?“).
import { VIEW } from '../games/registry.js';
import { isSolo, CPU_GAMES, cpuNames } from '../core/solo.js';

export async function mount(root, game) {
  const solo = isSolo() && CPU_GAMES.includes(game);
  cpuNames(solo);
  const m = await VIEW[game]();
  const cleanup = m.setup(root);
  return () => { if (solo) cpuNames(false); cleanup?.(); };
}
