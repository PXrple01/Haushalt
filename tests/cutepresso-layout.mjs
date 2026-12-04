// Cutepresso-Layout auf Handygröße: Seite darf nicht scrollen, „Grüne einsetzen“ trägt grüne Buchstaben ein,
// Gegner-Leiste klappt auf, letzte Zeile bleibt sichtbar.
// Aufruf: node tests/cutepresso-layout.mjs [bilder-ordner]
import { chromium, openPage } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let bad = 0;
const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) bad++; };

for (const vp of [{ width: 430, height: 932 }, { width: 360, height: 700 }]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true });
  const prefs = { mode: 'remote', code: 'testraum-cpl-' + vp.width };
  const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'joh', prefs } });
  const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'jos', prefs } });
  await A.page.click('.wer-name.joh'); await B.page.click('.wer-name.jos');
  await A.page.waitForTimeout(2200);
  await A.page.click('[data-game="cutepresso"]'); await A.page.waitForTimeout(600);
  await A.page.click('.rcard[data-value="tag"]');  // Redewendung des Tages, wie auf dem Screenshot
  await A.page.click('[data-a="start"]'); await A.page.waitForTimeout(900);
  await B.page.click('.invite .btn.primary'); await B.page.waitForTimeout(900);
  const sol = await A.page.evaluate(async () => {
    const db = JSON.parse(localStorage.getItem('kk-a:sessions'));
    const s = Object.values(db).sort((a, b) => b.updated - a.updated)[0];
    const L = await import('./js/games/cutepresso/logic.js');
    return L.reduce(s.meta, s.evs).list[0].words.join('');
  });
  await A.page.click('.cp-ready .btn.primary'); await B.page.click('.cp-ready .btn.primary');
  await A.page.waitForTimeout(700);
  const type = async (P, w) => { for (const c of w) await P.page.click(`.cp-kb .key[data-k="${c}"]`); await P.page.click('.cp-kb .key[data-k="Enter"]'); await P.page.waitForTimeout(250); };
  check(!(await A.page.$('[data-a="fill"]')), `${vp.width}: ohne grüne Buchstaben kein Knopf`);
  // Baby rät 3× daneben (Gegner-Leiste wächst), Johann rät 2× teilweise richtig
  const wrongish = (i) => [...sol].map((c, j) => ((j + i) % 3 === 0 ? c : (c === 'E' ? 'A' : 'E'))).join('');
  for (let i = 0; i < 3; i++) await type(B, wrongish(i + 1));
  for (let i = 0; i < 2; i++) await type(A, wrongish(i));
  await A.page.waitForTimeout(1300);
  const m = await A.page.evaluate(() => {
    const hist = document.querySelector('.cp-hist'); const last = hist.querySelector('.cp-row:last-child').getBoundingClientRect(); const hb = hist.getBoundingClientRect();
    return { doc: document.documentElement.scrollHeight, vh: innerHeight, sx: document.documentElement.scrollWidth, lastVisible: last.bottom <= hb.bottom + 1, rows: hist.querySelectorAll('.cp-row').length, histH: Math.round(hb.height) };
  });
  check(m.doc <= m.vh, `${vp.width}: Seite scrollt nicht (Höhe ${m.doc} ≤ ${m.vh})`);
  check(m.sx <= vp.width, `${vp.width}: nichts ragt seitlich raus`);
  check(m.lastVisible, `${vp.width}: letzter Versuch ganz sichtbar (${m.rows} Zeilen, Verlauf ${m.histH}px hoch)`);
  await A.page.screenshot({ path: `${OUT}/cpl-${vp.width}-verlauf.png` });
  // Grüne einsetzen
  const want = await A.page.evaluate(async () => {
    const db = JSON.parse(localStorage.getItem('kk-a:sessions'));
    const s = Object.values(db).sort((a, b) => b.updated - a.updated)[0];
    const L = await import('./js/games/cutepresso/logic.js');
    const st = L.reduce(s.meta, s.evs);
    return L.knownGreens(st.pl.joh[0], st.list[0].words.join('').length).map((c) => c || '.').join('');
  });
  await A.page.click('[data-a="fill"]'); await A.page.waitForTimeout(400);
  const got = await A.page.$$eval('.cp-row.in .cp-t', (t) => t.map((x) => x.textContent || '.').join(''));
  check(got === want, `${vp.width}: Grüne eingesetzt (${got})`);
  check(await A.page.$eval('[data-a="fill"]', (b) => b.disabled), `${vp.width}: Knopf danach ausgegraut`);
  const cur = await A.page.$eval('.cp-row.in .cp-t.cur', (t) => Number(t.dataset.k));
  check(want[cur] === '.', `${vp.width}: Cursor steht in der ersten Lücke (${cur})`);
  await A.page.screenshot({ path: `${OUT}/cpl-${vp.width}-gruene.png` });
  // Rückwärts löschen lässt Grüne stehen
  await A.page.click('.cp-kb .key[data-k="Q"]'); 
  for (let i = 0; i < 3; i++) await A.page.click('.cp-kb .key[data-k="Backspace"]');
  const after = await A.page.$$eval('.cp-row.in .cp-t', (t) => t.map((x) => x.textContent || '.').join(''));
  check(after === want, `${vp.width}: Löschen lässt grüne Buchstaben stehen`);
  // Gegner-Leiste aufklappen
  await A.page.click('.cp-opp.slim'); await A.page.waitForTimeout(400);
  const open = await A.page.evaluate(() => ({ minis: document.querySelectorAll('.cp-opp .cp-mini > span').length, doc: document.documentElement.scrollHeight, vh: innerHeight }));
  check(open.minis === 3 && open.doc <= open.vh, `${vp.width}: Gegner-Kästchen aufgeklappt (${open.minis} Zeilen), Seite scrollt trotzdem nicht`);
  const lastVisible = await A.page.evaluate(() => { const h = document.querySelector('.cp-hist'); return h.querySelector('.cp-row:last-child').getBoundingClientRect().bottom <= h.getBoundingClientRect().bottom + 1; });
  check(lastVisible, `${vp.width}: letzter Versuch bleibt nach dem Aufklappen sichtbar`);
  await A.page.screenshot({ path: `${OUT}/cpl-${vp.width}-offen.png` });
  // Lösen
  // Lösen wie im echten Spiel: Grüne stehen schon, nur noch die Lücken tippen
  await type(A, [...sol].filter((c, i) => want[i] === '.').join('')); await A.page.waitForTimeout(1500);
  check(!!(await A.page.$('.cp-reveal')), `${vp.width}: gelöst, Auflösung erscheint`);
  await ctx.close();
}
await browser.close();
console.log(bad ? `${bad} Prüfung(en) fehlgeschlagen` : 'Alles gut.');
process.exit(bad ? 1 : 0);
