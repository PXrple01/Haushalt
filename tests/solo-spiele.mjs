// Kuschelblock und Glöckchenregen (Einzelspiele mit Tages-Hürde): Ein Handy spielt mit dem Test-Bot
// (?blockbot / ?bellsbot), bis die erste Hürde geschafft ist. Prüft: Lobby-Karten, Startbildschirm, Punkt sofort
// in der Duell-Bilanz, live beim anderen Handy, nächste Hürde, Ergebnis-Karte, kein Punkt doppelt, keine Fehler.
// Aufruf: node tests/solo-spiele.mjs [bilder]
import { chromium, openPage, pickWho } from './helpers.mjs';
const OUT = process.argv[2] || '';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'solotest3' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local&blockbot=hurdle&blockseed=probe1&bellsbot=1&bellsseed=test32&bellsfast=12', store: { me: 'jos', prefs } });
const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
const a = A.page, b = B.page;
const shot = (pg, n) => (OUT ? pg.screenshot({ path: `${OUT}/solo-${n}.png` }) : null);
const fails = [];
const check = (ok, text) => { console.log(`${ok ? '✓' : '✗'} ${text}`); if (!ok) fails.push(text); };
const stats = (pg, game) => pg.evaluate(([ns, game]) => (JSON.parse(localStorage.getItem(`kk-${ns}:stats`)) || []).filter((r) => r.game === game), [pg === a ? 'a' : 'b', game]);
const day = await a.evaluate(() => new Date().toLocaleDateString('sv'));
// Das andere Handy bekommt den Punkt sofort – kurz warten, falls die Verbindung gerade neu aufgebaut wird
const arrives = async (pg, game, n) => { for (let i = 0; i < 40; i++) { if ((await stats(pg, game)).length >= n) return true; await pg.waitForTimeout(250); } return false; };

await pickWho(a, 'jos'); await pickWho(b, 'joh'); await a.waitForTimeout(2200);
const txt = async (pg, sel) => (await pg.textContent(sel)).replace(/\s+/g, ' ').trim();
check(/Kuschelblock/.test(await txt(a, '.toy.kub')) && /8\.000/.test(await txt(a, '.toy.kub')), `Lobby-Karte Kuschelblock: „${(await txt(a, '.toy.kub')).slice(0, 80)}“`);
check(/Glöckchenregen/.test(await txt(a, '.toy.grt')) && /Level 10/.test(await txt(a, '.toy.grt')), `Lobby-Karte Glöckchenregen: „${(await txt(a, '.toy.grt')).slice(0, 80)}“`);

// ---------- Kuschelblock ----------
await a.click('.toy.kub'); await a.waitForTimeout(1300);
check((await txt(a, '.sg-t-next')).includes('8.000 Punkte'), 'Kuschelblock: nächste Hürde 8.000 Punkte');
await shot(a, '1-kuschel-start');
await a.click('[data-a="start"]');
await a.waitForSelector('.ku-stage .sg-got:not([hidden])', { timeout: 120000 }).catch(() => {});
await a.waitForTimeout(500);
await shot(a, '2-kuschel-punkt');
const kb = await stats(a, 'block');
check(kb.length === 1 && kb[0].id === `block:jos:${day}:0` && kb[0].winner === 'jos', `Kuschelblock: Punkt in der Bilanz (${kb.map((r) => r.id).join(', ')})`);
check(/Hürde 12\.000/.test(await txt(a, '.sg-try')), 'Kuschelblock: nächste Hürde 12.000 während des Laufs');
check(await arrives(b, 'block', 1) && (await stats(b, 'block')).length === 1, 'Kuschelblock: Punkt ist live beim anderen Handy');
// Pause (vom Bot) → Lauf beenden → Ergebnis
await a.waitForSelector('.sg-over:not([hidden]) [data-a="end"]', { timeout: 5000 });
await a.click('[data-a="end"]'); await a.waitForTimeout(500);
check(/\+1 Punkt fürs Duell/.test(await txt(a, '.sg-card')), 'Kuschelblock: Ergebnis zeigt +1 Punkt fürs Duell');
check(/nächste Hürde 12\.000/.test(await txt(a, '.sg-res-day')), 'Kuschelblock: Ergebnis zeigt nächste Hürde 12.000');
await shot(a, '3-kuschel-ergebnis');
await a.click('[data-a="close"]'); await a.waitForTimeout(600);
check(/1 Punkte? fürs Duell/.test(await txt(a, '.sg-t-pts')) && (await txt(a, '.sg-t-next')).includes('12.000'), 'Kuschelblock: Heute-Tafel 1 Punkt, nächste 12.000');

// Tippen und Tastatur: Teil wählen, mit Pfeilen schieben, Enter legt ab
await a.click('[data-a="start"]'); await a.waitForTimeout(400);
await a.evaluate(() => { history.replaceState(null, '', location.pathname + '?ns=a&net=local' + location.hash); });
// (Bot läuft in diesem zweiten Lauf weiter – wir prüfen nur, dass die Bühne ohne Fehler wieder zugeht)
await a.waitForTimeout(2500);
await a.click('.sg-pause'); await a.waitForTimeout(300);
await a.click('[data-a="end"]'); await a.waitForTimeout(300);
await a.click('[data-a="close"]'); await a.waitForTimeout(400);
check(await a.$('.ku-stage') === null, 'Kuschelblock: Bühne schließt sauber');
await a.goBack(); await a.waitForTimeout(900);

// ---------- Glöckchenregen ----------
await a.evaluate(() => { history.replaceState(null, '', location.pathname + '?ns=a&net=local&bellsbot=1&bellsseed=test32&bellsfast=12' + location.hash); });
await a.click('.toy.grt'); await a.waitForTimeout(1300);
check((await txt(a, '.sg-t-next')).includes('Level 10'), 'Glöckchenregen: nächste Hürde Level 10');
await shot(a, '4-gloeckchen-start');
await a.click('[data-a="start"]');
await a.waitForTimeout(3300);
await shot(a, '5-gloeckchen-spiel');
await a.waitForSelector('.gr-stage .sg-got:not([hidden])', { timeout: 60000 }).catch(() => {});
await a.waitForTimeout(300);
await shot(a, '6-gloeckchen-punkt');
const gr = await stats(a, 'bells');
check(gr.length === 1 && gr[0].id === `bells:jos:${day}:0`, `Glöckchenregen: Punkt in der Bilanz (${gr.map((r) => r.id).join(', ')})`);
check(/Hürde Level 15/.test(await txt(a, '.sg-try')), 'Glöckchenregen: nächste Hürde Level 15 während des Laufs');
check(await arrives(b, 'bells', 1), 'Glöckchenregen: Punkt ist live beim anderen Handy');
// Pause → Lauf beenden (fragt nach) → Ergebnis. Wie ein Lauf von selbst endet, prüft gloeckchen.test.mjs
await a.click('.sg-pause'); await a.click('[data-a="end"]'); await a.click('[data-a="end"]');
const ok = await a.waitForSelector('.gr-stage .sg-over:not([hidden]) [data-a="again"]', { timeout: 5000 }).then(() => true).catch(() => false);
check(ok, 'Glöckchenregen: Lauf beenden zeigt das Ergebnis');
await shot(a, '7-gloeckchen-ergebnis');
check(/\+\d Punkte? fürs Duell/.test(await txt(a, '.sg-card')), `Glöckchenregen: Ergebnis „${(await txt(a, '.sg-card')).slice(0, 70)}“`);
await a.click('[data-a="close"]'); await a.waitForTimeout(500);

// Doppelt geschickt zählt nicht doppelt; Lobby von B zeigt den Stand von A nicht als eigenen
await a.evaluate(() => window.dispatchEvent(new Event('online')));
const before = (await stats(b, 'block')).length;
await b.waitForTimeout(500);
check((await stats(b, 'block')).length === before, 'Kein Punkt doppelt');
await b.waitForTimeout(300);
check(!(await txt(b, '.toy.kub [data-slot="badge-block"]')).trim(), 'B: eigene Kuschelblock-Karte ohne Punkte von A');
const pill = await b.textContent('.score-pill').catch(() => '');
check(/\d/.test(pill || ''), `B: Bilanz-Knopf zeigt die Punkte (${(pill || '').replace(/\s+/g, ' ').trim()})`);

check(A.errors.length === 0 && B.errors.length === 0, `Keine Fehler in der Konsole ${JSON.stringify([...A.errors, ...B.errors]).slice(0, 300)}`);
await browser.close();
console.log(fails.length ? `\n${fails.length} Fehler` : '\nOK: alles geprüft');
process.exit(fails.length ? 1 : 0);
