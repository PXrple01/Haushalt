// Herzchen versenken – „Eigene Flotte“: Figuren aussuchen (genau 18 Felder), Los-Knopf gesperrt, auf einem Handy
// und auf zwei Handys mit denselben Figuren. Aufruf: node tests/eigene-flotte.mjs [bilder-ordner]
import { chromium, openPage, pickWho } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const problems = [];
const check = (c, msg) => { if (c) console.log('✓', msg); else { console.log('✗', msg); problems.push(msg); } };
const stateOf = (pg, ns = '') => pg.evaluate(async (ns) => {
  const { reduce } = await import('/js/games/ships/logic.js');
  const ss = JSON.parse(localStorage.getItem(`kk${ns ? '-' + ns : ''}:sessions`));
  const s = Object.values(ss).filter((x) => x.meta.game === 'ships').sort((x, y) => y.updated - x.updated)[0];
  const r = reduce(s.meta, s.evs);
  return { phase: r.phase, kind: r.fleetKind, ids: r.fleetIds, fleets: { jos: r.fleets.jos?.length ?? 0, joh: r.fleets.joh?.length ?? 0 } };
}, ns);

// ---------- Ein Handy: aussuchen ----------
{
  const { page, ctx, errors } = await openPage(browser, { w: 360, h: 780, store: { me: 'jos', prefs: { mode: 'couch' } } });
  const W = (ms) => page.waitForTimeout(ms);
  await pickWho(page, 'jos');
  await page.click('[data-game="ships"]'); await W(900);
  check(await page.locator('[data-slot="pick"]').isHidden(), 'Auswahl versteckt, solange eine feste Flotte gewählt ist');
  await page.click('.rcard[data-value="eigen"]'); await W(300);
  check(await page.locator('[data-slot="pick"]').isVisible(), 'Auswahl erscheint bei „Eigene Flotte“');
  check(await page.locator('.pk-form').count() === 16 && await page.locator('.pk-t').count() === 49, '16 Formen, 49 Designs');
  await page.click('[data-a="pk-clear"]'); await W(200);
  check(await page.locator('[data-a="start"]').isDisabled(), 'Leere Auswahl: Los-Knopf gesperrt');
  // Nur Zweier: höchstens 6 Felder → gesperrt
  for (const id of ['herz', 'stern', 'igel']) await page.click(`.pk-t[data-id="${id}"]`);
  check(await page.locator('[data-a="start"]').isDisabled() && (await page.textContent('[data-slot="pk-hint"]')).includes('Noch 12'), 'Nur Zweier (6 Felder): gesperrt, „Noch 12 Felder“');
  for (const id of ['herz', 'stern', 'igel']) await page.click(`.pk-t[data-id="${id}"]`);
  // 14 Felder reichen nicht mehr
  for (const id of ['regenbogen', 'delfin', 'panda']) await page.click(`.pk-t[data-id="${id}"]`);
  await page.waitForTimeout(200);
  check(await page.textContent('[data-slot="pk-n"]') === '14' && await page.locator('[data-a="start"]').isDisabled(), '14 Felder: noch gesperrt');
  // Genau 18: + Giraffe (4) → frei, keine Mindestzahl an Figuren
  await page.click('.pk-t[data-id="giraffe"]'); await page.waitForTimeout(200);
  check(await page.textContent('[data-slot="pk-n"]') === '18' && !(await page.locator('[data-a="start"]').isDisabled()), 'Genau 18 Felder (vier Figuren): Los-Knopf frei');
  // Mehr geht nicht
  await page.click('.pk-t[data-id="kaefer"]'); await page.waitForTimeout(300);
  check(await page.textContent('[data-slot="pk-n"]') === '18' && await page.locator('.pk-t[data-id="kaefer"][aria-pressed="false"]').count() === 1, 'Mehr als 18 Felder geht nicht');
  check(await page.locator('.pk-t.over').count() > 0, 'Alles andere ist ausgegraut');
  // Tauschen: Giraffe raus (14), Käfer, Muschel, Bonbon, Igel... → Igel (2) + Käfer + Muschel = 18
  await page.click('.pk-t[data-id="giraffe"]');
  for (const id of ['kaefer', 'muschel', 'igel']) await page.click(`.pk-t[data-id="${id}"]`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/ef-auswahl.png` });
  // Merkt sich die Auswahl
  await page.reload(); await W(1500);
  if (!(await page.locator('[data-slot="pk-n"]').count())) {
    if (await page.locator('.wer-name.jos').count()) await pickWho(page, 'jos');
    await page.click('[data-game="ships"]'); await W(900);
  }
  check(await page.textContent('[data-slot="pk-n"]') === '18', 'Auswahl bleibt nach Neuladen');
  await page.click('[data-a="start"]'); await W(900);
  let s = await stateOf(page);
  check(s.kind === 'eigen' && s.ids.join() === 'regenbogen,delfin,panda,kaefer,muschel,igel', 'Partie mit genau diesen Figuren: ' + s.ids.join());
  for (let k = 0; k < 2; k++) {
    if (await page.locator('.handoff .btn').count()) { await page.click('.handoff .btn'); await W(900); }
    await page.waitForSelector('[data-a="rand"]');
    check(await page.locator('.tray-piece').count() === 6, `Ablage ${k + 1}: sechs Figuren zum Verstecken`);
    if (k === 0) {
      // Quadrat/Winzling antippen: wackelt nur, keine „kein Platz“-Meldung
      await page.click('[data-a="rand"]'); await W(800);
      await page.locator('.sea.placing .piece[data-id="panda"]').click(); await W(400);
      check(!(await page.locator('.toast').filter({ hasText: 'kein Platz' }).count()), 'Panda antippen: keine Fehlermeldung');
      await page.screenshot({ path: `${OUT}/ef-verstecken.png` });
    } else { await page.click('[data-a="rand"]'); await W(700); }
    await page.click('.place .btn.primary'); await W(1200);
  }
  if (await page.locator('.handoff .btn').count()) { await page.click('.handoff .btn'); await W(1200); }
  s = await stateOf(page);
  check(s.phase === 'play' && s.fleets.jos === 6 && s.fleets.joh === 6, 'Beide haben versteckt – es geht los');
  check(await page.locator('.fleet-status .fs').count() === 6, 'Figurenleiste zeigt sechs Figuren');
  await page.screenshot({ path: `${OUT}/ef-schlacht.png` });
  check(!errors.length, 'Keine Fehler: ' + errors.join(' | '));
  await ctx.close();
}

// ---------- Zwei Handys: gleiche Figuren ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const prefs = { mode: 'remote', code: 'eigenflotte1' };
  const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs, shipsFleet: 'eigen', shipsPick: ['otter', 'eule', 'fledermaus', 'reh', 'axolotl'] } });
  const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs, themeFor: { joh: 'lila' } } });
  const a = A.page, b = B.page; const W = (ms) => a.waitForTimeout(ms);
  await pickWho(a, 'jos'); await pickWho(b, 'joh'); await W(2500);
  await a.click('[data-game="ships"]'); await W(700);
  check(!(await a.locator('[data-a="start"]').isDisabled()), 'Fern: gemerkte Auswahl (18 Felder) – Los-Knopf frei');
  await a.click('[data-a="start"]'); await W(900);
  await b.click('.invite .btn.primary'); await W(900);
  const trayIds = async (pg) => (await pg.locator('.tray-piece').evaluateAll((els) => els.map((e) => e.dataset.id))).sort().join();
  const ta = await trayIds(a), tb = await trayIds(b);
  check(ta === 'axolotl,eule,fledermaus,otter,reh' && ta === tb, `Beide Handys verstecken dieselben Figuren (${ta} | ${tb})`);
  await b.screenshot({ path: `${OUT}/ef-fern-B.png` });
  await a.click('[data-a="rand"]'); await a.click('.place .btn.primary'); await W(600);
  await b.click('[data-a="rand"]'); await b.click('.place .btn.primary'); await W(1500);
  const sa = await stateOf(a, 'a'), sb = await stateOf(b, 'b');
  check(sa.phase === 'play' && sb.phase === 'play' && sa.ids.join() === sb.ids.join(), 'Fern: beide im Spiel, gleiche Flotte');
  check(!A.errors.length && !B.errors.length, 'Fern: keine Fehler ' + A.errors.concat(B.errors).join(' | '));
}
console.log(problems.length ? `PROBLEME:\n- ${problems.join('\n- ')}` : 'Alles gut.');
await browser.close();
