// Glöckchenregen: Regeln, Physik, Truhen, alle Fähigkeiten, Spielstand, Schwierigkeit.
// Aufruf: node tests/gloeckchen.test.mjs   (verteilt sich selbst auf mehrere Kerne)
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { makeRng } from '../js/games/escape/rng.js';
import { HURDLES, isBonus } from '../js/games/hurdle.js';
import * as GR from '../js/games/bells/logic.js';
import * as GRA from '../js/games/bells/abilities.js';
import * as GRW from '../js/games/bells/worlds.js';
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
    if (GR.CARDS.includes(S.phase)) { if (chest) GR.botTake(S, true, rnd); else { S.go('chest'); S.skip(); } assert.ok(S.worn().length <= GR.SLOTS, 'höchstens 12 am Halsband'); continue; }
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
    const T = GR.makeRun(seed, { from: d }); T.setAim(Math.PI / 2, true); T.fastShot(); T.go('chest');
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
    if (A.phase === 'way') { const x = i % 2 ? 'chest' : 'shop'; A.go(x); B.go(x); }
    else if (A.phase === 'shop') { const x = A.shop.goods.find((g) => A.fits(g)); assert.deepEqual(A.buy(x), B.buy(x)); A.buy('wool'); B.buy('wool'); A.leave(); B.leave(); }
    else if (A.phase === 'chest') { const x = A.chest.offer[i % 3], out = A.fits(x) ? null : A.loose()[i % 5].a.n; if (out) swaps++; assert.ok(A.take(x, out)); assert.ok(B.take(x, out)); }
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
    const cut = (S) => { const d = S.save(); delete d.t; delete d.bph; delete d.bx; d.bells.forEach((b) => { if (b.m || b.o) { delete b.x; delete b.y; } }); return d; }; // Uhr: beim Laden fehlt nur der Rest-Bruchteil eines Schritts
    assert.deepEqual(cut(B), cut(A), `Wurf ${i}`);
    A = GR.makeRun('egal', { from: A.save() }); B = GR.makeRun('egal', { from: A.save() });
  }
  assert.ok(A.levels >= 2); assert.ok(Object.keys(A.use).length > 8);
  assert.equal(GR.canResume(null), false); assert.equal(GR.canResume({ v: 1 }), false);
});

// Lauf an den Anfang von Level lv setzen, wahlweise mit bestimmter Welt oder bestimmtem Boss (dafür wird ein Startwert gesucht)
const begin = (lv, { world, boss, have = [], balls = 12, ...more } = {}) => {
  let seed = '';
  for (let i = 0; i < 4000; i++) { seed = 'welt' + i; if ((!world || GRW.worldOf(seed, lv) === world) && (!boss || GRW.bossOf(seed, lv) === boss)) break; }
  const A = GR.makeRun(seed); have.forEach((x) => A.learn(x));
  const d = { ...A.save(), level: lv - 1, levels: lv - 1, wheelDone: true, balls, phase: 'shop', queue: [], shop: { roll: 0, wool: 0, goods: [], curse: null }, ...more };
  const S = GR.makeRun(seed, { from: d }); assert.ok(S.leave());
  return S;
};
// Nur diese Glöckchen im Feld (id wie in der Liste)
const only = (S, list) => { const d = S.save(); d.bells = list.map((b, id) => ({ id, x: 50, y: 70, kind: 'n', r: 2.5, lit: false, alive: true, ...b })); d.pinkTotal = d.bells.filter((b) => b.kind === 'p').length; return GR.makeRun('x', { from: d }); };

test('Glöckchenregen: Welten und Bosse – Reihenfolge, Ankündigung, Regeln', () => {
  assert.ok(GRW.BOSS.get('wecker').d.includes(`${GR.CLOCK} Sekunden`)); assert.equal(GRW.WORLDS.length, 8); assert.equal(GRW.BOSSES.length, 10);
  const orders = new Set();
  for (let i = 0; i < 40; i++) {
    const s = 'ordnung' + i, w = [], b = [];
    for (let lv = 1; lv <= 300; lv += 10) w.push(GRW.worldOf(s, lv));
    for (let lv = 10; lv <= 300; lv += 10) b.push(GRW.bossOf(s, lv));
    assert.equal(w[0], 'wohn'); assert.equal(new Set(w.slice(0, 8)).size, 8); assert.equal(new Set(b.slice(0, 10)).size, 10);
    for (const l of [w, b]) for (let k = 1; k < l.length; k++) assert.notEqual(l[k], l[k - 1], 'nie zweimal hintereinander');
    assert.equal(GRW.worldOf(s, 11), GRW.worldOf(s, 20)); assert.equal(GRW.bossOf(s, 11), null);
    orders.add(w.slice(1, 8).join() + b.join());
  }
  assert.equal(orders.size, 40);
  assert.equal(GRW.bossAhead('a', 7), null); assert.deepEqual([8, 9, 10].map((l) => GRW.bossAhead('a', l).in), [2, 1, 0]); assert.equal(GRW.bossAhead('a', 8).id, GRW.bossOf('a', 10));
  // Jede Welt, jeder Boss: Level sind gültig, der Spielstand übersteht Laden, ein Wurf geht zu Ende
  for (const w of GRW.WORLDS) for (const lv of [w.id === 'wohn' ? 3 : 13, w.id === 'wohn' ? 7 : 46]) {
    const S = begin(lv, { world: w.id }); assert.equal(S.world, w.id); assert.equal(S.boss, null);
    for (const a of S.bells) { assert.equal(S.bells[a.id], a); for (const b of S.bells) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 8.4, `${w.id} Level ${lv}: Abstand`); }
    S.setAim(1.3); const T = GR.makeRun('x', { from: S.save() }); S.fastShot(); T.fastShot(); assert.equal(S.score, T.score); assert.notEqual(S.phase, 'fly');
  }
  for (const b of GRW.BOSSES) for (const lv of [10, 60]) {
    const S = begin(lv, { boss: b.id }); assert.equal(S.boss, b.id);
    assert.ok(S.pinkTotal >= 1 && S.bells.filter((q) => q.kind === 'p').length === S.pinkTotal, b.id);
    S.setAim(1.3); S.fastShot(); assert.notEqual(S.phase, 'fly');
  }
});

test('Glöckchenregen: jede Welt hat ihre eigene Regel', () => {
  const field = [{ kind: 'p', x: 8, y: 30 }], fall = (w, sec = 0.5) => { const S = only(begin(w === 'wohn' ? 3 : 13, { world: w }), field); S.setAim(0.2, true); S.shoot(); for (let t = 0; t < sec; t += 1 / 60) S.step(1 / 60); return S.flying[0]; };
  assert.ok(fall('mond').y < fall('wohn').y - 3); assert.ok(fall('meer').y < fall('wohn').y - 3);
  const D = begin(13, { world: 'dach' }); assert.ok(D.C.breeze); let lo = 0, hi = 0; for (let t = 0; t < 20; t += 0.1) { lo = Math.min(lo, D.windAt(t)); hi = Math.max(hi, D.windAt(t)); } assert.ok(lo < -12 && hi > 12, 'Wind dreht');
  assert.ok(begin(13, { world: 'meer' }).bubbles().length === 2);
  const U = begin(13, { world: 'uhr' }), g = U.bells.find((b) => b.o), was = [g.x, g.y]; U.step(0.1); assert.ok(U.bells.filter((b) => b.o).length > 20 && Math.hypot(g.x - was[0], g.y - was[1]) > 0.1); assert.ok(Math.abs(Math.hypot(g.x - g.o[0], g.y - g.o[1]) - g.o[2]) < 1e-9);
  // Eis: erst brechen, dann läuten
  const M = begin(13, { world: 'markt' }), ice = M.bells.filter((b) => b.ice); assert.ok(ice.length >= 3 && ice.every((b) => b.hp >= 2));
  const E = only(M, [{ kind: 'n', ice: true, hp: 2 }, { kind: 'p', x: 8 }]); E.setAim(Math.PI / 2, true); const ev = E.fastShot();
  assert.ok(ev.some((e) => e.k === 'crack' && e.ice)); assert.ok(!E.bells[0].ice);
  // Sirup bremst, Pudding schleudert
  const hop = (z) => { const S = only(begin(13, { world: 'candy' }), [{ kind: 'n', x: 50.6, z }, { kind: 'p', x: 8 }]); S.setAim(Math.PI / 2, true); S.shoot(); let v = 0; for (let i = 0; i < 240 && !S.bells[0].lit; i++) S.step(1 / 240); v = Math.hypot(S.flying[0].vx, S.flying[0].vy); return v; };
  assert.ok(hop('sirup') < hop(undefined) * 0.5 && hop('pudding') > hop(undefined));
  assert.ok(['sirup', 'pudding'].every((z) => begin(13, { world: 'candy' }).bells.some((b) => b.z === z)));
  // Geister: weg heißt, das Knäuel fliegt hindurch
  const gh = (at) => { const S = only(begin(13, { world: 'geist' }), [{ kind: 'n', gh: 0 }, { kind: 'p', x: 8 }]); const d = S.save(); d.t = at; const T = GR.makeRun('x', { from: d }); T.setAim(Math.PI / 2, true); return T; };
  assert.equal(gh(0.2).preview().hit, null); assert.equal(gh(2.4).preview().hit?.id, 0); assert.ok(gh(0.6).seen(gh(0.6).bells[0]) < 0.1 && gh(3).seen(gh(3).bells[0]) === 1);
});

test('Glöckchenregen: jeder Boss hat seine eigene Regel', () => {
  const pinkDown = [{ kind: 'p' }, { kind: 'p', x: 8 }, ...[20, 30, 40, 60, 70, 80, 90].flatMap((x) => [{ x, y: 110 }, { x, y: 125 }])];
  const at = (boss, list = pinkDown, o = {}) => only(begin(20, { boss, ...o }), list), down = (S) => { S.setAim(Math.PI / 2, true); return S.fastShot(); };
  // Staubsauger: Seite wechselt nach jedem Wurf, Vorschau und Flug ziehen gleich
  const s = at('sauger', [{ kind: 'p', x: 8, y: 30 }]); assert.equal(s.suckSide(), -1); s.setAim(Math.PI / 2, true); const pv = s.preview(Math.PI / 2, 60).pts.at(-1); assert.ok(pv[0] < 49); s.shoot(); assert.equal(s.suckSide(), -1); while (s.phase === 'fly') s.step(1 / 60); assert.equal(s.suckSide(), 1);
  // Gurke: krumm, aber bei gleichem Startwert immer gleich krumm
  const angle = () => { const S = at('gurke'); S.setAim(Math.PI / 2, true); S.shoot(); return S.flying[0].vx; }; assert.ok(Math.abs(angle()) > 0.05); assert.equal(angle(), angle());
  assert.equal(at('wasser').baskets().length, 0); assert.equal(at('sauger').baskets().length, 1);
  // Wecker: läuft nur, wenn man dran ist (S.ready), und beendet den Lauf
  const w = at('wecker'); assert.equal(w.clock, GR.CLOCK); w.ready = false; for (let i = 0; i < 100; i++) w.step(0.1); assert.equal(w.clock, GR.CLOCK);
  w.ready = true; const ring = []; for (let i = 0; i < GR.CLOCK * 10 + 20 && w.phase === 'aim'; i++) ring.push(...w.step(0.1)); assert.equal(w.phase, 'over'); assert.ok(ring.some((e) => e.k === 'over' && e.why === 'time'));
  const late = (() => { const d = at('wecker', [{ kind: 'p' }]).save(); d.clock = 0.2; return GR.makeRun('x', { from: d }); })(); down(late); assert.equal(late.levels, 20); // letzter Wurf zählt noch
  // Nachbarskatze: verfehlt = weg bis zum Ende des Levels
  const c = at('katze', [...pinkDown, { kind: 'g', x: 92, y: 40 }]); assert.ok(down(c).some((e) => e.k === 'steal')); assert.ok(c.stolen && !c.bells.some((b) => b.kind === 'g')); down(c); assert.ok(!c.bells.some((b) => b.kind === 'g' && b.alive));
  // Spiegel: vertauscht, bringt aber keine doppelten Punkte wie der Fluch
  const m = at('spiegel'); m.setAim(1); assert.ok(Math.abs(m.aim - (Math.PI - 1)) < 1e-9); assert.ok(!m.use.Spiegelwelt); down(m); assert.ok(!m.use.Spiegelwelt);
  // Tierarzt: 4 Knäuel, der Rest kommt zurück
  const a = begin(20, { boss: 'arzt', balls: 19 }); assert.equal(a.balls, 4); assert.equal(a.held, 15); const a2 = only(a, [{ kind: 'p' }]); down(a2); assert.equal(a2.level, 20); assert.ok(a2.balls >= 18 && a2.held === 0, `${a2.balls} Knäuel`);
  assert.equal(begin(20, { boss: 'arzt', balls: 2 }).balls, 4);
  // Motten fressen nur Blaue und lassen genug übrig
  const mo = at('motten', [...pinkDown, ...[10, 20, 30, 70, 80, 90].flatMap((x) => [{ x, y: 40 }, { x, y: 55 }])]), blue = (S) => S.bells.filter((b) => b.alive && ['n', 'g'].includes(b.kind)).length; const n0 = blue(mo), eat = down(mo).find((e) => e.k === 'moth'); assert.equal(eat.list.length, 4); assert.ok(blue(mo) <= n0 - 4); for (let i = 0; i < 6 && mo.phase === 'aim' && mo.level === 20; i++) down(mo); assert.ok(blue(mo) >= 1);
  // Wollberg: ein Glöckchen, 25 Treffer ab Level 30
  const B = begin(30, { boss: 'berg' }), berg = B.bells[0]; assert.equal(B.pinkTotal, 1); assert.equal(berg.hp, 25); assert.ok(begin(10, { boss: 'berg' }).bells[0].hp < 15);
  down(B); assert.ok(B.bells[0].hp < 25 && B.level === 30); const E2 = begin(30, { boss: 'berg', have: ['Endspurt', 'Gute Laune'] }); assert.equal(E2.bells[0].r, 15);
  // Roter Punkt: nur das markierte zählt, danach springt er
  const p = at('punkt', [{ kind: 'p' }, { kind: 'p', x: 8 }]); const d = p.save(); d.dot = 1; const p1 = GR.makeRun('x', { from: d }); down(p1); assert.equal(p1.pinkHit, 0); d.dot = 0; const p2 = GR.makeRun('x', { from: d }); down(p2); assert.equal(p2.pinkHit, 1); assert.equal(p2.dot, 1);
  // Geschafft: Boss ist gemerkt, zehn Fische, große Truhe ohne Umweg, danach neue Welt
  const f = at('sauger', [{ kind: 'p' }]); f.setAim(1.6, true); let g = 0; while (f.level === 20 && f.phase === 'aim' && g++ < 12) { f.setAim(GR.botAim(f, 60, makeRng('z' + g)), true); f.fastShot(); }
  assert.deepEqual(f.beaten, ['sauger']); assert.ok(f.wallet() >= 10); assert.equal(f.phase, 'chest'); assert.ok(f.chest.big); f.skip(); assert.equal(f.level, 21); assert.notEqual(f.world, GRW.worldOf(f.seed, 20));
});

test('Glöckchenregen: Truhe oder Laden – Fische, Preise, Kaufen, Tauschen, Fluch lösen, alter Spielstand', () => {
  const way = (o = {}) => { const S = only(begin(4, o), [{ kind: 'p' }]); S.setAim(Math.PI / 2, true); S.fastShot(); assert.equal(S.phase, 'way'); return S; };
  const a = way(); assert.equal(a.wallet(), 3); assert.ok(a.go('chest')); assert.equal(a.phase, 'chest'); assert.equal(a.go('shop'), false);
  const S = way({ fish: 100, have: ['Glasknäuel'] }); assert.ok(S.go('shop')); assert.equal(S.wallet(), 103); assert.equal(S.chests, 0);
  assert.equal(new Set(S.shop.goods).size, 3); assert.ok(S.shop.goods.every((x) => GRA.BY.get(x).r < 3) && GRA.BY.get(S.shop.goods[0]).r >= 1);
  assert.deepEqual(GR.makeRun('x', { from: S.save() }).shop, S.shop); // Laden überlebt das Schließen der App
  const x = S.shop.goods[0], cost = S.price(x); assert.equal(cost, GR.PRICE.ab[GRA.BY.get(x).r]); assert.equal(S.buy(x).name, x); assert.equal(S.have[x], 1); assert.equal(S.wallet(), 103 - cost);
  const b0 = S.balls; assert.equal(S.buy('wool').balls, 3); assert.equal(S.balls, b0 + 3); assert.equal(S.price('wool'), GR.PRICE.wool + 4);
  assert.deepEqual(S.buy('curse'), { lost: 'Glasknäuel' }); assert.ok(!S.have.Glasknäuel); assert.equal(S.buy('curse'), null);
  const goods = S.shop.goods.join(); assert.ok(S.buy('roll')); assert.notEqual(S.shop.goods.join(), goods); assert.equal(S.price('roll'), GR.PRICE.roll * 2);
  assert.ok(S.leave()); assert.equal(S.level, 5); assert.equal(S.phase, 'aim');
  // Zu wenig Fische, volles Halsband
  const P = way(); P.go('shop'); assert.equal(P.buy(P.shop.goods[0]), null); assert.equal(P.buy('Flummi'), null); assert.equal(P.wallet(), 3);
  const twelve = GRA.ALL.filter((q) => q.r === 0 && !q.st && !GRA.LATER.has(q.n) && q.n !== 'Extra-Wolle').slice(0, 12).map((q) => q.n);
  const F = way({ fish: 100, have: twelve }); F.go('shop'); const y = F.shop.goods.find((q) => !F.fits(q));
  if (y) { assert.equal(F.buy(y), null); assert.ok(F.buy(y, twelve[0])); assert.ok(F.have[y] && !F.have[twelve[0]]); assert.equal(F.worn().length, 12); }
  // Fischvorrat: 20 % mehr, gezählt im Rückblick
  const v = way({ have: ['Fischvorrat', 'Fischvorrat'] }); assert.ok(Math.abs(v.fish - 4.2) < 1e-6); assert.ok(v.use.Fischvorrat.f > 1);
  // Spielstand von Version 41 (ohne Welt, Boss, Fische): lädt, spielt weiter, die Welt kommt mit dem nächsten Level
  const old = only(begin(13), [{ kind: 'p' }]).save(); for (const k of ['world', 'boss', 'fish', 'shop', 'clock', 'held', 'stolen', 'dot', 'beaten']) delete old[k];
  assert.ok(GR.canResume(old)); const O = GR.makeRun('x', { from: old }); assert.equal(O.world, 'wohn'); assert.equal(O.wallet(), 0); O.setAim(Math.PI / 2, true); O.fastShot(); assert.equal(O.level, 14); assert.equal(O.world, GRW.worldOf(O.seed, 14));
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
