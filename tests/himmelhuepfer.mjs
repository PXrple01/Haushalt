// Himmelhüpfer (Einzelspiel mit Tages-Hürde): Ein Handy hüpft mit dem Test-Autopiloten (?jumpbot), bis es die
// 100-m-Hürde schafft. Prüft: Punkt sofort in der Duell-Bilanz, live beim anderen Handy, nächste Hürde 150 m,
// derselbe Punkt zählt nicht doppelt, Lobby-Karte zeigt den Stand. Aufruf: node tests/himmelhuepfer.mjs [bilder]
import { chromium, openPage, pickWho } from './helpers.mjs';
const OUT = process.argv[2] || '';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'hopstest2' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local&jumpbot=1', store: { me: 'jos', prefs } });
const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
const a = A.page, b = B.page;
const shot = (pg, n) => (OUT ? pg.screenshot({ path: `${OUT}/hh-${n}.png` }) : null);
const fails = [];
const check = (ok, text) => { console.log(`${ok ? '✓' : '✗'} ${text}`); if (!ok) fails.push(text); };
await pickWho(a, 'jos'); await pickWho(b, 'joh'); await a.waitForTimeout(2200);
const card = (await a.textContent('.toy.jump')).replace(/\s+/g, ' ');
check(/Hürde heute: 100 m/.test(card) && !/Heute \d/.test(card), `Lobby-Karte: „${card.trim().slice(0, 90)}“`);
await a.click('.toy.jump'); await a.waitForTimeout(1200);
check((await a.textContent('.jp-t-next')).includes('100 m'), 'Startbildschirm: nächste Hürde 100 m');
await shot(a, '1-start');
await a.click('[data-a="start"]');
// Hüpfen, bis der erste Punkt da ist (Autopilot; fällt er vorher runter: „Nochmal hüpfen“)
let got = false;
for (let run = 1; run <= 6 && !got; run++) {
  const r = await Promise.race([
    a.waitForSelector('.jp-got:not([hidden])', { timeout: 150000 }).then(() => 'punkt'),
    a.waitForSelector('.jp-over:not([hidden]) [data-a="again"]', { timeout: 150000 }).then(() => 'ende'),
  ]).catch(() => 'zeit');
  if (r === 'punkt') { got = true; console.log(`Lauf ${run}: 100 m geschafft`); break; }
  console.log(`Lauf ${run}: ${r === 'ende' ? (await a.textContent('.jp-res-h b')) + ' m, nochmal' : 'Zeit um'}`);
  if (r === 'ende') await a.click('[data-a="again"]');
  else break;
}
check(got, 'Hürde 100 m in einem Lauf geschafft');
await a.waitForTimeout(400);
await shot(a, '2-punkt');
check(/Hürde 150 m/.test(await a.textContent('.jp-try')), 'Während des Laufs hängt die nächste Hürde bei 150 m');
const stats = (pg) => pg.evaluate((ns) => (JSON.parse(localStorage.getItem(`kk-${ns}:stats`)) || []).filter((r) => r.game === 'jump'), pg === a ? 'a' : 'b');
const day = await a.evaluate(() => new Date().toLocaleDateString('sv'));
const sa = await stats(a);
check(sa.some((r) => r.id === `jump:jos:${day}:0` && r.winner === 'jos'), `Punkt in der Bilanz von Baby (${sa.map((r) => r.id).join(', ')})`);
// Lauf beenden (über die Pause), Ergebnis prüfen
await a.click('.jp-pause'); await a.waitForTimeout(300);
await a.click('[data-a="stop"]'); await a.waitForTimeout(600);
const res = (await a.textContent('.jp-card')).replace(/\s+/g, ' ');
check(/\+\d+ Punkte? fürs Duell/.test(res), `Ergebnis: „${res.trim().slice(0, 100)}“`);
await shot(a, '3-ergebnis');
// Live beim anderen Handy angekommen?
await b.waitForTimeout(1500);
const sb = await stats(b);
check(sb.some((r) => r.id === `jump:jos:${day}:0`), 'Punkt ist live auf Johanns Handy angekommen');
const pill = (await b.textContent('[data-slot="pill"]').catch(() => '')).replace(/\s+/g, '');
check(/^[1-9]\d*0$/.test(pill) || pill.startsWith(String(sa.length)), `Johanns Lobby zeigt die Bilanz (${pill})`);
// Fertig → Startbildschirm zeigt den Stand von heute
await a.click('[data-a="close"]'); await a.waitForTimeout(700);
const n = sa.length;
const head = (await a.textContent('.jp-t-head')).replace(/\s+/g, ' ');
check(head.includes(`${n} Punkt`), `Heute-Anzeige: „${head.trim()}“`);
check((await a.textContent('.jp-t-next')).includes(`${100 + 50 * n} m`), `Nächste Hürde jetzt ${100 + 50 * n} m`);
await shot(a, '4-heute');
// Derselbe Punkt kommt noch einmal vom anderen Handy → zählt nicht doppelt
await b.evaluate(async () => { const { shareStats } = await import('/js/core/sync.js'); shareStats(); });
await a.waitForTimeout(800);
check((await stats(a)).length === n, 'Abgleich zählt keinen Punkt doppelt');
console.log('ERR A', JSON.stringify(A.errors), 'ERR B', JSON.stringify(B.errors));
if (A.errors.length || B.errors.length) fails.push('Konsolenfehler');
await browser.close();
console.log(fails.length ? `FEHLER: ${fails.length}` : 'OK: alles geprüft');
if (fails.length) process.exit(1);
