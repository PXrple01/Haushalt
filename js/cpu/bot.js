// Der Computer-Spieler: Sobald eine Partie gegen Oscar/Kiki auf dem Bildschirm ist, fragt der Bot nach jeder Änderung
// das „Gehirn“ des Spiels (games/<spiel>/cpu.js), was der Computer jetzt tun will, wartet kurz („überlegt …“)
// und trägt dann das Ereignis unter dem Platz des Computers ein. Nur ein geplanter Zug pro Partie; beim Feuern wird
// noch einmal mit dem frischen Spielstand gefragt (die Person kann inzwischen gespielt haben).
// Gehirn: export function act(st, cpu, ctx) → { ty, d, wait, by? } | null   (ctx: { level, meta, evs, human })
// Optional: export function feel(prev, st, ev, cpu) → 'scared' | 'proud' | 'oops' | null – dann sagt der Gegner
// nach einem Zug kurz etwas (Oscar erschrickt z. B., wenn du ihn triffst). Um 23 Uhr hat Oscar Zoomies: schneller.
import { on, emit } from '../core/store.js';
import { getSession, addEvent } from '../core/sync.js';
import { stateOf } from '../games/registry.js';
import { other } from '../core/util.js';
import { rivalOf } from '../core/solo.js';
import { say, zoomies, MOOD } from './persona.js';

const BRAINS = {
  ttt: () => import('../games/ttt/cpu.js'),
  ships: () => import('../games/ships/cpu.js'),
  hangman: () => import('../games/hangman/cpu.js'),
  number: () => import('../games/number/cpu.js'),
  blind: () => import('../games/blind/cpu.js'),
  cutepresso: () => import('../games/cutepresso/cpu.js'),
  whoami: () => import('../games/whoami/cpu.js'),
  wave: () => import('../games/wave/cpu.js'),
  meld: () => import('../games/meld/cpu.js'),
  mime: () => import('../games/mime/cpu.js'),
  draw: () => import('../games/draw/cpu.js'),
  escape: () => import('../games/escape/cpu.js'),
  krimi: () => import('../games/krimi/cpu.js'),
};

const plans = new Map(); // id → { timer, think }
let watching = null;      // Partie, die gerade offen ist

const ctxOf = (s) => ({ level: s.meta.lvl || 'mittel', meta: s.meta, evs: s.evs, human: other(s.meta.cpu) });

async function ask(s) {
  const load = BRAINS[s.meta.game];
  if (!load) return null;
  const st = stateOf(s);
  if (!st || st.phase === 'end') return null;
  try {
    const brain = await load();
    return await brain.act(st, s.meta.cpu, ctxOf(s));
  } catch (e) { console.error(e); return null; }
}

export async function wake(id) {
  if (id !== watching || plans.has(id)) return;
  const s = getSession(id);
  if (!s?.meta.cpu) return;
  plans.set(id, { timer: 0, think: false });
  const plan = await ask(s);
  if (!plan || id !== watching) { plans.delete(id); return; }
  const think = plan.think !== false;
  let wait = plan.wait ?? 900;
  if (rivalOf(s).kind === 'kuro' && zoomies()) wait *= .6; // 23-Uhr-Zoomies
  plans.set(id, { think, timer: setTimeout(() => fire(id), Math.max(0, wait)) });
  if (think) emit('cpu', { id, think: true });
}

async function fire(id) {
  const p = plans.get(id);
  const s = getSession(id);
  if (!p || !s || id !== watching) { stop(id); return; }
  // mit frischem Spielstand nochmal fragen – nur den Zug, nicht die Wartezeit
  const plan = await ask(s);
  plans.delete(id);
  if (p.think) emit('cpu', { id, think: false });
  // plan.by = Platz des Menschen: In Abenteuern zieht Oscar auch für dich mit (wenn du gerade seine Akte steuerst)
  if (plan && id === watching) addEvent(id, plan.ty, plan.d || {}, { by: plan.by || s.meta.cpu }); // löst wieder wake() aus
  else wake(id);
}

function stop(id) {
  const p = plans.get(id);
  if (!p) return;
  clearTimeout(p.timer);
  plans.delete(id);
  if (p.think) emit('cpu', { id, think: false });
}
export const thinking = (id) => !!plans.get(id)?.think;

// Die Partie-Seite meldet sich an und ab
export function watch(id) {
  if (watching && watching !== id) stop(watching);
  watching = id;
  setTimeout(() => wake(id), 600); // erst die Seite aufbauen lassen
}
export function unwatch(id) {
  if (watching === id) watching = null;
  stop(id);
}

// Nach einem Zug: kurz etwas sagen? (nicht dauernd: höchstens alle 5 s, und nicht jedes Mal)
const lastSay = new Map();
async function feel(id, ev) {
  const s = getSession(id);
  const load = BRAINS[s?.meta.game];
  if (!load || !s.meta.cpu) return;
  try {
    const brain = await load();
    if (!brain.feel) return;
    const i = s.evs.findIndex((e) => e.id === ev.id);
    if (i < 0) return;
    const st = stateOf({ meta: s.meta, evs: s.evs.slice(0, i + 1) });
    if (!st || st.phase === 'end') return; // das Ende kommentiert die Ergebnis-Karte
    const what = brain.feel(stateOf({ meta: s.meta, evs: s.evs.slice(0, i) }), st, ev, s.meta.cpu);
    if (!what || id !== watching) return;
    const now = Date.now();
    if (now - (lastSay.get(id) || 0) < 5000 || Math.random() > (what === 'scared' ? .8 : what === 'paws' || what === 'agree' ? .9 : .5)) return;
    lastSay.set(id, now);
    emit('cpu', { id, say: say(rivalOf(s).kind, what, other(s.meta.cpu)), mood: MOOD[what] });
  } catch (e) { console.error(e); }
}

on('session', ({ id, ev }) => {
  if (id !== watching) return;
  wake(id);
  if (ev) feel(id, ev);
});
