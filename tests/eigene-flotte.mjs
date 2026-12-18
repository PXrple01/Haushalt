// Herzchen versenken – „Eigene Flotte“: jeder sucht vor dem Verstecken seine eigenen Figuren aus (genau 18 Felder),
// auf einem Handy und auf zwei Handys. Aufruf: node tests/eigene-flotte.mjs [bilder-ordner]
import { chromium, openPage, pickWho } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const check = (c, msg) => { if (c) console.log('✓', msg); else { console.log('✗', msg); problems.push(msg); } };
const stateOf = (pg, ns = '') => pg.evaluate(async (ns) => {
  const { reduce, idsFor } = await import('/js/games/ships/logic.js');
  const ss = JSON.parse(localStorage.getItem(`kk${ns ? '-' + ns : ''}:sessions`));
  const s = Object.values(ss).filter((x) => x.meta.game === 'ships').sort((x, y) => y.updated - x.updated)[0];
  const r = reduce(s.meta, s.evs);
  return { phase: r.phase, kind: r.fleetKind, own: !!r.ownPick, jos: idsFor(r, 'jos'), joh: idsFor(r, 'joh') };
}, ns);
const choose = async (page, ids) => {
  await page.click('[data-a="pk-clear"]');
  for (const id of ids) await page.click(`.pk-t[data-id="${id}"]`);
  await page.waitForTimeout(200);
};

// ---------- Ein Handy ----------
{
  const { page, ctx, errors } = await openPage(browser, { w: 360, h: 780, store: { me: 'jos', prefs: { mode: 'couch' } } });
  const W = (ms) => page.waitForTimeout(ms);
  await pickWho(page, 'jos');
  await page.click('[data-game="ships"]'); await W(900);
  await page.click('.rcard[data-value="eigen"]'); await W(200);
  check(!(await page.locator('.pk-t').count()), 'Einstellungen: noch keine Auswahl (die kommt für jeden einzeln)');
  await page.click('[data-a="start"]'); await W(900);
  if (await page.locator('.handoff .btn').count()) { await page.click('.handoff .btn'); await W(900); }
  check(await page.locator('.pk-form').count() === 16 && await page.locator('.pk-t').count() === 49, 'Josefine sucht aus: 16 Formen, 49 Designs');
  await choose(page, ['herz', 'stern', 'igel']);
  check(await page.locator('[data-a="pk-go"]').isDisabled() && (await page.textContent('[data-slot="pk-hint"]')).includes('Noch 12'), 'Nur Zweier (6 Felder): Weiter gesperrt, „Noch 12 Felder“');
  await choose(page, ['regenbogen', 'delfin', 'panda']);
  check(await page.textContent('[data-slot="pk-n"]') === '14' && await page.locator('[data-a="pk-go"]').isDisabled(), '14 Felder: noch gesperrt');
  await page.click('.pk-t[data-id="giraffe"]'); await W(200);
  check(await page.textContent('[data-slot="pk-n"]') === '18' && !(await page.locator('[data-a="pk-go"]').isDisabled()), 'Genau 18 Felder (vier Figuren): Weiter frei');
  await page.click('.pk-t[data-id="kaefer"]'); await W(300);
  check(await page.textContent('[data-slot="pk-n"]') === '18' && await page.locator('.pk-t[data-id="kaefer"][aria-pressed="false"]').count() === 1, 'Mehr als 18 Felder geht nicht');
  await page.screenshot({ path: `${OUT}/ef-auswahl.png` });
  await page.click('[data-a="pk-go"]'); await W(700);
  check(await page.locator('.tray-piece').count() === 4, 'Josefine versteckt ihre vier Figuren');
  await page.click('[data-a="rand"]'); await W(800);
  await page.locator('.sea.placing .piece[data-id="panda"]').click(); await W(400);
  check(!(await page.locator('.toast').filter({ hasText: 'kein Platz' }).count()), 'Panda antippen: keine Fehlermeldung');
  await page.click('.place .btn.primary'); await W(1200);
  if (await page.locator('.handoff .btn').count()) { await page.click('.handoff .btn'); await W(900); }
  check(await page.locator('.pk-t').count() === 49, 'Johann sucht danach selbst aus');
  await choose(page, ['elefant', 'nilpferd', 'schaf']);
  await page.click('[data-a="pk-go"]'); await W(700);
  check(await page.locator('.tray-piece').count() === 3, 'Johann versteckt seine drei Figuren');
  await page.click('[data-a="rand"]'); await W(700);
  await page.click('.place .btn.primary'); await W(1200);
  if (await page.locator('.handoff .btn').count()) { await page.click('.handoff .btn'); await W(1200); }
  const s = await stateOf(page);
  check(s.phase === 'play' && s.own && [...s.jos].sort().join() === 'delfin,giraffe,panda,regenbogen' && [...s.joh].sort().join() === 'elefant,nilpferd,schaf', `Jeder hat seine eigene Flotte (${s.jos} | ${s.joh})`);
  const shown = await page.locator('.fleet-status .fs').count();
  check(shown === 0 && (await page.locator('.fleet-status').textContent()).includes('geheim'), `Gegner-Figuren bleiben geheim (${shown})`);
  await page.screenshot({ path: `${OUT}/ef-schlacht.png` });
  check(!errors.length, 'Keine Fehler: ' + errors.join(' | '));
  await ctx.close();
}

// ---------- Zwei Handys: jeder seine Figuren ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const prefs = { mode: 'remote', code: 'eigenflotte2' };
  const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs, shipsFleet: 'eigen' } });
  const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs, themeFor: { joh: 'lila' } } });
  const a = A.page, b = B.page; const W = (ms) => a.waitForTimeout(ms);
  await pickWho(a, 'jos'); await pickWho(b, 'joh'); await W(2500);
  await a.click('[data-game="ships"]'); await W(700);
  await a.click('[data-a="start"]'); await W(900);
  await b.click('.invite .btn.primary'); await W(900);
  await choose(a, ['otter', 'eule', 'fledermaus', 'reh', 'axolotl']);
  await choose(b, ['biene', 'pinguin', 'hai', 'schnecke']);
  await b.screenshot({ path: `${OUT}/ef-fern-B.png` });
  await a.click('[data-a="pk-go"]'); await b.click('[data-a="pk-go"]'); await W(700);
  await a.click('[data-a="rand"]'); await a.click('.place .btn.primary'); await W(600);
  await b.click('[data-a="rand"]'); await b.click('.place .btn.primary'); await W(1500);
  const sa = await stateOf(a, 'a'), sb = await stateOf(b, 'b');
  check(sa.phase === 'play' && sb.phase === 'play', 'Fern: beide im Spiel');
  check(sa.jos.join() === 'otter,eule,fledermaus,reh,axolotl' && sa.joh.join() === 'biene,pinguin,hai,schnecke' && JSON.stringify(sa) === JSON.stringify(sb), 'Fern: jeder seine Flotte, beide Handys gleich');
  check(await a.locator('.fleet-status .fs').count() === 0 && await b.locator('.fleet-status .fs').count() === 0, 'Fern: Figuren des anderen bleiben geheim');
  check(!A.errors.length && !B.errors.length, 'Fern: keine Fehler ' + A.errors.concat(B.errors).join(' | '));
}
console.log(problems.length ? `PROBLEME:\n- ${problems.join('\n- ')}` : 'Alles gut.');
await browser.close();
