// Neustart von Tagebuch und Kleiderschrank (js/core/fresh.js): Altes vor dem 7.12.2026, 21 Uhr zählt nicht mehr,
// nur das Halbe Herz bleibt. Garten und Bilanz bleiben. Aufruf: node tests/neustart.mjs
import { chromium, openPage, pickWho } from './helpers.mjs';
import { wardSince, mergeWard, emptyWard } from '../js/core/wardrobe-logic.js';
const browser = await chromium.launch();
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const T0 = Date.UTC(2026, 11, 7, 20, 0);
const OLD = Date.UTC(2026, 11, 5, 15, 0);
const NEW = Date.UTC(2026, 11, 8, 9, 0);

// ---------- Regel ohne Browser: Altes vom anderen Handy wird nicht übernommen ----------
{
  const theirs = { own: { herz: { t: 1, src: 'start' }, krone: { t: OLD, src: 'shop' }, ufo: { t: NEW, src: 'drop' } }, fit: { kopf: { id: 'krone', t: OLD }, platz: { id: 'ufo', t: NEW } }, buy: { krone: { c: 240, t: OLD } }, bonus: { 'dup-2026-12-05-1-jos': 20, 'dup-2026-12-08-1-joh': 15 } };
  const W = emptyWard();
  mergeWard(W, wardSince(theirs, T0, '2026-12-07'));
  check(Object.keys(W.own).sort().join() === 'herz,ufo', 'Abgleich: nur Halbes Herz und Neues kommen an');
  check(!W.fit.kopf && W.fit.platz?.id === 'ufo', 'Abgleich: altes Outfit nicht, neues schon');
  check(!W.buy.krone && Object.keys(W.bonus).join() === 'dup-2026-12-08-1-joh', 'Abgleich: alte Käufe und Münzen weg');
}

// ---------- Im Browser: ein Handy mit altem Stand ----------
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Berlin', hasTouch: true });
await ctx.clock.install({ time: new Date('2026-12-08T19:30:00+01:00') });
const store = {
  me: 'jos', prefs: { mode: 'couch' },
  wardrobe: { own: { herz: { t: 1, src: 'start' }, krone: { t: OLD, src: 'shop' }, ufo: { t: NEW, src: 'drop' } }, fit: { kopf: { id: 'krone', t: OLD } }, buy: { krone: { c: 240, t: OLD } }, bonus: { 'dup-2026-12-05-1-jos': 20 } },
  wardLocal: { pend: [{ id: 'krone', src: 'shop', t: OLD }], pokes: 49, cst: [], pig: { d: '', n: 0 }, seen: [] },
  garden: { days: { '2026-12-05': { g: 'ttt', t: OLD, w: 3, n: 5 }, '2026-12-08': { g: 'ttt', t: NEW, w: 1, n: 2 } }, hurdles: { 'block:jos:2026-12-05': 12, 'block:jos:2026-12-08': 1 } },
  stats: [{ id: 'a1', game: 'ttt', winner: 'jos', ts: OLD, mode: 'couch' }, { id: 'a2', game: 'ttt', winner: 'joh', ts: NEW, mode: 'couch' }],
  diary: { v: 1, e: { '2026-12-01': { day: '2026-12-01', kind: 'entry', fmt: 'brief', mood: 'happy', title: 'Alt', blocks: [] } } },
};
const { page, errors } = await openPage(browser, { context: ctx, ns: 'fr', query: 'fresh=1', store });
await pickWho(page, 'jos'); await page.waitForTimeout(1500);
const st = await page.evaluate(async () => {
  const w = await import('./js/core/wardrobe.js');
  const g = await import('./js/core/garden.js');
  const d = await import('./js/core/diary.js');
  const W = w.wardrobe();
  return {
    own: Object.keys(W.own).sort(), fit: W.fit, buy: W.buy, bonus: W.bonus, coins: w.coins(), pts: g.giftPoints(),
    pend: w.pending().map((x) => x.id), days: Object.keys(g.garden().days).length,
    pages: d.entries().map((e) => `${e.day}:${e.fmt}`),
    stats: JSON.parse(localStorage.getItem('kk-fr:stats')).length,
  };
});
check(st.own.includes('herz') && st.own.includes('ufo') && !st.own.includes('krone'), `Schrank: altes Teil weg, Halbes Herz und Neues bleiben (${st.own})`);
check(!st.fit.kopf && st.fit.hals?.id === 'herz', 'Oscar trägt nur noch das Halbe Herz');
check(!Object.keys(st.buy).length && !Object.keys(st.bonus).length, 'Alte Käufe und Bonus-Münzen weg');
check(st.coins === 5 + 5 + 3 * 2 + 2, `Münzen zählen ab Stichtag: ${st.coins} (erwartet 18: Tag, beide da, 2 Partien, 1 Hürde)`);
check(st.pts === 1, `Meilenstein-Punkte ab Stichtag: ${st.pts} (erwartet 1)`);
check(!st.pend.includes('krone'), `Kein altes Paket mehr offen (${st.pend})`);
check(st.days === 2 && st.stats === 2, 'Garten und Bilanz bleiben');
check(st.pages[0] === '2026-12-07:hallo' && st.pages.length === 2 && st.pages[1].startsWith('2026-12-08:'), `Tagebuch: erster Eintrag am 7.12., dann 8.12. (${st.pages})`);
// Nach Neuladen wird nicht noch einmal gelöscht
await page.evaluate(() => { const W = JSON.parse(localStorage.getItem('kk-fr:wardrobe')); W.own.fliege = { t: Date.now(), src: 'shop' }; localStorage.setItem('kk-fr:wardrobe', JSON.stringify(W)); });
await page.reload(); await page.waitForTimeout(800);
const again = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('kk-fr:wardrobe')).own));
check(again.includes('fliege') && again.includes('ufo'), 'Neuladen: kein zweites Löschen');
check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(fails ? `\n${fails} Fehler` : '\nAlles gut.');
process.exit(fails ? 1 : 0);
