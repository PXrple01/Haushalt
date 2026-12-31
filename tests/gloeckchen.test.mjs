// Glöckchenregen: Regeln, Physik, Truhen, alle Fähigkeiten, Spielstand, Schwierigkeit.
// Aufruf: node tests/gloeckchen.test.mjs   (verteilt sich selbst auf mehrere Kerne)
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { makeRng } from '../js/games/escape/rng.js';
import { HURDLES, isBonus } from '../js/games/hurdle.js';
import * as GR from '../js/games/bells/logic.js';
import * as GRA from '../js/games/bells/abilities.js';
import * as GRI from '../js/games/bells/icons.js';

const N = isMainThread ? 0 : workerData.n, ME = isMainThread ? 0 : workerData.i;
let turn = 0;
const mine = () => turn++ % N === ME;                       // aufteilbare Schleifen: nur jeder N-te Durchgang
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('Glöckchenregen: Level werden schwerer, Multiplikator, Wurf und Lauf aus dem Startwert', () => {
  assert.equal(GR.multFor(0, 10), 1); assert.equal(GR.multFor(4, 10), 2); assert.equal(GR.multFor(6, 10), 3);
  assert.equal(GR.multFor(8, 10), 5); assert.equal(GR.multFor(9, 10), 10);
  // Schwierigkeit: wird nie leichter
  for (let lv = 1; lv < 150; lv++) {
    const a = GR.levelSpec(lv), b = GR.levelSpec(lv + 1);
    for (const k of ['pink', 'fat', 'hp', 'stones', 'move', 'bv']) assert.ok(b[k] >= a[k], `${k} Level ${lv}`);
    for (const k of ['bw', 'line', 'balls', 'back', 'gifts']) assert.ok(b[k] <= a[k], `${k} Level ${lv}`);
    assert.ok(GR.barNeed(lv) > GR.barNeed(lv - 1));
  }
  // Level aus dem Startwert: gleich auf beiden Wegen, Abstände lassen das Knäuel durch, alle Formen kommen vor
  assert.deepEqual(GR.makeLevel('s', 23), GR.makeLevel('s', 23));
  const kinds = new Set();
  for (let lv = 1; lv <= 90; lv++) {
    const L = GR.makeLevel('abstand', lv, lv % 2 ? {} : { blue: 8, bombs: 3, pink: 2 }), spec = GR.levelSpec(lv);
    kinds.add(L.kind);
    const c = (k) => L.bells.filter((b) => b.kind === k).length;
    assert.ok(L.bells.length >= 25 && L.pinkTotal >= 3 && c('p') === L.pinkTotal && c('n') >= 4, `Level ${lv} (${L.kind}): ${L.bells.length} Glöckchen, ${c('p')} rosa, ${c('n')} blau`);
    assert.ok(c('s') <= spec.stones && c('b') === (lv % 2 ? 0 : 3));
    for (const a of L.bells) for (const b of L.bells) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 8.6);
  }
  assert.equal(kinds.size, 12);
  // Ein Wurf: gleicher Winkel → gleiches Ergebnis
  const play = (seed) => { const S = GR.makeRun(seed); S.setAim(1.2); const ev = S.fastShot(); return { S, ev }; };
  const a = play('w1'), b = play('w1');
  assert.deepEqual(a.S.save(), b.S.save());
  assert.ok(a.ev.some((e) => e.k === 'shotEnd'));
});

// Ein ganzer Lauf mit dem Bot; stop: nach so vielen geschafften Leveln aufhören
const bellRun = (S, rnd, { stop = 200, chest = true, each } = {}) => {
  let guard = 0;
  while (S.phase !== 'over' && S.levels < stop && guard++ < 1500) {
    if (S.phase === 'chest') { if (chest) GR.botTake(S, true, rnd); else S.skip(); assert.ok(S.worn().length <= GR.SLOTS, 'höchstens 12 am Halsband'); continue; }
    S.setAim(GR.botAim(S, 20, rnd), true); S.fastShot(); each?.(S);
  }
  return S;
};

// Lange Läufe: jeder Kern rechnet einen Teil, das Ergebnis kommt am Ende zusammen
const LEVELS = { mit: [], ohne: [] };
test('Glöckchenregen: ganze Läufe – Truhen nach jedem 2. Level, ohne Truhen endet der Lauf früher', () => {
  for (let i = 0; i < 16; i++) {
    if (!mine()) continue;
    LEVELS.mit.push(bellRun(GR.makeRun('lauf' + i), makeRng('ziel' + i), { stop: 45 }).levels);
    const S = bellRun(GR.makeRun('lauf' + i), makeRng('ziel' + i), { chest: false });
    assert.equal(S.phase, 'over'); assert.equal(S.chests, Math.floor(S.levels / 2)); assert.equal(S.wheelDone, S.levels >= GR.WHEEL_AT);
    LEVELS.ohne.push(S.levels);
  }
});

test('Glöckchenregen: Truhe – drei verschiedene, neu würfeln, nehmen, überspringen, große Truhe, passende Fähigkeiten', () => {
  const at = (seed, lv, have = []) => { // Lauf direkt vor die Truhe nach Level lv setzen
    const S = GR.makeRun(seed); have.forEach((x) => S.learn(x));
    const d = S.save(); d.level = lv; d.levels = lv - 1; d.wheelDone = true; d.pinkHit = d.pinkTotal - 1;
    d.bells.filter((b) => b.kind === 'p').forEach((b, i) => { if (i) b.alive = false; else { b.hp = 1; b.r = 40; b.x = 50; b.y = 70; delete b.m; } });
    const T = GR.makeRun(seed, { from: d }); T.setAim(Math.PI / 2, true); T.fastShot();
    return T;
  };
  const S = at('truhe', 2);
  assert.equal(S.phase, 'chest'); assert.equal(S.chest.offer.length, 3); assert.equal(new Set(S.chest.offer).size, 3);
  const first = S.chest.offer.slice();
  assert.equal(S.shoot(), false); // erst wählen
  assert.equal(S.reroll(), true); assert.notDeepEqual(S.chest.offer, first); assert.equal(S.reroll(), false);
  assert.equal(S.take('gibt es nicht'), null);
  const name = S.chest.offer[0];
  assert.equal(S.take(name).name, name); assert.ok(S.n(name) >= 1); assert.equal(S.phase, 'aim'); assert.equal(S.level, 3);
  const Q = at('truhe', 2), before = Q.balls;
  assert.equal(Q.skip(), true); assert.equal(Q.balls, before + 1); assert.equal(Q.level, 3);
  let boom = 0;
  for (let i = 0; i < 60; i++) {
    const B = at('gross' + i, 10);
    assert.ok(B.chest.big && B.chest.offer.some((x) => GRA.BY.get(x).r === 2), 'große Truhe hat etwas Legendäres');
    const N = at('klein' + i, 4, ['Hungrige Truhe']);
    assert.ok(N.chest.offer.some((x) => GRA.BY.get(x).r > 0), 'Hungrige Truhe hat etwas Seltenes');
    for (const x of [...B.chest.offer, ...N.chest.offer]) { assert.ok(!GRA.LATER.has(x), x); if (GRA.NEEDS[x]) boom++; }
    const K = at('kein' + i, 6, ['Kein Körbchen', 'Vier zur Wahl']);
    assert.equal(K.chest.offer.length, 4);
    for (const x of K.chest.offer) assert.ok(!GRA.CLASH['Kein Körbchen'].includes(x), `${x} trotz „Kein Körbchen“`);
  }
  assert.equal(boom, 0, 'Explosions-Fähigkeiten nur, wenn es etwas zum Explodieren gibt');
});

test('Glöckchenregen: jede Fähigkeit läuft ohne Fehler, Vorrat und fliegende Knäuel bleiben begrenzt', () => {
  assert.equal(GRA.ALL.length, 125); assert.equal(GRA.BY.size, 125);
  assert.deepEqual(GRA.ALL.filter((a) => !GRI.ICONS[a.n]).map((a) => a.n), []);
  const fine = (S, what) => {
    assert.ok(Number.isFinite(S.score) && Number.isInteger(S.balls) && S.balls >= 0 && S.balls <= GR.STASH, `${what}: Knäuel ${S.balls}, Punkte ${S.score}`);
    assert.ok(S.pinkHit <= S.pinkTotal && S.pinkTotal > 0, what);
  };
  for (const a of GRA.ALL) {
    if (!mine()) continue;
    const S = GR.makeRun('alle' + a.n), rnd = makeRng(a.n);
    for (let i = 0; i < (a.st ? 3 : 1); i++) S.learn(a.n);
    bellRun(S, rnd, { stop: 5, chest: false, each: (q) => fine(q, a.n) });
    assert.ok(S.levels >= 1 || S.phase === 'over', a.n);
  }
  // Alles auf einmal (das wildeste, was gehen könnte)
  for (const skip of [['Kein Körbchen'], ['Durch die Wand', 'Blindflug']]) {
    const S = GR.makeRun('wild' + skip[0]);
    for (const a of GRA.ALL) if (!skip.includes(a.n)) S.learn(a.n);
    let most = 0;
    for (let i = 0; i < 25 && S.phase === 'aim'; i++) { S.setAim(0.4 + i * 0.09); S.shoot(); for (let k = 0; k < 4000 && S.phase === 'fly'; k++) { S.step(1 / 60); most = Math.max(most, S.flying.length); } assert.notEqual(S.phase, 'fly', 'Wurf endet'); while (S.phase === 'chest') S.skip(); if (S.phase === 'wheel') { S.spin(); S.wheelOk(); } fine(S, 'alles'); }
    assert.ok(most > 6 && most <= GR.MAX_BALLS + 8, `gleichzeitig ${most}`);
  }
});

test('Glöckchenregen: einzelne Fähigkeiten tun, was draufsteht', () => {
  const run = (names, fn) => { const S = GR.makeRun('was'); names.forEach((x) => S.learn(x)); return fn(S); };
  assert.equal(run(['Extra-Wolle'], (S) => S.balls), GR.START_BALLS + 3);
  assert.equal(run(['Letzter Faden', 'Extra-Wolle'], (S) => S.balls), 5);
  assert.equal(run(['Pakt mit dem Mond'], (S) => S.owned().filter((o) => o.a.r === 2).length), 1);
  assert.equal(run(['Zwillingswolle'], (S) => { S.shoot(); return [S.flying.length, S.balls]; }).join(), `2,${GR.START_BALLS - 1}`);
  assert.equal(run(['Blindflug'], (S) => S.preview().pts.length), 0);
  assert.ok(run(['Langer Faden', 'Langer Faden'], (S) => S.preview(1.2).pts.length) > run([], (S) => S.preview(1.2).pts.length));
  assert.equal(run(['Kein Körbchen'], (S) => S.baskets().length), 0);
  assert.equal(run(['Zwei Körbchen'], (S) => S.baskets().length), 2);
  assert.ok(run(['Gierige Pfoten'], (S) => S.baskets()[0].w) < 11);
  assert.equal(run(['Schnelles Herz'], (S) => S.mult()), 2);
  assert.ok(Math.abs(run(['Spiegelwelt'], (S) => { S.setAim(1); return S.aim; }) - (Math.PI - 1)) < 1e-9);
  // Neun Leben: einmal 5 neue Knäuel
  const N = GR.makeRun('neun', { balls: 1 }); N.learn('Neun Leben'); N.setAim(0.2);
  while (N.phase === 'aim' && !N.nine) N.fastShot();
  assert.ok(N.nine && N.balls === 5);
  // Alles oder nichts: nach 5 Würfen im Level ist Schluss
  const A = GR.makeRun('alles', { balls: 30 }); A.learn('Alles oder nichts');
  A.pinkTotal = 99; for (let i = 0; i < 5; i++) { assert.equal(A.phase, 'aim'); A.fastShot(); }
  assert.equal(A.phase, 'over'); assert.ok(A.balls > 0);
  // Teilen: Gold gibt mal zwei Hälften, mal ein Riesen-Knäuel, mal ein Knäuel; mit „Drei statt zwei“ fliegen drei Teile
  const seen = { multi: 0, big: 0, extra: 0 };
  for (let i = 0; i < 60; i++) {
    const S = GR.makeRun('gold' + i), rnd = makeRng('g' + i), three = i % 2;
    if (three) S.learn('Drei statt zwei');
    for (let k = 0; k < 8 && S.phase === 'aim'; k++) {
      S.setAim(GR.botAim(S, 20, rnd)); S.shoot();
      while (S.phase === 'fly') {
        const g = S.step(1 / 240).find((e) => e.k === 'gold');
        if (!g) continue;
        seen[g.power]++;
        if (g.power === 'multi' && S.phase === 'fly') assert.equal(S.flying.filter((b) => b.half).length, three ? 3 : 2);
      }
    }
  }
  assert.ok(seen.multi > 8 && seen.big > 4 && seen.extra > 4, JSON.stringify(seen));
});

test('Glöckchenregen: Fähigkeiten für besondere Momente (letztes Knäuel, ein Wurf, große Truhe, Level 11)', () => {
  // Feld selbst bauen: Glöckchen genau unter Oscar, damit der Wurf gerade nach unten sie trifft
  const scene = (names, bells, more = {}) => {
    const S = GR.makeRun('szene'); names.forEach((x) => S.learn(x));
    const d = { ...S.save(), wheelDone: true, ...more };
    d.bells = bells.map((b, id) => ({ id, x: 50, y: 60, kind: 'n', r: 2.5, lit: false, alive: true, ...b }));
    d.pinkTotal = d.bells.filter((b) => b.kind === 'p').length; d.pinkHit = 0;
    return GR.makeRun('szene', { from: d });
  };
  const shot = (S) => { S.setAim(Math.PI / 2, true); return S.fastShot(); };
  const won = (ev, why) => ev.filter((e) => e.k === 'ball' && e.why === why).reduce((n, e) => n + e.n, 0);
  const one = [{ kind: 'p' }], more = [{ kind: 'n' }, { kind: 'p', x: 8, y: 40 }];
  assert.equal(won(shot(scene(['Sparfuchs'], one)), 'Sparfuchs'), 2);
  assert.equal(won(shot(scene(['Sparfuchs'], one, { lvShots: 1 })), 'Sparfuchs'), 0); // zweiter Wurf: nichts
  const pts = (names, balls) => shot(scene(names, more, { balls })).find((e) => e.k === 'hit').pts;
  assert.equal(pts(['Alles auf eins'], 1), 3 * pts([], 1)); assert.equal(pts(['Alles auf eins'], 2), pts([], 2));
  // fünf rosa auf einmal: Bombe in der Mitte
  const five = [{ kind: 'b' }, ...[0, 1, 2, 3, 4].map((k) => ({ kind: 'p', x: 50 + Math.cos(k * 1.256) * 9, y: 66 + Math.sin(k * 1.256) * 5 })), { kind: 'p', x: 8, y: 40 }];
  assert.equal(won(shot(scene(['Herzklopfen'], five)), 'Herzklopfen'), 1);
  // Kettenschnitt: Zwillinge treffen Gold → beide teilen sich
  const gold = [{ kind: 'g', r: 9 }, { kind: 'p', x: 8, y: 40 }];
  const most = (names) => { const S = scene(names, gold); S.setAim(Math.PI / 2, true); S.shoot(); let m = 0; while (S.phase === 'fly') { S.step(1 / 240); m = Math.max(m, S.flying.length); } return m; };
  assert.ok(most(['Zwillingswolle', 'Kettenschnitt', 'Alles auf einmal']) >= 4); assert.equal(most(['Zwillingswolle', 'Alles auf einmal']), 3);
  // Große Truhe: zwei Fähigkeiten
  const Z = scene(['Zwei auf einmal'], one, { level: 10 }); shot(Z);
  assert.ok(Z.chest.big && Z.chest.picks === 2);
  Z.take(Z.chest.offer[0]); assert.equal(Z.phase, 'chest'); Z.take(Z.chest.offer[0]); assert.equal(Z.phase, 'aim'); assert.equal(Z.level, 11);
  // Vergesslich: ab Level 11 eine weg, zwei neue
  const F = scene(['Vergesslich', 'Flummi', 'Echo'], one, { level: 10 }); shot(F);
  const have = (S) => Object.values(S.have).reduce((a, b) => a + b, 0);
  const n0 = have(F); F.skip();
  assert.equal(F.level, 11); assert.equal(have(F), n0 + 1); assert.ok(F.n('Vergesslich'));
});

test('Glöckchenregen: Halsband – 12 Plätze, tauschen, Mehrfache und Extra-Wolle brauchen keinen, Flüche kleben fest', () => {
  const twelve = ['Flummi', 'Echo', 'Rosarot', 'Leckerli', 'Fischhunger', 'Dicke Wolle', 'Glockenspiel', 'Federleicht', 'Zoomies', 'Trampolin', 'Glasknäuel', 'Extra-Wolle', 'Reservewolle'];
  const at = (offer, have = twelve, more = {}) => {
    const S = GR.makeRun('band'); have.forEach((x) => S.learn(x));
    return GR.makeRun('band', { from: { ...S.save(), wheelDone: true, phase: 'chest', chest: { n: 1, big: false, cost: 0, roll: 0, rolls: 1, picks: 1, offer }, level: 2, levels: 2, queue: [], ...more } });
  };
  let S = at(['Kopfüber', 'Echo', 'Extra-Wolle']);
  assert.equal(GR.SLOTS, 12); assert.equal(S.worn().length, 12); assert.equal(S.loose().length, 11);
  assert.deepEqual([S.fits('Kopfüber'), S.fits('Echo'), S.fits('Extra-Wolle')], [false, true, true]);
  // Ohne, mit falschem oder mit verfluchtem Tausch passiert nichts
  const before = JSON.stringify(S.save());
  for (const out of [undefined, 'Silvester', 'Glasknäuel', 'Extra-Wolle']) assert.equal(S.take('Kopfüber', out), null, String(out));
  assert.equal(JSON.stringify(S.save()), before);
  assert.equal(S.take('Kopfüber', 'Zoomies').name, 'Kopfüber');
  assert.ok(S.n('Kopfüber') && !S.n('Zoomies')); assert.equal(S.worn().length, 12); assert.equal(S.phase, 'aim'); assert.equal(S.level, 3);
  assert.ok(!S.owned().some((o) => o.a.n === 'Zoomies'));
  S = at(['Echo', 'Kopfüber']); S.take('Echo'); assert.equal(S.n('Echo'), 2); assert.equal(S.worn().length, 12);        // noch eins davon: kein Tausch
  S = at(['Extra-Wolle']); S.take('Extra-Wolle'); assert.equal(S.worn().length, 12);
  S = at(['Kopfüber'], [...twelve, 'Echo', 'Echo']); S.take('Kopfüber', 'Echo'); assert.equal(S.n('Echo'), 0);         // alle drei gehen weg
  // Pakt mit dem Mond braucht zwei Plätze, Vergesslich lernt nur, was hinpasst
  S = at(['Pakt mit dem Mond'], twelve.slice(0, 10)); assert.equal(S.worn().length, 10);
  assert.ok(S.take('Pakt mit dem Mond').gift); assert.equal(S.worn().length, 12);
  for (let i = 0; i < 40; i++) {
    const Q = GR.makeRun('pakt' + i); twelve.slice(0, 11).forEach((x) => Q.learn(x));
    const d = { ...Q.save(), wheelDone: true, phase: 'chest', chest: { n: i, big: true, cost: 0, roll: 0, rolls: 2, picks: 1, offer: [] }, level: 10, levels: 10, queue: [] };
    const T = GR.makeRun('pakt' + i, { from: d }); T.reroll(); assert.ok(!T.chest.offer.includes('Pakt mit dem Mond'));
    const V = GR.makeRun('verg' + i, { from: { ...at(['Kopfüber'], ['Vergesslich', ...twelve.slice(1)]).save(), seed: 'verg' + i, level: 10, levels: 10 } });
    V.skip(); assert.equal(V.level, 11); assert.ok(V.worn().length <= 12 && V.n('Vergesslich'));
  }
  // Der Bot tauscht, ohne je mehr als 12 zu tragen, und behält seine Flüche
  S = at(['Silvester', 'Rosa Knall', 'Kopfüber']); GR.botTake(S, true, makeRng('b')); assert.equal(S.worn().length, 12); assert.ok(S.n('Silvester') + S.n('Rosa Knall') + S.n('Kopfüber') === 1 && S.n('Glasknäuel'));
});

test('Glöckchenregen: Rückblick – zählt genau, was es ohne die Fähigkeit nicht gegeben hätte', () => {
  const scene = (names, bells, more = {}) => {
    const S = GR.makeRun('blick'); names.forEach((x) => S.learn(x));
    const d = { ...S.save(), wheelDone: true, balls: 5, ...more };
    d.bells = bells.map((b, id) => ({ id, x: 50, y: 60, kind: 'n', r: 2.5, lit: false, alive: true, ...b }));
    d.pinkTotal = d.bells.filter((b) => b.kind === 'p').length; d.pinkHit = 0;
    const T = GR.makeRun('blick', { from: d }); T.setAim(Math.PI / 2, true); T.fastShot();
    return T;
  };
  // Ein Treffer: Punkte mit und ohne die Fähigkeit vergleichen
  const pink = [{ kind: 'p' }, ...[30, 40, 50, 60].map((y) => ({ kind: 'p', x: 8, y }))], blue = [{ kind: 'n' }, { kind: 'p', x: 8, y: 40 }];
  for (const [name, field, times = 1] of [['Rosarot', pink, 2], ['Schnelles Herz', pink], ['Liebesbrief', pink], ['Spiegelwelt', pink], ['Letzter Faden', pink], ['Alles oder nichts', pink], ['Glockenspiel', blue, 3], ['Blaues Wunder', blue], ['Blauer Montag', blue], ['Wollvorrat', blue]]) {
    const base = ['Kein Körbchen']; // (nichts darf ins Körbchen fallen, sonst zählt der Fang mit)
    const o = scene(base, field), S = scene([...base, ...Array(times).fill(name)], field, name === 'Wollvorrat' ? { balls: 11 } : {});
    assert.ok(S.score > o.score, name);
    assert.ok(Math.abs(S.use[name].p - (S.score - o.score)) <= 1, `${name}: ${S.use[name].p} statt ${S.score - o.score}`);
    assert.equal(S.use[name].s, 1);
  }
  // Zwei Faktoren zusammen: jeder zählt, was ohne ihn fehlen würde
  const two = scene(['Rosarot', 'Letzter Faden', 'Kein Körbchen'], pink), none = scene(['Kein Körbchen'], pink);
  assert.equal(two.score, Math.round(none.score * 1.3 * 3)); assert.ok(Math.abs(two.use['Letzter Faden'].p - two.score * 2 / 3) <= 1);
  // Glöckchen und Knäuel
  const near = [{ kind: 'p' }, { kind: 'n', x: 56 }, { kind: 'n', x: 44 }, { kind: 'p', x: 8, y: 40 }];
  const boom = scene(['Rosa Knall'], near); assert.ok(boom.use['Rosa Knall'].g >= 1 && boom.use['Rosa Knall'].p > 0);
  assert.equal(scene(['Sparfuchs'], [{ kind: 'p' }]).use.Sparfuchs.b, 2);
  const X = GR.makeRun('x'); X.learn('Extra-Wolle'); assert.equal(X.use['Extra-Wolle'].b, 3);
  // Reihenfolge, abgelegte bleiben dabei, Tipp nennt nur, was fehlt und geht
  const R = scene(['Flummi', 'Rosarot', 'Silvester', 'Kein Körbchen'], near), rev = R.review();
  assert.equal(rev.length, 4); assert.equal(rev.at(-1).a.n, 'Flummi'); assert.equal(rev.at(-1).w, 0); assert.ok(rev[0].w >= rev[1].w);
  assert.equal(scene([], pink).tip(), null);
  for (let i = 0; i < 12; i++) {
    const S = bellRun(GR.makeRun('tipp' + i), makeRng('t' + i), { stop: 8 }), t = S.tip(), gone = S.review().filter((u) => !u.c);
    assert.ok(S.review().every((u) => Number.isFinite(u.w) && Number.isInteger(u.p) && Number.isInteger(u.b) && u.s <= S.shots));
    assert.equal(S.review().length, S.owned().length + gone.length);
    if (t) for (const x of t.pals) assert.ok(GRA.BY.has(x) && !GRA.LATER.has(x) && !S.have[x] && !GRA.CLASH[t.name]?.includes(x), `${t.name}: ${x}`);
  }
  for (const [k, l] of Object.entries(GRA.PAIR)) for (const x of [k, ...l]) assert.ok(GRA.BY.has(x), `PAIR: ${x}`);
});

test('Glöckchenregen: Spielstand – nach jedem Wurf speichern und laden ändert nichts, auch mitten im Flug', () => {
  const names = ['Hälften von Hälften', 'Zwei Fische', 'Kiki hilft mit', 'Funkenflug', 'Knallharter Dritter', 'Wackelpfote', 'Kater-Chaos', 'Zoomies', 'Rettungspfote'];
  let A = GR.makeRun('stand'), B = GR.makeRun('stand');
  names.forEach((x) => { A.learn(x); B.learn(x); });
  const rnd = makeRng('hand');
  let swaps = 0;
  for (let i = 0; i < 40 && A.phase !== 'over'; i++) {
    if (A.phase === 'chest') { const x = A.chest.offer[i % 3], out = A.fits(x) ? null : A.loose()[i % 5].a.n; if (out) swaps++; assert.ok(A.take(x, out)); assert.ok(B.take(x, out)); }
    else if (A.phase === 'wheel') { A.spin(); A.wheelOk(); B.spin(); B.wheelOk(); }
    else {
      const w = Math.floor(rnd() * 200) / 60, a = 0.3 + rnd() * 2.4;
      for (const S of [A, B]) { for (let k = 0; k < w * 60; k++) S.step(1 / 60); S.setAim(a); }
      A.fastShot();
      if (i % 3 === 0) { B.shoot(); for (let k = 0; k < 30; k++) B.step(1 / 60); B = GR.makeRun('egal', { from: JSON.parse(JSON.stringify(B.snap)) }); } // mitten im Flug zugemacht
      else { B.fastShot(); }
    }
    assert.equal(GR.canResume(B.save()), B.phase !== 'over');
    B = GR.makeRun('egal', { from: B.save() });
    const cut = (S) => { const d = S.save(); delete d.t; delete d.bph; delete d.bx; d.bells.forEach((b) => { if (b.m) delete b.x; }); return d; }; // Uhr: beim Laden fehlt nur der Rest-Bruchteil eines Schritts
    assert.deepEqual(cut(B), cut(A), `Wurf ${i}`);
    A = GR.makeRun('egal', { from: A.save() }); B = GR.makeRun('egal', { from: A.save() });
  }
  assert.ok(A.levels >= 2); assert.ok(Object.keys(A.use).length > 8);
  assert.equal(GR.canResume(null), false); assert.equal(GR.canResume({ v: 1 }), false);
});

test('Glöckchenregen: Glücksrad einmal nach Level 15, Duell-Hürden nach Leveln (10, 15, 20 … ab 40 doppelt)', () => {
  assert.equal(GR.WHEEL_AT, 15);
  assert.deepEqual([...GR.WHEEL].sort(), [1, 2, 3, 4, 5, 6]);
  const wins = new Set();
  for (let i = 0; i < 60; i++) {
    const S = GR.makeRun('rad' + i, { wheelAt: 1 });
    let g = 0;
    const rnd = makeRng('r' + i);
    while (S.phase === 'aim' && g++ < 60) { S.setAim(GR.botAim(S, 20, rnd)); S.shoot(); while (S.phase === 'fly') S.step(1 / 240); }
    if (S.phase !== 'wheel') continue;
    const before = S.balls, r = S.spin();
    assert.equal(S.balls, before + r.n); assert.equal(GR.WHEEL[r.i], r.n);
    assert.equal(S.spin(), null); // nur einmal
    S.wheelOk(); assert.equal(S.phase, 'aim'); assert.equal(S.level, 2);
    wins.add(r.n);
  }
  assert.equal(wins.size, 6);
  const B = HURDLES.bells, d = '2026-12-30';
  assert.equal(B.at(0), 10); assert.equal(B.at(6), 40); assert.equal(B.factor(35), 1); assert.equal(B.factor(40), 2); assert.equal(HURDLES.block.factor(1e6), 1);
  // Ein Lauf bringt an jeder Marke höchstens einen Punkt, auch wenn er am nächsten Tag weitergeht
  const walk = (from, to, n) => { let got = 0; for (let v = from; v <= to; v++) if (B.isMark(v, n + got)) got++; return got; };
  assert.equal(walk(1, 22, 0), 3);   // 10, 15, 20
  assert.equal(walk(1, 22, 3), 0);   // zweiter Lauf am selben Tag: erst ab 25
  assert.equal(walk(1, 30, 3), 2);
  assert.equal(walk(18, 26, 0), 2);  // gestern bis 17 gespielt, heute weiter: 20 und 25
  assert.equal(B.nextMark(0, 0), 10); assert.equal(B.nextMark(10, 1), 15); assert.equal(B.nextMark(17, 0), 20); assert.equal(B.nextMark(3, 3), 25);
  const rec = (id) => ({ id, game: 'bells', winner: 'jos', ts: 1, mode: 'solo' });
  const list = [rec(B.id('jos', d, 6)), rec(B.id('jos', d, 7)), rec(B.bonusId('jos', d, 7))];
  assert.equal(B.today(list, 'jos', d), 2); assert.equal(B.points(list, 'jos', d), 3);
  assert.deepEqual(list.map(isBonus), [false, false, true]);
});

if (isMainThread) {
  const n = Math.max(1, Math.min(4, availableParallelism()));
  const res = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { i, n } });
    w.on('message', ok); w.on('error', (e) => ok({ fails: [String(e?.stack || e)], done: [], levels: { mit: [], ohne: [] } }));
  })));
  const fails = res.flatMap((r) => r.fails);
  for (const t of [...new Set(res.flatMap((r) => r.done))]) if (!fails.some((f) => f.startsWith(t))) console.log(`✓ ${t}`);
  const mid = (k) => { const l = res.flatMap((r) => r.levels[k]).sort((a, b) => a - b); return l[l.length >> 1]; };
  const mit = mid('mit'), ohne = mid('ohne');
  const ok = mit >= ohne + 4 && ohne >= 9 && ohne <= 22 && mit >= 18 && mit <= 44;
  console.log(`${ok ? '✓' : '✗'} Schwierigkeit: mittlerer Lauf bis Level ${mit} mit Truhen, ${ohne} ohne`);
  if (!ok) fails.push('Schwierigkeit passt nicht');
  if (fails.length) { console.error(`\n${fails.join('\n\n')}`); process.exit(1); }
} else {
  const fails = [], done = [];
  tests.forEach(([name, fn], k) => {
    const shared = /mine\(\)/.test(fn.toString());
    if (!shared && k % N !== ME) return;
    turn = 0;
    try { fn(); done.push(name); } catch (e) { fails.push(`${name}\n${String(e?.stack || e).slice(0, 1500)}`); }
  });
  parentPort.postMessage({ fails, done, levels: LEVELS });
}
