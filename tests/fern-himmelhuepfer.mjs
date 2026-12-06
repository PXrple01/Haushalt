// Zwei simulierte Handys spielen Himmelhüpfer im Fern-Modus: jeder hüpft am eigenen Handy, wann er will.
// Prüft: gleicher Himmel (Startwert), Flagge/Ziel beim zweiten, Warten-Karte, gleiches Ergebnis auf beiden Handys.
// Aufruf: node tests/fern-himmelhuepfer.mjs
import { chromium, openPage, pickWho } from './helpers.mjs';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'hopstest1' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs } });
const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
const a = A.page, b = B.page; const W = (ms) => a.waitForTimeout(ms);
await pickWho(a, 'jos'); await pickWho(b, 'joh'); await W(2200);
await a.click('[data-game="jump"]'); await W(900);
await a.click('[data-a="start"]'); await W(1400);
const state = async (pg, ns) => pg.evaluate(async (ns) => {
  const { reduce } = await import('/js/games/jump/logic.js');
  const ss = JSON.parse(localStorage.getItem(`kk-${ns}:sessions`));
  const s = Object.values(ss).sort((x, y) => y.updated - x.updated)[0];
  const r = reduce(s.meta, s.evs);
  return { phase: r.phase, seed: r.seed, best: { jos: r.best.jos?.h ?? null, joh: r.best.joh?.h ?? null }, ghost: (r.best.jos?.g || '').length, done: r.done, winner: r.winner };
}, ns);
// Ein Versuch: Pfeiltaste halten, bis man runterfällt (sonst nach 40 s über die Pause beenden)
async function hop(pg, key) {
  await pg.bringToFront();
  await pg.click('[data-a="go"]'); await pg.waitForTimeout(2600);
  await pg.keyboard.down(key);
  const ok = await pg.waitForSelector('.jp-over:not([hidden])', { timeout: 40000 }).then(() => true, () => false);
  await pg.keyboard.up(key);
  if (!ok) { await pg.click('.jp-pause'); await pg.waitForTimeout(300); await pg.click('[data-a="stop"]'); }
  await pg.waitForTimeout(700);
  const h = (await pg.textContent('.jp-res-h b')).trim();
  await pg.click('[data-a="board"]'); await pg.waitForTimeout(900);
  return Number(h);
}
async function done(pg) {
  await pg.click('[data-a="done"]'); await pg.waitForTimeout(400);
  await pg.click('.dialog .btn.primary'); await pg.waitForTimeout(1200);
}
const ha = await hop(a, 'ArrowRight');
await done(a);
const waitA = await a.locator('.wait-card, .waitcard, [class*="wait"]').count();
console.log(`Baby hüpft ${ha} m und ist fertig | Warten-Karte bei Baby: ${waitA > 0}`);
// B nimmt die Einladung an (oder öffnet die Partie über die Lobby)
await b.bringToFront();
const inv = await b.$('.invite .btn.primary');
if (inv) await inv.click(); else await b.click('.resume [data-sid], .resume button').catch(() => {});
await W(1500);
const sa = await state(a, 'a'), sb0 = await state(b, 'b');
const goal = (await b.textContent('.jp-goal').catch(() => '')).replace(/\s+/g, ' ').trim();
console.log(`Gleicher Himmel: ${sa.seed === sb0.seed} | Ziel bei Johann: „${goal}“ | Geist mitgeschickt: ${sa.ghost > 0}`);
const hb = await hop(b, 'ArrowLeft');
await done(b);
await W(2600);
const ea = await state(a, 'a'), eb = await state(b, 'b');
console.log(`Johann hüpft ${hb} m`);
console.log('Ende A:', ea.phase, JSON.stringify(ea.best), ea.winner, '| B:', eb.phase, JSON.stringify(eb.best), eb.winner);
const ok = ea.phase === 'end' && eb.phase === 'end' && ea.winner === eb.winner && ea.best.jos === ha && eb.best.joh === hb && sa.seed === sb0.seed;
console.log(ok ? 'OK: gleiches Ergebnis auf beiden Handys' : 'FEHLER: Ergebnis passt nicht');
console.log('A:', (await a.textContent('.result').catch(() => '-')).replace(/\s+/g, ' ').trim().slice(0, 90));
console.log('ERR A', JSON.stringify(A.errors), 'ERR B', JSON.stringify(B.errors));
await browser.close();
if (!ok) process.exit(1);
