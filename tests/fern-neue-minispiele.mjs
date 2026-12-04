// Zwei simulierte Handys (?net=local) spielen die vier neuen Minispiele im Fern-Modus:
// Blind-Rangliste, Gleiches Wort, Gleiche Welle, Super-Tic-Tac-Toe.
// Aufruf: node tests/fern-neue-minispiele.mjs [bilder-ordner]
import { chromium, openPage } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'testraum-neu' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs } });
const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
await A.page.click('.wer-name.jos'); await B.page.click('.wer-name.joh');
await A.page.waitForTimeout(2500);

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const wait = (ms) => A.page.waitForTimeout(ms);
// Spielstand der neuesten Partie (wie die App ihn berechnet)
const state = (P, ns, game) => P.page.evaluate(async ([ns, game]) => {
  const db = JSON.parse(localStorage.getItem(`kk-${ns}:sessions`));
  const s = Object.values(db).filter((x) => x.meta.game === game).sort((a, b) => b.updated - a.updated)[0];
  const L = await import(`./js/games/${game}/logic.js`);
  return L.reduce(s.meta, s.evs);
}, [ns, game]);
const text = async (P, sel) => (await P.page.textContent(sel).catch(() => '')).replace(/\s+/g, ' ').trim();
const start = async (game, pick = async () => {}) => {
  await A.page.click(`[data-game="${game}"]:not([data-feat])`); await wait(700);
  await pick();
  await A.page.click('[data-a="start"]'); await wait(900);
  await B.page.click('.invite .btn.primary'); await wait(900);
};
const home = async () => {
  for (const P of [A, B]) { await P.page.click('.result .btn:not(.primary)').catch(() => {}); }
  await wait(1000);
};

// ---------- Blind-Rangliste ----------
await start('blind', async () => { await A.page.click('.rcard[data-value="5"]'); await A.page.click('.seg-opt[data-value="1"]'); });
check(await A.page.$('.bl-lad.mini.joh') !== null, 'Blind: A sieht B als kleine Leiter ohne Zahlen');
for (let i = 0; i < 12; i++) {
  for (const P of [A, B]) {
    const ok = await P.page.$$('button.bl-slot.ok');
    if (ok.length) { await ok[Math.floor(ok.length / 2)].click(); await P.page.waitForTimeout(250); }
  }
}
await wait(1500);
await A.page.screenshot({ path: `${OUT}/neu-blind-A-end.png`, fullPage: true });
let a = await state(A, 'a', 'blind'), b = await state(B, 'b', 'blind');
check(a.phase === 'end' && b.phase === 'end', `Blind: beide fertig (${a.P.jos.total} : ${a.P.joh.total})`);
check(a.winner === b.winner && a.P.jos.total === b.P.jos.total, 'Blind: beide Handys sehen dasselbe Ergebnis');
check((await text(A, '.result .res-title')).length > 0, 'Blind: Ergebnis-Karte: ' + await text(A, '.result .res-title'));
await home();

// ---------- Blind-Rangliste: Thema „Erraten“ ----------
await start('blind', async () => {
  await A.page.click('.bt-tab[data-g="food"]'); await A.page.click('.bt-chip[data-t="pizza"]');
  await A.page.click('.rcard[data-value="guess"]'); await A.page.click('.rcard[data-value="5"]'); await A.page.click('.seg-opt[data-value="1"]');
});
check((await text(A, '.bt-say')).includes('nach Geschmack') && (await text(B, '.bt-say')).includes('rätst'), 'Blind-Thema: A sortiert nach Geschmack, B rät');
check((await text(A, '.bt-card .bt-item')) === (await text(B, '.bt-card .bt-item')), 'Blind-Thema: beide sehen denselben Eintrag');
for (let i = 0; i < 5; i++) { await A.page.click('button.bt-slot.free'); await wait(250); }
check((await text(A, '.wait-card')).includes('sortiert noch'), 'Blind-Thema: A wartet auf B');
for (let i = 0; i < 5; i++) { const f = await B.page.$$('button.bt-slot.free'); await f[f.length - 1].click(); await wait(250); }
await wait(2200);
await B.page.screenshot({ path: `${OUT}/neu-blind-thema-B-end.png`, fullPage: true });
a = await state(A, 'a', 'blind'); b = await state(B, 'b', 'blind');
check(a.phase === 'end' && a.sim === b.sim && (await A.page.$('.bt-bump')) && (await B.page.$('.bt-bump')), `Blind-Thema: beide sehen die Auflösung (${a.sim} %)`);
await home();

// ---------- Gleiches Wort ----------
await start('meld');
await A.page.fill('#ml-me', 'Sonne'); await A.page.click('.ml-entry [type="submit"]'); await wait(600);
check((await text(B, '.ml-partner')).includes('hat ein Wort'), 'Wort: B sieht, dass A ein Wort hat');
check(!(await text(B, '.ml-play')).includes('Sonne'), 'Wort: B sieht das Wort von A noch nicht');
await B.page.fill('#ml-me', 'Meer'); await B.page.click('.ml-entry [type="submit"]'); await wait(3800);
check((await text(A, '[data-w="joh"]')) === 'Meer' && (await text(B, '[data-w="jos"]')) === 'Sonne', 'Wort: beide Wörter aufgedeckt');
await B.page.fill('#ml-me', 'sonne'); await B.page.click('.ml-entry [type="submit"]'); await wait(300);
check((await text(B, '.ml-entry .hint')).includes('hattet ihr schon'), 'Wort: doppeltes Wort wird abgelehnt');
await A.page.fill('#ml-me', 'Strand'); await A.page.click('.ml-entry [type="submit"]'); await wait(300);
await B.page.fill('#ml-me', 'strand'); await B.page.click('.ml-entry [type="submit"]'); await wait(4200);
await B.page.screenshot({ path: `${OUT}/neu-meld-B-end.png`, fullPage: true });
check((await text(A, '.result .res-title')) === 'Gleiches Wort!' && (await text(B, '.result .res-title')) === 'Gleiches Wort!', 'Wort: Treffer in Runde 2 auf beiden Handys');
await home();

// ---------- Gleiche Welle ----------
await start('wave', async () => { await A.page.click('.rcard[data-value="4"]'); await A.page.click('.who-seg .seg-opt[data-value="jos"]'); });
const P = { jos: A, joh: B };
for (let r = 0; r < 4; r++) {
  const st = await state(A, 'a', 'wave');
  const psy = P[st.psychic], gue = P[st.guesser];
  if (r === 0) check((await psy.page.$('.wv-shutter.open')) !== null && (await gue.page.$('.wv-shutter.open')) === null, 'Welle: nur der Hellseher sieht das Ziel');
  await psy.page.fill('.wv-form input', `Hinweis ${r + 1}`); await psy.page.click('.wv-form [type="submit"]'); await wait(700);
  check((await text(gue, '.wv-clue b')) === `Hinweis ${r + 1}`, `Welle R${r + 1}: Hinweis kommt an`);
  await gue.page.focus('.wv-dial');
  for (let k = 0; k < 12; k++) await gue.page.keyboard.press('ArrowRight');
  await wait(500);
  if (r === 0) {
    const tf = await psy.page.$eval('[data-slot="needle"]', (n) => n.style.transform);
    check(tf.includes('21.6'), `Welle: Hellseher sieht den Zeiger live wandern (${tf})`);
  }
  await gue.page.click('.wv-play .btn.primary'); await wait(1800);
  check((await A.page.$('.wv-score')) !== null && (await B.page.$('.wv-score')) !== null, `Welle R${r + 1}: beide sehen das Aufdecken`);
  await A.page.click('.wv-play .btn.primary'); await B.page.click('.wv-play .btn.primary'); await wait(600);
}
a = await state(A, 'a', 'wave'); b = await state(B, 'b', 'wave');
await A.page.screenshot({ path: `${OUT}/neu-wave-A-end.png`, fullPage: true });
check(a.phase === 'end' && a.total === b.total, `Welle: Ende, gleiche Punkte (${a.total} von ${a.max})`);
check((await text(A, '.result .res-title')).length > 0, 'Welle: Bewertung: ' + await text(A, '.result .res-title'));
await home();

// ---------- Super-Tic-Tac-Toe ----------
await start('ttt', async () => { await A.page.click('.who-seg .seg-opt[data-value="jos"]'); });
check((await B.page.$$('.tt-c:not(:disabled)')).length === 0, 'TTT: B kann nicht ziehen, wenn A dran ist');
for (let i = 0; i < 90; i++) {
  const st = await state(A, 'a', 'ttt');
  if (st.phase !== 'play') break;
  const Q = P[st.turn];
  await Q.page.waitForSelector('.tt-c:not(:disabled)', { timeout: 3000 });
  const ok = await Q.page.$$('.tt-c:not(:disabled)');
  await ok[(i * 5) % ok.length].click(); await wait(120);
  if (i === 10) await B.page.screenshot({ path: `${OUT}/neu-ttt-B-mid.png`, fullPage: true });
}
await wait(1500);
a = await state(A, 'a', 'ttt'); b = await state(B, 'b', 'ttt');
await A.page.screenshot({ path: `${OUT}/neu-ttt-A-end.png`, fullPage: true });
check(a.phase === 'end' && a.winner === b.winner && a.moves === b.moves, `TTT: Ende nach ${a.moves} Zügen, Sieger ${a.winner}`);
await home();
console.log('Bilanz:', await text(A, '.score-pill'));
console.log('ERR A', JSON.stringify(A.errors), 'ERR B', JSON.stringify(B.errors));
if (A.errors.length || B.errors.length) fails++;
await browser.close();
console.log(fails ? `${fails} Prüfungen fehlgeschlagen` : 'Alle Prüfungen bestanden.');
process.exitCode = fails ? 1 : 0;
