// Prüft die reine Spiellogik (ohne Browser). Aufruf: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import * as HM from '../js/games/hangman/logic.js';
import * as WA from '../js/games/whoami/logic.js';
import * as NU from '../js/games/number/logic.js';
import * as SH from '../js/games/ships/logic.js';
import * as MI from '../js/games/mime/logic.js';
import * as ES from '../js/games/escape/logic.js';
import * as KR from '../js/games/krimi/logic.js';
import * as CP from '../js/games/cutepresso/logic.js';
import { PHRASES } from '../js/data/redewendungen.js';
import { PUZZLES, hintsFor, wireAnswer } from '../js/games/escape/puzzles.js';
import { THEMES } from '../js/games/escape/themes.js';
import { SYMBOLS, COLORS } from '../js/games/escape/symbols.js';
import { makeRng } from '../js/games/escape/rng.js';
import { enc } from '../js/games/secret.js';
import { cleanWord, nameMatch } from '../js/core/util.js';
import { WORDS, WORD_CATS, wordItems } from '../js/data/words.js';
import { CHARS, CHAR_CATS, QUICK_QUESTIONS, charItems } from '../js/data/characters.js';
import { curatedEntries } from '../js/data/levels.js';
import { termItems, termCats } from '../js/data/terms.js';
import { CARDS } from '../js/data/questions.js';
import * as BL from '../js/games/blind/logic.js';
import * as KB from '../js/games/block/logic.js';
import * as GR from '../js/games/bells/logic.js';
import * as FL from '../js/games/flap/logic.js';
import { HURDLES, makeHurdle, isBonus } from '../js/games/hurdle.js';
import * as ME from '../js/games/meld/logic.js';
import * as WV from '../js/games/wave/logic.js';
import * as TT from '../js/games/ttt/logic.js';
import { PAIRS } from '../js/games/wave/cards.js';
import { TOPICS, topicById, topicSets, deal, parseItem, SURPRISE } from '../js/games/blind/topics.js';
import { WORDS as BL_WORDS } from '../js/games/blind/words.js';
import { MEDIA } from '../js/games/blind/media.js';
import { watched } from '../js/games/blind/swlist.js';
import * as JD from '../js/games/jump/daily.js';
import { makeWorld, U, JUMP, G } from '../js/games/jump/world.js';

let n = 0;
const ev = (by, ty, d = {}) => ({ id: 'e' + (++n), n, by, t: n, ty, d });
const meta = (game, mode = 'couch') => ({ id: 'testsession1', game, mode, by: 'jos' });
let ok = 0;
const test = (name, fn) => { fn(); ok++; console.log('✓', name); };

test('Wörter säubern (Umlaute, ß, Akzente, Leerzeichen)', () => {
  assert.equal(cleanWord('  Straße ').word, 'STRAßE');
  assert.equal(cleanWord('Crème brûlée').word, 'CREME BRULEE');
  assert.equal(cleanWord('Über-Ei').word, 'ÜBER-EI');
  assert.deepEqual(cleanWord('R2D2').bad, ['2']);
  assert.equal(cleanWord('Äpfel').letters, 5);
});

test('Namen vergleichen', () => {
  assert.equal(nameMatch('pikachu', 'Pikachu'), 'exact');
  assert.equal(nameMatch('Pikatchu', 'Pikachu'), 'close');
  assert.equal(nameMatch('Elsa', 'Die Eiskönigin Elsa'), 'close');
  assert.equal(nameMatch('Mario', 'Pikachu'), 'no');
  assert.equal(nameMatch('Thor', 'Thor'), 'exact');
});

test('Galgenmännchen: Gewinn', () => {
  const m = meta('hangman');
  const evs = [ev('jos', 'setup', { setter: 'jos', lives: 11 }), ev('jos', 'word', { w: enc('Kiwi', m.id), hint: 'Obst' })];
  let st = HM.reduce(m, evs);
  assert.equal(st.phase, 'play'); assert.equal(st.word, 'KIWI'); assert.equal(st.guesser, 'joh');
  evs.push(ev('jos', 'guess', { l: 'K' }), ev('jos', 'guess', { l: 'X' }), ev('jos', 'guess', { l: 'I' }));
  st = HM.reduce(m, evs);
  assert.equal(st.misses, 1); assert.equal(st.phase, 'play');
  evs.push(ev('jos', 'guess', { l: 'W' }));
  st = HM.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, 'joh');
});

test('Galgenmännchen: Verlust und doppelte Buchstaben', () => {
  const m = meta('hangman');
  const evs = [ev('jos', 'setup', { setter: 'joh', lives: 6 }), ev('joh', 'word', { w: enc('Mond', m.id) })];
  for (const l of 'ABCEFG') evs.push(ev('jos', 'guess', { l }));
  evs.push(ev('jos', 'guess', { l: 'A' }));
  const st = HM.reduce(m, evs);
  assert.equal(st.misses, 6); assert.equal(st.phase, 'end'); assert.equal(st.winner, 'joh');
  assert.equal(HM.partsShown(st), 11);
});

test('Galgenmännchen: Wort lösen (falsch = Fehler, richtig = Sieg)', () => {
  const m = meta('hangman');
  const evs = [ev('jos', 'setup', { setter: 'jos', lives: 8 }), ev('jos', 'word', { w: enc('Grüße', m.id) })];
  evs.push(ev('joh', 'solve', { w: 'Grusse' }));
  let st = HM.reduce(m, evs);
  assert.equal(st.misses, 1); assert.equal(HM.partsShown(st), 4);
  evs.push(ev('joh', 'solve', { w: 'grüße' }));
  st = HM.reduce(m, evs);
  assert.equal(st.winner, 'joh');
});

test('Galgenmännchen Fern-Modus: nur der Rater darf raten', () => {
  const m = meta('hangman', 'remote');
  const evs = [ev('jos', 'setup', { setter: 'jos', lives: 11 }), ev('jos', 'word', { w: enc('Hase', m.id) }), ev('jos', 'guess', { l: 'H' }), ev('joh', 'guess', { l: 'A' })];
  const st = HM.reduce(m, evs);
  assert.deepEqual(st.guessed, ['A']);
});

test('Wer bin ich? Couch: Zugwechsel bei Nein, Ende, Gewinner', () => {
  const m = meta('whoami');
  const evs = [ev('jos', 'setup', { first: 'jos' }),
    ev('jos', 'char', { for: 'joh', name: enc('Pikachu', m.id) }),
    ev('jos', 'char', { for: 'jos', name: enc('Elsa', m.id) })];
  let st = WA.reduce(m, evs);
  assert.equal(st.phase, 'play'); assert.equal(st.turn, 'jos');
  evs.push(ev('jos', 'answer', { a: 'ja' }), ev('jos', 'answer', { a: 'nein' }));
  st = WA.reduce(m, evs);
  assert.equal(st.turn, 'joh'); assert.equal(st.counts.jos, 2);
  evs.push(ev('jos', 'answer', { a: 'richtig' }));
  st = WA.reduce(m, evs);
  assert.deepEqual(st.done.joh, { solved: true, at: 1 }); assert.equal(st.turn, 'jos');
  evs.push(ev('jos', 'answer', { a: 'vielleicht' }), ev('jos', 'answer', { a: 'richtig' }));
  st = WA.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, 'joh');
});

test('Wer bin ich? Fern: Frage → Antwort, Lösen mit Bestätigung', () => {
  const m = meta('whoami', 'remote');
  const evs = [ev('jos', 'setup', { first: 'joh' }),
    ev('jos', 'char', { for: 'joh', name: enc('Darth Vader', m.id) }),
    ev('joh', 'char', { for: 'jos', name: enc('Hermine Granger', m.id) })];
  evs.push(ev('jos', 'ask', { q: 'falscher Spieler' }));
  let st = WA.reduce(m, evs);
  assert.equal(st.pending, null);
  evs.push(ev('joh', 'ask', { q: 'Bin ich ein Mensch?' }), ev('jos', 'answer', { a: 'ja' }));
  st = WA.reduce(m, evs);
  assert.equal(st.counts.joh, 1); assert.equal(st.turn, 'joh');
  evs.push(ev('joh', 'solve', { g: 'Darth Wader' }));
  st = WA.reduce(m, evs);
  assert.equal(st.pendingSolve.close, true);
  evs.push(ev('jos', 'judge', { ok: true }));
  st = WA.reduce(m, evs);
  assert.deepEqual(st.done.joh, { solved: true, at: 2 }); assert.equal(st.turn, 'jos');
  evs.push(ev('jos', 'solve', { g: 'hermine granger' }));
  st = WA.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, 'jos');
});

test('Wer bin ich? Aufgeben verliert', () => {
  const m = meta('whoami');
  const evs = [ev('jos', 'setup', { first: 'jos' }), ev('jos', 'char', { for: 'joh', name: enc('A', m.id) }), ev('jos', 'char', { for: 'jos', name: enc('B', m.id) }),
    ev('jos', 'giveup', { p: 'jos' })];
  let st = WA.reduce(m, evs);
  assert.equal(st.turn, 'joh');
  for (let i = 0; i < 9; i++) evs.push(ev('jos', 'answer', { a: 'ja' }));
  evs.push(ev('jos', 'answer', { a: 'richtig' }));
  st = WA.reduce(m, evs);
  assert.equal(st.winner, 'joh');
});

test('Zahl erraten: abwechselnd, Tipp wird geprüft', () => {
  const m = meta('number');
  const evs = [ev('jos', 'setup', { first: 'jos' }), ev('jos', 'secret', { p: 'jos', n: enc('42', m.id) }), ev('jos', 'secret', { p: 'joh', n: enc('7', m.id) })];
  let st = NU.reduce(m, evs);
  assert.equal(st.phase, 'play');
  evs.push(ev('jos', 'answer', { a: 'nein', card: 'even' }));
  st = NU.reduce(m, evs);
  assert.equal(st.turn, 'joh'); assert.equal(st.log[0].card, 'even');
  evs.push(ev('jos', 'guess', { n: 41 }));
  st = NU.reduce(m, evs);
  assert.equal(st.log.at(-1).ok, false); assert.equal(st.turn, 'jos');
  evs.push(ev('jos', 'guess', { n: 7 }));
  st = NU.reduce(m, evs);
  assert.deepEqual(st.done.jos, { solved: true, at: 2 }); assert.equal(st.turn, 'joh');
  evs.push(ev('jos', 'guess', { n: 42 }));
  st = NU.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, 'draw');
});

test('Zahl erraten Fern: nur mit offener Frage antworten', () => {
  const m = meta('number', 'remote');
  const evs = [ev('jos', 'setup', { first: 'joh' }), ev('jos', 'secret', { n: enc('15', m.id) }), ev('joh', 'secret', { n: enc('99', m.id) })];
  evs.push(ev('jos', 'answer', { a: 'ja' }));
  let st = NU.reduce(m, evs);
  assert.equal(st.counts.joh, 0);
  evs.push(ev('joh', 'ask', { q: 'Ist sie gerade?', card: 'even' }), ev('jos', 'answer', { a: 'nein' }));
  st = NU.reduce(m, evs);
  assert.equal(st.counts.joh, 1); assert.equal(st.turn, 'jos'); assert.equal(st.log[0].card, 'even');
});

test('Rückgängig (Nebeneinander) hebt eine Antwort auf', () => {
  const m = meta('whoami');
  const evs = [ev('jos', 'setup', { first: 'jos' }), ev('jos', 'char', { for: 'joh', name: enc('A', m.id) }), ev('jos', 'char', { for: 'jos', name: enc('B', m.id) })];
  const wrong = ev('jos', 'answer', { a: 'nein' });
  evs.push(wrong);
  let st = WA.reduce(m, evs);
  assert.equal(st.turn, 'joh');
  evs.push(ev('jos', 'undo', { id: wrong.id }));
  st = WA.reduce(m, evs);
  assert.equal(st.turn, 'jos'); assert.equal(st.counts.jos, 0);
  const mr = meta('whoami', 'remote');
  assert.equal(WA.reduce(mr, [ev('jos', 'setup', { first: 'jos' }), ev('jos', 'undo', { id: 'x' })]).phase, 'setup');
});

test('Herzchen versenken: Flotte prüfen, zufällig verteilen', () => {
  for (let i = 0; i < 50; i++) assert.ok(SH.validFleet(SH.randomFleet()));
  const f = SH.randomFleet();
  const bad = f.map((x) => ({ ...x }));
  bad[1] = { ...bad[0], id: bad[1].id };
  assert.equal(SH.validFleet(bad), false);
  assert.equal(SH.fits({ id: 'einhorn', x: 6, y: 0, dir: 'h' }), false);
  assert.equal(SH.fits({ id: 'einhorn', x: 4, y: 0, dir: 'h' }), true);
});

test('Herzchen versenken: Flotten „Mit Lücken“ und „Winzlinge“', () => {
  // Lücken-Figuren: kein Feld hat einen geraden Nachbarn derselben Figur
  for (const id of ['pfote', 'sternbild', 'blasen']) {
    for (let o = 0; o < SH.orientsOf(id).length; o++) {
      const c = SH.cellsOf({ id, x: 0, y: 0, o });
      const set = new Set(c.map(([x, y]) => `${x},${y}`));
      assert.ok(c.every(([x, y]) => ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => set.has(`${x + dx},${y + dy}`))), id);
    }
  }
  // In die Lücke der Pfotenspur passt ein Winzling
  assert.equal(SH.fits({ id: 'kaefer', x: 1, y: 0, o: 0 }, [{ id: 'pfote', x: 0, y: 0, o: 0 }]), true);
  assert.equal(SH.fits({ id: 'kaefer', x: 1, y: 1, o: 0 }, [{ id: 'pfote', x: 0, y: 0, o: 0 }]), false);
  for (const k of ['luecken', 'winzig']) {
    for (let i = 0; i < 50; i++) assert.ok(SH.validFleet(SH.randomFleet(Math.random, k), k), k);
  }
  assert.equal(SH.fleetPieces('winzig').length, 7);
  assert.equal(SH.fleetPieces('winzig').filter((p) => p.len === 1).length, 3);
  // Partie mit Winzlingen bis zum Sieg: Josefine trifft alles der Reihe nach
  const m = meta('ships');
  const fj = SH.randomFleet(Math.random, 'winzig'), fh = SH.randomFleet(Math.random, 'winzig');
  const evs = [ev('jos', 'setup', { first: 'jos', fleet: 'winzig' }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(fj), m.id) }), ev('jos', 'fleet', { p: 'joh', f: enc(JSON.stringify(fh), m.id) })];
  for (const [x, y] of fh.flatMap((pc) => SH.cellsOf(pc))) evs.push(ev('jos', 'shot', { x, y }));
  const st = SH.reduce(m, evs);
  assert.equal(st.fleetKind, 'winzig'); assert.equal(st.winner, 'jos'); assert.equal(st.sunk.jos.length, 7);
});

test('Herzchen versenken: Nebel und knappe Munition', () => {
  const m = meta('ships');
  const fj = [{ id: 'einhorn', x: 0, y: 0, dir: 'h' }, { id: 'wolke', x: 0, y: 2, dir: 'h' }, { id: 'katze', x: 0, y: 4, dir: 'h' }, { id: 'herz', x: 0, y: 6, dir: 'h' }, { id: 'stern', x: 6, y: 6, dir: 'v' }];
  const fh = [{ id: 'einhorn', x: 7, y: 0, dir: 'v' }, { id: 'wolke', x: 0, y: 7, dir: 'h' }, { id: 'katze', x: 3, y: 3, dir: 'v' }, { id: 'herz', x: 5, y: 0, dir: 'h' }, { id: 'stern', x: 0, y: 0, dir: 'v' }];
  const start = (rules) => [ev('jos', 'setup', { first: 'jos', rules }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(fj), m.id) }), ev('jos', 'fleet', { p: 'joh', f: enc(JSON.stringify(fh), m.id) })];
  assert.equal(SH.reduce(m, start('quatsch')).rules, 'normal');
  // Nebel: Regeln wie normal, nur die Anzeige verschweigt das Versenken
  const nb = SH.reduce(m, start('nebel'));
  assert.equal(nb.rules, 'nebel'); assert.equal(nb.ammo, null);
  // Knapp: Schüsse werden gezählt, ohne Munition ist man raus
  const evs = start('munition');
  let st = SH.reduce(m, evs);
  assert.equal(st.ammo, SH.AMMO);
  // Felder ohne Figur bei Johann (für Josefine) und bei Josefine (für Johann)
  const empty = (f) => { const occ = new Set(f.flatMap((pc) => SH.cellsOf(pc).map(([x, y]) => `${x},${y}`))); const out = []; for (let y = 0; y < SH.N; y++) for (let x = 0; x < SH.N; x++) if (!occ.has(`${x},${y}`)) out.push([x, y]); return out; };
  const missJ = empty(fh), missH = empty(fj);
  evs.push(ev('jos', 'shot', { x: 7, y: 0 }));                // Treffer Einhorn → nochmal
  st = SH.reduce(m, evs); assert.equal(st.turn, 'jos'); assert.equal(st.used.jos, 1); assert.equal(st.hitsBy.jos, 1);
  let i = 0, k = 0, guard = 0;
  while (st.phase === 'play' && guard++ < 200) {
    const c = st.turn === 'jos' ? missJ[i++] : missH[k++];
    evs.push(ev('jos', 'shot', { x: c[0], y: c[1] }));
    st = SH.reduce(m, evs);
  }
  assert.equal(st.phase, 'end');
  assert.equal(st.used.jos, SH.AMMO); assert.equal(st.used.joh, SH.AMMO);
  assert.equal(st.outOfAmmo, true);
  assert.equal(st.winner, 'jos', 'mehr Treffer gewinnt');
  // nach dem letzten Schuss nichts mehr
  assert.equal(SH.reduce(m, [...evs, ev('jos', 'shot', { x: 0, y: 0 })]).used.jos, SH.AMMO);
});

test('Herzchen versenken: Treffer = nochmal, versenken, Bombe, Sieg', () => {
  const m = meta('ships');
  const fj = [{ id: 'einhorn', x: 0, y: 0, dir: 'h' }, { id: 'wolke', x: 0, y: 2, dir: 'h' }, { id: 'katze', x: 0, y: 4, dir: 'h' }, { id: 'herz', x: 0, y: 6, dir: 'h' }, { id: 'stern', x: 6, y: 6, dir: 'v' }];
  const fh = [{ id: 'einhorn', x: 7, y: 0, dir: 'v' }, { id: 'wolke', x: 0, y: 7, dir: 'h' }, { id: 'katze', x: 3, y: 3, dir: 'v' }, { id: 'herz', x: 5, y: 0, dir: 'h' }, { id: 'stern', x: 0, y: 0, dir: 'v' }];
  const evs = [ev('jos', 'setup', { first: 'jos' }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(fj), m.id) }), ev('jos', 'fleet', { p: 'joh', f: enc(JSON.stringify(fh), m.id) })];
  let st = SH.reduce(m, evs);
  assert.equal(st.phase, 'play'); assert.equal(st.turn, 'jos');
  evs.push(ev('jos', 'shot', { x: 4, y: 4 }));               // daneben
  st = SH.reduce(m, evs); assert.equal(st.turn, 'joh');
  evs.push(ev('jos', 'shot', { x: 0, y: 6 }));               // Johann trifft Herz
  st = SH.reduce(m, evs); assert.equal(st.turn, 'joh'); assert.equal(st.hitsBy.joh, 1);
  evs.push(ev('jos', 'shot', { x: 1, y: 6 }));               // versenkt
  st = SH.reduce(m, evs); assert.deepEqual(st.sunk.joh, ['herz']); assert.equal(st.last.sunk[0], 'herz');
  evs.push(ev('jos', 'shot', { x: 1, y: 6 }));               // schon beschossen → ignoriert
  st = SH.reduce(m, evs); assert.equal(st.shots.joh.length, 2);
  evs.push(ev('jos', 'shot', { x: 5, y: 1, bomb: true }));   // Bombe: 3×3 – trifft nichts
  st = SH.reduce(m, evs); assert.equal(st.bombUsed.joh, true); assert.equal(st.shots.joh.length, 11); assert.equal(st.turn, 'jos');
  // Baby versenkt alles
  for (const pc of fh) for (const [x, y] of SH.cellsOf(pc)) evs.push(ev('jos', 'shot', { x, y }));
  st = SH.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, 'jos'); assert.equal(st.sunk.jos.length, 5);
});

test('Pantomime: Punkte nach Tempo, Ende nach allen Runden', () => {
  const m = meta('mime');
  const evs = [ev('jos', 'setup', { first: 'jos', n: 3, dur: 60 })];
  for (let r = 0; r < 6; r++) {
    evs.push(ev('jos', 'term', { r, w: enc('Kuss', m.id), cat: 'Wir zwei' }), ev('jos', 'go', { r }));
    evs.push(r === 2 ? ev('jos', 'miss', { r }) : ev('jos', 'got', { r, ms: r === 0 ? 10000 : 50000 }));
  }
  const st = MI.reduce(m, evs);
  assert.equal(st.phase, 'end');
  // Baby stellt Runden 0,2,4 dar: 3 + 0 + 1 = 4, rät richtig in 1,3,5: +3 → 7
  // Johann stellt 1,3,5 dar: 1 + 1 + 1 = 3, rät richtig in 0 und 4: +2 → 5
  assert.deepEqual(st.score, { jos: 7, joh: 5 }); assert.equal(st.winner, 'jos');
});

test('Escape: Geschichten vollständig (4 Räume, Symbole, Zutaten, Dinge)', () => {
  assert.equal(THEMES.length, 7);
  const kinds = {};
  for (const th of THEMES) {
    assert.equal(th.rooms.length, 4, th.id);
    assert.ok(th.symbols.length >= 6 && th.symbols.every((x) => SYMBOLS[x]), th.id);
    assert.ok(th.intro.length && th.outro.length && th.lose, th.id);
    for (const rm of th.rooms) {
      kinds[rm.kind] = (kinds[rm.kind] || 0) + 1;
      assert.ok(SYMBOLS[rm.icon], `${th.id}: Symbol ${rm.icon}`);
      for (const x of [...(rm.skin.ingredients || []), ...(rm.skin.objects || [])]) assert.ok(SYMBOLS[x.sym] && COLORS[x.col], `${th.id}: ${x.id}`);
    }
  }
  assert.deepEqual(Object.values(kinds), [4, 4, 4, 4, 4, 4, 4]);
});

test('Escape: Rätsel sind gleich auf beiden Handys und immer lösbar', () => {
  const skinOf = (kind) => THEMES.flatMap((t) => t.rooms).find((r) => r.kind === kind).skin;
  for (const [kind, P] of Object.entries(PUZZLES)) {
    for (const diff of ['gemuetlich', 'normal', 'knifflig']) {
      for (let i = 0; i < 60; i++) {
        const o = { diff, skin: skinOf(kind), symbols: THEMES[i % 7].symbols };
        const sp = P.gen(makeRng(`t${i}${kind}${diff}`), o);
        assert.deepEqual(sp, P.gen(makeRng(`t${i}${kind}${diff}`), o));
        let st = P.init(sp), solved = false;
        for (const a of P.solution(sp)) { const r = P.apply(sp, st, a); st = r.state; assert.ok(!r.mistake, kind); solved ||= !!r.solved; }
        assert.ok(solved, `${kind} ${diff} ${i}`);
        for (const hnt of hintsFor(kind, sp, o.skin, P.init(sp))) assert.ok(!/undefined|\{|\}/.test(hnt), hnt);
      }
    }
  }
  assert.deepEqual(wireAnswer(['rosa', 'blau', 'blau', 'gruen'], 10), { idx: 1, rule: 0 });
});

test('Escape: Rollen, Fehler, Tipps (einmal), Pause zwischen Räumen, Sieg', () => {
  const m = meta('escape', 'remote');
  const evs = [ev('jos', 'setup', { theme: 'lebkuchen', diff: 'normal', seed: 'abc', first: 'joh' }), ev('jos', 'ready'), ev('joh', 'ready')];
  let st = ES.reduce(m, evs);
  assert.equal(st.phase, 'room'); assert.equal(ES.handsOf(st), 'joh'); assert.equal(st.limit, 25 * 60e3);
  const rm = st.rooms[0];
  evs.push(ev('jos', 'act', { r: 0, k: 'open', code: rm.spec.code })); // falsche Person → zählt nicht
  evs.push(ev('joh', 'act', { r: 0, k: 'open', code: '0000' }));
  evs.push(ev('jos', 'hint', { r: 0, n: 1 }), ev('joh', 'hint', { r: 0, n: 1 })); // gleichzeitig → nur ein Tipp
  st = ES.reduce(m, evs);
  assert.equal(st.phase, 'room'); assert.equal(st.mistakes, 1); assert.equal(st.hints, 1);
  assert.equal(st.penaltyMs, 20e3 + 60e3);
  evs.push(ev('joh', 'act', { r: 0, k: 'open', code: rm.spec.code }));
  st = ES.reduce(m, evs);
  assert.equal(st.phase, 'cleared');
  const frozen = ES.elapsed(st, st.pauseSince + 999999);
  assert.equal(frozen, ES.elapsed(st, st.pauseSince + 5)); // Zeit steht zwischen den Räumen
  evs.push(ev('jos', 'next', { r: 0 }), ev('joh', 'next', { r: 0 }));
  st = ES.reduce(m, evs);
  assert.equal(st.room, 1); assert.equal(ES.handsOf(st), 'jos');
  for (let r = 1; r < 4; r++) {
    const x = st.rooms[r];
    for (const a of PUZZLES[x.kind].solution(x.spec)) evs.push(ev(ES.handsOf(st), 'act', { r, ...a }));
    if (r < 3) evs.push(ev('joh', 'next', { r }));
    st = ES.reduce(m, evs);
  }
  assert.equal(st.phase, 'end'); assert.ok(st.won); assert.ok(ES.starsOf(st) >= 1);
  assert.ok(ES.label(st).startsWith('Geschafft'));
});

test('Escape: Zeit um → ohne Zeit weiter (1 Stern) / Aufgeben', () => {
  const m = meta('escape', 'remote');
  const evs = [ev('jos', 'setup', { theme: 'mond', diff: 'knifflig', seed: 'q', first: 'jos' }), ev('jos', 'ready'), ev('joh', 'ready')];
  let st = ES.reduce(m, evs);
  assert.ok(!ES.timeUp(st, st.startT + 14 * 60e3));
  assert.ok(ES.timeUp(st, st.startT + 15 * 60e3 + 1));
  evs.push(ev('joh', 'cont'));
  st = ES.reduce(m, evs);
  assert.ok(st.overtime); assert.ok(!ES.timeUp(st, st.startT + 99 * 60e3));
  evs.push(ev('jos', 'giveup'));
  st = ES.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.ok(st.gaveUp); assert.equal(ES.starsOf(st), 0);
});

test('Herzchen versenken kurvig: Ausrichtungen, Zufallsflotte, Treffer und Sieg', () => {
  assert.equal(SH.orientsOf('einhorn').length, 2);
  assert.equal(SH.orientsOf('schlange').length, 4);
  assert.equal(SH.orientsOf('raupe').length, 8);
  assert.equal(SH.orientsOf('regenbogen').length, 4);
  // alte Partien (dir) bleiben gültig
  assert.deepEqual(SH.cellsOf({ id: 'einhorn', x: 1, y: 2, dir: 'v' }), [[1, 2], [1, 3], [1, 4], [1, 5]]);
  // Bogen ∩ in Grundlage: Ecke unten Mitte bleibt frei
  const bogen = SH.cellsOf({ id: 'regenbogen', x: 0, y: 0, o: 0 }).map((c) => c.join(','));
  assert.ok(bogen.includes('0,1') && bogen.includes('2,1') && !bogen.includes('1,1'));
  for (let i = 0; i < 200; i++) assert.ok(SH.validFleet(SH.randomFleet(Math.random, 'kurvig'), 'kurvig'));
  assert.equal(SH.validFleet(SH.randomFleet(Math.random, 'kurvig'), 'klassisch'), false);
  const m = meta('ships');
  const fj = SH.randomFleet(Math.random, 'kurvig'), fh = SH.randomFleet(Math.random, 'kurvig');
  const evs = [ev('jos', 'setup', { first: 'jos', fleet: 'kurvig' }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(fj), m.id) }), ev('jos', 'fleet', { p: 'joh', f: enc(JSON.stringify(fh), m.id) })];
  let st = SH.reduce(m, evs);
  assert.equal(st.phase, 'play'); assert.equal(st.fleetKind, 'kurvig');
  for (const pc of fh) for (const [x, y] of SH.cellsOf(pc)) evs.push(ev('jos', 'shot', { x, y }));
  st = SH.reduce(m, evs);
  assert.equal(st.phase, 'end'); assert.equal(st.winner, 'jos'); assert.equal(st.sunk.jos.length, 5); assert.equal(st.hitsBy.jos, 19);
});
test('Herzchen versenken: eigene Flotte (genau 18 Felder, jedes Design einmal, mind. 3 Designs je Form)', () => {
  // Jede Form hat mindestens drei Designs, alle Designs einer Form haben dieselbe Form
  const sig = (id) => SH.orientsOf(id).map((o) => o.cells.join(' ')).sort().join('|');
  for (const f of SH.FORMS) {
    assert.ok(f.ids.length >= 3, f.id);
    for (const id of f.ids) { assert.equal(sig(id), sig(f.ids[0]), id); assert.equal(SH.pieceInfo(id).len, f.len, id); }
  }
  assert.equal(new Set(SH.FORMS.flatMap((f) => f.ids)).size, Object.keys(SH.PIECES).length, 'jedes Design genau einer Form');
  // Genau 18 Felder
  assert.equal(SH.validPick(['panda', 'axolotl', 'reh', 'igel', 'herz', 'stern', 'kaefer', 'muschel']), true); // 4+3+3+2+2+2+1+1 = 18
  assert.equal(SH.validPick(['panda', 'axolotl', 'reh', 'igel', 'herz']), false);        // 14 – zu wenig
  assert.equal(SH.validPick(['herz', 'stern', 'igel']), false);                          // nur Zweier
  assert.equal(SH.validPick(['regenbogen', 'delfin', 'fuchs', 'kaefer', 'muschel', 'bonbon']), true); // 18
  assert.equal(SH.validPick(['regenbogen', 'delfin', 'fuchs', 'kaefer', 'muschel', 'bonbon', 'herz']), false); // 20 – zu viel
  assert.equal(SH.validPick(['elefant', 'nilpferd', 'schaf']), true);                    // 18 mit drei Figuren
  assert.equal(SH.validPick(['panda', 'panda', 'reh', 'igel', 'herz']), false);          // doppelt
  for (let i = 0; i < 200; i++) assert.ok(SH.validPick(SH.randomPick()));
  // Partie mit eigener Flotte
  const m = meta('ships');
  const pick = ['giraffe', 'panda', 'enten', 'axolotl', 'reh'];                         // 4+4+4+3+3 = 18
  const fj = SH.randomFleet(Math.random, pick), fh = SH.randomFleet(Math.random, pick);
  const evs = [ev('jos', 'setup', { first: 'jos', fleet: 'eigen', pick }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(fj), m.id) }), ev('jos', 'fleet', { p: 'joh', f: enc(JSON.stringify(fh), m.id) })];
  let st = SH.reduce(m, evs);
  assert.equal(st.phase, 'play'); assert.equal(st.fleetKind, 'eigen'); assert.deepEqual(st.fleetIds, pick);
  // Eine klassische Flotte passt nicht zur eigenen Auswahl
  const wrong = [ev('jos', 'setup', { first: 'jos', fleet: 'eigen', pick }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(SH.randomFleet(Math.random, 'klassisch')), m.id) })];
  assert.equal(SH.reduce(m, wrong).fleets.jos, null);
  // Jeder seine eigene Flotte (Setup ohne pick)
  const pa = ['elefant', 'nilpferd', 'schaf'], pb = ['panda', 'axolotl', 'reh', 'igel', 'delfin', 'kaefer'];
  const fa = SH.randomFleet(Math.random, pa), fb = SH.randomFleet(Math.random, pb);
  const own = [ev('jos', 'setup', { first: 'jos', fleet: 'eigen' }), ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(fa), m.id) }), ev('jos', 'fleet', { p: 'joh', f: enc(JSON.stringify(fb), m.id) })];
  st = SH.reduce(m, own);
  assert.equal(st.phase, 'play'); assert.ok(st.ownPick);
  assert.deepEqual(SH.idsFor(st, 'jos'), pa); assert.deepEqual(SH.idsFor(st, 'joh'), pb);
  // Flotte mit 14 Feldern wird nicht angenommen
  const bad = SH.randomFleet(Math.random, ['panda', 'axolotl', 'reh', 'igel', 'herz']);
  assert.equal(SH.reduce(m, [own[0], ev('jos', 'fleet', { p: 'jos', f: enc(JSON.stringify(bad), m.id) })]).fleets.jos, null);
  const all2 = [...own];
  for (const pc of fb) for (const [x, y] of SH.cellsOf(pc)) all2.push(ev('jos', 'shot', { x, y }));
  st = SH.reduce(m, all2);
  assert.equal(st.winner, 'jos'); assert.equal(st.sunk.jos.length, 6);
  // Alles versenken → Sieg
  const all = [...evs];
  for (const pc of fh) for (const [x, y] of SH.cellsOf(pc)) all.push(ev('jos', 'shot', { x, y }));
  st = SH.reduce(m, all);
  assert.equal(st.winner, 'jos'); assert.equal(st.sunk.jos.length, 5);
});


test('Pools: groß, gültig, ohne Dopplungen', () => {
  assert.ok(WORDS.length > 3500, `Wörter: ${WORDS.length}`);
  for (const w of WORDS) { const c = cleanWord(w.text); assert.ok(!c.bad.length && c.letters >= 3, `ungültiges Wort: ${w.text}`); }
  assert.equal(new Set(WORDS.map((w) => w.text.toLowerCase())).size, WORDS.length);
  for (const c of WORD_CATS.filter((x) => x.id !== 'all')) assert.ok(wordItems(c.id).length >= 50, `zu wenig Wörter in ${c.id}`);
  assert.ok(CHARS.length > 2000, `Figuren: ${CHARS.length}`);
  assert.equal(new Set(CHARS.map((c) => c.text.toLowerCase())).size, CHARS.length);
  for (const c of CHAR_CATS.filter((x) => x.id !== 'all')) assert.ok(CHARS.filter((x) => x.cat === c.id).length >= 50, `zu wenig Figuren in ${c.id}`);
  assert.ok(QUICK_QUESTIONS.length >= 60);
  for (const g of ['mime', 'draw']) {
    const all = termItems(g);
    assert.ok(all.length > 1000, `${g}: ${all.length}`);
    assert.equal(new Set(all.map((x) => x.text.toLowerCase())).size, all.length);
    assert.ok(all.every((x) => x.text && !/[!~]/.test(x.text) && ['leicht', 'mittel', 'schwer'].includes(x.level)));
    for (const c of termCats(g).filter((x) => x.id !== 'all')) assert.ok(termItems(g, [c.id]).length >= 20, `${g}/${c.id}`);
  }
});

test('Schwierigkeit: jede Stufe gut gefüllt, Zuordnungen passen zum Pool', () => {
  const STUFEN = ['leicht', 'mittel', 'schwer'];
  const count = (list) => Object.fromEntries(STUFEN.map((l) => [l, list.filter((x) => x.level === l).length]));
  for (const g of ['mime', 'draw']) {
    const n = count(termItems(g));
    for (const l of STUFEN) assert.ok(n[l] >= 200, `${g}/${l}: ${n[l]}`);
    for (const l of STUFEN) assert.ok(termItems(g, ['all'], l).every((x) => x.level === l), `${g}/${l} gemischt`);
    const keys = new Set(termItems(g).map((x) => `${x.cat}|${x.text.toLowerCase()}`));
    const miss = curatedEntries(g).filter((e) => !keys.has(`${e.cat}|${e.key}`));
    assert.equal(miss.length, 0, `${g}: unbekannte Zuordnung ${miss.slice(0, 5).map((e) => e.key)}`);
  }
  const nw = count(WORDS);
  for (const l of STUFEN) assert.ok(nw[l] >= 500, `Galgen/${l}: ${nw[l]}`);
  assert.equal(WORDS.find((w) => w.text === 'Fliegender Teppich')?.level, 'schwer');
  const nc = count(CHARS);
  for (const l of STUFEN) assert.ok(nc[l] >= 400, `Figuren/${l}: ${nc[l]}`);
  for (const c of CHAR_CATS.filter((x) => x.id !== 'all')) for (const l of STUFEN) assert.ok(charItems(c.id, l).every((x) => x.level === l), `${c.id}/${l}`);
  assert.equal(CHARS.find((c) => c.text === 'Micky Maus').level, 'leicht');
  assert.equal(CHARS.find((c) => c.text === 'Lumière').level, 'schwer');
  const keys = new Set(CHARS.map((x) => `${x.cat}|${x.text.toLowerCase()}`));
  assert.equal(curatedEntries('whoami').filter((e) => !keys.has(`${e.cat}|${e.key}`)).length, 0);
});

test('Fragekarten: gültig', () => {
  assert.ok(CARDS.length >= 150);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  for (const c of CARDS.filter((x) => x.test)) {
    let yes = 0;
    for (let n = 1; n <= 100; n++) { const r = c.test(n); assert.equal(typeof r, 'boolean', c.id); if (r) yes++; }
    assert.ok(yes > 0 && yes < 100, `Karte ${c.id} streicht nichts`);
  }
});

// ---------------- Cutepresso ----------------
test('Cutepresso: Farben grün/gelb/lila/grau stimmen', () => {
  const sc = (g, a) => CP.score(g.split(' ').map((w) => [...w]), a.split(' ').map((w) => [...w])).map((w) => w.join('')).join(' ');
  assert.equal(sc('ABC CAX', 'CAT ABZ'), 'ypy xyx');
  assert.equal(sc('HALS UBER', 'HALS UBER'), 'gggg gggg');
  assert.equal(sc('EEEE EEEE', 'HALS UBER'), 'xxxx xxgx');   // nur ein E in der Lösung
  assert.equal(sc('SLAH REBU', 'HALS UBER'), 'yyyy yyyy');
  assert.equal(CP.norm('beißen'), 'BEISSEN');
});

test('Cutepresso: Pool, Tagesrätsel, Runden', () => {
  assert.ok(PHRASES.length >= 300);
  assert.equal(new Set(PHRASES.map((x) => x.p.toLowerCase())).size, PHRASES.length);
  assert.ok(PHRASES.every((x) => x.p && x.m && /^[A-ZÄÖÜ ]+$/.test(CP.norm(x.p))));
  for (const l of ['leicht', 'mittel', 'schwer']) assert.ok(PHRASES.filter((x) => CP.levelOf(x.p) === l).length >= 60, l);
  // Tagesrätsel: gleich für beide, verschieden an aufeinanderfolgenden Tagen
  const N = PHRASES.length;
  const days = Array.from({ length: N }, (_, i) => CP.dailyIndex(CP.dayKey(new Date(1970, 0, 1 + 60 * N + i))));  // ein voller Durchgang
  assert.equal(new Set(days).size, PHRASES.length);
  const five = CP.phrasesFor({ seed: 'x', rounds: 5, level: 'schwer' });
  assert.equal(five.length, 5); assert.equal(new Set(five).size, 5);
  assert.ok(five.every((i) => CP.levelOf(PHRASES[i].p) === 'schwer'));
  assert.deepEqual(CP.phrasesFor({ seed: 'x', rounds: 5, level: 'schwer' }), five);
});

test('Cutepresso: Duell – schneller gewinnt, 6 Fehlversuche verlieren', () => {
  let n = 0;
  const ev = (by, ty, d, t) => ({ id: 'e' + ++n, n, by, ty, d, t });
  const meta = { id: 'cp1', mode: 'remote' };
  const evs = [ev('jos', 'setup', { seed: 's', rounds: 3, level: 'leicht', first: 'jos' }, 0)];
  let st = CP.reduce(meta, evs);
  const sol = (r) => st.list[r].words.join('');
  const wrong = (r) => 'E'.repeat(sol(r).length);
  // Runde 1: beide lösen, Johann schneller
  evs.push(ev('jos', 'start', { r: 0 }, 1000), ev('joh', 'start', { r: 0 }, 5000));
  evs.push(ev('jos', 'guess', { r: 0, g: sol(0) }, 40000), ev('joh', 'guess', { r: 0, g: wrong(0) }, 9000), ev('joh', 'guess', { r: 0, g: sol(0) }, 20000));
  st = CP.reduce(meta, evs);
  assert.equal(st.results[0], 'joh');
  // Runde 2: Baby löst, Johann scheitert nach 6 Versuchen
  evs.push(ev('jos', 'start', { r: 1 }, 50000), ev('jos', 'guess', { r: 1, g: sol(1) }, 90000));
  evs.push(ev('joh', 'start', { r: 1 }, 50000));
  for (let i = 0; i < 6; i++) evs.push(ev('joh', 'guess', { r: 1, g: wrong(1) }, 51000 + i));
  evs.push(ev('joh', 'guess', { r: 1, g: sol(1) }, 60000)); // zu spät, wird ignoriert
  st = CP.reduce(meta, evs);
  assert.equal(st.pl.joh[1].status, 'lost'); assert.equal(st.pl.joh[1].guesses.length, 6);
  assert.equal(st.results[1], 'jos');
  // falsche Länge und falsche Runde werden ignoriert
  evs.push(ev('jos', 'guess', { r: 2, g: 'ABC' }, 1), ev('jos', 'guess', { r: 0, g: sol(0) }, 1));
  // Runde 3: beide geben auf → unentschieden, Gesamt 1:1 → unentschieden
  evs.push(ev('jos', 'giveup', { r: 2 }, 100000), ev('joh', 'giveup', { r: 2 }, 100000));
  st = CP.reduce(meta, evs);
  assert.equal(st.results[2], 'draw'); assert.equal(st.phase, 'end'); assert.equal(st.winner, 'draw');
  // Nebeneinander: Reihenfolge wechselt jede Runde
  const c = CP.reduce({ id: 'cp2', mode: 'couch' }, [ev('jos', 'setup', { seed: 't', rounds: 3, level: 'mittel', first: 'joh' }, 0)]);
  assert.deepEqual(CP.couchTurn(c), { r: 0, p: 'joh' });
  assert.deepEqual(CP.orderOf(c, 1), ['jos', 'joh']);
});

test('Cutepresso: sicher grüne Buchstaben fürs Einsetzen', () => {
  const pr = { guesses: ['HXLSABCD', 'QALXEBER'], rows: [[['g', 'x', 'g', 'g'], ['x', 'g', 'x', 'x']], [['x', 'g', 'x', 'x'], ['p', 'x', 'g', 'g']]] };
  assert.equal(CP.knownGreens(pr, 8).map((c) => c || '.').join(''), 'HALS.BER');
  assert.equal(CP.knownGreens({ guesses: [], rows: [] }, 3).join(''), '');
});

// ---------------- Krimi für zwei ----------------
test('Krimi: alle Verweise im Fall sind gültig und jede Spur ist erreichbar', () => {
  const C = KR.CASE;
  const known = (id, where) => assert.ok(C.clues[id], `unbekannte Spur ${id} (${where})`);
  const reach = new Set();
  for (const [rid, r] of Object.entries(C.rooms)) {
    assert.ok(C.floors.some((f) => f.id === r.floor), rid);
    for (const sp of r.spots) {
      (sp.g || []).forEach((g) => { known(g, rid); reach.add(g); });
      (sp.v || []).forEach((v) => v.g.forEach((g) => { known(g, rid); reach.add(g); }));
    }
  }
  const cond = (w, where) => {
    if (!w) return;
    for (const k of ['has', 'nhas', 'teamHas', 'teamNot', 'teamNot2']) if (w[k]) known(w[k], where);
    for (const k of ['hasAny', 'teamAny', 'teamAny2', 'teamNotAny']) (w[k] || []).forEach((x) => known(x, where));
  };
  for (const [pid, pe] of Object.entries(C.people)) {
    assert.ok(C.clues['fp_' + pid], 'Fingerabdruck ' + pid);
    reach.add('fp_' + pid);
    pe.intro.g.forEach((g) => { known(g, pid); reach.add(g); });
    for (const t of pe.topics) { (t.g || []).forEach((g) => { known(g, pid); reach.add(g); }); cond(t.w, pid); }
    for (const sh of pe.show) { sh.c.forEach((g) => known(g, pid)); (sh.g || []).forEach((g) => { known(g, pid); reach.add(g); }); cond(sh.w, pid); }
  }
  for (const [id, c] of Object.entries(C.clues)) { if (c.r) { known(c.r, id); reach.add(c.r); } assert.ok(C.kinds[c.k], id); }
  for (const cb of C.combos) { cb.a.concat(cb.b, [cb.g]).forEach((x) => known(x, 'Erkenntnis')); reach.add(cb.g); }
  for (const h of C.hints) cond(h.w, 'Tipp ' + h.id);
  for (const r of C.recon) assert.ok(C.rooms[r.room], r.room);
  ['tagebuch_klar', 'testament', 'foto_et', 'erpressung', 'fp_treffer', 'a_emil_aussage', 'a_emil_erpressung', 'dienstbuch_seite'].forEach((x) => reach.add(x));
  for (const id of Object.keys(C.clues)) assert.ok(reach.has(id), 'nicht erreichbar: ' + id);
  for (const q of C.questions) assert.ok(q.multi ? q.ok.every((x) => q.opts.some((o) => o.id === x)) : q.opts.some((o) => o.id === q.ok), q.id);
  assert.ok(Object.keys(C.clues).length > 150);
});

function krimi(steps, diff = 'normal') {
  const m = meta('krimi', 'remote');
  const evs = [ev('jos', 'setup', { diff, spuren: 'jos' }), ev('jos', 'ready'), ev('joh', 'ready')];
  for (const s of steps) evs.push(ev(...s));
  return KR.reduce(m, evs);
}
test('Krimi: Uhr, getrennte Akten, Schlösser und Fachgebiete', () => {
  let st = krimi([]);
  assert.equal(st.phase, 'play');
  assert.equal(KR.fmtClock(st.clock), '23:00');
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'leiche' }], ['joh', 'go', { room: 'buero' }]]);
  assert.equal(st.clock, 1380 + 2 + 15);
  assert.ok(KR.has(st, 'jos', 'schluessel') && !KR.has(st, 'joh', 'leiche'));
  assert.equal(st.pos.joh, 'rezeption', 'Büro ohne Schlüssel zu');
  st = krimi([['joh', 'go', { room: 'weinkeller' }], ['joh', 'search', { room: 'weinkeller', spot: 'leiche' }]]);
  assert.equal(st.clock, 1380 + 2 + 23, 'Verhör-Spezialist durchsucht langsamer');
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'unter' }]]);
  assert.ok(!KR.has(st, 'jos', 'uhr'), 'erst die Leiche untersuchen');
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'boden' }], ['jos', 'search', { room: 'weinkeller', spot: 'boden' }]]);
  assert.equal(st.clock, 1380 + 2 + 10, 'dieselbe Stelle nicht doppelt bezahlen');
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'leiche' }], ['jos', 'go', { room: 'buero' }], ['jos', 'go', { room: 'rezeption' }], ['joh', 'go', { room: 'buero' }]]);
  assert.equal(st.pos.joh, 'buero', 'einmal aufgesperrt bleibt offen');
  st = krimi([['jos', 'go', { room: 'hinterhof' }]]);
  assert.equal(st.pos.jos, 'rezeption', 'Hinterhof erst nach dem Sturm');
});
test('Krimi: Emil retten – oder er stirbt um 1 Uhr', () => {
  let st = krimi([['joh', 'go', { room: 'personalgang' }], ['joh', 'search', { room: 'personalgang', spot: 'spiegel' }], ['joh', 'go', { room: 'portiersloge' }], ['joh', 'talk', { who: 'emil' }], ['joh', 'show', { who: 'emil', clue: 'spiegel' }]]);
  assert.ok(st.flags.emilSaved && KR.has(st, 'joh', 'a_emil_aussage'));
  // Warten: zwischen Keller und Erdgeschoss hin und her (je 2 Minuten)
  const wait = (min) => Array.from({ length: Math.ceil(min / 2) }, (_, i) => ['jos', 'go', { room: i % 2 ? 'rezeption' : 'heizraum' }]);
  st = krimi(wait(130));
  assert.ok(st.flags.emilDead && !st.flags.emilFound && st.flags.note);
  st = krimi([...wait(180), ['joh', 'go', { room: 'portiersloge' }], ['joh', 'talk', { who: 'emil' }]]);
  assert.ok(st.flags.emilFound, 'Greta findet ihn um 01:50');
  assert.equal(st.with.joh, null, 'mit Toten redet man nicht');
  st = krimi([['joh', 'go', { room: 'spa' }], ...wait(125)]);
  assert.ok(st.flags.emilSaved && st.flags.falle && KR.has(st, 'joh', 'a_emil_erpressung'), 'Anwesenheit im Spa rettet Emil');
});
test('Krimi: Bluff, Zange, Funk, Werkzeuge, Erkenntnisse', () => {
  let st = krimi([['jos', 'go', { room: 'kaminzimmer' }], ['joh', 'go', { room: 'kaminzimmer' }], ['jos', 'talk', { who: 'viktoria' }], ['joh', 'talk', { who: 'lukas' }], ['jos', 'ask', { who: 'viktoria', topic: 'bluff' }], ['joh', 'ask', { who: 'lukas', topic: 'bluff' }]]);
  assert.ok(KR.has(st, 'jos', 'a_viktoria_wahr') && KR.has(st, 'joh', 'a_lukas_wahr'));
  st = krimi([['jos', 'go', { room: 'kaminzimmer' }], ['jos', 'talk', { who: 'viktoria' }], ['jos', 'ask', { who: 'viktoria', topic: 'bluff' }]]);
  assert.ok(!KR.has(st, 'jos', 'a_viktoria_wahr'), 'Bluff nur, wenn der Partner Lukas verhört');
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'scherben' }], ['jos', 'radio', { clue: 'scherben' }]]);
  assert.ok(!KR.has(st, 'jos', 'x_scherben'));
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'scherben' }], ['jos', 'radio', { clue: 'scherben' }], ['jos', 'search', { room: 'weinkeller', spot: 'boden' }], ['jos', 'search', { room: 'weinkeller', spot: 'leiche' }], ['jos', 'search', { room: 'weinkeller', spot: 'wunde' }]]);
  assert.ok(KR.has(st, 'jos', 'x_scherben'), 'Funk-Antwort nach 30 Minuten');
  st = krimi([['jos', 'go', { room: 'weinkeller' }], ['jos', 'search', { room: 'weinkeller', spot: 'leiche' }], ['jos', 'go', { room: 'buero' }], ['jos', 'search', { room: 'buero', spot: 'schreibtisch' }], ['jos', 'search', { room: 'buero', spot: 'tresor' }], ['jos', 'safe', { code: '111111' }], ['jos', 'cipher', { key: 'Elisabeth' }], ['jos', 'cipher', { key: 'lisl' }], ['jos', 'safe', { code: '120304' }]]);
  assert.ok(KR.has(st, 'jos', 'tagebuch_klar') && KR.has(st, 'jos', 'testament') && KR.has(st, 'jos', 'foto_et'));
  st = krimi([['jos', 'go', { room: 'bibliothek' }], ['jos', 'search', { room: 'bibliothek', spot: 'schach' }], ['joh', 'go', { room: 'kaminzimmer' }], ['joh', 'talk', { who: 'wendt' }],
    ['jos', 'pin', { clue: 'schachprotokoll', x: .2, y: .2 }], ['joh', 'pin', { clue: 'a_wendt_alibi', x: .7, y: .3 }], ['joh', 'pin', { clue: 'leiche', x: .5, y: .5 }], ['jos', 'thread', { a: 'a_wendt_alibi', b: 'schachprotokoll' }]]);
  assert.ok(KR.has(st, 'jos', 'c_luecke') && KR.has(st, 'joh', 'c_luecke'), 'Erkenntnis für beide');
  assert.equal(Object.keys(st.pins).length, 2, 'nur eigene Spuren anpinnen');
});
test('Krimi: Anklage nur gemeinsam, Wertung und Ränge', () => {
  const answers = { taeter: 'wendt', waffe: 'skalpell', zeit: 'b', trick: 'kerze', motiv: 'rache', abdruck: 'wendt', versteck: 'schnee', emil_sah: 'wendt', luegner: ['lukas', 'viktoria'], vater: 'wendt', lawine: 'konrad', sophie: 'presse' };
  const steps = Object.entries(answers).map(([q, v]) => ['jos', 'aset', { q, v }]);
  let st = krimi(steps);
  const v = st.formV;
  st = krimi([...steps, ['jos', 'sign', { v }]]);
  assert.equal(st.phase, 'play', 'eine Unterschrift reicht nicht');
  st = krimi([...steps, ['jos', 'sign', { v }], ['joh', 'aset', { q: 'motiv', v: 'erbe' }], ['joh', 'sign', { v: v + 1 }]]);
  assert.equal(st.phase, 'play', 'Änderung löscht Unterschriften');
  st = krimi([...steps, ['jos', 'sign', { v }], ['joh', 'sign', { v }]]);
  assert.equal(st.phase, 'end');
  assert.equal(st.result.base, st.result.max);
  assert.equal(st.result.rank.id, 'meister');
  st = krimi([...steps, ['joh', 'aset', { q: 'taeter', v: 'marie' }], ['jos', 'sign', { v: v + 1 }], ['joh', 'sign', { v: v + 1 }]]);
  assert.equal(st.result.culprit, false);
  assert.equal(st.result.rank.id, 'falsch');
  assert.equal(KR.label(st), 'Falscher Täter');
});

// ---------------- Krimi Fall 2: „Seid ihr alle da?“ ----------------
import { PUZ as P2PUZ } from '../js/games/krimi/puppe/puzzles.js';
import { SCENES as P2SCENES, whoHas as p2who } from '../js/games/krimi/puppe/logic.js';
function puppe(steps, o = {}) {
  const m = meta('krimi', 'remote');
  const evs = [ev('jos', 'setup', { case: 'puppe', diff: o.diff || 'normal', first: 'jos', seed: o.seed || 'testseed' }), ev('jos', 'ready'), ev('joh', 'ready')];
  for (const s of steps) evs.push(ev(...s));
  return KR.reduce(m, evs);
}
function puppeRun(choices = {}) {
  const m = meta('krimi', 'remote');
  const evs = [ev('jos', 'setup', { case: 'puppe', diff: choices.diff || 'normal', first: 'jos', seed: choices.seed || 's1' }), ev('jos', 'ready'), ev('joh', 'ready')];
  let st = KR.reduce(m, evs);
  for (let g = 0; g < 90 && st.phase === 'play'; g++) {
    const sc = P2SCENES[st.scene];
    if (sc.kind === 'puzzle' && st.sub === 'play') for (const x of P2PUZ[sc.id].auto(st.specs[st.scene])) evs.push(ev(p2who(st, x.role), 'act', { s: st.scene, ...x.d }));
    else if (sc.kind === 'puzzle' || sc.kind === 'reveal' || (sc.kind === 'faden' && st.sub === 'done')) evs.push(ev('jos', 'next', { s: st.scene }), ev('joh', 'next', { s: st.scene }));
    else if (sc.kind === 'faden') { const v = choices[sc.guest] || 'hold'; evs.push(ev('jos', 'vote', { s: st.scene, v }), ev('joh', 'vote', { s: st.scene, v })); }
    else if (sc.kind === 'tribunal') { const v = ['brandl', 'haslinger', 'gerda', choices.feuer || 'tobias'][st.trib.q]; evs.push(ev('jos', 'pick', { q: st.trib.q, v }), ev('joh', 'pick', { q: st.trib.q, v })); }
    else if (sc.kind === 'finale') {
      const f = st.fin.step;
      if (f === 'twist' || f === 'read') evs.push(ev('jos', 'next', { s: st.scene }), ev('joh', 'next', { s: st.scene }));
      else if (f === 'seam') evs.push(ev('joh', 'seam'));
      else if (f === 'letter') evs.push(ev('jos', 'vote', { s: st.scene, v: choices.letter || 'lesen' }), ev('joh', 'vote', { s: st.scene, v: choices.letter || 'lesen' }));
      else if (f === 'pull') evs.push(ev('jos', 'hold', { on: true }), ev('joh', 'hold', { on: true }), ev('jos', 'pullok'));
    }
    st = KR.reduce(m, evs);
  }
  return st;
}
test('Krimi 2: alle Rätsel sind für viele Seeds lösbar', () => {
  for (let i = 0; i < 120; i++) for (const diff of ['normal', 'hart']) {
    const r = (id) => makeRng(`${diff}:${id}:${i}`);
    const dre = P2PUZ.drehbuehne.gen(r('d'), diff);
    assert.ok(dre.holes.length > 5 && P2PUZ.drehbuehne.solve(dre, P2PUZ.drehbuehne.init(dre)), 'Drehbühne lösbar ' + i);
    const bl = P2PUZ.blutspur.gen(r('b'), diff);
    assert.ok(bl.drops.length >= 4 && !P2PUZ.blutspur.isMark(bl, bl.origin), 'Blutspur ' + i);
    const ma = P2PUZ.marionette.gen(r('m'), diff);
    assert.ok(ma.danger.every((x) => ma.target[x.li] !== x.lv && x.lv > 0), 'Marionette ' + i);
    const sc = P2PUZ.schatten.gen(r('s'), diff);
    const solved = P2PUZ.schatten.lines(sc, { rot: sc.want });
    assert.equal(solved.length, sc.base.flat().length);
    assert.ok(sc.want.some((w) => w), 'Schatten nicht schon gelöst');
  }
});
test('Krimi 2: Fallen kosten Blut, Uhr pausiert zwischen den Szenen', () => {
  let st = puppe([]);
  assert.equal(st.caseId, 'puppe');
  assert.equal(st.phase, 'play');
  const sp = st.specs[0];
  const bad = sp.danger[0];
  const c = sp.map.indexOf(['lh', 'rh', 'lf', 'rf'][bad.li]);
  st = puppe([['joh', 'act', { s: 0, k: 'set', c, v: bad.lv }]]);
  assert.equal(st.blood.jos, 4.5, 'Sichel trifft die Marionette');
  st = puppe([['jos', 'act', { s: 0, k: 'set', c, v: bad.lv }]]);
  assert.equal(st.blood.jos, 5, 'nur die Rolle am Spielkreuz darf Fäden ziehen');
  const steps = P2PUZ.marionette.auto(sp).map((x) => [x.role === 'puppe' ? 'jos' : 'joh', 'act', { s: 0, ...x.d }]);
  st = puppe(steps);
  assert.equal(st.sub, 'done');
  assert.ok(!st.runT, 'Uhr steht nach dem Lösen');
  assert.ok(st.docs.jos.includes('theaterzettel') && st.docs.joh.includes('zeitung'));
  st = puppe([...steps, ['jos', 'next', { s: 0 }]]);
  assert.equal(st.scene, 0, 'beide müssen weiter drücken');
  st = puppe([...steps, ['jos', 'next', { s: 0 }], ['joh', 'next', { s: 0 }]]);
  assert.equal(st.scene, 1);
  assert.ok(st.runT, 'Uhr läuft im nächsten Rätsel');
  st = puppe([...steps, ['jos', 'hint', { s: 0, n: 1 }]]);
  assert.equal(st.blood.jos, 5, 'nach dem Lösen keine Tipps mehr');
  st = puppe([['joh', 'hint', { s: 0, n: 1 }], ['jos', 'hint', { s: 0, n: 1 }]]);
  assert.equal(st.blood.joh + st.blood.jos, 9.5, 'Tipp kostet einmal Blut');
  st = puppe([['jos', 'donate']]);
  assert.equal(st.blood.jos, 5, 'Spenden nur, wenn der andere weniger hat');
});
test('Krimi 2: Enden je nach Entscheidung', () => {
  let st = puppeRun();
  assert.equal(st.ending, 'vorhang');
  assert.equal(st.result.stars, 3);
  assert.equal(Object.values(st.guests).filter((g) => g === 'alive').length, 3);
  assert.equal(KR.label(st).startsWith('Überlebt'), true);
  st = puppeRun({ haslinger: 'cut', gerda: 'cut' });
  assert.equal(st.guests.haslinger, 'dead');
  assert.equal(st.result.stars, 2);
  st = puppeRun({ feuer: 'brandl' });
  assert.equal(st.ending, 'applaus');
  assert.ok(Object.values(st.guests).every((g) => g === 'crushed'));
  st = puppeRun({ letter: 'reissen' });
  assert.equal(st.ending, 'applaus');
  st = puppeRun({ feuer: 'anton' });
  assert.equal(st.ending, 'blut', 'immer wieder das falsche Urteil: ihr verblutet');
  assert.equal(st.result.stars, 0);
});

// ---------- Blind-Rangliste ----------
test('Blind-Rangliste: gültige Plätze und Steckenbleiben', () => {
  assert.deepEqual(BL.validSlots([null, null, null], 50), [0, 1, 2]);
  assert.deepEqual(BL.validSlots([null, 40, null, 80, null], 60), [2]);
  assert.deepEqual(BL.validSlots([null, 40, null, 80, null], 10), [0]);
  assert.deepEqual(BL.validSlots([30, 40, null, 80, 90], 95), []);
  const seq = BL.sequence('abc', 0, 10);
  assert.equal(new Set(seq).size, 10);
  assert.deepEqual(seq, BL.sequence('abc', 0, 10), 'gleicher Startwert → gleiche Zahlen');
  assert.notDeepEqual(seq, BL.sequence('abc', 1, 10));
});

// Legt jede Zahl auf den passenden Platz (proportional) – wie ein vernünftiger Mensch
const smart = (board, n) => {
  const v = BL.validSlots(board, n);
  const want = Math.round(((n - 1) / 99) * (board.length - 1));
  return v.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a), v[0]);
};
test('Blind-Rangliste: Nebeneinander abwechselnd, Runden, Gewinner', () => {
  const m = meta('blind');
  const evs = [ev('jos', 'setup', { slots: 5, rounds: 3, seed: 'x1', first: 'joh' })];
  let st = BL.reduce(m, evs);
  assert.equal(st.phase, 'play');
  assert.equal(st.turn, 'joh', 'joh fängt an');
  assert.equal(BL.current(st, 'jos'), BL.current(st, 'joh'), 'beide bekommen dieselbe Zahl');
  // falscher Spieler wird ignoriert
  st = BL.reduce(m, [...evs, ev('jos', 'place', { p: 'jos', r: 0, k: 0, slot: 0 })]);
  assert.equal(st.P.jos.k, 0);
  let guard = 0;
  while (st.phase === 'play' && guard++ < 200) {
    const q = st.turn, P = st.P[q];
    const n = BL.current(st, q);
    evs.push(ev(q, 'place', { p: q, r: P.r, k: P.k, slot: smart(P.board, n) }));
    st = BL.reduce(m, evs);
    if (st.phase === 'play') assert.ok(Math.abs(st.P.jos.r - st.P.joh.r) <= 1, 'Runden laufen gemeinsam');
  }
  assert.equal(st.phase, 'end');
  assert.equal(st.P.jos.hist.length, 3);
  assert.equal(st.P.jos.total, st.P.jos.hist.reduce((a, h) => a + h.placed, 0));
  assert.deepEqual(st.P.jos.hist, st.P.joh.hist, 'gleiche Strategie, gleiche Zahlen → gleiches Ergebnis');
  assert.equal(st.winner, 'draw');
  // Rückgängig nimmt den letzten Zug zurück
  const last = evs.at(-1);
  st = BL.reduce(m, [...evs, ev('jos', 'undo', { id: last.id })]);
  assert.equal(st.phase, 'play');
});

test('Blind-Rangliste: weit weg spielt jeder für sich', () => {
  const m = meta('blind', 'remote');
  const evs = [ev('jos', 'setup', { slots: 7, rounds: 1, seed: 'r9', first: 'jos' })];
  let st = BL.reduce(m, evs);
  // jos legt absichtlich schlecht: alles nach oben → steckt schnell fest
  while (!st.P.jos.finished) {
    const P = st.P.jos;
    evs.push(ev('jos', 'place', { r: P.r, k: P.k, slot: BL.validSlots(P.board, BL.current(st, 'jos'))[0] }));
    st = BL.reduce(m, evs);
  }
  assert.equal(st.phase, 'play', 'joh ist noch nicht fertig');
  assert.equal(BL.todo(st, 'jos'), null);
  assert.equal(BL.todo(st, 'joh'), 'Zahlen einsortieren');
  // doppelt geschicktes Ereignis (gleiches k) zählt nur einmal
  const n0 = BL.current(st, 'joh');
  evs.push(ev('joh', 'place', { r: 0, k: 0, slot: smart(st.P.joh.board, n0) }));
  evs.push(ev('joh', 'place', { r: 0, k: 0, slot: 0 }));
  st = BL.reduce(m, evs);
  assert.equal(st.P.joh.k, 1);
  while (!st.P.joh.finished) {
    const P = st.P.joh;
    evs.push(ev('joh', 'place', { r: P.r, k: P.k, slot: smart(P.board, BL.current(st, 'joh')) }));
    st = BL.reduce(m, evs);
  }
  assert.equal(st.phase, 'end');
  assert.ok(st.P.joh.total >= st.P.jos.total);
  assert.ok(BL.endLine(st).length > 5);
});

// ---------- Blind-Rangliste: Themen ----------
test('Blind-Themen: viele Begriffe, keine doppelten, Filme mit Wertung', () => {
  for (const [id, t] of Object.entries(BL_WORDS)) {
    assert.ok(t.items.length >= 50, `${id} hat nur ${t.items.length} Begriffe`);
    const low = t.items.map((x) => x.toLowerCase());
    assert.equal(new Set(low).size, low.length, `${id} hat doppelte Begriffe`);
    assert.ok(t.items.every((x) => x.length <= 40 && !x.includes('|')), `${id}: Begriff zu lang`);
  }
  for (const [id, list] of Object.entries(MEDIA)) {
    assert.ok(list.length >= 80, `${id} hat nur ${list.length} Titel`);
    assert.ok(list.every((x) => Number.isFinite(parseItem(x).v)), `${id}: Titel ohne Wertung`);
  }
  assert.ok(TOPICS.length >= 40);
  assert.equal(new Set(TOPICS.map((t) => t.id)).size, TOPICS.length);
  assert.ok(SURPRISE.length >= 30);
});

test('Blind-Themen: Ziehen ist für beide gleich, ohne Doppel, Wertungen verschieden', () => {
  const T = topicById('film-hits');
  const a = topicSets(T, 10, 3, 'seed1', 'score'), b = topicSets(T, 10, 3, 'seed1', 'score');
  assert.deepEqual(a, b);
  for (const set of a) {
    assert.equal(set.items.length, 10);
    assert.equal(new Set(set.items.map((x) => x.t)).size, 10);
    assert.equal(new Set(set.items.map((x) => x.v)).size, 10, 'gleiche Wertung in einer Runde');
  }
  const seen = a.flatMap((x) => x.items.map((i) => i.t));
  assert.equal(new Set(seen).size, 30, 'Wiederholung über die Runden');
  // kleiner Vorrat: Runden füllen sich trotzdem
  const small = deal([{ t: 'A' }, { t: 'B' }, { t: 'C' }, { t: 'D' }, { t: 'E' }], 5, 3, 'x');
  assert.ok(small.every((r) => r.length === 5 && new Set(r.map((x) => x.t)).size === 5));
  const z = topicSets(topicById('zufall'), 7, 3, 'abc', 'taste');
  assert.equal(new Set(z.map((x) => x.name)).size, 3, 'Überraschung: jede Runde ein anderes Thema');
});

test('Blind-Themen: Ähnlichkeit und Wertung richtig berechnet', () => {
  assert.deepEqual(BL.similarity([0, 1, 2, 3, 4], [0, 1, 2, 3, 4]), { pct: 100, same: 5 });
  assert.deepEqual(BL.similarity([0, 1, 2, 3, 4], [4, 3, 2, 1, 0]), { pct: 0, same: 1 });
  assert.equal(BL.similarity([0, 1, 2, 3], [1, 0, 2, 3]).pct, 75);
  const items = [{ t: 'a', v: 7 }, { t: 'b', v: 9 }, { t: 'c', v: 8 }, { t: 'd', v: 8 }];
  assert.deepEqual(BL.truthRanges(items), [{ lo: 3, hi: 3 }, { lo: 0, hi: 0 }, { lo: 1, hi: 2 }, { lo: 1, hi: 2 }]);
  assert.deepEqual(BL.scoreBoard([1, 3, 2, 0], items), { pct: 100, hits: 4 }); // b, d, c, a – gleiche Wertung darf tauschen
  assert.deepEqual(BL.scoreBoard([0, 2, 3, 1], items), { pct: 25, hits: 2 });
  assert.equal(BL.simTitle('taste', 95), 'Seelenverwandt!');
  assert.equal(BL.simTitle('guess', 10), 'Wer bist du nochmal?');
});

const blSets = (n, rounds, withV = false) => Array.from({ length: rounds }, (_, r) => ({
  name: 'Test', top: 'Oben', bot: 'Unten',
  items: Array.from({ length: n }, (_, i) => ({ t: `R${r}-${i}`, ...(withV ? { v: 9 - i * .5 } : {}) })),
}));
const blPlay = (meta, evs, pick = (P) => P.board.findIndex((x) => x == null)) => {
  let st = BL.reduce(meta, evs);
  for (let guard = 0; st.phase === 'play' && guard < 200; guard++) {
    const q = meta.mode === 'couch' ? st.turn : (st.P.jos.finished ? 'joh' : 'jos');
    const P = st.P[q];
    evs.push(ev(q, 'place', { p: q, r: P.r, k: P.k, slot: pick(P, q) }));
    st = BL.reduce(meta, evs);
  }
  return st;
};

test('Blind-Themen: Nebeneinander erst ganz einer, dann der andere; Runden wechseln den Anfang', () => {
  const meta = { id: 't1', mode: 'couch' };
  const evs = [ev('jos', 'setup', { topic: 'essen', kind: 'taste', slots: 5, rounds: 3, first: 'joh', sets: blSets(5, 3) })];
  let st = BL.reduce(meta, evs);
  assert.equal(st.topic, true); assert.equal(st.turn, 'joh');
  const order = [];
  while (st.phase === 'play') {
    const q = st.turn, P = st.P[q];
    order.push(q[2]);
    evs.push(ev(q, 'place', { p: q, r: P.r, k: P.k, slot: P.board.findIndex((x) => x == null) }));
    st = BL.reduce(meta, evs);
  }
  assert.equal(order.join(''), 'hhhhhsssss' + 'ssssshhhhh' + 'hhhhhsssss');
  assert.equal(st.res.length, 3);
  assert.equal(st.sim, 100);
  assert.equal(st.winner, null);
  assert.match(BL.label(st), /100 %/);
  // falscher Spieler oder belegter Platz zählt nicht
  const evs2 = [ev('jos', 'setup', { topic: 'essen', kind: 'taste', slots: 5, rounds: 1, first: 'jos', sets: blSets(5, 1) })];
  evs2.push(ev('joh', 'place', { p: 'joh', r: 0, k: 0, slot: 0 }));
  assert.equal(BL.reduce(meta, evs2).P.joh.k, 0);
  evs2.push(ev('jos', 'place', { p: 'jos', r: 0, k: 0, slot: 2 }));
  evs2.push(ev('jos', 'place', { p: 'jos', r: 0, k: 1, slot: 2 }));
  assert.equal(BL.reduce(meta, evs2).P.jos.k, 1);
  // Rückgängig
  const last = evs2[evs2.length - 2];
  evs2.push(ev('jos', 'undo', { id: last.id }));
  assert.equal(BL.reduce(meta, evs2).P.jos.k, 0);
});

test('Blind-Themen: Erraten und Wertung', () => {
  const meta = { id: 't2', mode: 'couch' };
  // Erraten: wer zuerst sortiert, wird pro Runde Vorgabe; Rater kopiert genau → 100 %
  const evs = [ev('jos', 'setup', { topic: 'tier', kind: 'guess', slots: 5, rounds: 3, first: 'jos', sets: blSets(5, 3) })];
  const st = blPlay(meta, evs, (P) => [4, 0, 3, 1, 2][P.k]);
  assert.equal(st.kind, 'guess');
  assert.deepEqual(st.res.map((x) => x.ranker), ['jos', 'joh', 'jos']);
  assert.equal(st.sim, 100);
  assert.match(BL.endLine(st), /Gedankenleser/);
  // Wertung: jos legt richtig (Wertung fällt mit dem Index), joh genau verkehrt
  const evs2 = [ev('jos', 'setup', { topic: 'film-hits', kind: 'score', slots: 5, rounds: 1, first: 'jos', sets: blSets(5, 1, true) })];
  const st2 = blPlay(meta, evs2, (P, q) => (q === 'jos' ? P.k : 4 - P.k));
  assert.equal(st2.acc.jos, 100); assert.equal(st2.acc.joh, 0);
  assert.equal(st2.hits.jos, 5);
  assert.equal(st2.winner, 'jos');
  // Wertung ohne Zahlen → wird zu „Vergleichen“
  const st3 = BL.reduce(meta, [ev('jos', 'setup', { topic: 'film-hits', kind: 'score', slots: 5, rounds: 1, first: 'jos', sets: blSets(5, 1) })]);
  assert.equal(st3.kind, 'taste');
  // kaputte Einstellungen → beendet statt Absturz
  const st4 = BL.reduce(meta, [ev('jos', 'setup', { topic: 'essen', kind: 'taste', slots: 5, rounds: 3, first: 'jos', sets: blSets(4, 3) })]);
  assert.equal(st4.phase, 'end'); assert.equal(st4.aborted, true);
});

test('Blind-Rangliste allein: nur eine Leiter, kein Sieger', () => {
  const m = meta('blind');
  const evs = [ev('joh', 'setup', { slots: 5, rounds: 3, seed: 'x1', first: 'joh', solo: 'joh' })];
  let st = BL.reduce(m, evs);
  assert.equal(st.solo, 'joh');
  assert.equal(st.turn, 'joh');
  assert.equal(st.P.jos.finished, true, 'der andere spielt nicht mit');
  let guard = 0;
  while (st.phase === 'play' && guard++ < 200) {
    assert.equal(st.turn, 'joh', 'immer derselbe ist dran');
    const P = st.P.joh;
    evs.push(ev('joh', 'place', { p: 'joh', r: P.r, k: P.k, slot: smart(P.board, BL.current(st, 'joh')) }));
    st = BL.reduce(m, evs);
    if (st.phase === 'play') assert.equal(st.round, st.P.joh.r);
  }
  assert.equal(st.phase, 'end');
  assert.equal(st.winner, null, 'allein gibt es keinen Sieger (zählt nicht in die Bilanz)');
  assert.equal(st.P.joh.hist.length, 3);
  assert.match(BL.endLine(st), /von 15 Zahlen/);
  // Weit weg gibt es kein Allein
  assert.equal(BL.reduce({ ...m, mode: 'remote' }, [evs[0]]).solo, null);
});

test('Blind-Themen allein: Meine Liste und Wertung', () => {
  const meta = { id: 't3', mode: 'couch' };
  const evs = [ev('jos', 'setup', { topic: 'essen', kind: 'guess', slots: 5, rounds: 3, first: 'joh', solo: 'jos', sets: blSets(5, 3) })];
  const st = blPlay(meta, evs, (P) => P.k);
  assert.equal(st.kind, 'taste', 'Erraten geht allein nicht');
  assert.equal(st.phase, 'end');
  assert.equal(st.res.length, 3);
  assert.equal(st.winner, null);
  assert.equal(st.P.jos.hist.length, 3); assert.equal(st.P.joh.hist.length, 0);
  assert.match(BL.endLine(st), /Rangliste/);
  const evs2 = [ev('jos', 'setup', { topic: 'film-hits', kind: 'score', slots: 5, rounds: 1, first: 'jos', solo: 'joh', sets: blSets(5, 1, true) })];
  const st2 = blPlay(meta, evs2, (P) => P.k);
  assert.equal(st2.acc.joh, 100); assert.equal(st2.hits.joh, 5);
  assert.equal(st2.winner, null);
  assert.match(BL.endLine(st2), /100 %/);
});

test('Blind-Themen: weit weg sortiert jeder gleichzeitig', () => {
  const meta = { id: 't3', mode: 'remote' };
  const evs = [ev('jos', 'setup', { topic: 'essen', kind: 'taste', slots: 5, rounds: 1, first: 'jos', sets: blSets(5, 1) })];
  for (let k = 0; k < 5; k++) {
    evs.push(ev('joh', 'place', { r: 0, k, slot: 4 - k }));
    evs.push(ev('jos', 'place', { r: 0, k, slot: k }));
  }
  const st = BL.reduce(meta, evs);
  assert.equal(st.phase, 'end');
  assert.equal(st.res[0].pct, 0);
  assert.equal(st.res[0].same, 1);
  assert.equal(BL.todo(st, 'jos'), null);
});

test('Blind-Themen: gesehene Titel aus Soulwatch lesen', () => {
  const state = { v: 2, lists: {
    both: { done: [{ id: 'a' }, { id: 'b' }] },
    jos: { done: [{ id: 'a', via: 'both' }, { id: 'c' }, { id: 'd' }] },
    joh: { done: [{ id: 'b', via: 'both' }, { id: 'd' }, { id: 'e' }] },
  } };
  const w = Object.fromEntries(watched(state).map((x) => [x.id, x]));
  assert.deepEqual(Object.keys(w).sort(), ['a', 'b', 'c', 'd', 'e']);
  assert.equal(w.a.tog, true); assert.equal(w.c.tog, false); assert.equal(w.d.tog, true); assert.equal(w.e.joh, true);
  assert.deepEqual(watched({ done: ['x', { id: 'y' }] }).map((x) => x.id), ['x', 'y']);
  assert.deepEqual(watched(null), []);
});

// ---------- Gleiches Wort ----------
test('Gleiches Wort: Vergleich', () => {
  assert.equal(ME.sameWord('Eisbär', 'eisbaer'), 'close');
  assert.equal(ME.sameWord('Eis-Bär', 'Eisbär'), 'exact');
  assert.equal(ME.sameWord('Der Mond', 'mond'), 'exact');
  assert.equal(ME.sameWord('Katze', 'Katzen'), 'close');
  assert.equal(ME.sameWord('Hund', 'Mund'), null, 'kurze Wörter: kein Tippfehler-Bonus');
  assert.equal(ME.sameWord('Sonne', 'Mond'), null);
});

test('Gleiches Wort: Nebeneinander bis zum Treffer', () => {
  const m = meta('meld');
  const evs = [ev('jos', 'setup', {}), ev('jos', 'pair', { r: 0, jos: 'Sonne', joh: 'Meer' })];
  let st = ME.reduce(m, evs);
  assert.equal(st.rounds.length, 1);
  assert.equal(st.phase, 'play');
  assert.ok(ME.used(st, 'sonne'));
  evs.push(ev('jos', 'pair', { r: 0, jos: 'x', joh: 'y' }));
  st = ME.reduce(m, evs);
  assert.equal(st.rounds.length, 1, 'falsche Runde wird ignoriert');
  evs.push(ev('jos', 'pair', { r: 1, jos: 'Strand', joh: 'Urlaub' }));
  evs.push(ev('jos', 'pair', { r: 2, jos: 'Ferien', joh: 'ferien' }));
  st = ME.reduce(m, evs);
  assert.equal(st.phase, 'end');
  assert.equal(st.won, true);
  assert.equal(st.winner, null, 'gemeinsames Spiel, kein Gewinner für die Bilanz');
  assert.equal(ME.label(st), 'Geschafft in 3 Runden');
});

test('Gleiches Wort: weit weg geheim, „Das zählt!“ und Aufgeben', () => {
  const m = meta('meld', 'remote');
  const evs = [ev('jos', 'setup', {}), ev('jos', 'word', { r: 0, w: enc('Pizza', m.id) })];
  let st = ME.reduce(m, evs);
  assert.equal(st.cur.jos, 'Pizza');
  assert.equal(st.rounds.length, 0);
  assert.equal(ME.todo(st, 'jos'), null);
  assert.equal(ME.todo(st, 'joh'), 'Dein Wort');
  evs.push(ev('joh', 'word', { r: 0, w: enc('Pasta', m.id) }));
  st = ME.reduce(m, evs);
  assert.equal(st.rounds.length, 1);
  assert.equal(st.rounds[0].same, null);
  evs.push(ev('jos', 'word', { r: 1, w: enc('Italien', m.id) }), ev('joh', 'word', { r: 1, w: enc('Italiener', m.id) }));
  st = ME.reduce(m, evs);
  assert.equal(st.rounds[1].same, 'close');
  assert.equal(st.phase, 'play');
  evs.push(ev('joh', 'judge', { r: 1 }));
  st = ME.reduce(m, evs);
  assert.equal(st.won, true);
  assert.equal(st.phase, 'end');
  const g = ME.reduce(m, [ev('jos', 'setup', {}), ev('joh', 'giveup', {})]);
  assert.equal(g.gaveUp, true);
  assert.equal(g.won, false);
});

// ---------- Gleiche Welle ----------
test('Gleiche Welle: Punkte, Rollen, Bewertung', () => {
  assert.equal(WV.points(50, 53), 4);
  assert.equal(WV.points(50, 40), 3);
  assert.equal(WV.points(50, 67), 2);
  assert.equal(WV.points(50, 68), 0);
  assert.ok(PAIRS.length >= 80);
  assert.ok(PAIRS.every((p) => p.length === 2 && p[0] && p[1]));
  const m = meta('wave', 'remote');
  const evs = [ev('jos', 'setup', { rounds: 4, seed: 's1', first: 'joh' })];
  let st = WV.reduce(m, evs);
  assert.equal(st.psychic, 'joh');
  assert.equal(WV.todo(st, 'joh'), 'Hinweis geben');
  assert.equal(WV.todo(st, 'jos'), null);
  const c0 = st.card, t0 = st.target;
  evs.push(ev('jos', 'card', { r: 0 }));
  st = WV.reduce(m, evs);
  assert.equal(st.card, c0, 'nur der Hellseher darf eine andere Karte ziehen');
  evs.push(ev('joh', 'card', { r: 0 }), ev('joh', 'card', { r: 0 }), ev('joh', 'card', { r: 0 }));
  st = WV.reduce(m, evs);
  assert.equal(st.rerolls, WV.REROLLS, 'höchstens zwei andere Karten');
  assert.ok(st.card !== c0 || st.target !== t0);
  evs.push(ev('jos', 'guess', { r: 0, v: 10 }));
  assert.equal(WV.reduce(m, evs).results.length, 0, 'ohne Hinweis kein Tipp');
  evs.push(ev('joh', 'clue', { r: 0, text: '  Pinguin  ' }));
  st = WV.reduce(m, evs);
  assert.equal(st.clue, 'Pinguin');
  evs.push(ev('jos', 'guess', { r: 0, v: st.target }));
  st = WV.reduce(m, evs);
  assert.equal(st.results[0].pts, 4);
  assert.equal(st.psychic, 'jos', 'Rollen wechseln');
  for (let r = 1; r < 4; r++) {
    evs.push(ev(st.psychic, 'clue', { r, text: 'Hinweis' }), ev(st.guesser, 'guess', { r, v: 0 }));
    st = WV.reduce(m, evs);
  }
  assert.equal(st.phase, 'end');
  assert.equal(st.max, 16);
  assert.equal(st.winner, null);
  assert.equal(WV.rating(16, 16).title, 'Gedankenleser!');
  assert.equal(WV.rating(0, 16).title, 'Funkstille');
  assert.ok(WV.label(st).includes('von 16'));
});

// ---------- Super-Tic-Tac-Toe ----------
test('Super-Tic-Tac-Toe: Zwangsfeld, kleines Feld gewinnen, freie Wahl', () => {
  const m = meta('ttt');
  const evs = [ev('jos', 'setup', { first: 'jos' })];
  const mv = (b, c) => { evs.push(ev('jos', 'move', { b, c })); return TT.reduce(m, evs); };
  let st = TT.reduce(m, evs);
  assert.equal(st.force, null);
  st = mv(4, 0);
  assert.equal(st.turn, 'joh');
  assert.equal(st.force, 0);
  st = mv(4, 1);
  assert.equal(st.cells[4][1], null, 'falsches Feld wird ignoriert');
  // jos gewinnt das mittlere Feld mit 4/0, 4/3, 4/6
  st = mv(0, 4);
  assert.equal(st.force, 4);
  st = mv(4, 3); st = mv(3, 4); st = mv(4, 6);
  assert.equal(st.boards[4], 'jos');
  assert.equal(st.won.jos, 1);
  assert.equal(st.lines[4], 3);
  assert.equal(st.force, 6);
  st = mv(6, 4);
  assert.equal(st.force, null, 'Mittelfeld entschieden → freie Wahl');
  assert.ok(TT.legal(st, 2, 2));
  assert.ok(!TT.legal(st, 4, 2));
});

test('Super-Tic-Tac-Toe: weit weg nur wer dran ist, Rückgängig', () => {
  const m = meta('ttt', 'remote');
  const evs = [ev('jos', 'setup', { first: 'jos' }), ev('joh', 'move', { b: 0, c: 0 })];
  assert.equal(TT.reduce(m, evs).moves, 0, 'joh ist nicht dran');
  const c = TT.reduce(meta('ttt'), [ev('jos', 'setup', { first: 'joh' }), ev('jos', 'move', { b: 4, c: 4 })]);
  assert.equal(c.cells[4][4], 'joh', 'Nebeneinander setzt, wer dran ist');
  const u = TT.reduce(meta('ttt'), [ev('jos', 'setup', { first: 'jos' }), { ...ev('jos', 'move', { b: 4, c: 4 }), id: 'm1' }, ev('jos', 'undo', { id: 'm1' })]);
  assert.equal(u.moves, 0);
  assert.equal(u.turn, 'jos');
});

test('Super-Tic-Tac-Toe: 300 Zufallspartien enden sauber', () => {
  const rng = makeRng('ttt-sim');
  const ends = { line: 0, count: 0 };
  for (let g = 0; g < 300; g++) {
    const m = meta('ttt', 'remote');
    const evs = [ev('jos', 'setup', { first: g % 2 ? 'joh' : 'jos' })];
    let st = TT.reduce(m, evs);
    let guard = 0;
    while (st.phase === 'play' && guard++ < 90) {
      const opts = [];
      for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) if (TT.legal(st, b, c)) opts.push([b, c]);
      assert.ok(opts.length, 'es gibt immer einen erlaubten Zug');
      const [b, c] = rng.pick(opts);
      evs.push(ev(st.turn, 'move', { b, c }));
      st = TT.reduce(m, evs);
    }
    assert.equal(st.phase, 'end');
    if (st.line != null) { ends.line++; assert.equal(TT.lineOf(st.boards, st.winner), st.line); }
    else { ends.count++; assert.ok(st.boards.every(Boolean)); }
    assert.equal(st.won.jos, st.boards.filter((x) => x === 'jos').length);
  }
  assert.ok(ends.line > 0 && ends.count > 0, JSON.stringify(ends));
});

test('Super-Tic-Tac-Toe: Gewinnlinie im großen Feld', () => {
  // Direkt: drei kleine Felder in einer Reihe für jos → Sieg
  const st = TT.reduce(meta('ttt'), [ev('jos', 'setup', { first: 'jos' })]);
  st.boards = ['jos', 'jos', null, null, null, null, null, null, null];
  assert.equal(TT.lineOf(st.boards, 'jos'), null);
  st.boards[2] = 'jos';
  assert.equal(TT.lineOf(st.boards, 'jos'), 0);
  assert.equal(TT.lineOf(['draw', 'draw', 'draw', null, null, null, null, null, null], 'jos'), null);
});

test('Himmelhüpfer: Tages-Hürde 100, 150, 200 … und jede Hürde zählt nur einmal', () => {
  assert.deepEqual([0, 1, 2, 3, 10].map(JD.hurdleAt), [100, 150, 200, 250, 600]);
  // ein Lauf schafft alle Hürden bis zu seiner Höhe – heute noch nichts geholt
  assert.deepEqual(JD.cleared(99, 0), []);
  assert.deepEqual(JD.cleared(100, 0), [100]);
  assert.deepEqual(JD.cleared(230, 0), [100, 150, 200]);
  // mit 3 Punkten heute liegt die Hürde bei 250 m: 240 m reichen nicht, 260 m schon
  assert.deepEqual(JD.cleared(240, 3), []);
  assert.deepEqual(JD.cleared(260, 3), [250]);
  // Punkte heute aus der Bilanz zählen: nur eigene, nur heute, doppelte IDs (vom anderen Handy) nur einmal
  const day = '2026-12-06';
  const rec = (p, d, n) => ({ id: JD.pointId(p, d, n), game: 'jump', winner: p, ts: 1 });
  const list = [rec('jos', day, 0), rec('jos', day, 1), rec('jos', day, 1), rec('joh', day, 0), rec('jos', '2026-12-05', 0), rec('jos', '2026-12-05', 1),
    { id: 'abc', game: 'ttt', winner: 'jos', ts: 1 }, null];
  assert.equal(JD.pointsToday(list, 'jos', day), 2);
  assert.equal(JD.pointsToday(list, 'joh', day), 1);
  assert.equal(JD.pointsToday(list, 'jos', '2026-12-07'), 0); // neuer Tag: wieder ab 100 m
  assert.equal(JD.hurdleAt(JD.pointsToday(list, 'jos', '2026-12-07')), 100);
  assert.equal(JD.dayKey(new Date(2026, 11, 6, 23, 59)), '2026-12-06');
});

test('Himmelhüpfer: Der Himmel kommt aus dem Startwert und jeder Sprung ist schaffbar', () => {
  const a = makeWorld('gleich'), b = makeWorld('gleich'), c = makeWorld('anders');
  a.ensure(800 * U); b.ensure(800 * U); c.ensure(800 * U);
  const sig = (w) => w.plats.slice(0, 300).map((p) => `${p.kind}${p.x.toFixed(2)}/${p.y.toFixed(2)}`).join(',');
  assert.equal(sig(a), sig(b));
  assert.notEqual(sig(a), sig(c));
  const reach = JUMP * JUMP / (2 * G); // Sprunghöhe
  for (let i = 0; i < 60; i++) {
    const w = makeWorld('w' + i); w.ensure(1200 * U);
    const ps = w.plats.filter((p) => p.kind !== 'b').sort((x, y) => x.y - y.y);
    for (let j = 1; j < ps.length; j++) assert.ok(ps[j].y - ps[j - 1].y < reach - 6, `Lücke zu groß in w${i}`);
  }
});

test('Tages-Hürden: gleiches System für alle Einzelspiele, eigene IDs je Spiel', () => {
  const day = '2026-12-06';
  assert.equal(HURDLES.jump.at(0), 100); assert.equal(HURDLES.jump.at(2), 200);
  assert.equal(HURDLES.block.at(0), 8000); assert.equal(HURDLES.block.at(1), 12000);
  assert.equal(HURDLES.bells.at(0), 20000); assert.equal(HURDLES.bells.at(3), 50000);
  assert.equal(HURDLES.block.label(12000), '12.000 Punkte');
  const list = [{ id: HURDLES.block.id('jos', day, 0), game: 'block', winner: 'jos', ts: 1 }, { id: HURDLES.jump.id('jos', day, 0), game: 'jump', winner: 'jos', ts: 1 }];
  assert.equal(HURDLES.block.today(list, 'jos', day), 1); // Punkte anderer Spiele zählen nicht mit
  assert.equal(HURDLES.bells.today(list, 'jos', day), 0);
  assert.deepEqual(makeHurdle('x', 10, 5).cleared(26, 0), [10, 15, 20, 25]);
});

test('Kuschelblock: Ablegen, Abräumen, Combo, gnädige Teile und Oscar hilft', () => {
  // Alle Formen passen ins Sofa und haben ihre Drehungen
  assert.ok(KB.SHAPES.length >= 30);
  for (const s of KB.SHAPES) assert.ok(s.w <= KB.SIZE && s.h <= KB.SIZE && s.n === s.cells.length);
  // Gleicher Startwert → gleiche Teile
  const sig = (g) => g.tray.map((p) => p.key + p.color + p.fish).join('|');
  assert.equal(sig(KB.makeGame('a')), sig(KB.makeGame('a')));
  // Reihe abräumen: 7 Felder voll, ein passendes Teil rein
  const g = KB.makeGame('reihe');
  for (let c = 1; c < KB.SIZE; c++) g.board[KB.idx(0, c)] = 1;
  g.tray[0] = { id: 99, ...KB.SHAPES.find((s) => s.n === 1), color: 2, fish: -1 };
  const ev = g.place(0, 0, 0);
  assert.deepEqual(ev.rows, [0]);
  assert.equal(ev.linePts, 100);
  assert.equal(g.combo, 1);
  assert.equal(KB.filled(g.board), 0);
  assert.ok(ev.allClear && g.score === 1 + 100 + KB.ALL_CLEAR);
  // Nicht passend → nichts passiert
  g.tray[1] = { id: 98, ...KB.SHAPES.find((s) => s.key === '0,0;0,1;0,2;0,3;0,4'), color: 1, fish: -1 };
  assert.equal(g.place(1, 0, 4), null);
  // Combo hält drei Züge, dann ist sie weg
  const c = KB.makeGame('combo');
  c.combo = 3; c.miss = 0;
  const one = KB.SHAPES.find((s) => s.n === 1);
  for (let i = 0; i < 3; i++) { c.tray[0] = { id: 200 + i, ...one, color: 1, fish: -1 }; c.place(0, 7, i * 3); }
  assert.equal(c.combo, 0);
  // Mehrere Reihen auf einmal: 300 / 600 …, mit Combo-Multiplikator (höchstens ×5)
  assert.equal(KB.linePoints(2), 300); assert.equal(KB.linePoints(3), 600);
  // Gnädig: In jeder neuen Ablage passt mindestens ein Teil (auch auf einem fast vollen Sofa)
  for (let i = 0; i < 40; i++) {
    const t = KB.makeGame('voll' + i);
    for (let k = 0; k < KB.CELLS; k++) if ((k * 7 + i) % 5 && (k % 8) !== (i % 8) && Math.floor(k / 8) !== ((i + 3) % 8)) t.board[k] = 1;
    t.tray = [null, null, null];
    t.place(0, 0, 0); // leere Ablage → nichts
    // neu austeilen lassen: ein Teil ablegen, das sicher passt
    t.tray[0] = { id: 1, ...one, color: 1, fish: -1 };
    const free = t.board.findIndex((v) => !v);
    t.place(0, Math.floor(free / 8), free % 8);
    assert.ok(t.over || t.tray.some((p) => p && KB.fitsAnywhere(t.board, p)), `voll${i}: kein Teil passt`);
  }
  // Oscar hilft einmal pro Lauf: macht Platz und bringt passende Teile
  const r = KB.makeGame('rettung');
  r.board.fill(1); for (let k = 0; k < 8; k++) r.board[KB.idx(k, k)] = 0; // Diagonale frei, keine volle Reihe
  r.tray = r.tray.map((p) => ({ ...p, ...KB.SHAPES.find((s) => s.key === '0,0;0,1;1,0;1,1') }));
  r.over = r.stuck();
  assert.ok(r.over);
  const res = r.rescue();
  assert.ok(res && res.lines.length === 3 && !r.over);
  assert.equal(r.rescue(), null); // nur einmal
  // Probe-Läufe mit einem einfachen Spieler: die erste Hürde ist erreichbar, aber nicht geschenkt
  const scores = [];
  for (let i = 0; i < 24; i++) {
    const s = KB.makeGame('probe' + i);
    let n = 0;
    while (!s.over && n++ < 600) { const m = KB.botMove(s, 1, () => 0.5); if (!m) break; s.place(m.i, m.r, m.c); }
    scores.push(s.score);
  }
  scores.sort((a, b) => a - b);
  assert.ok(scores[12] > HURDLES.block.first, `Median ${scores[12]}`);
  assert.ok(scores[2] < HURDLES.block.first * 3, `zu leicht: ${scores[2]}`);
});

test('Kuschelblock: Oscars Gespür gibt meistens, was man braucht', () => {
  // Planer: fehlt in einer Reihe genau ein Zweier, findet er die Ablage, die sie abräumt
  const b = new Array(KB.CELLS).fill(0);
  for (let c = 2; c < KB.SIZE; c++) b[KB.idx(7, c)] = 1;
  const two = KB.SHAPES.find((s) => s.key === '0,0;0,1');
  const p = KB.planTray(b, [two, KB.SHAPES.find((s) => s.n === 1), two]);
  assert.ok(p.placed === 3 && p.lines >= 1, JSON.stringify(p));
  // Probe-Läufe: mit Gespür deutlich mehr „mehrere Reihen auf einmal“, und gute Sets passen fast immer ganz
  const runs = (opt) => {
    let multi = 0, good = 0, goodAll = 0;
    for (let i = 0; i < 16; i++) {
      const g = KB.makeGame('gespuer' + i, opt);
      let n = 0;
      while (!g.over && n++ < 400) {
        if (g.tray.every(Boolean) && g.luck === 'gut') { good++; if (KB.planTray(g.board, g.tray).placed === 3) goodAll++; }
        const m = KB.botMove(g, 1, () => 0.5); if (!m) break;
        const ev = g.place(m.i, m.r, m.c);
        if (ev.rows.length + ev.cols.length >= 2) multi++;
      }
    }
    return { multi, good, goodAll };
  };
  const neu = runs(), alt = runs({ gespuer: false });
  assert.ok(neu.multi >= alt.multi * 1.4, `mehrfach: neu ${neu.multi}, alt ${alt.multi}`);
  assert.ok(neu.good > 50 && neu.goodAll / neu.good > 0.9, `gute Sets passen ganz: ${neu.goodAll}/${neu.good}`);
  assert.equal(alt.good, 0);
});

test('Glöckchenregen: Physik aus dem Startwert, rosa Glöckchen, Multiplikator, Level, Ende', () => {
  assert.equal(GR.multFor(0, 10), 1); assert.equal(GR.multFor(4, 10), 2); assert.equal(GR.multFor(6, 10), 3);
  assert.equal(GR.multFor(8, 10), 5); assert.equal(GR.multFor(9, 10), 10);
  // Level aus dem Startwert: gleich auf beiden Wegen, Abstände lassen das Knäuel durch
  const L1 = GR.makeLevel('s', 3), L2 = GR.makeLevel('s', 3);
  assert.deepEqual(L1.bells.map((b) => [b.x, b.y, b.kind]), L2.bells.map((b) => [b.x, b.y, b.kind]));
  for (let lv = 1; lv <= 12; lv++) {
    const L = GR.makeLevel('abstand', lv);
    assert.ok(L.bells.length >= 25 && L.pinkTotal >= 10 && L.bells.filter((b) => b.kind === 'p').length === L.pinkTotal, `Level ${lv}`);
    for (const a of L.bells) for (const b of L.bells) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 8.6);
  }
  // Ein Wurf: gleicher Winkel → gleiches Ergebnis; der Wurf kostet ein Knäuel und endet
  const play = (seed) => { const S = GR.makeRun(seed); S.setAim(1.2); const ev = S.fastShot(); return { S, ev }; };
  const a = play('w1'), b = play('w1');
  assert.equal(a.S.score, b.S.score);
  assert.equal(a.S.phase, 'aim');
  assert.ok(a.ev.some((e) => e.k === 'shotEnd'));
  assert.equal(a.S.balls + (a.ev.find((e) => e.k === 'shotEnd').caught) - (a.ev.find((e) => e.k === 'shotEnd').mercy ? 1 : 0) >= GR.START_BALLS - 1, true);
  // Ganze Läufe mit Zielen: Level werden geschafft, irgendwann sind die Knäuel alle
  let levels = 0, over = 0;
  const scores = [];
  for (let i = 0; i < 16; i++) {
    const S = GR.makeRun('lauf' + i);
    const rnd = makeRng('ziel' + i);
    let n = 0;
    while (S.phase === 'aim' && n++ < 300) { S.setAim(GR.botAim(S, 8, rnd)); S.fastShot(); }
    levels += S.levels; if (S.phase === 'over') over++;
    scores.push(S.score);
  }
  assert.equal(over, 16);
  assert.ok(levels >= 8, `nur ${levels} Level geschafft`);
  scores.sort((x, y) => x - y);
  assert.ok(scores[8] > HURDLES.bells.first * 0.8 && scores[8] < HURDLES.bells.first * 3, `Median ${scores[8]}`);
});

test('Glöckchenregen: Knäuel teilt sich in zwei Hälften, Glücksrad einmal ab 60.000, doppelte Hürden ab 90.000', () => {
  // Goldenes Glöckchen: mal zwei Hälften, mal nicht; danach fliegen wirklich zwei halbe Knäuel
  const seen = { multi: 0, big: 0, extra: 0 };
  for (let i = 0; i < 60; i++) {
    const S = GR.makeRun('gold' + i), rnd = makeRng('g' + i);
    for (let n = 0; n < 12 && S.phase === 'aim'; n++) {
      S.setAim(GR.botAim(S, 20, rnd)); S.shoot();
      while (S.phase === 'fly') {
        const g = S.step(1 / 240).find((e) => e.k === 'gold');
        if (!g) continue;
        seen[g.power]++;
        if (g.power === 'multi' && S.phase === 'fly') assert.deepEqual(S.flying.map((b) => b.half).sort(), [-1, 1]);
      }
    }
  }
  assert.ok(seen.multi > 10 && seen.big > 5 && seen.extra > 5, JSON.stringify(seen));
  // Glücksrad: nach dem Wurf, der die Marke erreicht, genau einmal, 1–6 Knäuel, auch ohne übrige Knäuel
  assert.equal(GR.WHEEL_AT, 60000);
  assert.deepEqual([...GR.WHEEL].sort(), [1, 2, 3, 4, 5, 6]);
  const wins = new Set();
  for (let i = 0; i < 80; i++) {
    const S = GR.makeRun('rad' + i, { wheelAt: 10, balls: 1 });
    S.setAim(1.2); S.shoot();
    let ev = [];
    while (S.phase === 'fly') ev = S.step(1 / 240);
    if (S.score < 10) continue;
    assert.equal(S.phase, 'wheel');
    assert.ok(ev.some((e) => e.k === 'wheel') && !ev.some((e) => e.k === 'over'));
    const before = S.balls, r = S.spin();
    assert.equal(S.balls, before + r.n); assert.equal(GR.WHEEL[r.i], r.n); assert.equal(S.phase, 'aim');
    wins.add(r.n);
    assert.equal(S.spin(), null);
    S.shoot(); while (S.phase === 'fly') S.step(1 / 240);
    assert.notEqual(S.phase, 'wheel');
  }
  assert.equal(wins.size, 6);
  // Doppelte Hürden: 80.000 einfach, 90.000 doppelt; der Zusatzpunkt zählt nicht als eigene Hürde
  const B = HURDLES.bells, d = '2026-12-30';
  assert.equal(B.factor(80000), 1); assert.equal(B.factor(90000), 2); assert.equal(HURDLES.block.factor(1e6), 1);
  const rec = (id) => ({ id, game: 'bells', winner: 'jos', ts: 1, mode: 'solo' });
  const list = [rec(B.id('jos', d, 6)), rec(B.id('jos', d, 7)), rec(B.bonusId('jos', d, 7))];
  assert.equal(B.today(list, 'jos', d), 2); assert.equal(B.points(list, 'jos', d), 3);
  assert.deepEqual(list.map(isBonus), [false, false, true]);
});

test('Flatterherz: Tore aus dem Startwert, Flattern, Perfekt-Serie, Schutzblase, Fische, Absturz', () => {
  assert.equal(HURDLES.flap.first, 16); assert.equal(HURDLES.flap.step, 8); assert.equal(HURDLES.flap.at(2), 32);
  // Tore aus dem Startwert: gleich auf beiden Wegen, Lücken passen ins Feld, werden enger
  const g1 = FL.makeGates('s'), g2 = FL.makeGates('s');
  for (let n = 1; n <= 80; n++) {
    const a = g1.get(n), b = g2.get(n);
    assert.deepEqual([a.x, a.cy, a.gap, a.amp], [b.x, b.cy, b.gap, b.amp]);
    assert.ok(a.cy - a.gap / 2 - a.amp >= 15 && a.cy + a.gap / 2 + a.amp <= FL.FLOOR - 2, `Tor ${n} liegt im Feld`);
  }
  assert.ok(FL.gapAt(1) > FL.gapAt(20) && FL.gapAt(200) === 33 && FL.speedAt(0) < FL.speedAt(40));
  assert.equal(FL.zoneAt(0).name, 'Abendrot'); assert.equal(FL.zoneAt(25).name, 'Polarlicht');
  // Vor dem ersten Tippen schwebt das Herz; das erste Tippen startet; ohne Flattern fällt es auf den Boden
  const S = FL.makeRun('fall');
  S.step(1); assert.equal(S.phase, 'ready');
  S.flap(); assert.equal(S.phase, 'fly'); assert.ok(S.vy < 0);
  let ev = [];
  for (let i = 0; i < 300 && S.phase === 'fly'; i++) ev = ev.concat(S.step(1 / 60));
  assert.equal(S.phase, 'dead');
  assert.ok(ev.some((e) => e.k === 'dead' && e.why === 'floor'));
  assert.equal(S.score, 0);
  // Gleicher Startwert + gleiche Tipps → gleiches Ergebnis (Bot mit festem Zufall)
  const fly = (seed, skill) => {
    const R = FL.makeRun(seed), bot = FL.makeBot(skill, makeRng('b:' + seed));
    R.flap(); const evs = [];
    for (let i = 0; i < 60 * 240 && R.phase === 'fly'; i++) { if (bot(R, 1 / 60)) R.flap(); evs.push(...R.step(1 / 60)); }
    return { R, evs };
  };
  const a = fly('gleich', 0.9), b = fly('gleich', 0.9);
  assert.equal(a.R.score, b.R.score); assert.equal(a.R.fishTotal, b.R.fishTotal);
  // Tore zählen der Reihe nach, Perfekt-Serie und Schutzblase passen zusammen
  const passes = a.evs.filter((e) => e.k === 'pass');
  assert.deepEqual(passes.map((e) => e.n), passes.map((_, i) => i + 1));
  for (const e of passes) if (e.perfect) assert.ok(e.off < FL.PERFECT);
  // Schutzblase: ein Zusammenstoß ist frei, danach kurz durchsichtig
  const Z = FL.makeRun('blase'); Z.flap(); Z.shield = true;
  let e2 = [];
  for (let i = 0; i < 400 && Z.phase === 'fly' && !e2.some((e) => e.k === 'shieldPop'); i++) e2 = e2.concat(Z.step(1 / 60));
  assert.ok(e2.some((e) => e.k === 'shieldPop') && Z.phase === 'fly' && !Z.shield && Z.ghost > 0);
  // Drei Fische → Oscar trägt dich durch die nächsten Tore (Zoomies)
  const F3 = FL.makeRun('fisch'); F3.flap(); F3.fish = 2;
  const g = F3.next(); g.fish = { dy: 0, got: false };
  let e3 = [];
  for (let i = 0; i < 600 && F3.phase === 'fly' && !e3.some((e) => e.k === 'zoomEnd'); i++) { if (!F3.zoom && F3.y > F3.next().cy) F3.flap(); e3 = e3.concat(F3.step(1 / 60)); }
  assert.ok(e3.some((e) => e.k === 'zoom'), 'Zoomies starten');
  assert.ok(e3.some((e) => e.k === 'zoomEnd') && F3.score >= FL.ZOOM_GATES, `Oscar trägt durch ${FL.ZOOM_GATES} Tore`);
  // Hürde eingestellt: geübte Spieler schaffen 16 Tore meistens, Anfänger nicht sofort
  const med = (skill) => { const s = []; for (let i = 0; i < 15; i++) s.push(fly('h' + i, skill).R.score); s.sort((x, y) => x - y); return s[7]; };
  const good = med(0.9), weak = med(0.3);
  assert.ok(good >= HURDLES.flap.first, `Median geübt ${good}`);
  assert.ok(weak < HURDLES.flap.first, `Median Anfänger ${weak}`);
});

console.log(`\n${ok} Prüfungen bestanden.`);
