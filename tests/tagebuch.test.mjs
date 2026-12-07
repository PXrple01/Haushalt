// Prüft ohne Browser: Oscars Tagebuch – mindestens 1000 verschiedene Oscar-Sätze, erlaubte Platzhalter,
// alle 32 Formen + Kater-Kurier mit Zufallsdaten (keine Lücken, kein „undefined“), gleiche Daten = gleicher Text,
// Formen wechseln sich ab, Grammatik-Stichproben. Aufruf: node tests/tagebuch.test.mjs
import assert from 'node:assert/strict';

const T = await import('../js/data/diary.js');
const D = await import('../js/core/diary-logic.js');
const { makeRng } = await import('../js/games/escape/rng.js');
const { FLOWERS } = await import('../js/art/flowers.js');
const { ITEMS } = await import('../js/core/wardrobe-logic.js');

let ok = 0;
const test = (name, fn) => { fn(); ok++; console.log('✓', name); };
const strings = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []);
const NAMES = new Set(['WEEKDAYS', 'MONTHS', 'SIGNS', 'WEATHER_ROOMS']); // nur Namen, keine Sätze

test('Oscar hat mindestens 1000 verschiedene Sätze', () => {
  const all = [];
  for (const [k, v] of Object.entries(T)) {
    if (NAMES.has(k)) continue;
    if (k === 'SPECIAL') { for (const x of Object.values(v)) all.push(...x.open); continue; }
    all.push(...strings(v));
  }
  const uniq = new Set(all);
  console.log(`  ${uniq.size} verschiedene Textbausteine`);
  assert.ok(uniq.size >= 1000, `nur ${uniq.size}`);
  const dup = all.filter((x, i) => all.indexOf(x) !== i);
  assert.deepEqual(dup, [], 'doppelt');
  for (const x of all) {
    assert.equal(x, x.trim(), 'Leerzeichen am Rand: ' + x);
    assert.ok(!/ {2}/.test(x), 'doppeltes Leerzeichen: ' + x);
    assert.ok(!/"/.test(x), 'gerade Anführungszeichen: ' + x);
  }
});

test('Jede Sammlung ist gut gefüllt', () => {
  for (const d of T.OPEN_DAY) assert.ok(d.length >= 6);
  for (const [g, q] of Object.entries(T.GAME_QUIPS)) assert.ok(q.length >= 8, g);
  for (const [k, v] of Object.entries(T.S)) assert.ok(v.length >= 6, k);
  assert.ok(T.PS.length >= 150 && T.CLOSE.length >= 40 && T.SIGN.length >= 30 && T.OPEN_ANY.length >= 40);
  assert.ok(T.HOROSCOPE.length >= 50 && T.ADS.length >= 60 && T.RIDDLES.length >= 36 && T.THOUGHTS.length >= 60 && T.KITA.length >= 40);
  for (const r of T.RIDDLES) assert.equal(r.length, 2);
});

test('Platzhalter nur dort, wo sie ersetzt werden', () => {
  const allowed = {
    played: 'NMP', wonMore: 'WL', oneGame: 'GW', oneDraw: 'G', flower: ['eB', 'eBa', 'pBa', 'pBd', 'B'], chatMany: 'N', hearts: 'N',
    lateChat: 'T', late: 'T', early: 'T', item: 'I', fotos: 'N', hurdle: 'WG', cpu: 'WG', streak: 'N',
  };
  const check = (x, ok, where) => {
    for (const m of x.matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(ok.includes(m[1]), `${where}: {${m[1]}} in „${x}“`);
  };
  for (const [k, v] of Object.entries(T.S)) for (const x of v) check(x, [...(allowed[k] || '')], `S.${k}`);
  for (const [g, v] of Object.entries(T.GAME_QUIPS)) for (const x of v) check(x, ['W', 'L', 'M', 'P'], g);
  for (const x of T.HOROSCOPE) check(x, ['LOVER'], 'Horoskop');
  for (const k of ['OPEN_ANY', 'CLOSE', 'SIGN', 'PS', 'ADS', 'THOUGHTS', 'KITA', 'LIST_FILLER', 'VACUUM_LETTER', 'KIKI_LETTER']) for (const x of T[k]) check(x, [], k);
  for (const x of strings(T.OPEN_DAY).concat(strings(T.RIDDLES), strings(T.MOODS_SKY))) check(x, [], 'sonstige');
  // Wo {N} gebraucht wird, steht es auch drin
  for (const k of ['chatMany', 'fotos', 'streak', 'hearts', 'played']) for (const x of T.S[k]) assert.ok(x.includes('{N}'), `S.${k}: ${x}`);
});

// Zufällige, aber feste Testdaten
const games = ['hangman', 'whoami', 'number', 'mime', 'draw', 'ships', 'escape', 'krimi', 'cutepresso', 'blind', 'meld', 'wave', 'ttt', 'jump', 'block', 'bells', 'flap', 'stars', 'foto'];
function srcFor(day, R, rich = false) {
  const [y, m, d] = day.split('-').map(Number);
  const t = (h, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
  const n = rich ? 2 + R.int(0, 3) : R.chance(0.3) ? 0 : R.int(0, 5);
  return {
    records: Array.from({ length: n }, (_, j) => ({ id: `r${day}${j}`, game: R.pick(games), winner: rich ? ['jos', 'jos', 'joh'][j % 3] : R.pick(['jos', 'joh', 'draw']), ts: t(10 + j, R.int(0, 59)), mode: 'remote' }))
      .concat(R.chance(0.2) ? [{ id: `jump:jos:${day}:${R.int(1, 40)}`, game: 'jump', winner: 'jos', ts: t(9), mode: 'solo' }] : []),
    days: rich || R.chance(0.5) ? { [day]: { g: R.pick(Object.keys(FLOWERS)), w: rich ? 3 : R.int(1, 3) }, [D.addDays(day, -1)]: { g: 'ttt', w: 3 }, [D.addDays(day, -2)]: { g: 'ttt', w: 1 } } : {},
    own: rich || R.chance(0.3) ? { [R.pick(ITEMS).id]: { t: t(15), src: 'drop', s: R.chance(0.3) ? 1 : 0 } } : {},
    chat: Array.from({ length: rich ? 12 : R.chance(0.66) ? 0 : R.int(0, 20) }, (_, j) => ({ id: 'c' + j, by: j % 2 ? 'jos' : 'joh', t: t(8 + (j % 16), j), x: j % 4 ? 'hi' : '💗' })),
    sessions: rich || R.chance(0.2) ? [
      { meta: { game: 'foto', created: t(20) }, evs: [{ ty: 'setup', t: t(20) }, ...Array.from({ length: R.int(1, 3) }, (_, k) => ({ ty: 'snap', t: t(20, 5 + k), d: { pid: 'foto00000' + k } }))] },
      { meta: { game: 'number', cpu: 'joh', created: t(21) }, evs: [{ ty: 'setup', t: t(21) }, { ty: 'guess', t: t(21, 2) }] },
    ] : [],
  };
}
const texts = (e) => e.blocks.flatMap((b) => strings([b.s, b.sub, b.a]));

test('3000 Tage mit Zufallsdaten: alle Formen, keine Lücken', () => {
  const R = makeRng('tagebuch-test');
  const seen = new Set();
  let bad = [];
  for (let i = 0; i < 3000; i++) {
    const day = D.addDays('2026-01-01', i % 400);
    const src = srcFor(day, R, i % 7 === 0);
    const f = D.factsOf(day, src);
    const e = f.wd === 0 && i % 2 ? D.writePaper(day, Array.from({ length: 7 }, (_, k) => D.factsOf(D.addDays(day, k - 6), src))) : D.writeEntry(f);
    seen.add(e.fmt);
    assert.ok(e.title && e.blocks.length >= 1, e.fmt);
    for (const x of texts(e)) if (/undefined|NaN|null|\{[A-Za-z]+\}|\[object| {2}|eins Fotos|eins Partien/.test(x) || !x.trim()) bad.push(`${e.fmt}: ${x}`);
  }
  assert.deepEqual(bad.slice(0, 5), []);
  for (const id of [...D.FORMAT_IDS, 'kurier']) assert.ok(seen.has(id), 'nie benutzt: ' + id);
  console.log(`  ${seen.size} Formen benutzt`);
});

test('Gleiche Daten ergeben denselben Text, andere Daten einen anderen', () => {
  const src = srcFor('2026-05-12', makeRng('a'), true);
  const a = D.writeEntry(D.factsOf('2026-05-12', src));
  const b = D.writeEntry(D.factsOf('2026-05-12', src));
  assert.deepEqual(a, b);
  const c = D.writeEntry(D.factsOf('2026-05-12', { ...src, chat: [] }));
  assert.notDeepEqual(a.blocks, c.blocks);
});

test('Die Formen wechseln sich ab (32 Tage, kaum Wiederholung)', () => {
  const R = makeRng('wechsel');
  const start = D.addDays('2026-01-01', 32 - (D.dayNum('2026-01-01') % 32)); // Anfang eines 32er-Blocks
  const fmts = [];
  for (let i = 0; i < 32; i++) { const day = D.addDays(start, i); fmts.push(D.formatFor(D.factsOf(day, srcFor(day, R, i % 3 > 0)), fmts.slice(-1))); }
  assert.ok(new Set(fmts).size >= 28, `${new Set(fmts).size} verschiedene`);
  for (let i = 1; i < fmts.length; i++) assert.notEqual(fmts[i], fmts[i - 1], 'zweimal hintereinander ' + fmts[i]);
});

test('Grammatik-Stichproben: ein Foto, Blumen-Artikel, Uhrzeiten', () => {
  const day = '2026-03-10';
  const [y, m, d] = day.split('-').map(Number);
  const t = (h, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
  const f = D.factsOf(day, { sessions: [{ meta: { game: 'foto', created: t(20) }, evs: [{ ty: 'setup', t: t(20) }, { ty: 'snap', t: t(20, 1), d: { pid: 'foto000001' } }] }] });
  assert.equal(f.fotos, 1);
  let found = false;
  for (const id of D.FORMAT_IDS) {
    // jede Form mit genau einem Foto: nirgends „eins Fotos“ / „1 Fotos“
    const e = D.writeEntry({ ...f, day: D.addDays(day, D.FORMAT_IDS.indexOf(id)) });
    for (const x of texts(e)) { assert.ok(!/\beins Fotos\b|\b1 Fotos\b/.test(x), x); if (/ein Foto\b/.test(x)) found = true; }
  }
  assert.ok(found, '„ein Foto“ kommt vor');
  for (const g of Object.keys(FLOWERS)) {
    const fx = D.factsOf(day, { days: { [day]: { g, w: 1 } } });
    for (let k = 0; k < 6; k++) {
      for (const x of texts(D.writeEntry({ ...fx, day: D.addDays(day, k) }))) {
        assert.ok(!/eine (Lavendel|Glücksklee|Jasmin|Gänseblümchen|Vergissmeinnicht|Stiefmütterchen)\b/.test(x), x);
        assert.ok(!/einen (Rose|Tulpe|Sonnenblume)\b/.test(x), x);
      }
    }
  }
});

test('Kater-Kurier: Kopf, Zahlen, Rubriken, Rätsel mit Lösung', () => {
  const R = makeRng('kurier');
  const sun = '2026-12-06';
  const week = Array.from({ length: 7 }, (_, k) => { const day = D.addDays(sun, k - 6); return D.factsOf(day, srcFor(day, R, true)); });
  const p = D.writePaper(sun, week);
  assert.equal(p.kind, 'paper');
  const kinds = p.blocks.map((b) => b.t);
  for (const k of ['mast', 'head', 'kv', 'sec', 'ads', 'riddle']) assert.ok(kinds.includes(k), k);
  const secs = p.blocks.filter((b) => b.t === 'sec').map((b) => b.s);
  for (const s of ['Zahlen der Woche', 'Horoskop', 'Kleinanzeigen', 'Leserbriefe', 'Rätsel', 'Aus dem Katzengarten', 'Kater-Weisheit der Woche']) assert.ok(secs.includes(s), s);
  const r = p.blocks.find((b) => b.t === 'riddle');
  assert.ok(r.s && r.a);
  assert.ok(p.blocks.some((b) => b.t === 'photo' && b.pid), 'Foto der Woche');
  const quiet = D.writePaper(sun, Array.from({ length: 7 }, (_, k) => D.factsOf(D.addDays(sun, k - 6), {})));
  assert.equal(quiet.mood, 'sulk');
});

console.log(`\n${ok} Tests bestanden`);
