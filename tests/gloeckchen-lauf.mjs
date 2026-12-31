// Glöckchenregen im Browser: Lauf weiterspielen, mitten im Wurf zumachen, Hürde, große Truhe, Glücksrad, Lauf beenden.
// Aufruf: node tests/gloeckchen-lauf.mjs [bilder]
import { chromium, openPage, pickWho } from './helpers.mjs';
import { makeRun, WHEEL } from '../js/games/bells/logic.js';
import { BY } from '../js/games/bells/abilities.js';
import { WORLD, BOSS, bossOf, worldOf } from '../js/games/bells/worlds.js';
const OUT = process.argv[2] || '';
const fails = [];
const check = (ok, t) => { console.log(`${ok ? '✓' : '✗'} ${t}`); if (!ok) fails.push(t); };

// Spielstand bauen: ein einziges rosa Glöckchen genau unter Oscar – ein Wurf gerade nach unten schafft das Level
function craft(level, more = {}, have = ['Flummi', 'Echo', 'Echo']) {
  const S = makeRun('probe' + level);
  have.forEach((x) => S.learn(x));
  const bells = [{ id: 0, x: 50, y: 70, kind: 'p', r: 2.5, lit: false, alive: true }, { id: 1, x: 12, y: 50, kind: 'n', r: 2.5, lit: false, alive: true }];
  return { ...S.save(), level, levels: level - 1, wheelDone: true, bells, pinkTotal: 1, pinkHit: 0, balls: 7, ...more };
}

// Drei unabhängige Teile (laufen gleichzeitig): 1 Lauf, Truhe, Rad, Hürden, Ende; 2 Halsband und Laden; 3 Boss und Wecker
async function run(browser, theme, part) {
  const say = (ok, t) => check(ok, `${theme}: ${t}`);
  const key = `kk-g${theme}${part}:bellsRun_jos`;
  const { page, ctx, errors } = await openPage(browser, { ns: `g${theme}${part}`, dpr: OUT ? 2 : 1, query: 'net=local&daily=none', store: { me: 'jos', bellsRun_jos: craft(10), prefs: { mode: 'couch', themeFor: { jos: theme } } } });
  const txt = async (sel) => (await page.textContent(sel)).replace(/\s+/g, ' ').trim();
  const shot = (n) => (OUT ? page.screenshot({ path: `${OUT}/lauf-${theme}-${n}.png` }) : null);
  const save = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const put = (d) => page.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [key, d]);
  // App neu laden: fragt wieder „Wer spielt?“, dann zurück ins Spiel
  const reload = async () => {
    await page.reload(); await page.waitForTimeout(500);
    await pickWho(page, 'jos'); await page.waitForSelector('.toy.grt'); await page.waitForTimeout(900);
    await page.click('.toy.grt'); await page.waitForSelector('.gr-start [data-a="start"]'); await page.waitForTimeout(300);
  };
  const start = async () => {
    await page.waitForSelector('.gr-start [data-a="start"]', { timeout: 8000 });
    await page.click('[data-a="start"]');
    await page.waitForSelector('.gr-stage .sg-start.gone', { state: 'attached', timeout: 8000 });
    await page.waitForTimeout(500);
  };
  const throwDown = async () => {
    const r = await page.locator('.gr-canvas').boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height * 0.6);
    await page.mouse.down(); await page.waitForTimeout(80);
    await page.mouse.move(r.x + r.width / 2, r.y + r.height * 0.7); await page.waitForTimeout(80);
  };

  await pickWho(page, 'jos'); await page.waitForSelector('.toy.grt'); await page.waitForTimeout(1500);
  if (part === 1) {
  say(/Level 10/.test(await txt('[data-slot="sub-bells"]')), `Lobby: „${await txt('[data-slot="sub-bells"]')}“`);
  await page.click('.toy.grt'); await page.waitForSelector('.gr-saved');
  say(/Level 10 mit 7 Knäueln und 3 Fähigkeiten/.test(await txt('.gr-saved')), `Startbild: „${await txt('.gr-saved')}“`);
  await page.click('[data-a="fresh"]');
  say(/löschen/.test(await txt('[data-a="fresh"]')) && !!(await save()), 'Neuer Lauf fragt erst nach');
  await shot('1-start');

  // Mitten im Wurf neu laden: der Wurf wird genau so zu Ende gerechnet → Level 10 geschafft, Punkt fürs Duell, große Truhe
  await start(); await throwDown(); await shot('2-zielen');
  await page.mouse.up(); await page.waitForTimeout(150);
  say(!!(await save()).pending, 'Beim Werfen gesichert');
  await reload(); await start();
  await page.waitForSelector('.gr-pick', { timeout: 8000 });
  const st = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => /:stats$/.test(k)).flatMap(([, v]) => JSON.parse(v)).filter((r) => r.game === 'bells').length);
  say(st === 1, `Level 10 bringt einen Punkt fürs Duell (${st})`);
  await page.waitForTimeout(700); await shot('3-grosse-truhe');
  await page.setViewportSize({ width: 340, height: 640 }); await page.waitForTimeout(300); // kleines Handy: alles passt, Karte sitzt mittig
  const fit = await page.evaluate(() => { const c = document.querySelector('.sg-over .sg-card').getBoundingClientRect(), l = [...document.querySelectorAll('.gr-pick-acts .btn')].map((b) => b.getBoundingClientRect()); return { mid: Math.abs(c.left - (innerWidth - c.right)), btn: l.every((r) => r.left >= c.left && r.right <= c.right && r.height >= 44) }; });
  say(fit.mid < 2 && fit.btn, `Truhe passt auf 340 px (Abweichung ${fit.mid.toFixed(1)})`);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  const d1 = await save();
  say(d1.chest.big && d1.chest.offer.some((x) => BY.get(x).r === 2), `Große Truhe mit Legendärem: ${d1.chest.offer.join(', ')}`);
  await page.click('[data-a="reroll"]'); await page.waitForTimeout(250);
  const d2 = await save();
  say(d2.chest.offer.join() !== d1.chest.offer.join() && !(await page.locator('[data-a="reroll"]').count()), 'Neu würfeln geht einmal');
  await reload(); await start(); await page.waitForSelector('.gr-pick', { timeout: 8000 }); await page.waitForTimeout(900);
  say((await page.locator('.gr-pick').evaluateAll((l) => l.map((x) => x.dataset.pick).join())) === d2.chest.offer.join(), 'Neu laden ändert die Truhe nicht');
  await page.click('.gr-pick'); await page.waitForTimeout(700);
  const d3 = await save();
  say(d3.level === 11 && d3.have[d2.chest.offer[0]] >= 1, `Genommen: ${d2.chest.offer[0]}, weiter mit Level ${d3.level}`);
  await page.waitForSelector('.gr-intro', { timeout: 5000 }); await page.waitForTimeout(300); await shot('3-welt');
  say((await txt('.gr-intro h2')) === WORLD.get(worldOf(d3.seed, 11)).n, `Neue Welt ab Level 11: ${await txt('.gr-intro h2')}`);
  await page.click('[data-a="intro"]'); await page.waitForTimeout(250);
  say(!(await page.locator('.sg-over .sg-card').count()) && (await txt('.gr-world')) === WORLD.get(d3.world).n, 'Karte weg, Welt steht oben links');
  say(await page.locator('.gr-strip .ab').count() === Object.keys(d3.have).length, 'Fähigkeit steht in der Leiste');

  // Glücksrad nach Level 15
  await put(craft(15, { wheelDone: false })); await reload(); await start();
  await throwDown(); await page.mouse.up();
  await page.waitForSelector('[data-a="spin"]', { timeout: 12000 }); await page.waitForTimeout(400); await shot('4-rad');
  const before = +(await txt('.gr-balls b'));
  await page.click('[data-a="spin"]');
  await page.waitForSelector('[data-a="wheel-ok"]', { timeout: 8000 });
  const won = +(await txt('.gr-wheel-win')).match(/\d/)[0];
  const top = await page.evaluate(() => { // Zeigt der Pfeil wirklich auf das gewonnene Feld?
    const p = document.querySelector('.gr-wheel-pin').getBoundingClientRect();
    return [...document.querySelectorAll('.gr-wheel-disc text')].map((t) => { const r = t.getBoundingClientRect(); return { n: +t.textContent, d: Math.hypot(r.x + r.width / 2 - p.x - p.width / 2, r.y + r.height / 2 - p.bottom) }; }).sort((x, y) => x.d - y.d)[0].n;
  });
  say(top === won && WHEEL.includes(won), `Pfeil zeigt auf ${top}, gewonnen ${won}`);
  say(+(await txt('.gr-balls b')) === before + won, `${before} + ${won} Knäuel`);
  await page.click('[data-a="wheel-ok"]'); await page.waitForTimeout(600);
  const d4 = await save();
  say(d4.level === 16 && d4.wheelDone && !(await page.locator('.gr-wheel').count()), 'Rad kommt nur einmal, weiter mit Level 16');

  }
  if (part === 2) {
  // Volles Halsband: eine neue Fähigkeit gibt es nur im Tausch
  const twelve = ['Flummi', 'Echo', 'Echo', 'Rosarot', 'Leckerli', 'Fischhunger', 'Dicke Wolle', 'Gemütliches Körbchen', 'Federleicht', 'Jeder Dritte ein Riese', 'Trampolin', 'Mitdenkendes Körbchen', 'Glasknäuel'];
  await put(craft(12, {}, twelve)); await reload(); await start(); await throwDown(); await page.mouse.up();
  await page.waitForSelector('.gr-way', { timeout: 12000 }); await page.waitForTimeout(500); await page.click('[data-way="chest"]');
  await page.waitForSelector('.gr-pick', { timeout: 12000 }); await page.waitForTimeout(1400);
  say(/Halsband voll/.test(await txt('.gr-picks > .soft')), 'Truhe sagt, dass das Halsband voll ist');
  const want = await page.locator('.gr-pick').evaluateAll((l) => l.find((x) => /nur im Tausch/.test(x.textContent))?.dataset.pick);
  await page.click(`[data-pick="${want}"]`); await page.waitForSelector('.gr-collar'); await page.waitForTimeout(250);
  say(await page.locator('.gr-collar button').count() === 12 && await page.locator('[data-a="swap-ok"]').isDisabled(), `Für ${want} muss eine von 12 weg`);
  await page.click('[data-drop="Glasknäuel"]');
  say(/Klebt fest/.test(await txt('.gr-out')) && await page.locator('[data-a="swap-ok"]').isDisabled(), 'Fluch lässt sich nicht abgeben');
  await page.click('[data-drop="Echo"]');
  say(/Echo abgeben/.test(await txt('[data-a="swap-ok"]')) && /Bisher: .*Alle 2 gehen weg/.test(await txt('.gr-out')), `„${await txt('.gr-out')}“`);
  await shot('7-halsband');
  await page.setViewportSize({ width: 340, height: 640 }); await page.waitForTimeout(300); await shot('7-halsband-340');
  const col = await page.evaluate(() => { const c = document.querySelector('.sg-over .sg-card').getBoundingClientRect(), b = document.querySelector('[data-a="swap-ok"]').getBoundingClientRect(); return { l: c.left, r: innerWidth - c.right, bottom: b.bottom, wide: [...document.querySelectorAll('.gr-collar button')].some((x) => x.scrollWidth > x.clientWidth + 1) }; });
  say(Math.abs(col.l - col.r) < 2 && col.bottom <= 640 && !col.wide, `Tausch passt auf 340 × 640 px (Knopf endet bei ${Math.round(col.bottom)})`);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  await page.click('[data-a="swap-back"]');
  say(await page.locator('.gr-pick').count() >= 3 && !!(await save()).have.Echo, 'Zurück zur Truhe, nichts verloren');
  await page.click(`[data-pick="${want}"]`); await page.click('[data-drop="Echo"]'); await page.click('[data-a="swap-ok"]'); await page.waitForTimeout(500);
  const d5 = await save();
  say(d5.have[want] === 1 && !d5.have.Echo && Object.keys(d5.have).length === 12 && d5.level === 13, `${want} statt Echo, weiter mit Level ${d5.level}`);

  // Nach Level 8: Boss angekündigt, Weg wählen, in Oscars Laden kaufen – auch wenn die App dabei zugeht
  await put(craft(8, { fish: 40, score: 0 })); await reload(); await start(); await throwDown();
  const who = BOSS.get(bossOf('probe8', 10));
  say(/zwei Leveln/.test(await txt('.gr-boss')) && (await page.getAttribute('.gr-boss', 'aria-label')).includes(who.n), `Oben rechts zwei Level vorher: ${await page.getAttribute('.gr-boss', 'aria-label')}`);
  await page.mouse.up(); await page.waitForSelector('.gr-way', { timeout: 12000 }); await page.waitForTimeout(500); await shot('8-weg');
  say((await txt('.gr-warn')).includes(who.d), `Wegwahl warnt: „${await txt('.gr-warn')}“`);
  await page.click('[data-way="shop"]'); await page.waitForSelector('.gr-shop .gr-pick'); await page.waitForTimeout(500); await shot('8-laden');
  const s0 = await save();
  say(s0.phase === 'shop' && s0.shop.goods.length === 3 && Math.floor(s0.fish) >= 43, `Laden mit ${Math.floor(s0.fish)} Fischen: ${s0.shop.goods.join(', ')}`);
  await page.click('[data-buy="wool"]'); await page.waitForTimeout(200);
  const good = s0.shop.goods[0]; await page.click(`[data-pick="${good}"]`); await page.waitForTimeout(300);
  const s1 = await save();
  say(s1.have[good] >= 1 && s1.balls === s0.balls + 3 && s1.fish < s0.fish - 20 && await page.locator('.gr-shop .gr-pick').count() === 2, `Gekauft: 3 Knäuel und ${good}, noch ${Math.floor(s1.fish)} Fische`);
  await reload(); await start(); await page.waitForSelector('.gr-shop .gr-pick', { timeout: 8000 }); await page.waitForTimeout(300);
  say(await page.locator('.gr-shop .gr-pick').count() === 2 && Math.floor((await save()).fish) === Math.floor(s1.fish), 'App zu und wieder auf: gleicher Laden');
  while (Math.floor((await save()).fish) >= 12) { await page.click('[data-buy="wool"]'); await page.waitForTimeout(150); if (+(await txt('.gr-balls b')) >= 30) break; }
  const poor = page.locator('.gr-shop .poor').first();
  if (await poor.count()) { const f = (await save()).fish; await poor.click(); say(/fehl/.test(await txt('.gr-purse')) && (await save()).fish === f, `Zu teuer: „${await txt('.gr-purse')}“`); }
  await page.click('[data-a="leave"]'); await page.waitForTimeout(500);
  say((await save()).level === 9 && !(await page.locator('.sg-over .sg-card').count()), 'Fertig: weiter mit Level 9');

  }
  if (part === 3) {
  // Boss-Karte, Regel in der Pause
  await put(craft(9)); await reload(); await start(); await throwDown(); await page.mouse.up();
  await page.waitForSelector('.gr-intro.boss', { timeout: 12000 }); await page.waitForTimeout(600); await shot('9-boss');
  const b9 = BOSS.get(bossOf('probe9', 10));
  say((await txt('.gr-intro h2')) === b9.n && (await save()).boss === b9.id, `Boss in Level 10: ${b9.n}`);
  const shots = (await save()).shots; await page.keyboard.press('Space').catch(() => {}); await page.waitForTimeout(200);
  if (await page.locator('[data-a="intro"]').count()) await page.click('[data-a="intro"]');
  await page.waitForTimeout(300); say((await save()).shots === shots, 'Hinter der Karte wird nicht geworfen');
  await page.click('.sg-pause'); await page.waitForSelector('.gr-rule'); say((await txt('.gr-rule')).includes(b9.d), 'Pause nennt die Regeln von Welt und Boss');

  // Der Wecker: Uhr läuft, danach ist der Lauf vorbei
  await put(craft(20, { boss: 'wecker', clock: 3, world: 'markt' })); await reload(); await start();
  const c0 = await txt('.gr-boss b'); await page.click('.sg-pause'); await page.waitForTimeout(1500); await page.click('[data-a="go"]');
  say(/[23] s/.test(c0) && /[123] s/.test(await txt('.gr-boss b')), `Uhr „${c0}“ steht in der Pause`);
  await page.waitForSelector('.sg-res-h', { timeout: 9000 });
  say(/Wecker/.test(await txt('.sg-res-k')) && !(await save()), `Zeit um: „${await txt('.sg-res-k')}“`);
  await page.click('[data-a="close"]'); await page.waitForTimeout(300);

  }
  if (part === 1) {
  // Doppelte Hürde: Level 45 in einem weitergespielten Lauf zählt zwei Punkte (auch wenn heute erst wenige geschafft sind)
  await put(craft(45)); await reload(); await page.waitForSelector('.gr-saved');
  say(/Hürde: Level 45/.test(await txt('.gr-saved')), 'Startbild nennt die nächste Hürde des Laufs');
  await start(); say(/\(×2\)/.test(await txt('.sg-try')), `Anzeige „${await txt('.sg-try')}“`);
  await throwDown(); await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('.gr-stage .sg-score b').textContent === '46', null, { timeout: 15000 }); await page.waitForTimeout(500);
  const ids = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => /:stats$/.test(k)).flatMap(([, v]) => JSON.parse(v)).map((r) => r.id).filter((i) => /^bells2?:/.test(i)));
  say(ids.length === 4 && ids.filter((i) => i.startsWith('bells2:')).length === 1, `Level 45 zählt doppelt (${ids.map((i) => i.replace(/:\d{4}-\d\d-\d\d/, '')).join(', ')})`);

  // Pause: Liste, später weiter, Lauf beenden
  await page.click('.gr-strip'); await page.waitForSelector('.gr-list'); await page.waitForTimeout(400); await shot('5-pause');
  say(await page.locator('.gr-list li').count() === 2, 'Pause zeigt alle Fähigkeiten mit Erklärung');
  say(/2 von 12/.test(await txt('.gr-list-h')) && await page.locator('.gr-list em').count() === 2, `Pause: „${await txt('.gr-list-h')}“`);
  await page.click('[data-a="later"]'); await page.waitForSelector('.gr-saved');
  say(/Level 46/.test(await txt('.gr-saved')), 'Später weiter: Lauf bleibt gespeichert');
  await start(); await page.click('.sg-pause'); await page.click('[data-a="end"]');
  say(/Wirklich/.test(await txt('[data-a="end"]')) && !!(await save()), 'Lauf beenden fragt erst nach');
  await page.click('[data-a="end"]'); await page.waitForSelector('.sg-res-h'); await page.waitForTimeout(2600); await shot('6-ende');
  say(/45/.test(await txt('.sg-res-h')) && !(await save()), `Ergebnis: „${await txt('.sg-res-h')}“, Lauf gelöscht`);
  say(await page.locator('.gr-rev li').count() === 2, `Rückblick: „${await txt('.gr-rev ol')}“`);
  await page.click('[data-a="close"]'); await page.waitForSelector('.gr-start [data-a="start"]');
  say(/Level 45/.test(await txt('[data-slot="rec"]')) && !(await page.locator('.gr-saved').count()), `Rekord: „${await txt('[data-slot="rec"]')}“`);
  }
  say(errors.length === 0, `keine Fehler ${JSON.stringify(errors).slice(0, 300)}`);
  await ctx.close();
}
const browser = await chromium.launch();
const jobs = [1, 2, 3].flatMap((k) => ['baby', 'lila'].map((t) => [t, k]));
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const [t, k] = jobs.shift(); await run(browser, t, k).catch((e) => check(false, `${t} ${k}: ${String(e).slice(0, 500)}`)); } }));
await browser.close();
if (fails.length) { console.log('PROBLEME:\n- ' + fails.join('\n- ')); process.exit(1); }
