// Glöckchenregen: Glücksrad (Testhilfe ?bellswheel=…) und doppelte Hürden ab 90.000.
// Aufruf: node tests/gloeckchen-rad.mjs [bilder]
import { chromium, openPage, pickWho } from './helpers.mjs';
const OUT = process.argv[2] || '';
const browser = await chromium.launch();
const fails = [];
const check = (ok, t) => { console.log(`${ok ? '✓' : '✗'} ${t}`); if (!ok) fails.push(t); };
for (const theme of ['baby', 'lila']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const day = new Date().toLocaleDateString('sv');
  // 7 Hürden heute schon geschafft: die nächste ist 90.000 und zählt doppelt
  const stats = Array.from({ length: 7 }, (_, n) => ({ id: `bells:jos:${day}:${n}`, game: 'bells', winner: 'jos', ts: Date.now() - 1000 + n, mode: 'solo' }));
  const A = await openPage(browser, { context: ctx, ns: 'r' + theme, query: 'net=local&daily=none&bellsbot=1&bellsseed=test32&bellsfast=4&bellswheel=300', store: { me: 'jos', stats, prefs: { mode: 'couch', themeFor: { jos: theme } } } });
  const a = A.page;
  const txt = async (sel) => (await a.textContent(sel)).replace(/\s+/g, ' ').trim();
  await pickWho(a, 'jos'); await a.waitForTimeout(2000);
  await a.click('.toy.grt'); await a.waitForTimeout(1300);
  check(/90\.000/.test(await txt('.sg-t-next')) && (await a.locator('.sg-x2').count()) >= 1, `${theme}: Leiter zeigt ×2 ab 90.000`);
  if (OUT) await a.screenshot({ path: `${OUT}/rad-${theme}-1-start.png`, fullPage: true });
  await a.click('[data-a="start"]');
  await a.waitForSelector('.gr-wheel', { timeout: 40000 });
  check(/\(×2\)/.test(await txt('.sg-try')), `${theme}: Anzeige „${await txt('.sg-try')}“`);
  await a.waitForTimeout(500);
  if (OUT) await a.screenshot({ path: `${OUT}/rad-${theme}-2-rad.png` });
  const before = +(await txt('.gr-balls b'));
  await a.click('[data-a="spin"]');
  await a.waitForSelector('[data-a="wheel-ok"]', { timeout: 8000 });
  const won = +(await txt('.gr-wheel-win')).match(/\d/)[0];
  // Zeigt der Pfeil wirklich auf das gewonnene Feld?
  const top = await a.evaluate(() => {
    const p = document.querySelector('.gr-wheel-pin').getBoundingClientRect();
    return [...document.querySelectorAll('.gr-wheel-disc text')].map((t) => { const r = t.getBoundingClientRect(); return { n: +t.textContent, d: Math.hypot(r.x + r.width / 2 - p.x - p.width / 2, r.y + r.height / 2 - p.bottom) }; }).sort((x, y) => x.d - y.d)[0].n;
  });
  check(top === won, `${theme}: Pfeil zeigt auf ${top}, gewonnen ${won}`);
  check(+(await txt('.gr-balls b')) === before + won, `${theme}: ${before} + ${won} Knäuel`);
  if (OUT) await a.screenshot({ path: `${OUT}/rad-${theme}-3-gewonnen.png` });
  await a.click('[data-a="wheel-ok"]');
  if (OUT) for (let i = 0; i < 40; i++) { // Bild mit zwei Hälften suchen
    if (/Hälften/.test(await txt('.sg-banner'))) { await a.screenshot({ path: `${OUT}/rad-${theme}-4-haelften.png` }); break; }
    await a.waitForTimeout(100);
  }
  const over = await a.waitForSelector('.sg-over:not([hidden]) [data-a="again"], .gr-wheel', { timeout: 90000 });
  check(await over.getAttribute('data-a') === 'again', `${theme}: Rad kommt nur einmal, Lauf geht bis zum Ende`);
  // Doppelte Hürde vergeben (über denselben Weg wie im Spiel)
  const res = await a.evaluate(async (day) => {
    const ui = await import('/js/games/solo-ui.js'), { HURDLES } = await import('/js/games/hurdle.js'), { tally } = await import('/js/core/stats.js');
    const t0 = tally().jos, n = ui.todayOf(HURDLES.bells, 'jos', day).n;
    if (n !== 7) return `n=${n}`;
    ui.award(HURDLES.bells, 'jos', day, 7); ui.award(HURDLES.bells, 'jos', day, 7);
    const t = ui.todayOf(HURDLES.bells, 'jos', day);
    return `${tally().jos - t0}|${t.n}|${t.pts}|${t.next}`;
  }, day);
  check(res === '2|8|9|100000', `${theme}: Hürde 90.000 bringt genau 2 Punkte (${res})`);
  check(A.errors.length === 0, `${theme}: keine Fehler ${JSON.stringify(A.errors).slice(0, 300)}`);
  await ctx.close();
}
await browser.close();
if (fails.length) { console.log('PROBLEME:\n- ' + fails.join('\n- ')); process.exit(1); }
