// Computer-Gegner: Partien Computer gegen Computer nur mit der Spiellogik (ohne Browser).
// node tests/cpu.test.mjs
import { LOGIC } from '../js/games/registry.js';

let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('FEHLER:', msg); } };

let n = 0;
async function simulate(game, setup, { levels = { jos: 'mittel', joh: 'mittel' }, max = 600, extra, alone = false } = {}) {
  const brain = await import(`../js/games/${game}/cpu.js`);
  const L = LOGIC[game];
  const meta = { id: 'simtest' + (++n).toString().padStart(3, '0'), game, mode: 'remote', by: 'jos', cpu: 'joh' };
  const evs = [{ id: 'e0', n: 0, by: 'jos', t: 0, ty: 'setup', d: setup }];
  let st = L.reduce(meta, evs);
  for (let step = 0; step < max && st.phase !== 'end'; step++) {
    let moved = false;
    for (const p of ['jos', 'joh']) {
      const plan = await brain.act(st, p, { level: levels[p], meta, evs, human: alone ? null : p === 'jos' ? 'joh' : 'jos' });
      if (!plan) continue;
      evs.push({ id: 'e' + evs.length, n: evs.length, by: p, t: evs.length * 1000, ty: plan.ty, d: plan.d || {} });
      st = L.reduce(meta, evs);
      moved = true;
      if (extra) extra(st, plan, p);
      break;
    }
    if (!moved) break;
  }
  return { st, evs };
}

// Tic-Tac-Toe: Profi gegen Verspielt gewinnt fast immer
{
  let pro = 0;
  for (let i = 0; i < 6; i++) {
    const { st } = await simulate('ttt', { first: i % 2 ? 'jos' : 'joh' }, { levels: { jos: 'schwer', joh: 'leicht' } });
    ok(st.phase === 'end', 'ttt endet');
    if (st.winner === 'jos') pro++;
  }
  ok(pro >= 5, `ttt: Profi gewinnt gegen Verspielt (${pro}/6)`);
}

// Herzchen versenken: alle Flotten und Spielarten laufen durch, Profi braucht weniger Schüsse
for (const fleet of ['klassisch', 'kurvig', 'luecken', 'winzig']) {
  for (const rules of ['normal', 'nebel', 'munition']) {
    const { st } = await simulate('ships', { first: 'jos', fleet, rules }, { levels: { jos: 'schwer', joh: 'leicht' } });
    ok(st.phase === 'end' && !st.aborted, `ships ${fleet}/${rules} endet`);
  }
}
// Eigene Flotte: zufällige Auswahlen laufen mit allen Stufen durch
{
  const SH = await import('../js/games/ships/logic.js');
  for (let i = 0; i < 6; i++) {
    const pick = SH.randomPick();
    const lv = ['leicht', 'mittel', 'schwer'][i % 3];
    const { st } = await simulate('ships', { first: 'jos', fleet: 'eigen', pick, rules: i % 2 ? 'nebel' : 'normal' }, { levels: { jos: lv, joh: 'schwer' } });
    ok(st.fleetKind === 'eigen' && st.phase === 'end' && !st.aborted && st.fleets.jos.length === pick.length, `ships eigen ${pick.join(',')} (${lv}) endet`);
  }
  // Schwerster Fall: lauter Figuren mit Lücken, 18 Felder
  const worst = ['pfote', 'enten', 'gluehwurm', 'quallen', 'igel'];
  for (const lv of ['leicht', 'schwer']) {
    const r = await simulate('ships', { first: 'jos', fleet: 'eigen' }, { levels: { jos: lv, joh: 'mittel' } });
    ok(r.st.ownPick && r.st.phase === 'end' && !r.st.aborted, `ships eigen, jeder seine Flotte (${lv}) endet`);
  }
  const { st } = await simulate('ships', { first: 'joh', fleet: 'eigen', pick: worst }, { levels: { jos: 'schwer', joh: 'mittel' } });
  ok(st.phase === 'end' && !st.aborted, 'ships eigen: 18 Felder mit Lücken endet');
}
{
  let shotsPro = 0, shotsEasy = 0;
  for (let i = 0; i < 4; i++) {
    const a = await simulate('ships', { first: 'jos', fleet: 'klassisch', rules: 'normal' }, { levels: { jos: 'schwer', joh: 'schwer' } });
    shotsPro += a.st.used[a.st.winner];
    const b = await simulate('ships', { first: 'jos', fleet: 'klassisch', rules: 'normal' }, { levels: { jos: 'leicht', joh: 'leicht' } });
    shotsEasy += b.st.used[b.st.winner];
  }
  ok(shotsPro < shotsEasy, `ships: Profi braucht weniger Schüsse (${shotsPro} < ${shotsEasy})`);
}

// Galgenmännchen: Computer versteckt, Computer rät – Clever findet Pool-Wörter meistens
{
  let won = 0;
  for (let i = 0; i < 8; i++) {
    const { st } = await simulate('hangman', { setter: 'jos', lives: 8 }, { levels: { jos: 'mittel', joh: 'schwer' } });
    ok(st.phase === 'end' && st.word, 'hangman endet mit Wort');
    if (st.winner === 'joh') won++;
  }
  ok(won >= 6, `hangman: Profi rät Pool-Wörter (${won}/8)`);
}

// Zahl erraten: beide finden die Zahl, Profi mit wenigen Fragen
{
  let qs = 0;
  for (let i = 0; i < 6; i++) {
    const { st } = await simulate('number', { first: 'jos' }, { levels: { jos: 'schwer', joh: 'schwer' } });
    ok(st.phase === 'end' && st.done.jos?.solved && st.done.joh?.solved, 'number: beide lösen');
    qs += st.done.jos.at + st.done.joh.at;
  }
  ok(qs / 12 <= 10, `number: Profi braucht im Schnitt ≤ 10 Fragen (${(qs / 12).toFixed(1)})`);
}

// Blind-Rangliste: Profi bringt mehr Zahlen unter als Verspielt; Themen mit Wertung laufen durch
{
  let pro = 0, easy = 0;
  for (let i = 0; i < 6; i++) {
    const { st } = await simulate('blind', { slots: 7, rounds: 3, seed: 'sim' + i, first: 'jos' }, { levels: { jos: 'schwer', joh: 'leicht' } });
    ok(st.phase === 'end', 'blind Zahlen endet');
    pro += st.P.jos.total; easy += st.P.joh.total;
  }
  ok(pro > easy, `blind: Profi legt mehr Zahlen (${pro} > ${easy})`);
  const items = Array.from({ length: 7 }, (_, i) => ({ t: 'Film ' + i, v: 5 + i * .5 }));
  const sets = [{ name: 'Filme', top: 'Beste Wertung', bot: 'Schwächste Wertung', items }];
  const { st } = await simulate('blind', { topic: 'film', kind: 'score', slots: 7, rounds: 1, first: 'jos', seed: 'x', sets }, { levels: { jos: 'schwer', joh: 'leicht' } });
  ok(st.phase === 'end' && st.acc.jos >= 80, `blind Wertung: Profi schätzt gut (${st.acc.jos} %)`);
  const t = await simulate('blind', { topic: 'essen', kind: 'taste', slots: 7, rounds: 1, first: 'jos', seed: 'x', sets: [{ name: 'Essen', items: items.map((x) => ({ t: x.t })) }] });
  ok(t.st.phase === 'end', 'blind Geschmack endet');
}

// Cutepresso: der Computer löst Redewendungen nur mit den Farben seiner Versuche
{
  let solved = 0, tries = 0, rounds = 0;
  for (let i = 0; i < 4; i++) {
    const { st } = await simulate('cutepresso', { seed: 'cp' + i, rounds: 3, level: 'alle', first: 'jos' }, { levels: { jos: 'schwer', joh: 'mittel' }, alone: true });
    ok(st.phase === 'end', 'cutepresso endet');
    for (const pr of st.pl.jos) { rounds++; if (pr.status === 'won') { solved++; tries += pr.guesses.length; } }
  }
  ok(solved >= rounds - 1, `cutepresso: Profi löst fast alles (${solved}/${rounds}, Ø ${(tries / Math.max(1, solved)).toFixed(1)} Versuche)`);
}

// Wer bin ich?: Computer gegen Computer – beide suchen Figuren aus ihrem Wissen aus, fragen, antworten, lösen
{
  let solved = 0, qs = 0;
  for (let i = 0; i < 8; i++) {
    const { st } = await simulate('whoami', { first: i % 2 ? 'jos' : 'joh' }, { levels: { jos: 'schwer', joh: i < 4 ? 'schwer' : 'leicht' }, max: 400 });
    ok(st.phase === 'end', `whoami endet (Partie ${i + 1})`);
    for (const p of ['jos', 'joh']) if (st.done[p]?.solved) { solved++; qs += st.done[p].at; }
  }
  ok(solved >= 10, `whoami: die meisten Figuren werden erraten (${solved}/16)`);
  console.log(`  whoami: ${solved}/16 erraten, im Schnitt ${(qs / Math.max(1, solved)).toFixed(1)} Fragen`);
}

// Gleiche Welle: Computer gibt Pfoten-Hinweise und liest sie – zusammen holen zwei Profis viele Punkte
{
  const wave = await import('../js/games/wave/cpu.js');
  ok(wave.readClue('ziemlich heiß', 0).v > 65 && wave.readClue('sehr kalt', 0).v < 20, 'wave: liest Seiten-Wörter und Stärke');
  ok(wave.readClue('nicht heiß', 0).v < 50 && wave.readClue('7 von 10', 0).v === 70 && wave.readClue('Mitte', 0).v === 50, 'wave: „nicht“, Zahlen, Mitte');
  ok(wave.readClue('Sauna', 0).v === null, 'wave: unbekanntes Wort → Bauchgefühl');
  let pro = 0, easy = 0;
  for (let i = 0; i < 6; i++) {
    const a = await simulate('wave', { rounds: 8, seed: 'w' + i, first: 'jos' }, { levels: { jos: 'schwer', joh: 'schwer' } });
    ok(a.st.phase === 'end' && a.st.results.length === 8, 'wave endet nach 8 Runden');
    pro += a.st.total;
    const b = await simulate('wave', { rounds: 8, seed: 'w' + i, first: 'jos' }, { levels: { jos: 'leicht', joh: 'leicht' } });
    easy += b.st.total;
  }
  ok(pro > easy && pro >= 6 * 8 * 2.8, `wave: Profis treffen gut (${pro} > ${easy})`);
}

// Gleiches Wort: zwei Computer finden fast immer dasselbe Wort
{
  let won = 0;
  for (let i = 0; i < 10; i++) {
    const { st } = await simulate('meld', {}, { levels: { jos: 'mittel', joh: 'mittel' }, max: 60 });
    ok(st.phase === 'end', 'meld endet');
    if (st.won) won++;
  }
  ok(won >= 8, `meld: gleiches Wort gefunden (${won}/10)`);
}

// Pantomime (Emoji-Pantomime) und Kritzelspiel: Computer spielt vor/malt, der andere Computer rät
{
  // (ohne Uhr endet eine Runde nur durch Erraten – Begriffe ohne Emoji bleiben in der Simulation einfach stehen)
  let got = 0, gestures = 0;
  for (let i = 0; i < 5; i++) {
    const { st, evs } = await simulate('mime', { first: 'jos', n: 3, dur: 60, cats: ['tiere'], level: 'alle' }, { levels: { jos: 'schwer', joh: 'schwer' }, max: 300 });
    got += st.rounds.filter((R) => R?.got).length;
    gestures += evs.filter((e) => e.ty === 'emo').length;
  }
  ok(gestures > 10, `mime: Emoji-Gesten werden gezeigt (${gestures})`);
  ok(got >= 3, `mime: Tiere werden per Emoji erraten (${got})`);
  const d = await simulate('draw', { first: 'jos', n: 3, dur: 60, cats: ['all'], level: 'alle' }, { levels: { jos: 'schwer', joh: 'schwer' }, max: 800 });
  ok(d.st.phase === 'end', 'draw: Partie endet');
  ok(d.st.rounds.every((R) => R.strokes.length > 0), 'draw: jede Runde hat Striche');
}

// Stimmungen (Oscar erschrickt / ist stolz): passen zu Treffern
{
  const ships = await import('../js/games/ships/cpu.js');
  const prev = { shots: { jos: [], joh: [] } };
  ok(ships.feel(prev, { shots: { jos: [{ hit: true }], joh: [] } }, { ty: 'shot', by: 'jos' }, 'joh') === 'scared', 'ships: Treffer gegen ihn → erschrocken');
  ok(ships.feel(prev, { shots: { jos: [], joh: [{ hit: true }] } }, { ty: 'shot', by: 'joh' }, 'joh') === 'proud', 'ships: sein Treffer → stolz');
  ok(ships.feel(prev, { shots: { jos: [{ hit: false }], joh: [] } }, { ty: 'shot', by: 'jos' }, 'joh') === null, 'ships: Wasser → nichts');
  const persona = await import('../js/cpu/persona.js');
  ok(persona.say('kuro', 'lose', 'jos').length > 3 && !persona.say('kuro', 'lose', 'jos').includes('{'), 'persona: Spruch ohne Platzhalter');
  ok(persona.parentOf('jos') === 'Mama' && persona.parentOf('joh') === 'Papa', 'persona: Mama und Papa');
  ok(persona.zoomies(new Date(2026, 0, 1, 23, 10)) && !persona.zoomies(new Date(2026, 0, 1, 15, 0)), 'persona: Zoomies nur um 23 Uhr');
}

// Escape allein: Oscar hält das Buch, du darfst in jedem Raum bedienen (auch wenn „er“ an den Händen wäre)
{
  const L = LOGIC.escape;
  const { THEMES } = await import('../js/games/escape/themes.js');
  const brain = await import('../js/games/escape/cpu.js');
  const th = THEMES.find((t) => t.rooms[0].kind === 'lock');
  const mk = (cpu) => {
    const meta = { id: 'esctest' + (cpu ? 'c' : 'r'), game: 'escape', mode: 'remote', by: 'jos', ...(cpu ? { cpu: 'joh' } : {}) };
    const evs = [{ id: 'e0', by: 'jos', t: 0, ty: 'setup', d: { theme: th.id, diff: 'gemuetlich', seed: 'abc', first: 'joh' } }];
    return { meta, evs };
  };
  const solo = mk(true);
  ok(brain.act(L.reduce(solo.meta, solo.evs), 'joh', { human: 'jos' })?.ty === 'ready', 'escape: Oscar meldet sich bereit');
  for (const x of [solo, mk(false)]) {
    x.evs.push({ id: 'e1', by: 'jos', t: 1, ty: 'ready', d: {} }, { id: 'e2', by: 'joh', t: 2, ty: 'ready', d: {} });
    x.evs.push({ id: 'e3', by: 'jos', t: 3, ty: 'act', d: { r: 0, k: 'open', code: ['x', 'y', 'z'] } });
  }
  ok(L.reduce(solo.meta, solo.evs).mistakes === 1, 'escape allein: du bedienst auch in Oscars Raum');
  const duo = mk(false);
  duo.evs.push({ id: 'e1', by: 'jos', t: 1, ty: 'ready', d: {} }, { id: 'e2', by: 'joh', t: 2, ty: 'ready', d: {} }, { id: 'e3', by: 'jos', t: 3, ty: 'act', d: { r: 0, k: 'open', code: ['x', 'y', 'z'] } });
  ok(L.reduce(duo.meta, duo.evs).mistakes === 0, 'escape zu zweit: nur die Hände bedienen');
  const st = L.reduce(solo.meta, solo.evs);
  ok(brain.feel(null, st, { id: 'e3' }) === 'hmm', 'escape: Fehler → Oscar liest nochmal nach');
}

// Krimi allein: Oscar zieht bei gemeinsamen Entscheidungen mit – in beide Richtungen
{
  const L = LOGIC.krimi;
  const brain = await import('../js/games/krimi/cpu.js');
  const ctx = { human: 'jos' };
  const meta = { id: 'krtest1', game: 'krimi', mode: 'remote', by: 'jos', cpu: 'joh' };
  const evs = [{ id: 'e0', by: 'jos', t: 0, ty: 'setup', d: { diff: 'normal', spuren: 'jos' } }];
  ok(brain.act(L.reduce(meta, evs), 'joh', ctx) === null, 'krimi: Oscar wartet, bis du bereit bist');
  evs.push({ id: 'e1', by: 'jos', t: 1, ty: 'ready', d: {} });
  const p1 = brain.act(L.reduce(meta, evs), 'joh', ctx);
  ok(p1?.ty === 'ready' && !p1.by, 'krimi: du bereit → Oscar bereit');
  evs.pop(); evs.push({ id: 'e1', by: 'joh', t: 1, ty: 'ready', d: {} });
  const p2 = brain.act(L.reduce(meta, evs), 'joh', ctx);
  ok(p2?.ty === 'ready' && p2.by === 'jos', 'krimi: für Oscar bereit gedrückt → du ziehst mit');
  const sign = brain.act({ game: 'krimi', caseId: 'edelweiss', phase: 'play', formV: 3, sign: { jos: 3, joh: 0 } }, 'joh', ctx);
  ok(sign?.ty === 'sign' && sign.d.v === 3, 'krimi: du unterschreibst → Oscar gegenzeichnet');
  // Fall 2
  const m2 = { id: 'krtest2', game: 'krimi', mode: 'remote', by: 'jos', cpu: 'joh' };
  const e2 = [{ id: 'e0', by: 'jos', t: 0, ty: 'setup', d: { case: 'puppe', diff: 'normal', first: 'jos', seed: 'abc' } }, { id: 'e1', by: 'jos', t: 1, ty: 'ready', d: {} }];
  ok(brain.act(L.reduce(m2, e2), 'joh', ctx)?.ty === 'ready', 'puppe: Oscar sagt auch „Ja!“');
  const base = { game: 'krimi', caseId: 'puppe', specs: [], phase: 'play', scene: 2, nextReady: { jos: false, joh: false }, votes: { jos: null, joh: null }, trib: null, fin: null, feed: [] };
  ok(brain.act({ ...base, nextReady: { jos: true, joh: false } }, 'joh', ctx)?.ty === 'next', 'puppe: weiter → Oscar auch');
  const v = brain.act({ ...base, votes: { jos: null, joh: 'cut' } }, 'joh', ctx);
  ok(v?.ty === 'vote' && v.d.v === 'cut' && v.by === 'jos', 'puppe: für Oscar abgestimmt → du ziehst mit');
  const hOn = brain.act({ ...base, fin: { step: 'pull', holds: { jos: true, joh: false } }, feed: [{ k: 'hold', by: 'jos', on: true }] }, 'joh', ctx);
  ok(hOn?.ty === 'hold' && hOn.d.on === true && !hOn.by, 'puppe: du hältst fest → Oscar hält mit');
  const hOff = brain.act({ ...base, fin: { step: 'pull', holds: { jos: false, joh: true } }, feed: [{ k: 'hold', by: 'jos', on: false }] }, 'joh', ctx);
  ok(hOff?.ty === 'hold' && hOff.d.on === false, 'puppe: du lässt los → Oscar lässt mit los');
}

console.log(`${passes} bestanden, ${fails} fehlgeschlagen`);
process.exit(fails ? 1 : 0);
