// Updates sauber übernehmen: neue Version erkannt → erst in einem ruhigen Moment neu laden (nie mitten im Spiel),
// danach wieder dort, wo man war. Und: lässt sich ein Teil der App nicht laden, wird einmal neu geladen.
// Aufruf: node tests/update.mjs
import { chromium, openPage, pickWho } from './helpers.mjs';
const browser = await chromium.launch();
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const mark = (page) => page.evaluate(() => { window.__noReload = 1; });
const kept = (page) => page.evaluate(() => window.__noReload === 1);
const stale = (page) => page.evaluate(async () => (await import('./js/core/update.js')).markStale());
const hide = (page, v) => page.evaluate((v) => {
  Object.defineProperty(document, 'visibilityState', { value: v ? 'hidden' : 'visible', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}, v);

// ---------- Neue Version: im Spiel warten, in der Lobby neu laden ----------
{
  const { page, errors } = await openPage(browser, { store: { me: 'jos', prefs: { mode: 'couch' } } });
  await pickWho(page, 'jos'); await page.waitForTimeout(1500);
  // Erkennung: Der erste Wechsel beim allerersten Besuch zählt nicht, der zweite ist ein Update
  const st = await page.evaluate(async () => {
    const m = await import('./js/core/update.js');
    navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));
    const a = m.isStale();
    navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));
    return [a, m.isStale()];
  });
  check(st[0] === false && st[1] === true, 'neue Version erkannt (erste Übernahme beim ersten Besuch zählt nicht)');
  await mark(page);
  await page.click('.toy.ttt'); await page.waitForTimeout(1200);
  check(await kept(page) && /^#\/neu\/ttt/.test(await page.evaluate(() => location.hash)), 'Spiel-Einstellungen öffnen: kein Neuladen');
  await page.click('[data-a="start"]'); await page.waitForTimeout(1500);
  check(await kept(page) && /^#\/spiel\//.test(await page.evaluate(() => location.hash)), 'Mitten im Spiel: kein Neuladen');
  await hide(page, true); await page.waitForTimeout(400);
  check(await kept(page), 'Im Spiel und App im Hintergrund: trotzdem kein Neuladen');
  await hide(page, false);
  await page.evaluate(async () => (await import('./js/core/router.js')).goBack('#/lobby'));
  await page.waitForTimeout(2500);
  check(!(await kept(page)), 'Zurück in die Lobby: jetzt neu geladen');
  check(await page.evaluate(() => location.hash) === '#/lobby' && await page.$('.lobby-top') !== null, 'danach direkt wieder in der Lobby (nicht „Wer spielt?“)');
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}

// ---------- Lobby, App im Hintergrund: unsichtbar neu laden; aber nicht beim Tippen im Chat ----------
{
  const { page } = await openPage(browser, { store: { me: 'joh', prefs: { mode: 'couch' } } });
  await pickWho(page, 'joh'); await page.waitForTimeout(1500);
  await mark(page);
  await page.evaluate(() => { const i = document.createElement('input'); i.id = '__t'; document.body.append(i); i.focus(); });
  await stale(page); await hide(page, true); await page.waitForTimeout(500);
  check(await kept(page), 'Beim Tippen: kein Neuladen');
  await page.evaluate(() => document.getElementById('__t').remove());
  await hide(page, false).catch(() => {}); await page.waitForTimeout(2000);
  check(!(await kept(page)) && await page.evaluate(() => location.hash) === '#/lobby', 'Fertig getippt, zurück in der App: neu geladen, wieder Lobby');
  await page.close();
}

// ---------- Offene Lobby (sichtbar): neue Version wird nach kurzer Zeit von selbst übernommen ----------
{
  const { page } = await openPage(browser, { store: { me: 'jos', prefs: { mode: 'couch' } } });
  await pickWho(page, 'jos'); await page.waitForTimeout(1500);
  await mark(page);
  await stale(page).catch(() => {}); await page.waitForTimeout(3000);
  check(!(await kept(page)) && await page.evaluate(() => location.hash) === '#/lobby', 'Offene Lobby: von selbst neu geladen, wieder Lobby');
  await page.close();
}

// ---------- Teil lässt sich nicht laden (alt/neu gemischt) → einmal neu laden ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  let broken = 1;
  await ctx.route('**/js/games/ttt/view.js*', (route) => {
    if (broken-- > 0) return route.fulfill({ contentType: 'text/javascript', body: "import { gibtsNicht } from '../../core/dom.js';\nexport const x = gibtsNicht;" });
    return route.continue();
  });
  const { page, errors } = await openPage(browser, { context: ctx, store: { me: 'jos', prefs: { mode: 'couch' } } });
  await pickWho(page, 'jos'); await page.waitForTimeout(1500);
  await mark(page);
  await page.click('.toy.ttt'); await page.waitForTimeout(3000);
  check(!(await kept(page)), 'Fehler beim Laden: einmal neu geladen');
  check(/^#\/neu\/ttt/.test(await page.evaluate(() => location.hash)) && await page.$('[data-a="start"]') !== null, 'danach öffnet das Spiel ganz normal');
  // Immer kaputt → nur einmal neu laden, dann Hinweis (keine Endlos-Schleife)
  broken = 99;
  await mark(page);
  await page.evaluate(() => { location.hash = '#/lobby'; }); await page.waitForTimeout(1200);
  await page.click('.toy.ttt'); await page.waitForTimeout(3000);
  check(await kept(page), 'Zweiter Fehler kurz danach: kein weiteres Neuladen (keine Schleife)');
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen.` : '\nAlles gut.');
process.exit(fails ? 1 : 0);
