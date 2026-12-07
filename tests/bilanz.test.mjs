// Prüft ohne Browser: Die Duell-Bilanz vergisst nichts (Monats-Archiv) und zwei Handys kommen beim Abgleich
// immer auf dieselbe Bilanz – auch wenn eins lange offline war oder Monate unterschiedlich archiviert hat.
// Aufruf: node tests/bilanz.test.mjs
import assert from 'node:assert/strict';

// Zwei „Handys“: getrennte Speicher, umschaltbar
const phones = { A: new Map(), B: new Map() };
let cur = phones.A;
const P = 'kk:';
globalThis.location = { search: '' };
globalThis.localStorage = { getItem: (k) => (cur.has(k) ? cur.get(k) : null), setItem: (k, v) => cur.set(k, String(v)), removeItem: (k) => cur.delete(k) };
// store.js hat einen Ersatz-Speicher für gesperrtes localStorage – darum jedes Handy mit allen Schlüsseln starten
const fresh = (m) => { m.clear(); m.set(P + 'stats', '[]'); m.set(P + 'statsArch', '{}'); m.set(P + 'statsReset', '0'); };
fresh(phones.A); fresh(phones.B);
const on = (name) => { cur = phones[name]; };

const S = await import('../js/core/stats.js');
const { isDaily } = await import('../js/core/daily.js');

let ok = 0;
const test = async (name, fn) => { await fn(); ok++; console.log('✓', name); };
const GAMES = ['ttt', 'hangman', 'block', 'flap', 'number', 'blind'];
const WIN = ['jos', 'joh', 'draw'];
let seq = 0;
const now = Date.now();
// Eintrag vor „daysAgo“ Tagen
const rec = (daysAgo, i = seq++) => ({ id: `r${i}-${daysAgo}`, game: GAMES[i % GAMES.length], winner: WIN[i % 3], ts: now - daysAgo * 864e5 - (i % 5) * 3600e3, mode: i % 2 ? 'remote' : 'solo' });
const weight = (r) => (r.winner !== 'draw' && isDaily(r.game, r.ts) ? 2 : 1);
function reference(list, stored = false) {
  const t = { jos: 0, joh: 0, draw: 0 };
  const seen = new Set();
  for (const r of list) { if (seen.has(r.id)) continue; seen.add(r.id); t[r.winner] += stored ? (r.x2 ? 2 : 1) : weight(r); }
  return t;
}
const tot = (t) => ({ jos: t.jos, joh: t.joh, draw: t.draw });
// Abgleich wie im Netz: hello hin und her, Monate mit abweichender Prüfsumme werden geschickt
function exchange() {
  on('A'); const pa = S.statsPayload();
  on('B'); const pb = S.statsPayload();
  on('B'); S.mergeRecords(pa.records, pa.resetAt); const fromB = S.diffMonths(pa.dig).flatMap((m) => S.monthMessages(m));
  on('A'); S.mergeRecords(pb.records, pb.resetAt); const fromA = S.diffMonths(pb.dig).flatMap((m) => S.monthMessages(m));
  on('A'); fromB.forEach((d) => S.mergeMonth(JSON.parse(JSON.stringify(d))));
  on('B'); fromA.forEach((d) => S.mergeMonth(JSON.parse(JSON.stringify(d))));
  return fromA.length + fromB.length;
}

const all = [];
await test('Über 600 Einträge: nichts geht verloren, alte Monate landen im Archiv', () => {
  on('A');
  for (let i = 0; i < 1500; i++) { const r = rec(Math.floor(i / 4)); all.push(r); S.addRecord(r); } // ~375 Tage
  assert.deepEqual(tot(S.tally()), reference(all));
  const raw = JSON.parse(phones.A.get(P + 'stats'));
  const arch = JSON.parse(phones.A.get(P + 'statsArch'));
  assert.ok(raw.length < 600, `nur die letzten Wochen einzeln (${raw.length})`);
  assert.ok(Object.keys(arch).length >= 9, 'alte Monate im Archiv');
  assert.ok(phones.A.get(P + 'statsArch').length < 1500 * 30, 'Archiv ist kompakt');
  // doppelt eintragen zählt nicht
  assert.equal(S.addRecord(all[5]), false);
  assert.equal(S.addRecord(all[1400]), false);
  assert.deepEqual(tot(S.tally()), reference(all));
});

await test('Spiele pro Spiel stimmen auch mit Archiv', () => {
  on('A');
  const t = S.tally();
  for (const g of GAMES) {
    const ref = reference(all.filter((r) => r.game === g));
    assert.deepEqual(tot(t.games[g]), ref, g);
  }
});

await test('Neues Handy bekommt beim Abgleich die ganze Bilanz (nicht nur 200 Einträge)', () => {
  const sent = exchange();
  assert.ok(sent > 0);
  on('B'); assert.deepEqual(tot(S.tally()), reference(all));
  on('A'); const da = S.digest(); on('B'); assert.deepEqual(S.digest(), da);
  assert.equal(exchange(), 0, 'danach ist alles gleich – es wird nichts mehr geschickt');
});

await test('Lange offline: beide spielen getrennt, auch in Monaten, die schon archiviert sind', () => {
  const onlyA = [], onlyB = [];
  on('A'); for (let i = 0; i < 120; i++) { const r = rec(100 + (i % 200)); onlyA.push(r); S.addRecord(r); }
  on('B'); for (let i = 0; i < 140; i++) { const r = rec(i % 300); onlyB.push(r); S.addRecord(r); }
  // ein Eintrag, der auf A einzeln und auf B schon im Archiv liegt, darf nur einmal zählen
  const both = rec(20);
  on('A'); S.addRecord(both);
  on('B'); S.mergeMonth({ m: S.monthOf(both.ts), arch: { [S.hid(both.id)]: `${both.game}:${{ jos: 'j', joh: 'h', draw: 'd' }[both.winner]}${weight(both)}` } });
  const ref = reference([...all, ...onlyA, ...onlyB, both]);
  exchange();
  on('A'); assert.deepEqual(tot(S.tally()), ref, 'A');
  on('B'); assert.deepEqual(tot(S.tally()), ref, 'B');
  assert.equal(exchange(), 0);
});

await test('Ältere Version ohne Prüfsumme: Abgleich wie bisher, nichts kaputt', () => {
  on('A'); const pa = S.statsPayload();
  on('B'); const before = S.tally();
  S.mergeRecords(pa.records, pa.resetAt);
  assert.deepEqual(S.diffMonths(undefined), []);
  assert.deepEqual(tot(S.tally()), tot(before));
});

await test('Kaputte Nachrichten werden ignoriert', () => {
  on('A'); const before = tot(S.tally());
  assert.equal(S.mergeMonth({ m: 'xx', raw: [rec(3)] }), false);
  assert.equal(S.mergeMonth({ m: '2026-01', arch: { 'BÖSE!': 'ttt:j1', abc: 'ttt:x9', abd: '<script>' } }), false);
  assert.equal(S.mergeMonth(null), false);
  S.mergeRecords([{ id: 'x', game: 'ttt', winner: 'hacker', ts: 1 }, { id: 'y', game: 'T T', winner: 'jos', ts: 1 }, null]);
  assert.deepEqual(tot(S.tally()), before);
});

await test('Nachrichten bleiben klein (Häppchen)', () => {
  on('A');
  for (const m of Object.keys(S.digest())) {
    for (const d of S.monthMessages(m)) assert.ok(JSON.stringify(d).length < 32000, `${m}: ${JSON.stringify(d).length}`);
  }
});

await test('Zurücksetzen gilt auf beiden Handys, Archiv wird geleert', () => {
  on('A'); S.resetStats();
  assert.deepEqual(tot(S.tally()), { jos: 0, joh: 0, draw: 0 });
  const after = { ...rec(0), ts: Date.now() + 1000 }; S.addRecord(after);
  exchange();
  on('B'); assert.deepEqual(tot(S.tally()), reference([after]));
  assert.equal(phones.B.get(P + 'statsArch'), '{}');
  on('A'); assert.deepEqual(tot(S.tally()), reference([after]));
});

await test('Alte Daten (vorher bis 600 Einträge) werden beim Start ins Archiv übernommen', async () => {
  fresh(phones.A); on('A');
  const old = Array.from({ length: 600 }, (_, i) => rec(Math.floor(i / 2)));
  old.sort((a, b) => a.ts - b.ts);
  phones.A.set(P + 'stats', JSON.stringify(old));
  // Modul neu laden = App-Start
  return import('../js/core/stats.js?neu').then((S2) => {
    assert.deepEqual(tot(S2.tally()), reference(old, true)); // gespeicherte Einträge: x2 steht schon drin (hier: alte ohne)
    assert.ok(JSON.parse(phones.A.get(P + 'stats')).length < 600);
  });
});

console.log(`\n${ok} Prüfungen bestanden.`);
