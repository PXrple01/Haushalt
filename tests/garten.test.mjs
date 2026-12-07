// Prüft ohne Browser: Spiel des Tages, doppelte Punkte, Garten, Oscars Geschenke und Laune, Sterne verbinden,
// Sparmodus-Messung und die Blumen-Bilder. Aufruf: node tests/garten.test.mjs
import assert from 'node:assert/strict';

// kleiner Ersatz für Browser-Speicher (stats.js und quality.js lesen localStorage)
const mem = new Map();
globalThis.location = { search: '' };
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const { dailyGame, isDaily, weightOf, DAILY_GAMES } = await import('../js/core/daily.js');
const { dayKey } = await import('../js/games/hurdle.js');
const GL = await import('../js/core/garden-logic.js');
const ST = await import('../js/games/stars/logic.js');
const { verdict } = await import('../js/games/quality.js');
const { flowerSVG, FLOWERS } = await import('../js/art/flowers.js');
const { mascot, giftArt } = await import('../js/art/mascots.js');
const { addRecord, tally } = await import('../js/core/stats.js');
const { GAMES } = await import('../js/games/info.js');

let ok = 0;
const test = (name, fn) => { fn(); ok++; console.log('✓', name); };
const day = (y, m, d) => dayKey(new Date(y, m - 1, d, 12));

test('Spiel des Tages: fest, jedes Spiel kommt dran, nie zweimal hintereinander', () => {
  assert.equal(dailyGame('2026-12-07'), dailyGame('2026-12-07'));
  const seen = new Map();
  let prev = null;
  for (let i = 0; i < 800; i++) {
    const g = dailyGame(day(2026, 1, 1 + i));
    assert.ok(DAILY_GAMES.includes(g));
    assert.notEqual(g, prev, `Wiederholung am Tag ${i}`);
    prev = g;
    seen.set(g, (seen.get(g) || 0) + 1);
  }
  assert.equal(seen.size, DAILY_GAMES.length);
  const n = [...seen.values()];
  assert.ok(Math.max(...n) - Math.min(...n) <= 2, 'gleichmäßig verteilt');
  // nur Spiele mit Gewinner (keine gemeinsamen Spiele)
  for (const g of DAILY_GAMES) assert.ok(!GAMES[g].coop, g);
});

test('Spiel des Tages zählt doppelt (auch Hürden), Unentschieden nicht', () => {
  const now = Date.now();
  const dg = dailyGame();
  const other = DAILY_GAMES.find((g) => g !== dg);
  assert.equal(weightOf(dg, now), 2);
  assert.equal(weightOf(other, now), 1);
  addRecord({ id: 'a1', game: dg, winner: 'jos', ts: now, mode: 'couch' });
  addRecord({ id: 'a2', game: other, winner: 'joh', ts: now, mode: 'couch' });
  addRecord({ id: 'a3', game: dg, winner: 'draw', ts: now, mode: 'couch' });
  const t = tally();
  assert.equal(t.jos, 2); assert.equal(t.joh, 1); assert.equal(t.draw, 1);
  assert.equal(t.games[dg].jos, 2);
  // gestern war ein anderes Spiel dran: ein Sieg von gestern zählt einfach
  const y = now - 864e5;
  assert.equal(isDaily(dg, y), false);
});

test('Garten: Blume je Tag, erstes Spiel bestimmt sie, wer dabei war', () => {
  const t0 = new Date(2026, 11, 1, 18).getTime();
  const recs = [
    { id: 'r1', game: 'ttt', winner: 'jos', ts: t0 + 3600e3, mode: 'remote' },
    { id: 'block:joh:2026-12-01:0', game: 'block', winner: 'joh', ts: t0, mode: 'solo' },
    { id: 'jump:jos:2026-12-02:0', game: 'jump', winner: 'jos', ts: t0 + 864e5, mode: 'solo' },
  ];
  const sessions = [
    { meta: { id: 's1', game: 'stars', mode: 'couch', created: t0 + 2 * 864e5 }, evs: [{ t: t0 + 2 * 864e5, by: 'jos' }, { t: t0 + 2 * 864e5 + 60e3, by: 'jos' }] },
    { meta: { id: 's2', game: 'meld', mode: 'remote', created: t0 + 3 * 864e5 }, evs: [{ t: t0 + 3 * 864e5, by: 'joh' }, { t: t0 + 3 * 864e5 + 5e3, by: 'jos' }] },
    { meta: { id: 's3', game: 'hangman', mode: 'remote', cpu: 'joh', created: t0 + 4 * 864e5 }, evs: [{ t: t0 + 4 * 864e5, by: 'jos' }, { t: t0 + 4 * 864e5 + 5e3, by: 'joh' }] },
    { meta: { id: 's4', game: 'ttt', mode: 'couch', created: t0 + 5 * 864e5 }, evs: [{ t: t0 + 5 * 864e5, by: 'jos' }] }, // nie angefangen
  ];
  const G = GL.emptyGarden();
  assert.ok(GL.addActivity(G.days, GL.activityOf(recs, sessions)));
  assert.deepEqual(GL.flowerDays(G.days), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  assert.equal(G.days['2026-12-01'].g, 'block');     // früher als Tic-Tac-Toe
  assert.equal(G.days['2026-12-01'].w, 3);           // Johann allein + ihr beide = beide
  assert.equal(G.days['2026-12-02'].w, 1);           // Josefine allein
  assert.equal(G.days['2026-12-03'].g, 'stars');
  assert.equal(G.days['2026-12-04'].w, 3);           // weit weg: beide haben mitgemacht
  assert.equal(G.days['2026-12-05'].w, 1);           // gegen Kiki: nur der Mensch
  assert.equal(GL.addActivity(G.days, GL.activityOf(recs, sessions)), false, 'nochmal: nichts Neues');
  // Hürden je Spiel, Person, Tag (höchste zählt)
  assert.ok(GL.addHurdles(G.hurdles, [...recs, { id: 'block:joh:2026-12-01:2', game: 'block', winner: 'joh' }, { id: 'block:joh:2026-12-01:1', game: 'block', winner: 'joh' }]));
  assert.equal(GL.hurdleCount(G.hurdles), 4);
  // Abgleich mit dem anderen Handy: früheres Spiel gewinnt, w wird vereinigt, Unsinn wird ignoriert
  const R = { days: { '2026-12-02': { g: 'mime', t: t0 + 864e5 - 3600e3, w: 2 }, 'kaputt': { g: 'x' }, '2026-12-09': { g: 'evil', t: 1, w: 3 } }, hurdles: { 'flap:jos:2026-12-02': 3, 'x': 999, 'flap:joh:2026-12-02': -1 } };
  assert.ok(GL.mergeGarden(G, R));
  assert.equal(G.days['2026-12-02'].g, 'mime'); assert.equal(G.days['2026-12-02'].w, 3);
  assert.ok(!G.days.kaputt && !G.days['2026-12-09']);
  assert.equal(GL.hurdleCount(G.hurdles), 7);
  assert.equal(GL.mergeGarden(G, R), false);
});

test('Oscars Geschenke: der Reihe nach, je Platz das Neueste', () => {
  assert.deepEqual(GL.giftsFor(0), []);
  assert.equal(GL.nextGift(0).id, 'schleife');
  assert.deepEqual(GL.wornGifts(4).sort(), ['fliege', 'schleife', 'wolle'].sort());
  assert.ok(GL.wornGifts(12).includes('schal') && !GL.wornGifts(12).includes('fliege'));
  assert.ok(GL.wornGifts(50).includes('krone') && !GL.wornGifts(50).includes('zauberhut'));
  assert.equal(GL.nextGift(50), null);
  const ats = GL.GIFTS.map((g) => g.at);
  assert.deepEqual(ats, ats.slice().sort((a, b) => a - b));
  for (const g of GL.GIFTS) assert.ok(giftArt(g.id).startsWith('<svg'), g.id);
  const svg = mascot('kuro', 'purr', '', { acc: GL.wornGifts(50) });
  assert.ok(svg.includes('acc-krone') && svg.includes('acc-umhang') && svg.includes(' acc-neck'));
  assert.ok(svg.indexOf('acc-umhang') < svg.indexOf('m-tail'), 'Umhang hinter dem Körper');
  assert.ok(!mascot('kiki', 'idle', '', { acc: ['krone'] }).includes('acc-krone'), 'Kiki trägt nichts');
});

test('Oscars Laune: schnurrt, gut gelaunt, beleidigt', () => {
  const now = new Date(2026, 11, 7, 15).getTime();
  const today = dayKey(new Date(now));
  assert.equal(GL.moodOf({}, now), 'happy');
  assert.equal(GL.moodOf({ [today]: { g: 'ttt', t: now - 3600e3, w: 3 } }, now), 'purr');
  assert.equal(GL.moodOf({ [today]: { g: 'ttt', t: now - 3600e3, w: 1 } }, now), 'happy');
  const old = dayKey(new Date(now - 3 * 864e5));
  assert.equal(GL.moodOf({ [old]: { g: 'ttt', t: now - 3 * 864e5, w: 3 } }, now), 'sulk');
  assert.equal(GL.moodOf({ [old]: { g: 'ttt', t: now - 3 * 864e5, w: 3 } }, now, now - 3600e3), 'happy', 'Chat zählt');
});

test('Sterne verbinden: abwechselnd, nur der richtige Stern, kein Gewinner', () => {
  for (const c of ST.CIDS) {
    const C = ST.CONSTELLATIONS[c];
    const sky = ST.sky(c, 42);
    assert.deepEqual(ST.sky(c, 42), sky, 'gleicher Himmel auf beiden Handys');
    assert.ok(sky.length >= C.pts.length + 6, `${c}: genug Füllsterne`);
    for (let i = 0; i < sky.length; i++) for (let j = i + 1; j < sky.length; j++) {
      assert.ok(Math.hypot(sky[i].x - sky[j].x, sky[i].y - sky[j].y) >= 12, `${c}: Sterne nicht zu dicht`);
    }
    for (const s of sky) assert.ok(s.x >= 5 && s.x <= 95 && s.y >= 5 && s.y <= 95);
    // jede Linie nur einmal
    const seg = new Set();
    for (let k = 1; k < C.path.length; k++) { const a = C.path[k - 1], b = C.path[k]; const key = a < b ? `${a}-${b}` : `${b}-${a}`; assert.ok(!seg.has(key), `${c}: Linie doppelt`); seg.add(key); }
  }
  const meta = { id: 'x', mode: 'remote' };
  const C = ST.CONSTELLATIONS.stern;
  let n = 0;
  const evs = [{ id: 'e0', n: n++, by: 'jos', t: 1, ty: 'setup', d: { c: 'stern', seed: 5, first: 'joh' } }];
  evs.push({ id: 'w', n: n++, by: 'jos', t: 2, ty: 'tap', d: { i: C.path[1] } });      // nicht dran
  evs.push({ id: 'f', n: n++, by: 'joh', t: 3, ty: 'tap', d: { i: C.path[2] } });      // falscher Stern
  let st = ST.reduce(meta, evs);
  assert.equal(st.step, 0); assert.equal(st.turn, 'joh'); assert.equal(ST.nextStar(st), C.path[1]);
  let who = 'joh';
  for (let k = 1; k < C.path.length; k++) { evs.push({ id: 'k' + k, n: n++, by: who, t: 10 + k, ty: 'tap', d: { i: C.path[k] } }); who = who === 'jos' ? 'joh' : 'jos'; }
  st = ST.reduce(meta, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, null); assert.equal(st.step, ST.linesTotal(st));
  assert.deepEqual(st.by.slice(0, 3), ['joh', 'jos', 'joh']);
  assert.match(ST.label(st), /Ein Stern leuchtet/);
  assert.ok(ST.NIGHT_LINES.includes(ST.nightLine(st.seed)));
  // unbekanntes Sternbild → Herz
  assert.equal(ST.reduce(meta, [{ id: 'e', n: 0, by: 'jos', t: 1, ty: 'setup', d: { c: 'evil' } }]).c, 'herz');
});

test('Sparmodus: misst erst genug Bilder, erkennt Ruckeln, lässt feste 30 Bilder/s in Ruhe', () => {
  assert.equal(verdict([16, 17]), 'wait');
  assert.equal(verdict(Array(120).fill(16.7)), 'ok');
  assert.equal(verdict(Array(120).fill(8.3)), 'ok');
  assert.equal(verdict(Array(120).fill(24)), 'slow');
  assert.equal(verdict(Array(120).fill(33.3)), 'ok');
  assert.equal(verdict(Array.from({ length: 120 }, (_, i) => (i % 2 ? 16 : 34))), 'slow');
});

test('Blumen: jedes Spiel hat eine, Herzblatt wenn beide gespielt haben', () => {
  for (const g of GL.GARDEN_GAMES) {
    assert.ok(FLOWERS[g], g);
    const s = flowerSVG(g);
    assert.ok(s.startsWith('<svg') && s.includes('fl-bloom') && !s.includes('NaN') && !s.includes('undefined'), g);
  }
  assert.ok(flowerSVG('block', { both: true }).includes('fl-heart'));
  assert.ok(!flowerSVG('block').includes('fl-heart'));
  assert.ok(flowerSVG('gibtsnicht').startsWith('<svg'));
});

console.log(`\n${ok} Prüfungen bestanden.`);
