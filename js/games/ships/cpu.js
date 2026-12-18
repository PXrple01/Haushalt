// Herzchen versenken – Computer-Gegner. Er sieht nur, was du auch siehst: Wasser, Treffer und (außer im Nebel)
// versenkte Figuren. Verspielt: schießt zufällig, verfolgt Treffer nur manchmal. Clever: sucht rund um Treffer weiter
// und schießt sonst im Schachbrettmuster. Profi: rechnet für jedes Feld aus, wie viele Lagen der übrigen Figuren
// dort hindurchgehen (Wahrscheinlichkeitskarte), und zündet den Spezialschuss dort, wo am meisten zu holen ist.
import { N, PIECES, orientsOf, cellsOf, randomFleet, idsFor, randomPick } from './logic.js';
import { enc } from '../secret.js';

const key = (x, y) => y * N + x;
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Profi versteckt seine Flotte verteilt: Figuren berühren sich möglichst nicht
function spreadFleet(kind) {
  let best = null, bestScore = -1;
  for (let i = 0; i < 40; i++) {
    const f = randomFleet(Math.random, kind);
    if (!f) continue;
    const cells = f.map((pc) => cellsOf(pc).map(([x, y]) => key(x, y)));
    let touch = 0;
    for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
      for (const c of cells[a]) for (const d of cells[b]) {
        if (Math.abs((c % N) - (d % N)) <= 1 && Math.abs(((c / N) | 0) - ((d / N) | 0)) <= 1) touch++;
      }
    }
    const score = 100 - touch * 5 + Math.random() * 3;
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return best || randomFleet(Math.random, kind);
}

// Was weiß der Computer? Wasser, offene Treffer (Figur noch nicht als versenkt bekannt), versenkte Felder
function knowledge(st, me) {
  const fog = st.rules === 'nebel';
  const shot = new Set(), miss = new Set(), open = new Set(), dead = new Set();
  const sunk = fog ? [] : st.sunk[me];
  for (const r of st.shots[me]) {
    const k = key(r.x, r.y);
    shot.add(k);
    if (!r.hit) miss.add(k);
    else if (sunk.includes(r.piece)) dead.add(k);
    else open.add(k);
  }
  const left = idsFor(st, me === 'jos' ? 'joh' : 'jos').filter((id) => !sunk.includes(id));
  return { shot, miss, open, dead, left, fog };
}

// Wahrscheinlichkeitskarte: jede mögliche Lage jeder übrigen Figur zählt; Lagen durch offene Treffer zählen viel mehr
function heat(kn) {
  const h = new Float64Array(N * N);
  for (const id of kn.left) {
    for (const o of orientsOf(id)) {
      for (let y = 0; y + o.h <= N; y++) for (let x = 0; x + o.w <= N; x++) {
        let ok = true, hits = 0;
        const ks = [];
        for (const [cx, cy] of o.cells) {
          const k = key(x + cx, y + cy);
          if (kn.miss.has(k) || kn.dead.has(k)) { ok = false; break; }
          if (kn.open.has(k)) hits++;
          ks.push(k);
        }
        if (!ok) continue;
        const w = hits ? Math.pow(30, hits) : 1;
        for (const k of ks) if (!kn.shot.has(k)) h[k] += w;
      }
    }
  }
  return h;
}

const free = (kn) => Array.from({ length: N * N }, (_, k) => k).filter((k) => !kn.shot.has(k));
// Nachbarn offener Treffer (über Eck nur bei Flotten mit Lücken)
function around(kn, diag) {
  const out = new Set();
  for (const k of kn.open) {
    const x = k % N, y = (k / N) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      if (!diag && dx && dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = key(nx, ny);
      if (!kn.shot.has(nk)) out.add(nk);
    }
  }
  return [...out];
}

function argmax(h, keys) {
  let best = [], bv = -1;
  for (const k of keys) {
    if (h[k] > bv + 1e-9) { bv = h[k]; best = [k]; } else if (Math.abs(h[k] - bv) < 1e-9) best.push(k);
  }
  return rand(best);
}

export function act(st, me, { level, meta }) {
  if (st.phase === 'setup') {
    if (st.fleets[me]) return null;
    const ids = st.ownPick ? randomPick() : st.fleetIds;
    const f = level === 'schwer' ? spreadFleet(ids) : randomFleet(Math.random, ids);
    return { ty: 'fleet', d: { p: me, f: enc(JSON.stringify(f), meta.id) }, wait: 1600 + Math.random() * 1200 };
  }
  if (st.phase !== 'play' || st.turn !== me) return null;
  if (st.ammo != null && st.used[me] >= st.ammo) return null;
  const kn = knowledge(st, me);
  const cand = free(kn);
  if (!cand.length) return null;
  const diag = idsFor(st, me === 'jos' ? 'joh' : 'jos').some((id) => PIECES[id]?.gaps);
  const wait = 1300 + Math.random() * 900;
  let k, bomb = false;

  if (level === 'leicht') {
    const near = around(kn, diag);
    k = near.length && Math.random() < .5 ? rand(near) : rand(cand);
    bomb = !st.bombUsed[me] && st.used[me] >= 4 && Math.random() < .15;
  } else if (level === 'mittel') {
    const near = around(kn, diag);
    if (near.length) k = argmax(heat(kn), near);
    else {
      const parity = cand.filter((c) => ((c % N) + ((c / N) | 0)) % 2 === 0);
      k = rand(parity.length ? parity : cand);
    }
    bomb = !st.bombUsed[me] && !kn.open.size && st.used[me] >= 8 && Math.random() < .3;
  } else {
    const h = heat(kn);
    k = argmax(h, cand);
    // Spezialschuss: wenn kein offener Treffer da ist, auf die heißeste 3×3-Fläche
    if (!st.bombUsed[me] && !kn.open.size && st.used[me] >= 5) {
      let bk = k, bv = -1;
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
        let v = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = key(x + dx, y + dy); if (!kn.shot.has(c)) { v += h[c]; n++; } }
        if (n >= 7 && v > bv) { bv = v; bk = key(x, y); }
      }
      const total = cand.reduce((a, c) => a + h[c], 0);
      if (bv > total * .22) { k = bk; bomb = true; }
    }
  }
  return { ty: 'shot', d: { x: k % N, y: (k / N) | 0, bomb }, wait: bomb ? wait + 600 : wait };
}

// Stimmung nach einem Schuss: du triffst ihn → er erschrickt; er trifft → stolz
export function feel(prev, st, ev, cpu) {
  if (ev.ty !== 'shot' || !prev) return null;
  const by = ev.by;
  const hit = st.shots[by].slice(prev.shots[by].length).some((r) => r.hit);
  if (!hit) return null;
  return by === cpu ? 'proud' : 'scared';
}
