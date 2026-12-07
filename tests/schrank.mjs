// Oscars Kleiderschrank im Browser: Willkommenspaket mit Brieftaube, Auspacken (dreimal tippen), Schrank-Seite mit
// Fächern, Anziehen/Ausziehen, Laden mit Fischmünzen, Sets, schillernd, Glückssträhne, Meilenstein- und Geheimnis-Pakete,
// Halbes Herz und Abgleich auf zwei Handys, ruhige Bewegung, schmale Handys.
// Aufruf: node tests/schrank.mjs [bilder-ordner]
import { chromium, openPage, pickWho, noHScroll } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const text = async (page, sel) => ((await page.textContent(sel).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
const dayAgo = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('sv');
const dev = (page, fn, ...a) => page.evaluate(async ([fn, a]) => { const m = await import('./js/core/wardrobe.js'); return m.__dev[fn](...a); }, [fn, a]);
const ward = (page, fn, ...a) => page.evaluate(async ([fn, a]) => { const m = await import('./js/core/wardrobe.js'); return m[fn](...a); }, [fn, a]);
// Paket in der Lobby/im Schrank auspacken: dreimal tippen, dann Knopf
async function unboxIt(page, btn = 'ok') {
  await page.waitForSelector('.ub-root .ub-pkg', { timeout: 4000 });
  await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) { await page.click('.ub-pkg', { force: true }); await page.waitForTimeout(250); }
  await page.waitForSelector('.ub-reveal:not([hidden])', { timeout: 4000 });
  await page.waitForTimeout(700);
  const name = await text(page, '.ub-name');
  await page.click(`.ub-btns [data-a="${btn}"]`);
  await page.waitForTimeout(500);
  return name;
}

// ---------- Willkommenspaket, Auspacken, Lobby ----------
{
  const { page, errors } = await openPage(browser, { ns: 'wa', query: 'net=local', store: { prefs: { mode: 'couch', themeFor: { joh: 'lila' } } } });
  await pickWho(page, 'joh');
  await page.waitForSelector('.gd-closet');
  check((await text(page, '.gd-closet')).includes('1 Paket'), 'Lobby: Willkommenspaket wartet – ' + await text(page, '.gd-closet'));
  const flew = await page.waitForSelector('.ub-pigeon', { timeout: 4000 }).then(() => true).catch(() => false);
  check(flew, 'Die Brieftaube bringt das Paket in die Lobby');
  await page.waitForTimeout(2800);
  check(await page.$('.ub-pigeon') === null, 'Taube fliegt wieder weg');
  await page.click('.gd-closet');
  await page.waitForSelector('.ub-root .ub-pkg');
  await page.waitForTimeout(300);
  check((await text(page, '.ub-from')).includes('Willkommensgeschenk'), 'Woher: ' + await text(page, '.ub-from'));
  await page.click('.ub-pkg', { force: true }); await page.waitForTimeout(250);
  check(!(await page.$eval('.ub-root', (r) => r.classList.contains('glow'))), '1. Tippen: wackelt nur');
  await page.click('.ub-pkg', { force: true }); await page.waitForTimeout(250);
  check(await page.$eval('.ub-root', (r) => r.classList.contains('glow') && getComputedStyle(r).getPropertyValue('--rc').trim().toUpperCase() === '#FFC23D'), '2. Tippen: die Farbe der Seltenheit schimmert durch (legendär = gold)');
  check(await page.locator('.ub-dots i.on').count() === 2, 'zwei von drei Punkten');
  await page.click('.ub-pkg', { force: true });
  await page.waitForSelector('.ub-reveal:not([hidden])');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/schrank-auspacken.png` });
  check(await text(page, '.ub-name') === 'Halbes Herz' && (await text(page, '.ub-rar')).includes('Legendär'), 'Aufgeplatzt: ' + await text(page, '.ub-name') + ' · ' + await text(page, '.ub-rar'));
  check(await page.$('.ub-art .it-herz .it-joined') !== null, 'Nebeneinander: das Herz ist ganz');
  await page.click('.ub-btns [data-a="wear"]'); await page.waitForTimeout(600);
  check(await page.$('.ub-root') === null, 'Auspacken geschlossen');
  check(await page.$('.gd-oscar .it-herz') !== null && await page.$('.hello .masc .it-herz') !== null, 'Oscar trägt das Herz (Garten-Karte und Begrüßung)');
  check((await text(page, '.gd-closet')).includes('Schrank'), 'Knopf heißt jetzt „Schrank“');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('kk-wa:wardLocal')).pend.length) === 0, 'kein Paket mehr offen');

  // ---------- Schrank-Seite ----------
  await page.click('.gd-closet'); await page.waitForTimeout(1200);
  check(await page.evaluate(() => location.hash) === '#/schrank', 'Schrank öffnet sich');
  check(await page.locator('.wd-tab').count() === 8, 'acht Fächer');
  check(await page.locator('.wd-grid .wd-it').count() === 19, 'Fach Kopf: 19 Teile');
  check(await page.locator('.wd-it.lock .wd-q').count() === 1 && (await text(page, '.wd-it .wd-q >> xpath=../..')).includes('???'), 'Geheimes Teil zeigt nur ???');
  await page.click('.wd-it[data-id="stirnband"]');
  check((await text(page, '[data-slot="info"]')).includes('anstupst'), 'Rätsel: ' + await text(page, '[data-slot="info"]'));
  await page.click('.wd-it[data-id="maus"]').catch(() => {});
  await page.click('.wd-tab[data-tab="hals"]'); await page.waitForTimeout(200);
  check(await page.$('.wd-it[data-id="herz"].worn[aria-pressed="true"]') !== null, 'Fach Hals: Herz ist angezogen');
  // Teile per Entwickler-Hilfe dazugeben, Münzen für den Laden
  await dev(page, 'give', 'piratenhut'); await dev(page, 'give', 'augenklappe'); await dev(page, 'give', 'papagei');
  await dev(page, 'give', 'krone', true);
  await page.waitForTimeout(300);
  check((await text(page, '.wd-open')).includes('4 Pakete'), 'neue Teile kommen als Pakete: ' + await text(page, '.wd-open'));
  check(await page.$('.wd-tab[data-tab="kopf"] .wd-dot') !== null, 'Fach Kopf hat einen Punkt (neues Paket)');
  for (let i = 0; i < 4; i++) { await page.click('.wd-open'); await unboxIt(page); }
  check(await page.$('.wd-open') === null, 'alle ausgepackt');
  await page.click('.wd-tab[data-tab="kopf"]'); await page.waitForTimeout(200);
  check(await page.$('.wd-it[data-id="krone"].sh') !== null, 'Krone schillert (Regenbogen-Rand)');
  await page.click('.wd-it[data-id="krone"]'); await page.waitForTimeout(300);
  check(await page.$('.wd-oscar .it-krone.shiny') !== null && await page.$('.wd-oscar feColorMatrix animate') !== null, 'Oscar trägt die schillernde Krone (Farben wandern)');
  await page.click('.wd-it[data-id="krone"]'); await page.waitForTimeout(300);
  check(await page.$('.wd-oscar .it-krone') === null, 'nochmal tippen: ausgezogen');
  // Set
  check(await page.$('.wd-sets [data-set="pirat"]') !== null, 'Set Pirat komplett: Knopf „Anziehen“');
  await page.click('.wd-sets [data-set="pirat"]'); await page.waitForTimeout(500);
  check(await page.$('.wd-oscar .masc.set-pirat') !== null, 'Pirat angezogen: Oscar schaukelt (Set-Bonus)');
  check((await text(page, '.wd-note')).includes('Pirat'), 'Hinweis: ' + await text(page, '.wd-note'));
  check(await page.$('.wd-oscar .masc.hide-glasses') !== null, 'Augenklappe verdeckt die Brille');
  // Laden
  await dev(page, 'coins', 400); await page.waitForTimeout(300);
  const before = +(await text(page, '.wd-purse b'));
  const offer = await page.$eval('.wd-offers [data-buy]', (b) => ({ id: b.dataset.buy, price: +b.textContent.replace(/\D/g, '') }));
  await page.click(`[data-buy="${offer.id}"]`);
  const bought = await unboxIt(page, 'wear');
  const after = +(await text(page, '.wd-purse b'));
  check(after === before - offer.price, `Laden: gekauft (${bought}) für ${offer.price} – ${before} → ${after} Fischmünzen`);
  check(await page.$(`.wd-oscar .it-${offer.id}`) !== null, 'Gekauftes Teil gleich angezogen');
  check(await page.$(`[data-buy="${offer.id}"]`) === null, 'nicht nochmal im Laden');
  await page.screenshot({ path: `${OUT}/schrank-seite.png`, fullPage: true });
  // Geheimnis: Oscar 50-mal anstupsen
  for (let i = 0; i < 50; i++) await page.click('.wd-oscar', { force: true, delay: 0 });
  await page.waitForTimeout(800);
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('kk-wa:wardLocal')).pend.some((x) => x.id === 'stirnband' && x.src === 'secret')), 'Geheimnis gelüftet: Genervt-Stirnband kommt als Paket');
  await page.click('.wd-open');
  await page.waitForSelector('.ub-from');
  check((await text(page, '.ub-from')).includes('Geheimnis'), 'Paket: ' + await text(page, '.ub-from'));
  await unboxIt(page);
  check(await noHScroll(page), 'kein seitliches Scrollen');
  await page.click('[data-a="back"]'); await page.waitForTimeout(900);
  check(await page.evaluate(() => location.hash) === '#/lobby', 'zurück zur Lobby');
  check(await page.$(`.gd-oscar .it-${offer.id}`) !== null, 'Lobby: Oscar trägt das Gekaufte');
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}

// ---------- Meilenstein, Brieftaube nach einer Partie, Glückssträhne, Fischmünzen aus dem Garten ----------
{
  const days = {};
  for (const n of [3, 2, 1]) { const d = dayAgo(n); days[d] = { g: 'ttt', t: Date.parse(`${d}T10:00`), w: 3, n: 2 }; }
  const { page, errors } = await openPage(browser, { ns: 'wb', store: { prefs: { mode: 'couch', themeFor: { jos: 'baby' } }, garden: { days, hurdles: {} } } });
  await pickWho(page, 'jos');
  await page.waitForSelector('.gd-closet');
  check(await ward(page, 'coins') === 3 * (5 + 5 + 6), 'Fischmünzen aus dem Garten: ' + await ward(page, 'coins'));
  check(await ward(page, 'streak') === 3, 'Glückssträhne: 3 Tage');
  check(await page.$('.gd-oscar .m-flame.t1') !== null, 'Flamme an Oscars Schwanzspitze');
  // eine Tages-Hürde geschafft → Meilenstein (Schleifchen)
  await page.evaluate(async () => {
    const S = await import('./js/core/stats.js');
    const d = new Date().toLocaleDateString('sv');
    S.addRecord({ id: `jump:jos:${d}:0`, game: 'jump', winner: 'jos', ts: Date.now(), mode: 'solo' });
  });
  await page.waitForTimeout(1500);
  const pend = await page.evaluate(() => JSON.parse(localStorage.getItem('kk-wb:wardLocal')).pend.map((x) => x.id + ':' + x.src));
  check(pend.includes('schleife:ms'), 'Hürde geschafft: Meilenstein-Paket ' + pend.join(', '));
  check(await ward(page, 'streak') === 4, 'heute gespielt: Glückssträhne 4');
  // Brieftaube (sicherer Wurf)
  await dev(page, 'pigeon');
  await page.waitForTimeout(400);
  const p2 = await page.evaluate(() => JSON.parse(localStorage.getItem('kk-wb:wardLocal')).pend);
  check(p2.some((x) => x.src === 'drop' && x.pig), 'Brieftaube hat ein Paket gebracht');
  await page.click('.gd-closet');
  const n1 = await unboxIt(page);
  check(n1.length > 1, 'ausgepackt: ' + n1);
  await page.screenshot({ path: `${OUT}/schrank-lobby-baby.png` });
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}

// ---------- Zwei Handys: Halbes Herz wird ganz, Teile und Outfit kommen rüber ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const prefs = { mode: 'remote', code: 'testraum-schrank', themeFor: { jos: 'lila', joh: 'lila' } };
  const A = await openPage(browser, { context: ctx, ns: 'wc', query: 'net=local', store: { me: 'jos', prefs } });
  await pickWho(A.page, 'jos');
  await A.page.waitForSelector('.gd-closet');
  await A.page.click('.gd-closet'); await unboxIt(A.page, 'wear');
  check(await A.page.$('.hello .masc .it-herz') !== null && await A.page.$('.hello .masc .it-joined') === null, 'allein online: nur die eigene Hälfte');
  check(await A.page.$('.hello .masc.joined') === null, 'Herz ist halb');
  const B = await openPage(browser, { context: ctx, ns: 'wd', query: 'net=local', store: { me: 'joh', prefs } });
  await pickWho(B.page, 'joh');
  await B.page.waitForTimeout(3500);
  check(await A.page.$('.hello .masc.joined .it-joined') !== null, 'Johann ist online: Babys Herz wird ganz');
  check(await B.page.$('.gd-oscar .it-herz .it-joined') !== null, 'B hat Babys Outfit übernommen (ganzes Herz)');
  // A bekommt ein Teil → B bekommt ein Paket „von Baby“
  await dev(A.page, 'give', 'ufo');
  await B.page.waitForTimeout(1500);
  const pb = await B.page.evaluate(() => JSON.parse(localStorage.getItem('kk-wd:wardLocal')).pend);
  check(pb.some((x) => x.id === 'ufo' && x.by === 'jos'), 'B bekommt das Ufo auch als Paket');
  await B.page.click('.gd-closet');
  await B.page.waitForSelector('.ub-from');
  // erst das Willkommensherz von B, dann das Ufo
  if ((await text(B.page, '.ub-from')).includes('Willkommen')) { await unboxIt(B.page); await B.page.click('.gd-closet'); await B.page.waitForSelector('.ub-from'); }
  check((await text(B.page, '.ub-from')).includes('Baby'), 'Paket „von Baby“: ' + await text(B.page, '.ub-from'));
  await unboxIt(B.page, 'wear');
  await A.page.waitForTimeout(1500);
  check(await A.page.$('.gd-oscar .it-ufo') !== null, 'B zieht das Ufo an → auch auf A');
  check(JSON.stringify(await ward(A.page, 'worn')) === JSON.stringify(await ward(B.page, 'worn')), 'Outfit auf beiden Handys gleich');
  check(await ward(A.page, 'coins') === await ward(B.page, 'coins'), 'gleicher Münzstand');
  await B.page.close();
  await A.page.waitForTimeout(2500);
  check(await A.page.$('.hello .masc.joined') === null, 'Johann weg: Herz wieder halb');
  check(!A.errors.length && !B.errors.length, 'keine Fehler' + ([...A.errors, ...B.errors].length ? ': ' + [...A.errors, ...B.errors].join(' | ') : ''));
  await ctx.close();
}

// ---------- Ruhige Bewegung: einmal tippen genügt; schmales Handy ----------
{
  const { page, errors } = await openPage(browser, { ns: 'we', w: 340, h: 700, reduced: true, store: { prefs: { mode: 'couch', motion: 'reduced' } } });
  await pickWho(page, 'jos');
  await page.waitForSelector('.gd-closet');
  check(await page.$('.ub-pigeon') === null, 'ruhige Bewegung: keine fliegende Taube');
  await page.click('.gd-closet');
  await page.waitForSelector('.ub-pkg');
  await page.click('.ub-pkg', { force: true });
  check(await page.$('.ub-reveal:not([hidden])') !== null, 'ein Tippen öffnet das Paket');
  await page.click('.ub-btns [data-a="ok"]'); await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/schrank'; }); await page.waitForTimeout(1000);
  check(await noHScroll(page), '340 px: kein seitliches Scrollen');
  await page.screenshot({ path: `${OUT}/schrank-340.png` });
  check(!errors.length, 'keine Fehler' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await page.close();
}

await browser.close();
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen.` : '\nAlles gut.');
process.exit(fails ? 1 : 0);
