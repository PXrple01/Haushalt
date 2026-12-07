// Fotojagd – reine Spiellogik (ohne Browser testbar). Vier Spielarten:
//  blitz  Blitzjagd: Beide jagen dieselbe Aufgabe. Der andere entscheidet, ob dein Foto zählt (2 Punkte),
//         das schnellere gültige Foto bekommt +1, und jeder darf einmal pro Partie ein goldenes Herz (+2) verschenken.
//  farbe  Farbjagd: Findet die Farbe! Die App misst die Farbe an der Stelle, die du antippst (0–100 %).
//         Wer näher dran ist, bekommt 3 Punkte, der andere 1 (gleich: je 2), ab 95 % gibt’s +1. Geht auch allein.
//  zoom   Zoom-Rätsel: Einer fotografiert etwas, der andere sieht es ganz nah und rät. Jede Stufe zoomt raus.
//         Raten: 5/4/3/2/1 Punkte je nach Stufe. Fotograf: so viele Punkte, wie Stufen gebraucht wurden (0–4) –
//         aber nur, wenn es am Ende erraten wird.
//  kopie  Nachstellen: Einer macht ein Vorbild-Foto, der andere stellt es nach. Das Vorbild vergibt 1–5 Sterne.
// Ereignisse: setup {kind, rounds, seed, first, dur, solo} · snap {r, p?, pid, ms?, m?, c?, x?, y?} ·
//   judge {r, of, ok, heart?} · guess {r, text} · verdict {r, ok} · zoomout {r} · giveup {r} · stars {r, n} · abort
// Nebeneinander (ein Handy) trägt snap das Feld p (wer fotografiert hat).
import { nameOf, other } from '../../core/util.js';
import { makeRng } from '../escape/rng.js';
import { TASKS, TWISTS, COLORS, ZOOM_IDEAS, COPY_IDEAS } from './tasks.js';

export const KINDS = ['blitz', 'farbe', 'zoom', 'kopie'];
export const KIND = {
  blitz: { id: 'blitz', title: 'Blitzjagd', e: '⚡', sub: 'Gleiche Aufgabe, wer ist schneller? Der andere entscheidet, ob es zählt.', rounds: [3, 5, 7], timed: true },
  farbe: { id: 'farbe', title: 'Farbjagd', e: '🎨', sub: 'Findet die Farbe! Die App misst, wer näher dran ist.', rounds: [3, 5, 7], timed: true },
  zoom: { id: 'zoom', title: 'Zoom-Rätsel', e: '🔍', sub: 'Ganz nah fotografiert – was ist das? Jede Stufe zoomt raus.', rounds: [2, 4, 6] },
  kopie: { id: 'kopie', title: 'Nachstellen', e: '🪞', sub: 'Einer macht das Vorbild, der andere stellt es nach. 1–5 Sterne.', rounds: [2, 4, 6] },
};
export const DURS = [45, 60, 90];   // Sekunden zum Fotografieren (Blitz- und Farbjagd)
export const ZOOMS = [6, 4, 2.6, 1.6, 1]; // Vergrößerung je Stufe im Zoom-Rätsel
export const PIDS = ['jos', 'joh'];
const PID_RE = /^[a-z0-9]{6,16}$/;
const HEX_RE = /^#[0-9a-f]{6}$/i;

// ---------- Farben messen ----------
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function hexToRgb(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function rgbToLab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
// CIEDE2000: wie verschieden zwei Farben für das Auge aussehen (0 = gleich, ~2 = kaum zu sehen, 50+ = ganz anders)
export function deltaE([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b, a) => { if (b === 0 && a === 0) return 0; const t = Math.atan2(b, a) / rad; return t < 0 ? t + 360 : t; };
  const h1p = h(b1, a1p), h2p = h(b2, a2p);
  const dL = L2 - L1, dC = C2p - C1p;
  let dh = 0;
  if (C1p * C2p !== 0) { dh = h2p - h1p; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad);
  const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p;
  if (C1p * C2p !== 0) { hm = Math.abs(h1p - h2p) > 180 ? (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2 : (h1p + h2p) / 2; }
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const dTh = 30 * Math.exp(-(((hm - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2);
  const Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T;
  const Rt = -Math.sin(2 * dTh * rad) * Rc;
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
}
// Treffer in Prozent: gleich = 100, deutlich anders (ΔE 45+) = 0
export function matchOf(hexA, hexB) {
  const d = deltaE(rgbToLab(hexToRgb(hexA)), rgbToLab(hexToRgb(hexB)));
  return Math.max(0, Math.min(100, Math.round(100 - d * 2.2)));
}
// Durchschnittsfarbe in einem Kreis (Bilddaten RGBA, Breite w, Höhe h, Mitte cx/cy in Pixeln, Radius r)
export function sampleColor(data, w, h, cx, cy, r) {
  let R = 0, G = 0, B = 0, n = 0;
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      const i = (y * w + x) * 4;
      R += data[i]; G += data[i + 1]; B += data[i + 2]; n++;
    }
  }
  return n ? rgbToHex(R / n, G / n, B / n) : '#000000';
}

// ---------- Was in welcher Runde dran ist (aus dem Startwert – gleich auf beiden Handys) ----------
export function planOf(kind, seed, rounds) {
  const rng = makeRng(`foto:${seed}:${kind}`);
  const plan = [];
  if (kind === 'blitz') {
    // gemischt: nie zweimal hintereinander dieselbe Art
    const pool = rng.shuffle(TASKS.map((_, i) => i));
    let lastK = '';
    for (let r = 0; r < rounds; r++) {
      let j = pool.findIndex((i) => TASKS[i].k !== lastK);
      if (j < 0) j = 0;
      const t = pool.splice(j, 1)[0];
      lastK = TASKS[t].k;
      plan.push({ task: t, twist: r > 0 && rng.chance(0.34) ? rng.int(0, TWISTS.length - 1) : -1 });
    }
  } else if (kind === 'farbe') {
    const pool = rng.shuffle(COLORS.map((_, i) => i));
    for (let r = 0; r < rounds; r++) plan.push({ color: pool[r % pool.length] });
  } else if (kind === 'zoom') {
    const pool = rng.shuffle(ZOOM_IDEAS.map((_, i) => i));
    for (let r = 0; r < rounds; r++) plan.push({ idea: pool[r % pool.length] });
  } else {
    const pool = rng.shuffle(COPY_IDEAS.map((_, i) => i));
    for (let r = 0; r < rounds; r++) plan.push({ idea: pool[r % pool.length] });
  }
  return plan;
}
const names = (s) => String(s).replace(/\{jos\}/g, nameOf('jos')).replace(/\{joh\}/g, nameOf('joh'));
export const taskText = (i) => names(TASKS[i]?.t || TASKS[0].t);
export const twistText = (i) => (i >= 0 ? names(TWISTS[i] || '') : '');
export const colorOf = (i) => { const c = COLORS[i] || COLORS[0]; return { n: names(c.n), c: c.c }; };
export const zoomIdea = (i) => names(ZOOM_IDEAS[((i % ZOOM_IDEAS.length) + ZOOM_IDEAS.length) % ZOOM_IDEAS.length]);
export const copyIdea = (i) => { const x = COPY_IDEAS[((i % COPY_IDEAS.length) + COPY_IDEAS.length) % COPY_IDEAS.length]; return { k: x.k, t: names(x.t) }; };

// Wer in Runde r fotografiert (Zoom) bzw. das Vorbild macht (Nachstellen) – oder bei Blitz/Farbe zuerst dran ist
export const leadOf = (st, r) => (st.solo || (r % 2 === 0 ? st.first : other(st.first)));

// ---------- Spielstand ----------
export function reduce(meta, evs) {
  const st = {
    game: 'foto', id: meta.id, mode: meta.mode, phase: 'setup',
    kind: 'blitz', rounds: 5, seed: '', first: 'jos', dur: 60, solo: null,
    players: PIDS.slice(), r: 0, R: [], score: { jos: 0, joh: 0 }, hearts: { jos: null, joh: null },
    winner: null, aborted: false, abortBy: null, endedAt: 0, last: null,
  };
  const cur = () => st.R[st.r];
  const newRound = () => {
    const p = st.plan[st.r] || {};
    st.R.push({ r: st.r, ...p, lead: leadOf(st, st.r), snaps: {}, judge: {}, step: 0, guesses: [], pending: null, solved: null, stars: 0, pts: { jos: 0, joh: 0 }, done: false, endT: 0 });
  };
  const add = (R, p, n) => { if (!n) return; R.pts[p] += n; st.score[p] += n; };
  const finishRound = (R, t) => {
    R.done = true; R.endT = t;
    st.r++;
    if (st.r >= st.rounds) {
      st.phase = 'end'; st.endedAt = t;
      if (!st.solo) st.winner = st.score.jos === st.score.joh ? 'draw' : st.score.jos > st.score.joh ? 'jos' : 'joh';
    } else newRound();
  };
  // Blitz/Farbe: Runde fertig, wenn alle fotografiert haben (Blitz: und jedes Foto bewertet ist)
  const settle = (R, t) => {
    if (R.done || !st.players.every((p) => R.snaps[p])) return;
    if (st.kind === 'blitz') {
      if (!st.players.every((p) => !R.snaps[p].pid || typeof R.judge[p] === 'boolean')) return;
      const ok = st.players.filter((p) => R.snaps[p].pid && R.judge[p]);
      for (const p of ok) add(R, p, 2);
      const fast = ok.slice().sort((a, b) => R.snaps[a].ms - R.snaps[b].ms);
      if (fast.length === 1 || (fast.length === 2 && R.snaps[fast[0]].ms < R.snaps[fast[1]].ms)) { add(R, fast[0], 1); R.fast = fast[0]; }
    } else if (st.kind === 'farbe') {
      if (st.solo) add(R, st.solo, R.snaps[st.solo].m || 0);
      else {
        const [a, b] = st.players.map((p) => (R.snaps[p].pid ? R.snaps[p].m : -1));
        if (a >= 0 || b >= 0) {
          if (a === b) { add(R, 'jos', 2); add(R, 'joh', 2); }
          else {
            const w = a > b ? 'jos' : 'joh', l = other(w);
            add(R, w, 3); R.best = w;
            if (R.snaps[l].pid) add(R, l, 1);
          }
        }
        for (const p of st.players) if (R.snaps[p].pid && R.snaps[p].m >= 95) { add(R, p, 1); R.bull = (R.bull || []).concat(p); }
      }
    }
    finishRound(R, t);
  };
  // Wer hat das gemacht? (Nebeneinander steht es im Ereignis, weit weg ist es das Gerät)
  const actor = (e, d) => (meta.mode === 'remote' ? e.by : PIDS.includes(d.p) ? d.p : e.by);

  for (const e of evs) {
    const d = e.d || {};
    if (st.phase === 'end') break;
    if (e.ty === 'setup') {
      if (st.phase !== 'setup') continue;
      st.kind = KINDS.includes(d.kind) ? d.kind : 'blitz';
      st.solo = st.kind === 'farbe' && PIDS.includes(d.solo) ? d.solo : null;
      st.players = st.solo ? [st.solo] : PIDS.slice();
      st.rounds = KIND[st.kind].rounds.includes(+d.rounds) ? +d.rounds : KIND[st.kind].rounds[1];
      st.seed = String(d.seed || meta.id).slice(0, 24);
      st.first = d.first === 'joh' ? 'joh' : 'jos';
      st.dur = DURS.includes(+d.dur) ? +d.dur : 60;
      st.plan = planOf(st.kind, st.seed, st.rounds);
      st.phase = 'play';
      newRound();
      continue;
    }
    if (e.ty === 'abort') { if (st.phase === 'play') { st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t; } continue; }
    if (st.phase !== 'play' || +d.r !== st.r) continue;
    const R = cur();
    const p = actor(e, d);
    switch (e.ty) {
      case 'snap': {
        const pid = d.pid === null ? null : String(d.pid || '');
        if (pid !== null && !PID_RE.test(pid)) break;
        if (st.kind === 'blitz' || st.kind === 'farbe') {
          if (!st.players.includes(p) || R.snaps[p]) break;
          const s = { pid, ms: Math.max(0, Math.min(3600e3, Math.round(+d.ms || 0))), t: e.t };
          if (st.kind === 'farbe' && pid) {
            if (!HEX_RE.test(String(d.c || ''))) break;
            s.c = String(d.c).toLowerCase();
            s.m = matchOf(s.c, colorOf(R.color).c); // selbst nachrechnen – beide Handys kommen auf dasselbe
          }
          R.snaps[p] = s;
          st.last = { kind: 'snap', by: p, id: e.id, t: e.t };
          settle(R, e.t);
        } else if (st.kind === 'zoom') {
          if (p !== R.lead || R.snaps.orig || !pid) break;
          const x = +d.x, y = +d.y;
          R.snaps.orig = { pid, x: x >= 0 && x <= 1 ? x : 0.5, y: y >= 0 && y <= 1 ? y : 0.5, t: e.t };
          st.last = { kind: 'snap', by: p, id: e.id, t: e.t };
        } else {
          if (!pid) break;
          if (!R.snaps.orig) { if (p !== R.lead) break; R.snaps.orig = { pid, t: e.t }; }
          else if (!R.snaps.copy) { if (p !== other(R.lead)) break; R.snaps.copy = { pid, t: e.t }; }
          else break;
          st.last = { kind: 'snap', by: p, id: e.id, t: e.t };
        }
        break;
      }
      case 'judge': {
        // Urteil über das Foto des anderen – wer „zählt“ sagt, darf (einmal pro Partie) ein goldenes Herz dazulegen
        if (st.kind !== 'blitz' || !PIDS.includes(d.of) || !R.snaps.jos || !R.snaps.joh || !R.snaps[d.of].pid) break;
        if (typeof R.judge[d.of] === 'boolean') break;
        const giver = other(d.of);
        if (meta.mode === 'remote' && e.by !== giver) break;
        R.judge[d.of] = !!d.ok;
        if (d.ok && d.heart && st.hearts[giver] == null) { st.hearts[giver] = st.r; R.heart = d.of; add(R, d.of, 2); }
        st.last = { kind: 'judge', by: giver, of: d.of, ok: !!d.ok, heart: R.heart === d.of, id: e.id, t: e.t };
        settle(R, e.t);
        break;
      }
      case 'guess': {
        if (st.kind !== 'zoom' || !R.snaps.orig || R.pending != null) break;
        if (meta.mode === 'remote' && e.by !== other(R.lead)) break;
        const text = String(d.text || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!text) break;
        R.pending = text;
        R.guesses.push({ text, step: R.step, ok: null });
        st.last = { kind: 'guess', by: other(R.lead), id: e.id, t: e.t };
        break;
      }
      case 'verdict': {
        if (st.kind !== 'zoom' || !R.snaps.orig) break;
        if (meta.mode === 'remote' && (e.by !== R.lead || R.pending == null)) break;
        const g = R.guesses.at(-1);
        if (R.pending != null && g) g.ok = !!d.ok;
        R.pending = null;
        if (d.ok) {
          R.solved = true;
          add(R, other(R.lead), 5 - R.step);
          add(R, R.lead, R.step);
          st.last = { kind: 'solved', by: other(R.lead), id: e.id, t: e.t };
          finishRound(R, e.t);
        } else {
          R.step++;
          st.last = { kind: 'step', id: e.id, t: e.t };
          if (R.step >= ZOOMS.length) { R.solved = false; R.step = ZOOMS.length - 1; finishRound(R, e.t); }
        }
        break;
      }
      case 'zoomout': case 'giveup': {
        if (st.kind !== 'zoom' || !R.snaps.orig || R.pending != null) break;
        if (meta.mode === 'remote' && e.by !== other(R.lead)) break;
        if (e.ty === 'zoomout' && R.step < ZOOMS.length - 1) { R.step++; st.last = { kind: 'step', id: e.id, t: e.t }; break; }
        R.solved = false; R.step = ZOOMS.length - 1;
        st.last = { kind: 'unsolved', id: e.id, t: e.t };
        finishRound(R, e.t);
        break;
      }
      case 'stars': {
        if (st.kind !== 'kopie' || !R.snaps.copy) break;
        if (meta.mode === 'remote' && e.by !== R.lead) break;
        const n = Math.round(+d.n);
        if (!(n >= 1 && n <= 5)) break;
        R.stars = n;
        add(R, other(R.lead), n);
        st.last = { kind: 'stars', by: R.lead, n, id: e.id, t: e.t };
        finishRound(R, e.t);
        break;
      }
    }
  }
  return st;
}

// Alle Foto-IDs einer Partie (für Abgleich und Album)
export function photoIds(st) {
  const out = [];
  for (const R of st.R) for (const s of Object.values(R.snaps)) if (s?.pid) out.push(s.pid);
  return out;
}

// ---------- Für Lobby, Einladungen, Bilanz ----------
export function todo(st, p) {
  if (st.phase !== 'play') return null;
  const R = st.R[st.r];
  if (!R) return null;
  if (st.mode !== 'remote') return 'Weiterspielen';
  if (st.kind === 'blitz' || st.kind === 'farbe') {
    if (!R.snaps[p]) return 'Foto machen';
    const o = other(p);
    if (st.kind === 'blitz' && R.snaps[o] && R.snaps[o].pid && typeof R.judge[o] !== 'boolean') return 'Foto bewerten';
    return null;
  }
  if (st.kind === 'zoom') {
    if (!R.snaps.orig) return R.lead === p ? 'Foto machen' : null;
    if (R.lead === p) return R.pending != null ? 'Antwort prüfen' : null;
    return R.pending == null ? 'Raten' : null;
  }
  if (!R.snaps.orig) return R.lead === p ? 'Vorbild fotografieren' : null;
  if (!R.snaps.copy) return R.lead === p ? null : 'Nachstellen';
  return R.lead === p ? 'Sterne vergeben' : null;
}

export function label(st) {
  if (st.phase === 'setup') return 'Wird vorbereitet';
  const k = KIND[st.kind].title;
  if (st.solo) return st.phase === 'play' ? `${k} · Runde ${st.r + 1} von ${st.rounds}` : `${k} · ${avgMatch(st)} % im Schnitt`;
  if (st.phase === 'play') return `${k} · Runde ${st.r + 1} von ${st.rounds} – ${st.score.jos} : ${st.score.joh}`;
  if (st.aborted) return 'Beendet';
  return `${k} · ${st.score.jos} : ${st.score.joh}`;
}

export function endLine(st) {
  if (st.solo) return `${avgMatch(st)} % Treffer im Schnitt`;
  if (st.winner === 'draw') return `Unentschieden ${st.score.jos} : ${st.score.joh}`;
  return `${nameOf(st.winner)} gewinnt ${st.score[st.winner]} : ${st.score[other(st.winner)]}`;
}
export function avgMatch(st, p = st.solo || 'jos') {
  const done = st.R.filter((R) => R.done);
  if (!done.length) return 0;
  return Math.round(done.reduce((a, R) => a + (R.snaps[p]?.pid ? R.snaps[p].m || 0 : 0), 0) / done.length);
}
