// Flatterherz (Einzelspiel mit Tages-Hürde): Ein Handy fliegt mit dem Test-Bot (?flapbot, fester Startwert),
// bis 16 Tore geschafft sind. Prüft: Lobby-Karte, Startbildschirm, „Tippen zum Losfliegen“, Punkt sofort in der
// Bilanz und live beim anderen Handy, nächste Hürde 24, Ergebnis, „Nochmal fliegen“ startet sofort neu,
// Flattern mit Tippen und Leertaste, keine Fehler. Aufruf: node tests/flatterherz.mjs [bilder]
import { chromium, openPage, pickWho } from './helpers.mjs';
const OUT = process.argv[2] || '';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'flaptest4' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local&flapbot=1&flapseed=flt2&flapfast=3', store: { me: 'jos', prefs } });
const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
const a = A.page, b = B.page;
const shot = (pg, n) => (OUT ? pg.screenshot({ path: `${OUT}/flap-${n}.png` }) : null);
const fails = [];
const check = (ok, text) => { console.log(`${ok ? '✓' : '✗'} ${text}`); if (!ok) fails.push(text); };
const stats = (pg) => pg.evaluate((ns) => (JSON.parse(localStorage.getItem(`kk-${ns}:stats`)) || []).filter((r) => r.game === 'flap'), pg === a ? 'a' : 'b');
const arrives = async (pg, n) => { for (let i = 0; i < 40; i++) { if ((await stats(pg)).length >= n) return true; await pg.waitForTimeout(250); } return false; };
const txt = async (pg, sel) => (await pg.textContent(sel)).replace(/\s+/g, ' ').trim();
const day = await a.evaluate(() => new Date().toLocaleDateString('sv'));

await pickWho(a, 'jos'); await pickWho(b, 'joh'); await a.waitForTimeout(2200);
check(/Flatterherz/.test(await txt(a, '.toy.flt')) && /16 Toren/.test(await txt(a, '.toy.flt')), `Lobby-Karte: „${(await txt(a, '.toy.flt')).slice(0, 80)}“`);
await a.click('.toy.flt'); await a.waitForTimeout(1300);
check((await txt(a, '.sg-t-next')).includes('16 Tore'), 'Startbildschirm: nächste Hürde 16 Tore');
await shot(a, '1-start');
await a.click('[data-a="start"]');
await a.waitForSelector('.fl-stage .sg-got:not([hidden])', { timeout: 60000 }).catch(() => {});
await a.waitForTimeout(200);
await shot(a, '2-punkt');
const sa = await stats(a);
check(sa.length === 1 && sa[0].id === `flap:jos:${day}:0` && sa[0].winner === 'jos', `Punkt in der Bilanz (${sa.map((r) => r.id).join(', ')})`);
check(/Hürde 24/.test(await txt(a, '.sg-try')), 'Während des Flugs liegt die nächste Hürde bei 24 Toren');
check(await arrives(b, 1), 'Punkt ist live beim anderen Handy');
const ok = await a.waitForSelector('.fl-stage .sg-over:not([hidden]) [data-a="again"]', { timeout: 60000 }).then(() => true).catch(() => false);
check(ok, 'Flug endet mit „Bonk!“ und Ergebnis-Karte');
await shot(a, '3-ergebnis');
check(/\+\d Punkte? fürs Duell/.test(await txt(a, '.sg-card')), `Ergebnis: „${(await txt(a, '.sg-card')).slice(0, 70)}“`);
check(/nächste Hürde \d+ Tore/.test(await txt(a, '.sg-res-day')), 'Ergebnis zeigt die nächste Hürde');
await a.click('[data-a="close"]'); await a.waitForTimeout(500);
check(await a.$('.fl-stage') === null && /Punkte? fürs Duell/.test(await txt(a, '.sg-t-pts')), 'Zurück am Startbildschirm, Heute-Tafel zeigt Punkte');

// Ohne Bot: Tippen zum Losfliegen, Flattern mit Tippen und Leertaste, Nochmal fliegen startet sofort
await a.evaluate(() => { history.replaceState(null, '', location.pathname + '?ns=a&net=local' + location.hash); });
await a.click('[data-a="start"]'); await a.waitForTimeout(500);
check(/Tippen zum Losfliegen/.test(await txt(a, '.fl-stage .sg-start')), '„Tippen zum Losfliegen“ wird gezeigt');
await shot(a, '4-bereit');
const box = await a.$eval('.fl-canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await a.touchscreen.tap(box.x, box.y);
for (let i = 0; i < 6; i++) { await a.waitForTimeout(260); await a.keyboard.press('Space'); }
check(await a.$eval('.fl-stage .sg-start', (e) => e.classList.contains('gone')), 'Erstes Tippen startet den Flug');
const over = await a.waitForSelector('.fl-stage .sg-over:not([hidden]) [data-a="again"]', { timeout: 20000 }).then(() => true).catch(() => false);
check(over, 'Ohne weiteres Flattern stürzt das Herz ab → Ergebnis');
await a.click('[data-a="again"]'); await a.waitForTimeout(300);
check(await a.$eval('.fl-stage .sg-over', (e) => e.hidden) && !(await a.$eval('.fl-stage .sg-start', (e) => e.classList.contains('gone'))), '„Nochmal fliegen“ startet sofort einen neuen Flug');
await a.keyboard.press('Space'); await a.waitForTimeout(150);
await a.click('.sg-pause'); await a.waitForTimeout(300);
check(/Pause/.test(await txt(a, '.sg-card')) && /Weiterfliegen/.test(await txt(a, '.sg-card')), 'Pause-Karte mit „Weiterfliegen“');
await a.click('[data-a="close"]'); await a.waitForTimeout(400);
check(await a.$('.fl-stage') === null, 'Pause → Aufhören schließt die Bühne');

check(A.errors.length === 0 && B.errors.length === 0, `Keine Fehler in der Konsole ${JSON.stringify([...A.errors, ...B.errors]).slice(0, 300)}`);
await browser.close();
console.log(fails.length ? `\n${fails.length} Fehler` : '\nOK: alles geprüft');
process.exit(fails.length ? 1 : 0);
