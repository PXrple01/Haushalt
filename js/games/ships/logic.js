// Herzchen versenken – reine Spiellogik.
// 8×8-Meer. Vier feste Flotten: „Klassisch“ (gerade Figuren), „Kurvig“ (Regenbogen-Bogen, Seeschlange in S-Form, Raupe in L-Form),
// „Mit Lücken“ (Pfotenspur, Sternbild, Seifenblasen – Felder nur über Eck verbunden) und „Winzlinge“ (sieben Figuren, drei aus einem Feld).
// Dazu „Eigene Flotte“: Wer die Partie startet, sucht Figuren aus (jede Form in mindestens drei Designs, jedes Design einmal),
// zusammen genau PICK_CELLS Felder. Jeder sucht seine eigene Flotte aus (die Figuren stehen in seinem fleet-Ereignis);
// ältere Partien mit setup.pick: beide dieselben Figuren.
// Abwechselnd schießen, bei Treffer nochmal. Einmal pro Spiel ein Spezialschuss (3×3).
// Spielarten (setup.rules): 'normal' · 'nebel' (ob eine Figur versenkt ist, verrät das Meer erst am Ende)
//   · 'munition' (jeder hat nur AMMO Schüsse; sind alle verschossen, gewinnt, wer mehr getroffen hat).
// Ereignisse: setup {first, fleet, rules, pick?} · fleet {p, f} (verschleiert) · shot {x, y, bomb} · abort
// Eine Figur auf dem Meer: { id, x, y, o } – (x, y) = linke obere Ecke, o = Ausrichtung (Index in orientsOf(id)).
// Ältere Partien speichern { dir: 'h' | 'v' } – wird als o = 0 / 1 gelesen.
import { nameOf, other } from '../../core/util.js';
import { dec } from '../secret.js';

export const N = 8;

// Grundform jeder Figur (Felder in der Grundausrichtung)
const SHAPES = {
  einhorn: [[0, 0], [1, 0], [2, 0], [3, 0]],
  wolke: [[0, 0], [1, 0], [2, 0]],
  katze: [[0, 0], [1, 0], [2, 0]],
  herz: [[0, 0], [1, 0]],
  stern: [[0, 0], [1, 0]],
  regenbogen: [[0, 1], [0, 0], [1, 0], [2, 0], [2, 1]], // Bogen ∩
  schlange: [[0, 0], [1, 0], [1, 1], [2, 1]],           // S-Kurve
  raupe: [[0, 0], [1, 0], [2, 0], [2, 1]],              // L-Form
  // Mit Lücken: Felder hängen nur über Eck zusammen
  pfote: [[0, 0], [1, 1], [2, 2], [3, 3]],              // Pfotenspur schräg
  sternbild: [[0, 1], [1, 0], [2, 1], [3, 0]],          // Zickzack
  blasen: [[0, 0], [1, 1], [2, 0]],                     // V aus drei Blasen
  // Winzlinge: nur ein Feld
  kaefer: [[0, 0]],
  muschel: [[0, 0]],
  bonbon: [[0, 0]],
};
// Weitere Designs (vor allem Tiere) – jede Form gibt es in mindestens drei Designs.
// Jedes Design hat seine eigene Grundausrichtung (so wie die Grafik gezeichnet ist); die Form ist dieselbe.
const LINE = (n) => Array.from({ length: n }, (_, i) => [i, 0]);
const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
Object.assign(SHAPES, {
  igel: LINE(2),
  axolotl: LINE(3), reh: LINE(3),
  dackel: LINE(4), krokodil: LINE(4),
  panda: SQUARE, eule: SQUARE, frosch: SQUARE,
  delfin: SHAPES.regenbogen, fuchs: SHAPES.regenbogen,
  drache: SHAPES.schlange, otter: SHAPES.schlange,
  giraffe: [[0, 0], [0, 1], [0, 2], [1, 2]],              // Hals hoch, Körper unten
  faultier: SHAPES.raupe,                                  // Ast oben, Faultier hängt rechts darunter
  enten: SHAPES.pfote, gluehwurm: SHAPES.pfote,
  quallen: SHAPES.sternbild, fledermaus: SHAPES.sternbild,
  voegel: SHAPES.blasen, schmetterling: SHAPES.blasen,
  // Ecke (3): oben links, darunter zwei nebeneinander
  schnecke: [[0, 0], [0, 1], [1, 1]], seepferd: [[0, 0], [0, 1], [1, 1]], eichhorn: [[0, 0], [0, 1], [1, 1]],
  // T-Form (4): eins oben in der Mitte, drei darunter
  krabbe: [[1, 0], [0, 1], [1, 1], [2, 1]], wal: [[1, 0], [0, 1], [1, 1], [2, 1]], maulwurf: [[1, 0], [0, 1], [1, 1], [2, 1]],
  // Kreuz (5)
  biene: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], schildkroete: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], pinguin: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
  // Gerade 5
  hai: LINE(5), tausendfuss: LINE(5), frettchen: LINE(5),
  // Rechteck 3×2 (6)
  elefant: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], nilpferd: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], schaf: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
});
export const PIECES = {
  einhorn: { id: 'einhorn', name: 'Einhorn' },
  wolke: { id: 'wolke', name: 'Wolke' },
  katze: { id: 'katze', name: 'Katze' },
  herz: { id: 'herz', name: 'Herzchen' },
  stern: { id: 'stern', name: 'Sternschnuppe' },
  regenbogen: { id: 'regenbogen', name: 'Regenbogen', curvy: true },
  schlange: { id: 'schlange', name: 'Seeschlange', curvy: true },
  raupe: { id: 'raupe', name: 'Raupe', curvy: true },
  pfote: { id: 'pfote', name: 'Pfotenspur', curvy: true, gaps: true },
  sternbild: { id: 'sternbild', name: 'Sternbild', curvy: true, gaps: true },
  blasen: { id: 'blasen', name: 'Seifenblasen', curvy: true, gaps: true },
  kaefer: { id: 'kaefer', name: 'Marienkäfer' },
  muschel: { id: 'muschel', name: 'Muschel' },
  bonbon: { id: 'bonbon', name: 'Bonbon' },
  igel: { id: 'igel', name: 'Igel' },
  axolotl: { id: 'axolotl', name: 'Axolotl' },
  reh: { id: 'reh', name: 'Reh' },
  dackel: { id: 'dackel', name: 'Dackel' },
  krokodil: { id: 'krokodil', name: 'Krokodil' },
  panda: { id: 'panda', name: 'Panda' },
  eule: { id: 'eule', name: 'Eule' },
  frosch: { id: 'frosch', name: 'Frosch' },
  delfin: { id: 'delfin', name: 'Delfin', curvy: true },
  fuchs: { id: 'fuchs', name: 'Fuchs', curvy: true },
  drache: { id: 'drache', name: 'Glücksdrache', curvy: true },
  otter: { id: 'otter', name: 'Otter', curvy: true },
  giraffe: { id: 'giraffe', name: 'Giraffe', curvy: true },
  faultier: { id: 'faultier', name: 'Faultier', curvy: true },
  enten: { id: 'enten', name: 'Entenfamilie', curvy: true, gaps: true },
  gluehwurm: { id: 'gluehwurm', name: 'Glühwürmchen', curvy: true, gaps: true },
  quallen: { id: 'quallen', name: 'Quallen', curvy: true, gaps: true },
  fledermaus: { id: 'fledermaus', name: 'Fledermäuse', curvy: true, gaps: true },
  voegel: { id: 'voegel', name: 'Vogelschwarm', curvy: true, gaps: true },
  schmetterling: { id: 'schmetterling', name: 'Schmetterlinge', curvy: true, gaps: true },
  schnecke: { id: 'schnecke', name: 'Schnecke', curvy: true },
  seepferd: { id: 'seepferd', name: 'Seepferdchen', curvy: true },
  eichhorn: { id: 'eichhorn', name: 'Eichhörnchen', curvy: true },
  krabbe: { id: 'krabbe', name: 'Krabbe', curvy: true },
  wal: { id: 'wal', name: 'Wal', curvy: true },
  maulwurf: { id: 'maulwurf', name: 'Maulwurf', curvy: true },
  biene: { id: 'biene', name: 'Biene', curvy: true },
  schildkroete: { id: 'schildkroete', name: 'Schildkröte', curvy: true },
  pinguin: { id: 'pinguin', name: 'Pinguin', curvy: true },
  hai: { id: 'hai', name: 'Hai' },
  tausendfuss: { id: 'tausendfuss', name: 'Tausendfüßler' },
  frettchen: { id: 'frettchen', name: 'Frettchen' },
  elefant: { id: 'elefant', name: 'Elefant' },
  nilpferd: { id: 'nilpferd', name: 'Nilpferd' },
  schaf: { id: 'schaf', name: 'Schaf' },
};
for (const id of Object.keys(PIECES)) {
  PIECES[id].len = SHAPES[id].length;
  PIECES[id].bw = Math.max(...SHAPES[id].map((c) => c[0])) + 1;
  PIECES[id].bh = Math.max(...SHAPES[id].map((c) => c[1])) + 1;
}

export const FLEETS = {
  klassisch: { id: 'klassisch', title: 'Klassisch', sub: 'Gerade Figuren', ids: ['einhorn', 'wolke', 'katze', 'herz', 'stern'] },
  kurvig: { id: 'kurvig', title: 'Kurvig', sub: 'Mit Bogen, S und L – kniffliger', ids: ['regenbogen', 'schlange', 'raupe', 'einhorn', 'herz'] },
  luecken: { id: 'luecken', title: 'Mit Lücken', sub: 'Nur über Eck verbunden – schwer', ids: ['pfote', 'sternbild', 'blasen', 'katze', 'herz'] },
  winzig: { id: 'winzig', title: 'Winzlinge', sub: 'Sieben Figuren, drei davon winzig – sehr schwer', ids: ['einhorn', 'wolke', 'herz', 'stern', 'kaefer', 'muschel', 'bonbon'] },
};
// Eigene Flotte: alle Designs, nach Form sortiert (Reihenfolge = Anzeige beim Aussuchen)
export const FORMS = [
  { id: 'g1', title: 'Winzig', ids: ['kaefer', 'muschel', 'bonbon'] },
  { id: 'g2', title: 'Gerade', ids: ['herz', 'stern', 'igel'] },
  { id: 'g3', title: 'Gerade', ids: ['wolke', 'katze', 'axolotl', 'reh'] },
  { id: 'e3', title: 'Ecke', ids: ['schnecke', 'seepferd', 'eichhorn'] },
  { id: 'g4', title: 'Gerade', ids: ['einhorn', 'dackel', 'krokodil'] },
  { id: 'q4', title: 'Quadrat', ids: ['panda', 'eule', 'frosch'] },
  { id: 't4', title: 'T-Form', ids: ['krabbe', 'wal', 'maulwurf'] },
  { id: 's4', title: 'S-Kurve', ids: ['schlange', 'drache', 'otter'] },
  { id: 'l4', title: 'L-Form', ids: ['raupe', 'giraffe', 'faultier'] },
  { id: 'g5', title: 'Gerade', ids: ['hai', 'tausendfuss', 'frettchen'] },
  { id: 'b5', title: 'Bogen', ids: ['regenbogen', 'delfin', 'fuchs'] },
  { id: 'k5', title: 'Kreuz', ids: ['biene', 'schildkroete', 'pinguin'] },
  { id: 'r6', title: 'Rechteck', ids: ['elefant', 'nilpferd', 'schaf'] },
  { id: 'd4', title: 'Schräg, mit Lücken', ids: ['pfote', 'enten', 'gluehwurm'] },
  { id: 'z4', title: 'Zickzack, mit Lücken', ids: ['sternbild', 'quallen', 'fledermaus'] },
  { id: 'v3', title: 'V, mit Lücken', ids: ['blasen', 'voegel', 'schmetterling'] },
];
for (const f of FORMS) f.len = SHAPES[f.ids[0]].length;
export const PICK_CELLS = 18, PICK_MIN = PICK_CELLS, PICK_MAX = PICK_CELLS;
export const EIGEN = { id: 'eigen', title: 'Eigene Flotte', sub: `Jeder sucht selbst aus – genau ${PICK_CELLS} Felder` };
export const pickCells = (ids) => (ids || []).reduce((a, id) => a + (SHAPES[id]?.length || 0), 0);
// Gültige eigene Auswahl? (bekannte Designs, keins doppelt, genau PICK_CELLS Felder)
export function validPick(ids) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 30) return false;
  if (ids.some((id) => typeof id !== 'string' || !PIECES[id]) || new Set(ids).size !== ids.length) return false;
  const n = pickCells(ids);
  return n >= PICK_MIN && n <= PICK_MAX;
}
// Zufällige eigene Auswahl: bunt gemischt, genau PICK_CELLS Felder
export function randomPick(rng = Math.random) {
  for (let t = 0; t < 200; t++) {
    const all = Object.keys(PIECES).map((id) => [rng(), id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const out = [];
    let n = 0;
    for (const id of all) {
      const l = SHAPES[id].length;
      if (n + l <= PICK_CELLS) { out.push(id); n += l; }
      if (n === PICK_CELLS) break;
    }
    if (validPick(out)) return out;
  }
  return ['panda', 'axolotl', 'reh', 'igel', 'delfin', 'kaefer'];
}

export const AMMO = 30;
export const MODES = {
  normal: { id: 'normal', title: 'Normal', sub: 'Bei Treffer nochmal' },
  nebel: { id: 'nebel', title: 'Nebel', sub: 'Versenkt? Erst am Ende!' },
  munition: { id: 'munition', title: 'Knapp', sub: `Nur ${AMMO} Schüsse` },
};
// Figuren eines Spielers (eigene Flotte: jeder seine; sonst alle dieselben)
export const idsFor = (st, p) => (st.ownPick ? (st.fleets[p] ? st.fleets[p].map((x) => x.id) : []) : st.fleetIds);
export const fleetOf = (kind) => FLEETS[kind] || FLEETS.klassisch;
// kind: Name einer festen Flotte – oder gleich die Liste der Figuren (eigene Flotte)
const idsOf = (kind) => (Array.isArray(kind) ? kind : fleetOf(kind).ids);
export const fleetPieces = (kind) => idsOf(kind).map((id) => PIECES[id]);
export const pieceInfo = (id) => PIECES[id];
// Für ältere Aufrufer: die klassische Flotte
export const FLEET = fleetPieces('klassisch');

// ---------- Ausrichtungen: Drehen (90°-Schritte) und Spiegeln ----------
// Jede Ausrichtung: Felder (ab 0,0), Breite/Höhe, und wie die Grafik gedreht/gespiegelt wird (rot in Grad, flip ±1).
const ORIENTS = {};
function orientsFor(id) {
  if (ORIENTS[id]) return ORIENTS[id];
  const base = SHAPES[id];
  const out = [];
  const seen = new Set();
  for (const flip of [1, -1]) {
    for (let k = 0; k < 4; k++) {
      // erst spiegeln (x → −x), dann k-mal um 90° im Uhrzeigersinn drehen: (x, y) → (−y, x)
      let cells = base.map(([x, y]) => [x * flip, y]);
      for (let i = 0; i < k; i++) cells = cells.map(([x, y]) => [-y, x]);
      const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
      cells = cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      const sig = cells.map((c) => c.join(',')).join(' ');
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push({ cells, w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1, rot: k * 90, flip });
    }
  }
  ORIENTS[id] = out;
  return out;
}
export const orientsOf = (id) => orientsFor(id);
// Ausrichtung einer gelegten Figur (auch alte Partien mit dir)
export function orientOf(pc) {
  const list = orientsFor(pc.id);
  const o = Number.isInteger(pc.o) ? pc.o : pc.dir === 'v' ? 1 : 0;
  return list[((o % list.length) + list.length) % list.length];
}
const oIndex = (pc) => (Number.isInteger(pc.o) ? pc.o : pc.dir === 'v' ? 1 : 0);

export function cellsOf(pc) {
  return orientOf(pc).cells.map(([x, y]) => [pc.x + x, pc.y + y]);
}
const key = (x, y) => y * N + x;

// Passt eine Figur (ohne Überlappung mit den anderen)?
export function fits(pc, others = []) {
  const cells = cellsOf(pc);
  if (cells.some(([x, y]) => x < 0 || y < 0 || x >= N || y >= N)) return false;
  const taken = new Set(others.filter((o) => o.id !== pc.id).flatMap((o) => cellsOf(o).map(([x, y]) => key(x, y))));
  return cells.every(([x, y]) => !taken.has(key(x, y)));
}

export function validFleet(f, kind = 'klassisch') {
  const ids = idsOf(kind);
  if (!Array.isArray(f) || f.length !== ids.length) return false;
  const have = new Set(f.map((p) => p?.id));
  if (have.size !== ids.length || ids.some((id) => !have.has(id))) return false;
  for (const p of f) {
    if (!Number.isInteger(p.x) || !Number.isInteger(p.y)) return false;
    if (p.o != null ? !(Number.isInteger(p.o) && p.o >= 0 && p.o < orientsFor(p.id).length) : !['h', 'v'].includes(p.dir)) return false;
  }
  return f.every((p, i) => fits(p, f.slice(0, i)));
}

// Zufällige Flotte (rng = Zufallsfunktion 0..1)
export function randomFleet(rng = Math.random, kind = 'klassisch') {
  for (let attempt = 0; attempt < 300; attempt++) {
    const out = [];
    let ok = true;
    for (const id of idsOf(kind)) {
      let placed = false;
      const list = orientsFor(id);
      for (let t = 0; t < 120 && !placed; t++) {
        const o = Math.floor(rng() * list.length);
        const { w, h } = list[o];
        const pc = { id, o, x: Math.floor(rng() * (N - w + 1)), y: Math.floor(rng() * (N - h + 1)) };
        if (fits(pc, out)) { out.push(pc); placed = true; }
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return out;
  }
  return null;
}

// Felder eines Spezialschusses (3×3 um x,y, am Rand abgeschnitten)
export function bombCells(x, y) {
  const out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = x + dx, cy = y + dy;
    if (cx >= 0 && cy >= 0 && cx < N && cy < N) out.push([cx, cy]);
  }
  return out;
}

export function reduce(meta, evs) {
  const st = {
    game: 'ships', id: meta.id, mode: meta.mode, phase: 'setup',
    first: 'jos', turn: 'jos', fleetKind: 'klassisch', fleetIds: FLEETS.klassisch.ids, rules: 'normal', ammo: null,
    used: { jos: 0, joh: 0 },            // abgegebene Schüsse (Spezialschuss zählt als einer)
    fleets: { jos: null, joh: null },
    shots: { jos: [], joh: [] },        // shots[p] = Schüsse VON p (auf das Meer des anderen)
    bombUsed: { jos: false, joh: false },
    sunk: { jos: [], joh: [] },         // sunk[p] = Figuren-IDs des Gegners, die p versenkt hat
    hitsBy: { jos: 0, joh: 0 },
    winner: null, aborted: false, endedAt: 0, last: null,
  };
  const shotKey = { jos: new Set(), joh: new Set() };
  for (const e of evs) {
    const d = e.d || {};
    if (st.phase === 'end') break;
    switch (e.ty) {
      case 'setup':
        st.first = st.turn = d.first === 'joh' ? 'joh' : 'jos';
        if (d.fleet === 'eigen' && validPick(d.pick)) { st.fleetKind = 'eigen'; st.fleetIds = d.pick.slice(); }
        else if (d.fleet === 'eigen') { st.fleetKind = 'eigen'; st.fleetIds = null; st.ownPick = true; }
        else { st.fleetKind = FLEETS[d.fleet] ? d.fleet : 'klassisch'; st.fleetIds = FLEETS[st.fleetKind].ids; }
        st.rules = MODES[d.rules] ? d.rules : 'normal';
        st.ammo = st.rules === 'munition' ? AMMO : null;
        break;
      case 'fleet': {
        if (st.phase !== 'setup') break;
        const p = meta.mode === 'remote' ? e.by : (d.p === 'joh' ? 'joh' : 'jos');
        let f = null;
        try { f = JSON.parse(dec(d.f, meta.id)); } catch { f = null; }
        if (st.ownPick) { const ids = Array.isArray(f) ? f.map((x) => x?.id) : null; if (!validPick(ids) || !validFleet(f, ids)) break; }
        else if (!validFleet(f, st.fleetIds)) break;
        st.fleets[p] = f.map((x) => ({ id: x.id, x: x.x, y: x.y, o: oIndex(x) }));
        if (st.fleets.jos && st.fleets.joh) { st.phase = 'play'; st.turn = st.first; }
        break;
      }
      case 'shot': {
        if (st.phase !== 'play') break;
        const p = meta.mode === 'remote' ? e.by : st.turn;
        if (p !== st.turn) break;
        if (st.ammo != null && st.used[p] >= st.ammo) break;
        const x = +d.x, y = +d.y;
        if (!(x >= 0 && y >= 0 && x < N && y < N)) break;
        const bomb = !!d.bomb && !st.bombUsed[p];
        const targets = (bomb ? bombCells(x, y) : [[x, y]]).filter(([cx, cy]) => !shotKey[p].has(key(cx, cy)));
        if (!targets.length) break;
        if (bomb) st.bombUsed[p] = true;
        st.used[p]++;
        const foe = st.fleets[other(p)];
        const occ = new Map();
        for (const pc of foe) for (const [cx, cy] of cellsOf(pc)) occ.set(key(cx, cy), pc.id);
        const results = [];
        for (const [cx, cy] of targets) {
          shotKey[p].add(key(cx, cy));
          const piece = occ.get(key(cx, cy)) || null;
          const r = { x: cx, y: cy, hit: !!piece, piece, bomb, n: e.n };
          st.shots[p].push(r);
          results.push(r);
          if (piece) st.hitsBy[p]++;
        }
        // Versenkte Figuren
        const newlySunk = [];
        for (const pc of foe) {
          if (st.sunk[p].includes(pc.id)) continue;
          if (cellsOf(pc).every(([cx, cy]) => shotKey[p].has(key(cx, cy)))) { st.sunk[p].push(pc.id); newlySunk.push(pc.id); }
        }
        const anyHit = results.some((r) => r.hit);
        st.last = { kind: 'shot', by: p, bomb, aim: { x, y }, results, sunk: newlySunk, id: e.id };
        if (st.sunk[p].length === foe.length) { st.phase = 'end'; st.winner = p; st.endedAt = e.t; break; }
        if (st.ammo != null) {
          const left = (q) => st.ammo - st.used[q];
          if (!left(p) && !left(other(p))) {
            // Alle Schüsse verschossen: mehr Treffer gewinnt, dann mehr versenkt
            const a = st.hitsBy.jos - st.hitsBy.joh || st.sunk.jos.length - st.sunk.joh.length;
            st.phase = 'end'; st.endedAt = e.t; st.outOfAmmo = true;
            st.winner = a > 0 ? 'jos' : a < 0 ? 'joh' : 'draw';
            break;
          }
          if (!left(p) || (!anyHit && left(other(p)))) st.turn = other(p);
          break;
        }
        if (!anyHit) st.turn = other(p);
        break;
      }
      case 'abort':
        st.phase = 'end'; st.aborted = true; st.abortBy = e.by; st.endedAt = e.t;
        break;
    }
  }
  return st;
}

export function todo(st, p) {
  if (st.phase === 'setup') {
    if (st.mode === 'remote') return st.fleets[p] ? null : 'Figuren verstecken';
    return 'Figuren verstecken';
  }
  if (st.phase !== 'play') return null;
  if (st.mode === 'remote') return st.turn === p ? 'Schießen' : null;
  return 'Weiterspielen';
}

export function label(st) {
  if (st.phase === 'setup') return 'Figuren werden versteckt';
  if (st.phase === 'play') {
    if (st.rules === 'nebel') return `${nameOf(st.turn)} ist dran – im Nebel`;
    if (st.ammo != null) return `${nameOf(st.turn)} ist dran – Treffer ${st.hitsBy.jos}:${st.hitsBy.joh}`;
    return `${nameOf(st.turn)} ist dran – ${st.sunk.jos.length}:${st.sunk.joh.length} versenkt`;
  }
  if (st.aborted) return 'Beendet';
  if (st.winner === 'draw') return 'Unentschieden';
  return `${nameOf(st.winner)} hat gewonnen`;
}
