// Garten, Oscars Laune und Sachen, Spiel des Tages, Traumwelt (Nacht) und „Sterne verbinden“ auf zwei Handys.
// Aufruf: node tests/garten.mjs [bilder-ordner]
import { chromium, openPage, pickWho } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const text = async (page, sel) => ((await page.textContent(sel).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
const dayAgo = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('sv');
const toLobby = async (page) => { await page.evaluate(() => { location.hash = '#/lobby'; }); await page.waitForTimeout(900); };

// ---------- Garten in der Lobby und auf #/garten ----------
{
  const days = {};
  ['block', 'ttt', 'hangman', 'flap'].forEach((g, i) => { const d = dayAgo(4 - i); days[d] = { g, t: Date.parse(`${d}T10:00`), l: Date.parse(`${d}T11:00`), w: i === 3 ? 3 : 1 }; });
  const { page, errors } = await openPage(browser, { store: { me: 'jos', prefs: { mode: 'couch' }, garden: { days, hurdles: { 'block:jos:2026-12-01': 6 } } } });
  await toLobby(page);
  check(await page.$('.toy.garden-t') !== null, 'Lobby: Garten-Karte ist da');
  check((await text(page, '.gd-count')).startsWith('4 Blumen'), 'Garten-Karte: ' + await text(page, '.gd-count'));
  check(await page.locator('.gd-flowers .flower').count() === 4, 'Garten-Karte: vier Blumen im Beet');
  check(await page.$('.gd-oscar .it-huetchen') !== null && await page.$('.gd-oscar .it-fliege') !== null && await page.$('.gd-oscar .it-wolle') !== null, 'Oscar trägt Hütchen, Fliege und Wollknäuel (6 Hürden, wie bisher)');
  check((await text(page, '.gd-count')).includes('5 Teile'), 'Garten-Karte zählt Oscars Teile (4 Geschenke + Halbes Herz)');
  check(await page.getAttribute('.gd-oscar .masc', 'data-mood') === 'idle', 'Oscar ist gut gelaunt (gestern gespielt)');
  await page.click('.toy.garden-t');
  await page.waitForSelector('.gdn-bed', { timeout: 4000 });
  await page.waitForTimeout(700);
  check(await page.locator('.gdn-f').count() === 4, 'Garten-Seite: alle Blumen');
  await page.locator('.gdn-f').last().click();
  check((await text(page, '[data-slot="info"]')).includes('Flatterherz') && (await text(page, '[data-slot="info"]')).includes('ihr beide'), 'Blume antippen: ' + await text(page, '[data-slot="info"]'));
  check((await text(page, '.gdn-chips')).includes('5 Teile'), 'Garten-Seite: ' + await text(page, '.gdn-chips'));
  check((await text(page, '.gdn-next')).includes('Spielzeugmaus') && (await text(page, '.gdn-next')).includes('noch 3 Hürden'), 'Nächster Meilenstein: ' + await text(page, '.gdn-next p'));
  check(await page.$('.gdn-gifts [data-a="schrank"]') !== null, 'Knopf zum Schrank');
  await page.screenshot({ path: `${OUT}/garten-seite.png`, fullPage: true });
  await page.click('[data-a="back"]'); await page.waitForTimeout(900);
  check(await page.evaluate(() => location.hash) === '#/lobby', 'Zurück zur Lobby');
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}

// ---------- Beleidigt, Lila-Design: auch das Begrüßungs-Oscar schmollt ----------
{
  const d = dayAgo(3);
  const { page, errors } = await openPage(browser, { store: { me: 'joh', prefs: { mode: 'couch', themeFor: { joh: 'lila' } }, garden: { days: { [d]: { g: 'ttt', t: Date.now() - 3 * 864e5, w: 3 } }, hurdles: {} } } });
  await toLobby(page);
  check(await page.getAttribute('.gd-oscar .masc', 'data-mood') === 'sulk' && await page.$('.gd-hmpf') !== null, 'Drei Tage nichts: Oscar ist beleidigt („Hmpf“)');
  check(await page.getAttribute('.hello .masc', 'data-mood') === 'sulk', 'Lila: Oscar in der Begrüßung schmollt auch');
  await page.click('.hello .masc'); await page.waitForTimeout(300);
  check(await page.getAttribute('.hello .masc', 'data-mood') === 'cheer', 'Antippen: kurz froh …');
  await page.waitForTimeout(1500);
  check(await page.getAttribute('.hello .masc', 'data-mood') === 'sulk', '… dann wieder beleidigt');
  await page.locator('[data-slot="garden"]').screenshot({ path: `${OUT}/garten-beleidigt.png` });
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}

// ---------- Spiel des Tages ----------
{
  const { page, errors } = await openPage(browser, { query: 'daily=ttt', store: { me: 'jos', prefs: { mode: 'couch' } } });
  await toLobby(page);
  check(await page.$('.toy.ttt.daily .t-daily') !== null, 'Spiel des Tages: goldenes Abzeichen auf Super-Tic-Tac-Toe');
  check(await page.locator('.t-badge.t-daily').count() === 1, 'nur eine Karte hat das Abzeichen');
  // Vorladen: Finger auf der Karte lädt das Spiel schon
  await page.locator('.toy.ttt').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  check(!(await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('ttt/view.js')))), 'vorher noch nicht geladen');
  const box = await page.locator('.toy.ttt').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down(); await page.waitForTimeout(500);
  check(await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('ttt/view.js'))), 'Antippen lädt das Spiel schon vor dem Loslassen');
  await page.mouse.up(); await page.waitForTimeout(1200);
  check((await text(page, '.g-daily')).includes('ein Sieg zählt heute doppelt'), 'Einstellungen: ' + await text(page, '.g-daily'));
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}
{
  const { page } = await openPage(browser, { query: 'daily=block', store: { me: 'jos', prefs: { mode: 'couch' } } });
  await toLobby(page);
  check((await text(page, '[data-slot="badge-block"]')).includes('Spiel des Tages ×2'), 'Kuschelblock: ' + await text(page, '[data-slot="badge-block"]'));
  check((await text(page, '[data-slot="sub-block"]')).includes('zwei Duell-Punkte'), 'Kuschelblock: ' + await text(page, '[data-slot="sub-block"]'));
  await page.close();
}

// ---------- Nacht: Traumwelt ----------
{
  const { page, errors } = await openPage(browser, { query: 'night=1', store: { me: 'jos', prefs: { mode: 'couch' } } });
  await toLobby(page);
  check(await page.evaluate(() => document.documentElement.classList.contains('night')), 'Nacht: html.night');
  check(await page.getAttribute('.hello .masc', 'data-mood') === 'sleep', 'Nacht: Kiki schläft');
  check(await page.$('.toys > .toy.night-t:first-child') !== null, 'Nacht: Gute-Nacht-Spiel ganz oben');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.sc-baby .rainbow')).display) === 'none', 'Nacht: kein Regenbogen');
  await page.screenshot({ path: `${OUT}/nacht-lobby.png` });
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}
{
  const { page } = await openPage(browser, { store: { me: 'jos', prefs: { mode: 'couch' } } });
  await toLobby(page);
  check(await page.$('.toy.night-t') === null && !(await page.evaluate(() => document.documentElement.classList.contains('night'))), 'Tagsüber: keine Gute-Nacht-Karte');
  await page.close();
}

// ---------- Sterne verbinden: zwei Handys, abwechselnd ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const prefs = { mode: 'remote', code: 'testraum-sterne' };
  const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local&night=1', store: { me: 'jos', prefs } });
  const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local&night=1', store: { me: 'joh', prefs } });
  await pickWho(A.page, 'jos'); await pickWho(B.page, 'joh');
  await A.page.waitForTimeout(2500);
  await A.page.click('.toy.night-t'); await A.page.waitForTimeout(800);
  await A.page.click('.seg-opt[data-value="jos"]').catch(() => {});
  await A.page.click('[data-a="start"]'); await A.page.waitForTimeout(1000);
  await B.page.click('.invite .btn.primary'); await B.page.waitForTimeout(1000);
  const path = await A.page.evaluate(async () => {
    const db = JSON.parse(localStorage.getItem('kk-a:sessions'));
    const s = Object.values(db).find((x) => x.meta.game === 'stars');
    const L = await import('./js/games/stars/logic.js');
    return L.CONSTELLATIONS[L.reduce(s.meta, s.evs).c].path;
  });
  check(await B.page.locator('.st-star').count() === await A.page.locator('.st-star').count(), 'Beide sehen denselben Himmel');
  check(await B.page.locator('.st-star:disabled').count() > 0, 'B ist nicht dran: Sterne gesperrt');
  let turn = A;
  let strokes = [];
  for (let k = 1; k < path.length; k++) {
    if (k === path.length - 1) strokes = await A.page.evaluate(() => [...new Set([...document.querySelectorAll('.st-ln line')].map((l) => l.style.stroke))]);
    await turn.page.locator(`.st-star[data-i="${path[k]}"]`).click();
    await turn.page.waitForTimeout(700);
    turn = turn === A ? B : A;
  }
  await A.page.waitForTimeout(2500);
  const nA = await text(A.page, '.st-name'), nB = await text(B.page, '.st-name');
  check(nA.length > 2 && nA === nB, `Sternbild leuchtet auf beiden Handys: ${nA}`);
  check(await A.page.locator('.st-ln line').count() === path.length - 1, 'alle Linien gezogen');
  check(strokes.length === 2, 'Linien in euren zwei Farben: ' + strokes.join(' / '));
  await A.page.screenshot({ path: `${OUT}/sterne-A-ende.png`, fullPage: true });
  // Garten: heute wächst eine Mondblume (auf beiden Handys)
  await A.page.waitForTimeout(1500);
  const gA = await A.page.evaluate(() => JSON.parse(localStorage.getItem('kk-a:garden')));
  const gB = await B.page.evaluate(() => JSON.parse(localStorage.getItem('kk-b:garden')));
  const today = new Date().toLocaleDateString('sv');
  check(gA.days[today]?.g === 'stars' && gA.days[today]?.w === 3, 'Garten A: Mondblume, ihr beide');
  check(gB.days[today]?.g === 'stars', 'Garten B: Mondblume');
  check(!A.errors.length && !B.errors.length, 'keine Fehler' + [...A.errors, ...B.errors].join(' | '));
  await ctx.close();
}

// ---------- Garten-Abgleich: Partie nur auf einem Handy (nebeneinander) ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const prefs = { mode: 'remote', code: 'testraum-garten' };
  const d = dayAgo(2);
  const A = await openPage(browser, { context: ctx, ns: 'c', query: 'net=local', store: { me: 'jos', prefs, garden: { days: { [d]: { g: 'mime', t: Date.parse(`${d}T09:00`), w: 3 } }, hurdles: { 'flap:jos:2026-12-03': 2 } } } });
  const B = await openPage(browser, { context: ctx, ns: 'd', query: 'net=local', store: { me: 'joh', prefs } });
  await pickWho(A.page, 'jos'); await pickWho(B.page, 'joh');
  await B.page.waitForTimeout(4000);
  const gB = await B.page.evaluate(() => JSON.parse(localStorage.getItem('kk-d:garden') || 'null'));
  check(gB?.days?.[d]?.g === 'mime' && gB?.hurdles?.['flap:jos:2026-12-03'] === 2, 'Garten kommt beim Verbinden aufs andere Handy');
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen.` : '\nAlles gut.');
process.exit(fails ? 1 : 0);
