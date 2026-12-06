// Allein spielen: Wahl „Zu zweit / Allein“, der Computer-Gegner und seine Stufe.
// Der Gegner ist Oscar Jesse, euer Kater (oder, wenn man lieber will, Kiki, das Einhorn – prefs.rivalKind).
// Er sitzt auf dem Platz des Partners (jos/joh) – so laufen alle Spiele unverändert weiter. Eine Partie gegen den
// Computer ist eine „Weit weg“-Partie, die nie das Handy verlässt (meta.cpu = Platz des Computers, meta.lvl = Stufe,
// meta.rk = welcher Gegner). Sie zählt nie für die Duell-Bilanz.
import { prefs, me, get, set, emit } from './store.js';
import { other, setNameOverride } from './util.js';

export const CPU_LEVELS = [
  { id: 'leicht', title: 'Verspielt', sub: 'Macht gern mal Quatsch' },
  { id: 'mittel', title: 'Clever', sub: 'Denkt mit' },
  { id: 'schwer', title: 'Profi', sub: 'Schenkt dir nichts' },
];
export const levelInfo = (id) => CPU_LEVELS.find((l) => l.id === id) || CPU_LEVELS[1];

export const isSolo = () => prefs.get('play') === 'solo';
export const setPlay = (v) => prefs.set('play', v === 'solo' ? 'solo' : 'duo');
export const cpuLevel = () => levelInfo(prefs.get('cpuLevel')).id;

// Spiele, die gegen den Computer (oder mit ihm zusammen) gehen. Der Himmelhüpfer ist immer ein Einzelspiel (Tages-Hürde).
export const CPU_GAMES = ['hangman', 'whoami', 'number', 'mime', 'draw', 'ships', 'escape', 'krimi', 'cutepresso', 'blind', 'meld', 'wave', 'ttt'];

// Die beiden möglichen Gegner
export const RIVALS = {
  kuro: { kind: 'kuro', theme: 'lila', name: 'Oscar', full: 'Oscar Jesse', er: 'er', ihn: 'ihn', sein: 'sein' },
  kiki: { kind: 'kiki', theme: 'baby', name: 'Kiki', full: 'Kiki', er: 'sie', ihn: 'sie', sein: 'ihr' },
};
export const rivalKind = () => (prefs.get('rivalKind') === 'kiki' ? 'kiki' : 'kuro');
// Der Gegner für Person p
export const rival = (p = me.get(), kind = rivalKind()) => ({ slot: other(p), ...RIVALS[kind] });
export const isCpu = (s) => !!s?.meta?.cpu;
const kindOf = (s) => (s?.meta?.rk === 'kiki' ? 'kiki' : 'kuro');
export const rivalOf = (s) => (isCpu(s) ? { ...RIVALS[kindOf(s)], slot: s.meta.cpu } : null);

// Namen: solange eine Computer-Partie (oder ihre Einstellungen) offen ist, heißt der Platz des Partners wie der Gegner
let active = null, activeKind = 'kuro';
export function cpuNames(on, slot = rival().slot, kind = rivalKind()) {
  if (active) setNameOverride(active, null);
  active = on ? slot : null;
  activeKind = kind === 'kiki' ? 'kiki' : 'kuro';
  if (on) setNameOverride(slot, RIVALS[activeKind].name);
}
export const cpuActive = () => active;
// Der Gegner der gerade offenen Computer-Partie (oder ihrer Einstellungen)
export const activeRival = () => (active ? { ...RIVALS[activeKind], slot: active } : null);
// Kurz mit Computer-Namen rechnen (z. B. für die Zeile „Oscar ist dran“ in der Lobby)
export function withCpuNames(s, fn) {
  if (!isCpu(s)) return fn();
  const before = active, bk = activeKind;
  cpuNames(true, s.meta.cpu, kindOf(s));
  try { return fn(); } finally { cpuNames(!!before, before || undefined, bk); }
}

// ---------- Bilanz gegen den Computer (nur auf diesem Handy, nie in der Duell-Bilanz) ----------
// { ids: [...], g: { spiel: { w, l, d, n } } } – w/l aus Sicht des Menschen, n = gespielt (auch gemeinsame Spiele)
export function soloStats() {
  const s = get('soloStats', null) || {};
  return { ids: s.ids || [], g: s.g || {} };
}
export function addSoloResult(s, st) {
  if (!isCpu(s) || !st || st.phase !== 'end' || st.aborted) return false;
  const S = soloStats();
  if (S.ids.includes(s.meta.id)) return false;
  const g = (S.g[s.meta.game] ||= { w: 0, l: 0, d: 0, n: 0 });
  g.n++;
  const human = other(s.meta.cpu);
  if (st.winner === human) g.w++;
  else if (st.winner === s.meta.cpu) g.l++;
  else if (st.winner === 'draw') g.d++;
  S.ids = [...S.ids, s.meta.id].slice(-300);
  set('soloStats', S);
  emit('soloStats');
  return true;
}
export function soloTally() {
  const t = { w: 0, l: 0, d: 0, n: 0 };
  for (const g of Object.values(soloStats().g)) { t.w += g.w; t.l += g.l; t.d += g.d; t.n += g.n; }
  return t;
}
