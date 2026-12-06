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
// Leistung: Lobby und Hintergrund unter dem Vollbild-Spiel werden nicht gemalt und ihre Animationen ruhen
const under = () => a.evaluate(() => ({
  vis: ['#app', '#scene'].map((q) => getComputedStyle(document.querySelector(q)).visibility),
  running: document.getAnimations().filter((x) => x.playState === 'running' && x.effect?.target?.closest?.('#app, #scene')).length,
}));
const u1 = await under();
check(u1.vis.every((v) => v === 'hidden') && u1.running === 0, `Unter dem Spiel ruht die Lobby (${JSON.stringify(u1)})`);
check(await arrives(b, 1), 'Punkt ist live beim anderen Handy');
const ok = await a.waitForSelector('.fl-stage .sg-over:not([hidden]) [data-a="again"]', { timeout: 60000 }).then(() => true).catch(() => false);
check(ok, 'Flug endet mit „Bonk!“ und Ergebnis-Karte');
await shot(a, '3-ergebnis');
check(/\+\d Punkte? fürs Duell/.test(await txt(a, '.sg-card')), `Ergebnis: „${(await txt(a, '.sg-card')).slice(0, 70)}“`);
check(/nächste Hürde \d+ Tore/.test(await txt(a, '.sg-res-day')), 'Ergebnis zeigt die nächste Hürde');
await a.click('[data-a="close"]'); await a.waitForTimeout(500);
check(await a.$('.fl-stage') === null && /Punkte? fürs Duell/.test(await txt(a, '.sg-t-pts')), 'Zurück am Startbildschirm, Heute-Tafel zeigt Punkte');
const u2 = await under();
check(u2.vis.every((v) => v === 'visible') && u2.running > 0, `Nach dem Spiel ist die Lobby wieder sichtbar und lebendig (${JSON.stringify(u2)})`);
// Vorgemaltes Leuchten (js/games/glow.js) sieht aus wie das alte shadowBlur – Pixel für Pixel verglichen
const glow = await a.evaluate(async () => {
  const { glowDisc, glowShape } = await import('./js/games/glow.js');
  const { HEART } = await import('./js/art/heart.js');
  const W = 300, H = 240, out = {};
  const pair = (paint) => {
    const cs = [0, 1].map((neu) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.fillStyle = '#160936'; g.fillRect(0, 0, W, H);
      paint(g, !!neu); return g.getImageData(0, 0, W, H).data;
    });
    let max = 0; for (let i = 0; i < cs[0].length; i++) if (i % 4 !== 3) max = Math.max(max, Math.abs(cs[0][i] - cs[1][i]));
    return max;
  };
  out.glocke = pair((g, neu) => {
    g.setTransform(7.8, 0, 0, 7.8, 0, 0); g.translate(18.3, 14.1); g.rotate(0.3); g.scale(1.4, 1.4); g.globalAlpha = 0.7;
    if (neu) glowDisc(g, 7.8 * 1.4, 3.2, '#FF6FB5', 36); else { g.shadowColor = '#FF6FB5'; g.shadowBlur = 36; }
    g.fillStyle = '#FFD36E'; g.beginPath(); g.arc(0, 0, 3.2, 0, Math.PI * 2); g.fill();
  });
  out.herz = pair((g, neu) => {
    const path = new Path2D(HEART.left), k = 8.5 / 190;
    g.setTransform(7.8, 0, 0, 7.8, 0, 0); g.translate(19.4, 15.7); g.rotate(-0.4); g.scale(k, k); g.translate(-78, -112);
    if (neu) glowShape(g, 7.8 * k, 'test-herz', 8, 12, 140, 200, '#FF6FB5', 28, (x, u) => { x.scale(u, u); x.translate(-8, -12); x.fill(path); });
    else { g.shadowColor = '#FF6FB5'; g.shadowBlur = 28; }
    g.fillStyle = '#FF6FB5'; g.fill(path);
  });
  out.neon = pair((g, neu) => {
    const s = 3.9, X = 70.3, Y = 57.6, Wd = 16 * s, h = 2.6 * s, lw = s * 0.6, dash = [s * 1.6, s * 1.2];
    g.setTransform(2, 0, 0, 2, 0, 0);
    if (neu) glowShape(g, 2, 'test-neon', X - Wd / 2 - lw, Y - h / 2 - lw, Wd + lw * 2, h + lw * 2, '#47E5FF', 12, (c, k) => {
      c.scale(k, k); c.translate(lw, lw); c.strokeStyle = '#47E5FF'; c.lineWidth = lw; c.setLineDash(dash); c.fillStyle = 'rgba(255,255,255,.10)';
      c.beginPath(); c.roundRect(0, 0, Wd, h, h / 2); c.fill(); c.stroke();
    });
    else { g.shadowColor = '#47E5FF'; g.shadowBlur = 12; }
    g.strokeStyle = '#47E5FF'; g.lineWidth = lw; g.setLineDash(dash); g.fillStyle = 'rgba(255,255,255,.10)';
    g.beginPath(); g.roundRect(X - Wd / 2, Y - h / 2, Wd, h, h / 2); g.fill(); g.stroke();
  });
  return out;
});
check(Object.values(glow).every((m) => m <= 10), `Vorgemaltes Leuchten = altes Leuchten (größte Abweichung je Farbkanal von 255: ${JSON.stringify(glow)})`);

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
