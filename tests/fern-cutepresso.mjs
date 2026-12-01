// Zwei simulierte Handys (?net=local) spielen Cutepresso im Fern-Modus, danach eine Runde Nebeneinander.
// Aufruf: node tests/fern-cutepresso.mjs [bilder-ordner]
import { chromium, openPage } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'testraum-cp' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs } });
const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
await A.page.click('.wer-name.jos'); await B.page.click('.wer-name.joh');
await A.page.waitForTimeout(2500);
await A.page.screenshot({ path: `${OUT}/cp-A-lobby.png` });

// Lösung der laufenden Runde aus der Partie berechnen (wie die App selbst)
const answer = (P, ns) => P.page.evaluate(async (ns) => {
  const db = JSON.parse(localStorage.getItem(`kk-${ns}:sessions`));
  const s = Object.values(db).sort((a, b) => b.updated - a.updated)[0];
  const L = await import('./js/games/cutepresso/logic.js');
  const st = L.reduce(s.meta, s.evs);
  const me = JSON.parse(localStorage.getItem(`kk-${ns}:me`));
  const r = st.mode === 'remote' ? st.cur[me] : L.couchTurn(st).r;
  return st.list[r].words.join('');
}, ns);
const type = async (P, word) => { for (const c of word) await P.page.click(`.cp-kb .key[data-k="${c}"]`); };
const enter = (P) => P.page.click('.cp-kb .key[data-k="Enter"]');

await A.page.click('[data-game="cutepresso"]'); await A.page.waitForTimeout(700);
await A.page.screenshot({ path: `${OUT}/cp-A-setup.png` });
await A.page.click('.seg-opt[data-value="1"]');
await A.page.click('.seg-opt[data-value="leicht"]');
await A.page.click('[data-a="start"]'); await A.page.waitForTimeout(900);
await B.page.click('.invite .btn.primary'); await B.page.waitForTimeout(900);
await A.page.screenshot({ path: `${OUT}/cp-A-ready.png` });
const sol = await answer(A, 'a');
console.log('Lösung:', sol, '| B gleich:', (await answer(B, 'b')) === sol);
await A.page.click('.cp-ready .btn.primary'); await B.page.click('.cp-ready .btn.primary');
await A.page.waitForTimeout(700);
// A: unvollständig abschicken → Hinweis; dann falsch, Kästchen antippen und korrigieren
await type(A, sol.slice(0, 3)); await enter(A); await A.page.waitForTimeout(300);
console.log('Lücke-Hinweis:', await A.page.textContent('.toast').catch(() => '-'));
const wrong = sol.slice(0, -1) + (sol.at(-1) === 'E' ? 'A' : 'E');
await type(A, wrong.slice(3)); await enter(A); await A.page.waitForTimeout(1400);
await A.page.screenshot({ path: `${OUT}/cp-A-row1.png` });
console.log('A Zeile 1:', await A.page.$$eval('.cp-row:not(.in):not(.empty) >> nth=0 >> .cp-t', (t) => t.map((x) => x.className.split(' ').find((c) => 'gypx'.includes(c) && c.length === 1)).join('')).catch(async () => (await A.page.$$eval('.cp-board .cp-row:first-child .cp-t', (t) => t.map((x) => x.className.replace('cp-t', '').trim()[0]).join('')))));
await A.page.click('.cp-row.in .cp-t[data-k="1"]');
console.log('Cursor auf 2:', await A.page.$eval('.cp-row.in .cp-t.cur', (t) => t.dataset.k));
await B.page.screenshot({ path: `${OUT}/cp-B-opp.png` });
console.log('B sieht A:', (await B.page.textContent('.cp-opp')).replace(/\s+/g, ' ').trim());
// B löst zuerst, A danach
await type(B, sol); await enter(B); await B.page.waitForTimeout(1800);
await B.page.screenshot({ path: `${OUT}/cp-B-done.png` });
console.log('B Auflösung:', (await B.page.textContent('.cp-reveal')).replace(/\s+/g, ' ').trim());
await A.page.reload(); await A.page.waitForTimeout(2200);
console.log('A nach Reload:', await A.page.$$eval('.cp-board .cp-row:not(.empty):not(.in)', (r) => r.length), 'Zeilen');
await type(A, sol); await enter(A); await A.page.waitForTimeout(2000);
await A.page.screenshot({ path: `${OUT}/cp-A-done.png` });
await A.page.click('.cp-done .btn.primary'); await B.page.waitForTimeout(600);
await B.page.click('.cp-done .btn.primary').catch(() => {});
await A.page.waitForTimeout(1200);
await A.page.screenshot({ path: `${OUT}/cp-A-end.png` });
console.log('A Ergebnis:', (await A.page.textContent('.result')).replace(/\s+/g, ' ').trim());
console.log('B Ergebnis:', (await B.page.textContent('.result')).replace(/\s+/g, ' ').trim());
await A.page.click('.result .btn:not(.primary)'); await A.page.waitForTimeout(1000);
console.log('Bilanz:', (await A.page.textContent('.score-main')).replace(/\s+/g, ' ').trim());
console.log('ERR A', JSON.stringify(A.errors), 'ERR B', JSON.stringify(B.errors));

// ---------- Nebeneinander, Redewendung des Tages ----------
const C = await openPage(browser, { ns: 'c', store: { me: 'jos', prefs: { mode: 'couch' } } });
await C.page.click('.wer-name.jos'); await C.page.waitForTimeout(1800);
await C.page.click('[data-game="cutepresso"]'); await C.page.waitForTimeout(600);
await C.page.click('.rcard[data-value="tag"]');
await C.page.click('.who-seg .seg-opt[data-value="joh"]');
await C.page.click('[data-a="start"]'); await C.page.waitForTimeout(900);
console.log('Übergabe an:', (await C.page.textContent('.handoff .h-title')).trim());
await C.page.click('.handoff .btn'); await C.page.waitForTimeout(600);
await C.page.click('.cp-ready .btn.primary'); await C.page.waitForTimeout(500);
const solC = await answer(C, 'c');
await C.page.click('[data-a="giveup"]'); await C.page.waitForTimeout(400);
await C.page.click('.confirm .btn.danger, .sheet .btn.danger').catch(async () => { await C.page.click('text=Aufgeben >> nth=-1'); });
await C.page.waitForTimeout(900);
console.log('C nach Aufgeben:', (await C.page.textContent('.cp-reveal')).replace(/\s+/g, ' ').trim());
await C.page.click('.cp-done .btn.primary'); await C.page.waitForTimeout(800);
console.log('Übergabe an:', (await C.page.textContent('.handoff .h-title')).trim());
await C.page.click('.handoff .btn'); await C.page.waitForTimeout(600);
await C.page.click('.cp-ready .btn.primary'); await C.page.waitForTimeout(500);
await C.page.keyboard.type(solC.toLowerCase()); await C.page.keyboard.press('Enter'); await C.page.waitForTimeout(1800);
await C.page.screenshot({ path: `${OUT}/cp-C-done.png` });
await C.page.click('.cp-done .btn.primary'); await C.page.waitForTimeout(1200);
console.log('C Ergebnis:', (await C.page.textContent('.result')).replace(/\s+/g, ' ').trim());
await C.page.screenshot({ path: `${OUT}/cp-C-end.png` });
console.log('ERR C', JSON.stringify(C.errors));
await browser.close();
