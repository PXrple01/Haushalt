// Prüft ohne Browser: Fotojagd – Farbmessung, Aufgabenplan, alle vier Spielarten mit Punkten,
// Rechte weit weg, goldenes Herz, Zoom-Stufen, Allein-Farbjagd. Aufruf: node tests/foto.test.mjs
import assert from 'node:assert/strict';

const F = await import('../js/games/foto/logic.js');
const T = await import('../js/games/foto/tasks.js');

let ok = 0;
const test = (name, fn) => { fn(); ok++; console.log('✓', name); };
let n = 0;
const ev = (ty, d, by = 'jos') => ({ ty, d, by, t: 1000 + ++n * 10, id: 'e' + n });
const run = (mode, setup, list) => F.reduce({ id: 's1', mode }, [ev('setup', setup), ...list]);
const PID = (i) => 'foto' + String(i).padStart(6, '0');

test('Aufgaben: genug, abwechslungsreich, ohne Lücken', () => {
  assert.ok(T.TASKS.length >= 90, `${T.TASKS.length} Aufgaben`);
  const kinds = new Set(T.TASKS.map((x) => x.k));
  assert.ok(kinds.size >= 7, [...kinds].join());
  assert.equal(new Set(T.TASKS.map((x) => x.t)).size, T.TASKS.length, 'doppelte Aufgabe');
  assert.ok(T.TWISTS.length >= 10 && T.COLORS.length >= 30 && T.ZOOM_IDEAS.length >= 20 && T.COPY_IDEAS.length >= 25);
  for (const c of T.COLORS) assert.match(c.c, /^#[0-9a-f]{6}$/i, c.n);
  for (const k of ['snap', 'veto', 'heart', 'zoom']) assert.ok(T.OSCAR[k].length >= 4, k);
  for (let i = 0; i < T.TASKS.length; i++) assert.ok(!/\{|\}/.test(F.taskText(i)), 'Platzhalter übrig: ' + F.taskText(i));
});

test('Farbe: Lab und CIEDE2000 (Referenzwerte), Treffer-Prozent', () => {
  // Sharma et al. 2005, Paar 1: ΔE00 = 2.0425
  const d = F.deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485]);
  assert.ok(Math.abs(d - 2.0425) < 1e-3, String(d));
  assert.equal(F.matchOf('#ff0000', '#ff0000'), 100);
  assert.ok(F.matchOf('#ff0000', '#00ff00') === 0);
  const near = F.matchOf('#ff69b4', '#ff6eb8');
  assert.ok(near >= 95, 'fast gleich: ' + near);
  const mid = F.matchOf('#ff69b4', '#e0559a');
  assert.ok(mid > 50 && mid < 95, 'ähnlich: ' + mid);
  assert.equal(F.rgbToHex(255, 128, 0), '#ff8000');
});

test('Farbe: Mittelwert im Kreis aus Bilddaten', () => {
  const w = 10, h = 10, data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const x = i % w;
    data.set(x < 5 ? [255, 0, 0, 255] : [0, 0, 255, 255], i * 4);
  }
  assert.equal(F.sampleColor(data, w, h, 2, 5, 1.5), '#ff0000');
  assert.equal(F.sampleColor(data, w, h, 8, 5, 1.5), '#0000ff');
  const mix = F.sampleColor(data, w, h, 4.5, 5, 3);
  assert.ok(mix !== '#ff0000' && mix !== '#0000ff', mix);
});

test('Plan: gleich auf beiden Handys, Blitz ohne zweimal dieselbe Art', () => {
  const a = F.planOf('blitz', 'abc', 7), b = F.planOf('blitz', 'abc', 7);
  assert.deepEqual(a, b);
  for (let i = 1; i < a.length; i++) assert.notEqual(T.TASKS[a[i].task].k, T.TASKS[a[i - 1].task].k);
  assert.equal(a[0].twist, -1, 'erste Runde ohne Dreh');
  assert.notDeepEqual(F.planOf('blitz', 'xyz', 7), a);
  const c = F.planOf('farbe', 'abc', 7);
  assert.equal(new Set(c.map((x) => x.color)).size, 7);
});

test('Blitzjagd nebeneinander: Punkte, schneller, Veto, goldenes Herz nur einmal', () => {
  const S = { kind: 'blitz', rounds: 3, seed: 's', first: 'jos', dur: 60 };
  let st = run('couch', S, [
    ev('snap', { r: 0, pid: PID(1), ms: 9000, p: 'jos' }),
    ev('snap', { r: 0, pid: PID(2), ms: 12000, p: 'joh' }),
  ]);
  assert.equal(st.r, 0, 'wartet auf Urteile');
  st = run('couch', S, [
    ev('snap', { r: 0, pid: PID(1), ms: 9000, p: 'jos' }),
    ev('snap', { r: 0, pid: PID(2), ms: 12000, p: 'joh' }),
    ev('judge', { r: 0, of: 'jos', ok: true }),
    ev('judge', { r: 0, of: 'joh', ok: true, heart: true }),
    // Runde 2: jos schneller, aber Veto → joh bekommt den Tempo-Punkt
    ev('snap', { r: 1, pid: PID(3), ms: 5000, p: 'jos' }),
    ev('snap', { r: 1, pid: PID(4), ms: 20000, p: 'joh' }),
    ev('judge', { r: 1, of: 'jos', ok: false }),
    ev('judge', { r: 1, of: 'joh', ok: true, heart: true }), // zweites Herz von jos zählt nicht
  ]);
  assert.deepEqual(st.R[0].pts, { jos: 3, joh: 4 }, 'R1: jos 2+1 schneller, joh 2+2 Herz');
  assert.equal(st.R[0].fast, 'jos');
  assert.equal(st.R[0].heart, 'joh');
  assert.deepEqual(st.R[1].pts, { jos: 0, joh: 3 });
  assert.equal(st.R[1].heart, undefined);
  assert.equal(st.hearts.jos, 0);
  assert.equal(st.r, 2);
  // Zeit um bei beiden → keine Urteile nötig, Runde fertig, Ende mit Gewinner
  st = run('couch', S, [
    ev('snap', { r: 0, pid: null, ms: 60000, p: 'jos' }), ev('snap', { r: 0, pid: null, ms: 60000, p: 'joh' }),
    ev('snap', { r: 1, pid: null, ms: 60000, p: 'jos' }), ev('snap', { r: 1, pid: PID(5), ms: 3000, p: 'joh' }),
    ev('judge', { r: 1, of: 'joh', ok: true }),
    ev('snap', { r: 2, pid: null, ms: 60000, p: 'jos' }), ev('snap', { r: 2, pid: null, ms: 60000, p: 'joh' }),
  ]);
  assert.equal(st.phase, 'end');
  assert.deepEqual(st.score, { jos: 0, joh: 3 });
  assert.equal(st.winner, 'joh');
  assert.match(F.endLine(st), /gewinnt 3 : 0/);
});

test('Blitzjagd weit weg: nur der andere darf urteilen, kein Doppel-Foto', () => {
  const S = { kind: 'blitz', rounds: 3, seed: 's', first: 'jos', dur: 45 };
  const st = run('remote', S, [
    ev('snap', { r: 0, pid: PID(1), ms: 4000 }, 'jos'),
    ev('snap', { r: 0, pid: PID(9), ms: 1000 }, 'jos'), // zweites Foto ignoriert
    ev('snap', { r: 0, pid: PID(2), ms: 8000 }, 'joh'),
    ev('judge', { r: 0, of: 'jos', ok: false }, 'jos'), // eigenes Foto bewerten: ignoriert
    ev('judge', { r: 0, of: 'jos', ok: true }, 'joh'),
    ev('judge', { r: 0, of: 'joh', ok: true }, 'jos'),
  ]);
  assert.equal(st.R[0].snaps.jos.pid, PID(1));
  assert.deepEqual(st.R[0].pts, { jos: 3, joh: 2 });
  assert.equal(st.dur, 45);
  assert.equal(F.todo(st, 'jos'), 'Foto machen');
});

test('Farbjagd: näher dran 3, anderer 1, Gleichstand 2, ab 95 % +1, ungültige Farbe abgelehnt', () => {
  const S = { kind: 'farbe', rounds: 3, seed: 'f', first: 'jos', dur: 60 };
  const target = F.colorOf(F.planOf('farbe', 'f', 3)[0].color).c;
  const st = run('couch', S, [
    ev('snap', { r: 0, pid: PID(1), ms: 1, c: 'rot', p: 'jos' }), // keine Farbe → zählt nicht
    ev('snap', { r: 0, pid: PID(1), ms: 1, c: target, p: 'jos' }),
    ev('snap', { r: 0, pid: PID(2), ms: 1, c: '#808080', p: 'joh' }),
    ev('snap', { r: 1, pid: PID(3), ms: 1, c: '#123456', p: 'jos' }),
    ev('snap', { r: 1, pid: PID(4), ms: 1, c: '#123456', p: 'joh' }),
  ]);
  const R = st.R[0];
  assert.equal(R.snaps.jos.m, 100);
  assert.equal(R.best, 'jos');
  assert.deepEqual(R.bull, ['jos']);
  assert.equal(R.pts.jos, 4);
  assert.equal(R.pts.joh, 1);
  assert.deepEqual(st.R[1].pts, { jos: 2, joh: 2 });
});

test('Farbjagd allein: kein Gewinner, Durchschnitt in Prozent', () => {
  const S = { kind: 'farbe', rounds: 3, seed: 'solo', first: 'joh', dur: 90, solo: 'joh' };
  const plan = F.planOf('farbe', 'solo', 3);
  const st = run('couch', S, [
    ev('snap', { r: 0, pid: PID(1), ms: 1, c: F.colorOf(plan[0].color).c, p: 'joh' }, 'joh'),
    ev('snap', { r: 1, pid: null, ms: 90000, p: 'joh' }, 'joh'),
    ev('snap', { r: 2, pid: PID(2), ms: 1, c: F.colorOf(plan[2].color).c, p: 'joh' }, 'joh'),
  ]);
  assert.equal(st.solo, 'joh');
  assert.deepEqual(st.players, ['joh']);
  assert.equal(st.phase, 'end');
  assert.equal(st.winner, null);
  assert.equal(F.avgMatch(st), 67);
  assert.match(F.endLine(st), /67 %/);
  // Allein gibt es nur die Farbjagd
  const b = run('couch', { kind: 'blitz', rounds: 3, seed: 'x', solo: 'jos' }, []);
  assert.equal(b.solo, null);
});

test('Zoom-Rätsel: Stufen, Punkte für beide, Aufgeben, Rechte weit weg', () => {
  const S = { kind: 'zoom', rounds: 2, seed: 'z', first: 'joh' };
  let st = run('remote', S, [
    ev('snap', { r: 0, pid: PID(1), x: 0.3, y: 0.7 }, 'jos'), // jos ist nicht dran
    ev('snap', { r: 0, pid: PID(1), x: 0.3, y: 2 }, 'joh'),
    ev('guess', { r: 0, text: '  Ein   Löffel ' }, 'joh'), // Fotograf darf nicht raten
    ev('guess', { r: 0, text: '  Ein   Löffel ' }, 'jos'),
    ev('guess', { r: 0, text: 'Gabel' }, 'jos'), // erst Urteil abwarten
    ev('verdict', { r: 0, ok: false }, 'jos'), // nur der Fotograf urteilt
    ev('verdict', { r: 0, ok: false }, 'joh'),
    ev('zoomout', { r: 0 }, 'jos'),
    ev('guess', { r: 0, text: 'Schneebesen' }, 'jos'),
  ]);
  let R = st.R[0];
  assert.equal(R.lead, 'joh');
  assert.equal(R.snaps.orig.y, 0.5, 'ungültige Stelle → Mitte');
  assert.equal(R.step, 2);
  assert.equal(R.pending, 'Schneebesen');
  assert.deepEqual(R.guesses.map((g) => [g.text, g.ok]), [['Ein Löffel', false], ['Schneebesen', null]]);
  assert.equal(F.todo(st, 'joh'), 'Antwort prüfen');
  st = run('remote', S, [
    ev('snap', { r: 0, pid: PID(1), x: 0.3, y: 0.4 }, 'joh'),
    ev('zoomout', { r: 0 }, 'jos'), ev('zoomout', { r: 0 }, 'jos'),
    ev('guess', { r: 0, text: 'Schneebesen' }, 'jos'),
    ev('verdict', { r: 0, ok: true }, 'joh'),
    // Runde 2: jos fotografiert, joh gibt auf
    ev('snap', { r: 1, pid: PID(2), x: 0.5, y: 0.5 }, 'jos'),
    ev('giveup', { r: 1 }, 'joh'),
  ]);
  R = st.R[0];
  assert.equal(R.solved, true);
  assert.deepEqual(R.pts, { jos: 3, joh: 2 }, 'Stufe 3: Rater 3, Fotograf 2');
  assert.equal(st.R[1].solved, false);
  assert.deepEqual(st.R[1].pts, { jos: 0, joh: 0 });
  assert.equal(st.phase, 'end');
  assert.equal(st.winner, 'jos');
  // Fünfmal falsch → aufgelöst, niemand bekommt etwas
  const wrong = Array.from({ length: 5 }, () => ev('verdict', { r: 0, ok: false }, 'jos'));
  st = run('couch', S, [ev('snap', { r: 0, pid: PID(3), x: 0.1, y: 0.1, p: 'joh' }), ...wrong]);
  assert.equal(st.R[0].done, true);
  assert.equal(st.R[0].solved, false);
  assert.equal(st.R[0].step, F.ZOOMS.length - 1);
  assert.deepEqual(st.score, { jos: 0, joh: 0 });
});

test('Nachstellen: Reihenfolge, Sterne für den Nachsteller, Rollen wechseln', () => {
  const S = { kind: 'kopie', rounds: 2, seed: 'k', first: 'jos' };
  const st = run('remote', S, [
    ev('snap', { r: 0, pid: PID(1) }, 'joh'), // joh ist nicht Vorbild
    ev('snap', { r: 0, pid: PID(1) }, 'jos'),
    ev('stars', { r: 0, n: 5 }, 'jos'), // noch keine Kopie
    ev('snap', { r: 0, pid: PID(2) }, 'joh'),
    ev('stars', { r: 0, n: 4 }, 'joh'), // nur das Vorbild vergibt
    ev('stars', { r: 0, n: 9 }, 'jos'), // ungültig
    ev('stars', { r: 0, n: 4 }, 'jos'),
    ev('snap', { r: 1, pid: PID(3) }, 'joh'),
    ev('snap', { r: 1, pid: PID(4) }, 'jos'),
    ev('stars', { r: 1, n: 2 }, 'joh'),
  ]);
  assert.equal(st.R[0].lead, 'jos');
  assert.equal(st.R[1].lead, 'joh');
  assert.deepEqual(st.score, { jos: 2, joh: 4 });
  assert.equal(st.winner, 'joh');
  assert.deepEqual(F.photoIds(st), [PID(1), PID(2), PID(3), PID(4)]);
});

test('Ungültige Foto-ID, Abbruch, Texte für Lobby', () => {
  const S = { kind: 'blitz', rounds: 3, seed: 's', first: 'jos' };
  let st = run('couch', S, [ev('snap', { r: 0, pid: '../x', ms: 1, p: 'jos' })]);
  assert.equal(st.R[0].snaps.jos, undefined);
  assert.match(F.label(st), /Blitzjagd · Runde 1 von 3/);
  st = run('couch', S, [ev('abort', {}, 'joh'), ev('snap', { r: 0, pid: PID(1), ms: 1, p: 'jos' })]);
  assert.equal(st.phase, 'end');
  assert.equal(st.aborted, true);
  assert.equal(st.winner, null);
  assert.equal(F.label(st), 'Beendet');
  // Ereignisse bleiben klein
  assert.ok(JSON.stringify(ev('snap', { r: 0, pid: PID(1), ms: 59999, c: '#aabbcc', p: 'jos' })).length < 200);
});

console.log(`\n${ok} Fotojagd-Tests bestanden.`);
