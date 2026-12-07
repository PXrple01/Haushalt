// Prüft ohne Browser: Oscars Kleiderschrank – Teile und Bilder, Fächer, Abgleich zwischen zwei Handys, Fischmünzen,
// Laden, Brieftaube, Saison, Glückssträhne, Geheimnisse, Sets, Halbes Herz. Aufruf: node tests/schrank.test.mjs
import assert from 'node:assert/strict';

const W = await import('../js/core/wardrobe-logic.js');
const GL = await import('../js/core/garden-logic.js');
const { ART, SETFX } = await import('../js/art/oscar-items.js');
const { mascot, itemArt } = await import('../js/art/mascots.js');

let ok = 0;
const test = (name, fn) => { fn(); ok++; console.log('✓', name); };
const D = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
// fester Zufall (für wiederholbare Würfe)
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('Teile: eindeutig, jedes Fach gefüllt, jedes Teil hat ein Bild', () => {
  const ids = W.ITEMS.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 80, `${ids.length} Teile`);
  for (const s of W.SLOT_IDS) assert.ok(W.ITEMS.filter((x) => x.slot === s).length >= 8, s);
  for (const x of W.ITEMS) {
    assert.ok(W.RARITY[x.r], x.id);
    assert.ok(ART[x.id], 'Bild fehlt: ' + x.id);
    assert.ok(x.name && x.d, x.id);
    assert.ok(['ms', 'drop', 'secret', 'start'].includes(x.src), x.id);
    if (x.season) assert.ok(W.SEASONS[x.season], x.id);
    const a = itemArt(x.id);
    assert.ok(a.startsWith('<svg') && !a.includes('undefined') && !a.includes('NaN'), 'Vorschau: ' + x.id);
  }
  for (const id of Object.keys(ART)) assert.ok(W.ITEM[id], 'Bild ohne Teil: ' + id);
  // Seltenheiten kommen alle vor, legendär ist selten
  for (const r of Object.keys(W.RARITY)) assert.ok(W.ITEMS.some((x) => x.r === r), r);
  assert.ok(W.ITEMS.filter((x) => x.r === 'l').length < W.ITEMS.filter((x) => x.r === 'c').length);
});

test('Meilensteine = die bisherigen Geschenke (gleiche Hürden-Zahl)', () => {
  const ms = W.ITEMS.filter((x) => x.src === 'ms');
  assert.equal(ms.length, GL.GIFTS.length);
  for (const g of GL.GIFTS) assert.equal(W.ITEM[g.id].at, g.at, g.id);
  // Umstieg: was man hatte, bleibt; angezogen wie vorher (je Fach das Neueste)
  const ward = W.initWard(6, GL.wornGifts(6), 1000);
  assert.deepEqual(Object.keys(ward.own).sort(), ['fliege', 'huetchen', 'schleife', 'wolle']);
  assert.deepEqual(W.fitIds(ward).sort(), ['fliege', 'huetchen', 'wolle']);
  assert.deepEqual(W.newMilestones(ward, 9), ['maus']);
  assert.deepEqual(W.newMilestones(ward, 6), []);
});

test('Oscar anziehen: je Fach eins, Brille/Marke verdeckt, Rücken hinten, Fell im Körper', () => {
  const look = { ids: ['krone', 'sonnenbrille', 'perlen', 'drachenfluegel', 'zauberstab', 'regenbogen', 'galaxie', 'thron'], shiny: { krone: 1 }, me: 'jos', joined: false, flame: 2 };
  const svg = mascot('kuro', 'idle', '', { look });
  for (const id of look.ids) assert.ok(svg.includes(`it-${id}`), id);
  assert.ok(svg.includes(' hide-glasses') && svg.includes(' acc-neck'));
  assert.ok(svg.indexOf('it-drachenfluegel') < svg.indexOf('m-tail'), 'Flügel hinter Oscar');
  assert.ok(svg.indexOf('it-thron') < svg.indexOf('m-tail'), 'Thron-Lehne hinter Oscar');
  assert.ok(svg.lastIndexOf('it-thron') > svg.indexOf('m-glasses'), 'Armlehnen vor Oscar');
  assert.ok(svg.indexOf('it-galaxie') > svg.indexOf('m-tail') && svg.indexOf('it-galaxie') < svg.indexOf('m-glasses'), 'Fell in Oscar hineingezeichnet');
  assert.ok(/clip-path="url\(#m\d+-hc\)"/.test(svg), 'Fell bleibt im Kopf-Umriss');
  assert.ok(svg.includes('-sh)') && svg.includes('feColorMatrix'), 'schillernd: Farbfilter');
  assert.ok(svg.includes('m-flame t2'), 'Glückssträhne: Flamme');
  assert.ok(!svg.includes('undefined') && !svg.includes('NaN'));
  // ältere Aufrufe (acc) und Kiki
  assert.ok(mascot('kuro', 'idle', '', { acc: ['schleife'] }).includes('it-schleife'));
  assert.ok(!mascot('kiki', 'idle', '', { look }).includes('it-krone'), 'Kiki trägt nichts');
  // Schnurrbart lässt die Brille an
  assert.ok(!mascot('kuro', 'idle', '', { look: { ids: ['schnurrbart'] } }).includes('hide-glasses'));
  // jedes Teil einzeln an Oscar
  for (const x of W.ITEMS) {
    const s = mascot('kuro', 'idle', '', { look: { ids: [x.id], me: 'joh', joined: true } });
    assert.ok(s.includes(`it-${x.id}`) && !s.includes('undefined') && !s.includes('NaN'), x.id);
  }
});

test('Halbes Herz: eigene Hälfte (Baby links rosa, Johann rechts lila), ganz wenn beide da sind', () => {
  const jos = mascot('kuro', 'idle', '', { look: { ids: ['herz'], me: 'jos', joined: false } });
  const joh = mascot('kuro', 'idle', '', { look: { ids: ['herz'], me: 'joh', joined: false } });
  const both = mascot('kuro', 'idle', '', { look: { ids: ['herz'], me: 'jos', joined: true } });
  assert.ok(jos.includes('fill="#FF6FB5"') && !jos.includes('it-joined') && jos.includes('stroke-dasharray="2 2"'));
  assert.ok(joh.includes('fill="#9B6BFF"') && !joh.includes('it-joined'));
  assert.ok(both.includes('it-joined') && both.includes('fill="#FF6FB5"') && both.includes('fill="#9B6BFF"') && both.includes(' joined'));
});

test('Sets: komplett erkannt, Bonus-Bild vorhanden', () => {
  for (const s of W.SETS) {
    assert.equal(s.items.length, 3);
    assert.deepEqual(new Set(s.items.map((id) => W.ITEM[id].slot)).size, 3, 'je Fach höchstens eins: ' + s.id);
    for (const id of s.items) assert.equal(W.ITEM[id].set, s.id, id);
    assert.ok(SETFX[s.id], s.id);
    assert.equal(W.setOf([...s.items, 'herz'])?.id, s.id);
    const svg = mascot('kuro', 'idle', '', { look: { ids: s.items, set: s.id } });
    assert.ok(svg.includes(` set-${s.id}`), s.id);
  }
  assert.equal(W.setOf(['piratenhut', 'augenklappe']), null);
});

test('Abgleich: Vereinigung, neueste Wahl je Fach, schillernd setzt sich durch, Pakete fürs andere Handy', () => {
  const A = W.emptyWard(), B = W.emptyWard();
  A.own = { herz: { t: 1, src: 'start' }, krone: { t: 50, src: 'ms' }, maus: { t: 60, src: 'drop', by: 'jos' } };
  B.own = { herz: { t: 1, src: 'start' }, pilz: { t: 70, src: 'shop', by: 'joh', s: 1 }, maus: { t: 61, src: 'drop', by: 'jos', s: 1 } };
  A.fit = { kopf: { id: 'krone', t: 100 }, hals: { id: 'herz', t: 5 } };
  B.fit = { kopf: { id: 'pilz', t: 200 }, hals: { id: null, t: 300 } };
  B.buy = { pilz: { c: 30, t: 70 } };
  B.bonus = { 'dup-2026-12-01-1-joh': 40 };
  const r1 = W.mergeWard(A, B);
  assert.ok(r1.ch);
  assert.deepEqual(r1.added.map((x) => `${x.id}:${x.s}:${!!x.up}`).sort(), ['maus:true:true', 'pilz:true:false']);
  assert.equal(A.own.maus.s, 1);
  assert.equal(A.fit.kopf.id, 'pilz');
  assert.equal(A.fit.hals.id, null, 'Ausziehen gilt auch');
  const r2 = W.mergeWard(B, A);
  assert.deepEqual(r2.added.map((x) => x.id), ['krone']);
  assert.deepEqual(JSON.parse(JSON.stringify(A)), JSON.parse(JSON.stringify(B)), 'beide gleich');
  assert.equal(W.mergeWard(A, B).ch, false, 'nichts Neues mehr');
  assert.deepEqual(W.fitIds(A), ['pilz']);
  // beide kaufen dasselbe, bevor sie sich sehen: einmal bezahlt, beide gleich
  const C = W.emptyWard(), E = W.emptyWard();
  C.own.pilz = { t: 10, src: 'shop', by: 'jos' }; C.buy.pilz = { c: 25, t: 10 };
  E.own.pilz = { t: 12, src: 'drop', by: 'joh' }; E.buy.pilz = { c: 30, t: 12 };
  W.mergeWard(C, E); W.mergeWard(E, C);
  assert.deepEqual(C, E);
  assert.equal(W.spent(E.buy), 25);
});

test('Abgleich: kaputte oder fremde Daten werden ignoriert', () => {
  const A = W.emptyWard();
  const bad = {
    own: { hack: { t: 1 }, krone: { t: 'x' }, pilz: { t: 5, by: '<b>', src: 'evil' }, __proto__x: { t: 1 } },
    fit: { kopf: { id: 'perlen', t: 9 }, nase: { id: 'pilz', t: 9 }, gesicht: { id: 'gibtsnicht', t: 9 }, hals: { id: 'perlen' } },
    buy: { pilz: { c: 5000 }, krone: { c: -1 }, hack: { c: 1 }, erdbeere: { c: 30.5 } },
    bonus: { 'x y': 5, ok: 9999, fine: 40, '': 3 },
  };
  W.mergeWard(A, bad);
  assert.deepEqual(Object.keys(A.own), ['pilz']);
  assert.equal(A.own.pilz.by, undefined);
  assert.equal(A.own.pilz.src, 'drop');
  assert.deepEqual(A.fit, {});
  assert.deepEqual(A.buy, {});
  assert.deepEqual(A.bonus, { fine: 40 });
  assert.equal(W.validWard(null), null);
  assert.equal(W.validWard({ own: {} }), null);
});

test('Fischmünzen: aus dem Garten (beide Handys gleich) minus Einkäufe', () => {
  const G = { days: { '2026-12-01': { g: 'ttt', t: 1, w: 3, n: 4 }, '2026-12-02': { g: 'jump', t: 2, w: 1, n: 100 }, '2026-12-03': { g: 'ttt', t: 3, w: 2 } }, hurdles: { 'jump:jos:2026-12-02': 3 } };
  // 5+5+12, 5+0+120 (höchstens 40 Partien), 5, Hürden 3×2, Bonus 40
  assert.equal(W.coinsEarned(G, { a: 40 }), 22 + 125 + 5 + 6 + 40);
  assert.equal(W.spent({ pilz: { c: 30 }, krone: { c: 120 } }), 150);
  assert.equal(W.coinsEarned(null), 0);
});

test('Partien je Tag (für Münzen): zählen, höchster Stand bleibt, abgleichbar', () => {
  const days = {};
  const recs = [1, 2, 3].map((i) => ({ id: 'r' + i, game: 'ttt', ts: D(2026, 12, 1, 10 + i).getTime(), winner: 'jos', mode: 'couch' }));
  GL.addActivity(days, GL.activityOf(recs));
  assert.equal(GL.addCounts(days, recs), true);
  assert.equal(days['2026-12-01'].n, 3);
  assert.equal(GL.addCounts(days, recs.slice(0, 1)), false, 'weniger (Archiv) überschreibt nicht');
  const R = { days: { '2026-12-01': { ...days['2026-12-01'], n: 7 } }, hurdles: {} };
  const L = { days: JSON.parse(JSON.stringify(days)), hurdles: {} };
  assert.equal(GL.mergeGarden(L, R), true);
  assert.equal(L.days['2026-12-01'].n, 7);
  assert.equal(GL.mergeGarden(L, { days: { '2026-12-01': { ...days['2026-12-01'], n: 'x' } } }), false);
});

test('Oscars Laden: 3 Teile am Tag, gleich auf beiden Handys, keine doppelten, Angebot günstiger, Saison', () => {
  const now = D(2026, 12, 7);
  const a = W.shopFor('2026-12-07', {}, now), b = W.shopFor('2026-12-07', {}, now);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((o) => o.id)).size, 3);
  assert.ok(a[0].price < W.RARITY[W.ITEM[a[0].id].r].price, 'Angebot des Tages');
  assert.equal(a[1].price, W.RARITY[W.ITEM[a[1].id].r].price);
  assert.notDeepEqual(W.shopFor('2026-12-08', {}, now).map((o) => o.id), a.map((o) => o.id));
  const owned = Object.fromEntries(a.map((o) => [o.id, { t: 1 }]));
  assert.ok(W.shopFor('2026-12-07', owned, now).every((o) => !owned[o.id]), 'Gekauftes nicht nochmal');
  for (const o of W.shopFor('2026-12-07', {}, now)) assert.equal(W.ITEM[o.id].src, 'drop');
  // Saison: Weihnachtsteile nur im Dezember im Angebot
  const july = D(2026, 7, 15);
  const pool = W.dropPool(july).map((x) => x.id);
  assert.ok(!pool.includes('weihnachtsmuetze') && pool.includes('taucherbrille'));
  assert.ok(W.dropPool(now).map((x) => x.id).includes('weihnachtsmuetze'));
  // alles gekauft → leer
  const all = Object.fromEntries(W.ITEMS.map((x) => [x.id, { t: 1 }]));
  assert.deepEqual(W.shopFor('2026-12-07', all, now), []);
});

test('Saison: wie lange noch, wann wieder', () => {
  assert.equal(W.seasonDaysLeft('dez', D(2026, 12, 7)), 25);
  assert.equal(W.seasonDaysLeft('dez', D(2026, 12, 31)), 1);
  assert.equal(W.seasonDaysLeft('dez', D(2026, 11, 30)), 0);
  assert.equal(W.seasonStartsIn('dez', D(2026, 11, 30)), 1);
  assert.equal(W.seasonStartsIn('feb', D(2026, 12, 7)), 56);
  assert.equal(W.seasonStartsIn('okt', D(2026, 10, 3)), 0);
  assert.ok(W.seasonOn('ostern', D(2026, 4, 10)) && !W.seasonOn('ostern', D(2026, 3, 10)));
  assert.ok(W.seasonOn(undefined));
});

test('Brieftaube: Glückssträhne macht sie häufiger und die Teile seltener', () => {
  assert.equal(W.pigeonChance(0), W.PIGEON.chance);
  assert.ok(W.pigeonChance(7) > W.pigeonChance(0));
  assert.equal(W.pigeonChance(50), W.pigeonChance(W.PIGEON.maxStreak));
  const w0 = W.rarityWeights(0), w10 = W.rarityWeights(10);
  assert.ok(w10.l > w0.l && w10.e > w0.e && w10.c === w0.c);
  // viele Würfe: es kommen nur Brieftauben-Teile, die man noch nicht hat
  const now = D(2026, 12, 7);
  const owned = { krone: { t: 1 }, pilz: { t: 1 } };
  const cnt = { c: 0, r: 0, e: 0, l: 0 };
  let s = 0;
  for (let i = 0; i < 4000; i++) {
    const r = W.rollDrop(Math.random, owned, 0, now);
    assert.ok(r.id && !owned[r.id] && W.ITEM[r.id].src === 'drop' && W.seasonOn(W.ITEM[r.id].season, now), JSON.stringify(r));
    cnt[W.ITEM[r.id].r]++;
    if (r.s) s++;
  }
  assert.ok(cnt.c > cnt.r && cnt.r > cnt.e && cnt.e > cnt.l && cnt.l > 0, JSON.stringify(cnt));
  assert.ok(s > 40 && s < 180, `schillernd ${s} von 4000`);
  // alles da → schillernde Version eines Teils, dann Münzen
  const all = Object.fromEntries(W.dropPool(now).map((x) => [x.id, { t: 1 }]));
  const up = W.rollDrop(seq(0.9, 0.1), all, 0, now);
  assert.ok(up.up && up.s && all[up.id]);
  const allShiny = Object.fromEntries(W.ITEMS.map((x) => [x.id, { t: 1, s: 1 }]));
  assert.deepEqual(W.rollDrop(Math.random, allShiny, 0, now), { coins: 40 });
});

test('Glückssträhne: Tage in Folge mit Blume, Flamme ab 3/7/14', () => {
  const days = { '2026-12-04': {}, '2026-12-05': {}, '2026-12-06': {} };
  assert.equal(W.streakOf(days, '2026-12-07'), 3, 'heute noch nicht gespielt: zählt bis gestern');
  assert.equal(W.streakOf({ ...days, '2026-12-07': {} }, '2026-12-07'), 4);
  assert.equal(W.streakOf({ '2026-12-01': {} }, '2026-12-07'), 0);
  assert.equal(W.streakOf({ '2026-12-31': {}, '2027-01-01': {} }, '2027-01-01'), 2, 'über den Jahreswechsel');
  assert.deepEqual([0, 2, 3, 6, 7, 13, 14, 99].map(W.flameTier), [0, 0, 1, 1, 2, 2, 3, 3]);
});

test('Geheimnisse: Rätsel und Bedingungen', () => {
  for (const s of W.SECRETS) { assert.equal(W.ITEM[s.id].src, 'secret', s.id); assert.ok(s.hint.length > 10); }
  assert.equal(W.ITEMS.filter((x) => x.src === 'secret').length, W.SECRETS.length);
  const none = { pokes: 0, night: false, early: false, losses: 0, remote: false, chat: 0, flowers: 0, stars: 0, daily: 0 };
  assert.deepEqual(W.secretsMet(none), []);
  const all = { pokes: 50, night: true, early: true, losses: 5, remote: true, chat: 100, flowers: 30, stars: 7, daily: 3 };
  assert.equal(W.secretsMet(all).length, W.SECRETS.length);
  // aus der Bilanz: Nachteule, Frühaufsteher, Pechsträhne, weit weg, Siege am Spiel des Tages
  const rec = (h, winner, mode = 'couch', x2 = 0, day = 1) => ({ ts: D(2026, 12, day, h).getTime(), winner, mode, ...(x2 ? { x2: 1 } : {}) });
  const f = W.recordFacts([
    rec(2, 'joh'), rec(6, 'joh', 'remote'), ...[8, 9, 10, 11, 12].map((h) => rec(h, 'joh', 'couch', 0, 2)), rec(13, 'draw', 'couch', 0, 2),
    rec(14, 'jos', 'couch', 1, 3), rec(15, 'jos', 'couch', 1, 4), rec(3, 'joh', 'solo', 0, 5),
  ], 'jos');
  assert.equal(f.night, true, 'Partie um 2 Uhr');
  assert.equal(f.early, true);
  assert.equal(f.remote, true);
  assert.equal(f.losses, 7, 'sieben Niederlagen am Stück (unentschieden zählt nicht)');
  assert.equal(f.daily, 2);
  const g = W.recordFacts([rec(3, 'joh', 'solo')], 'jos');
  assert.equal(g.night, false, 'Einzelspiel des anderen zählt nicht');
});

test('Abgleich hin und zurück: wer etwas Neues bekommt, antwortet, bis beide gleich sind (keine Endlosschleife)', () => {
  // so wie wardrobe.js eine Nachricht verarbeitet: zusammenführen, und antworten, wenn dem anderen etwas fehlt
  const receive = (mine, msg) => {
    const theirs = W.emptyWard();
    W.mergeWard(theirs, msg);
    W.mergeWard(mine, msg);
    return W.mergeWard(theirs, mine).ch ? JSON.parse(JSON.stringify(mine)) : null;
  };
  const A = W.emptyWard(), B = W.emptyWard();
  A.own.herz = { t: 1, src: 'start' }; A.own.ufo = { t: 50, src: 'drop', by: 'jos' }; A.fit.hals = { id: 'herz', t: 100 };
  B.own.herz = { t: 1, src: 'start' }; B.own.pilz = { t: 60, src: 'shop', by: 'joh' }; B.buy.pilz = { c: 30, t: 60 };
  // B war zu spät dran und hat As erste Nachricht verpasst; B meldet sich mit seinem Stand
  let msg = JSON.parse(JSON.stringify(B)), to = A, from = B, n = 0;
  while (msg && n < 10) { msg = receive(to, msg); [to, from] = [from, to]; n++; }
  assert.ok(n <= 3, 'nach höchstens drei Nachrichten ist Ruhe');
  assert.deepEqual(A, B, 'beide Handys gleich');
  assert.equal(B.fit.hals.id, 'herz');
  assert.ok(A.own.pilz && B.own.ufo);
});

test('Preise: Angebot gerundet, Seltenheit bestimmt den Preis', () => {
  assert.equal(W.priceOf(W.ITEM.pilz), 30);
  assert.equal(W.priceOf(W.ITEM.pilz, true), 25);
  assert.equal(W.priceOf(W.ITEM.ufo), 240);
  assert.equal(W.priceOf(W.ITEM.ufo, true), 180);
});

console.log(`\n${ok} Prüfungen bestanden.`);
