// Fotojagd im Browser: nebeneinander (Blitzjagd, Farbjagd), allein (Farbjagd mit Rekord) und weit weg auf
// zwei simulierten Handys (?net=local) – Zoom-Rätsel, Nachstellen, Blitzjagd. Die „Kamera“ bekommt erzeugte Testbilder.
// Prüft auch, dass Fotos zum anderen Handy fliegen, das Album, 340 px und keine Fehler.
// Aufruf: node tests/foto.mjs [bilder-ordner]
import { chromium, openPage, pickWho, noHScroll } from './helpers.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || 'test-bilder';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();

let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const allErrors = [];

// Testbild als PNG: Hintergrund-Verlauf, in der Mitte ein Kreis in der Wunschfarbe
async function photo(page, color = '#ff5fa8', w = 480, h = 640) {
  const b64 = await page.evaluate(([color, w, h]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#9ee3ff'); g.addColorStop(1, '#ffd0e4');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = color; x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) * 0.3, 0, 7); x.fill();
    x.fillStyle = '#3a2d5c'; x.fillRect(w * 0.1, h * 0.08, w * 0.25, h * 0.1);
    return c.toDataURL('image/png').split(',')[1];
  }, [color, w, h]);
  return { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') };
}
// Auslöser drücken und ein Bild „aufnehmen“
async function shoot(page, color, w, h) {
  const file = await photo(page, color, w, h);
  const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), page.click('[data-a="shoot"]')]);
  await fc.setFiles(file);
  await page.waitForSelector('[data-a="send"]', { timeout: 5000 });
}
const state = (page, ns) => page.evaluate(async (ns) => {
  const db = JSON.parse(localStorage.getItem(`kk${ns ? '-' + ns : ''}:sessions`));
  const s = Object.values(db).filter((x) => x.meta.game === 'foto').sort((a, b) => b.updated - a.updated)[0];
  const L = await import('./js/games/foto/logic.js');
  return L.reduce(s.meta, s.evs);
}, ns);
const has = async (page, sel) => (await page.locator(sel).count()) > 0;
// Wie viele Fotos sind wirklich zu sehen (Bild geladen, nicht kaputt)?
const shown = (page, sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((el) => el.querySelector('img')?.naturalWidth > 0).length, sel);
const clickIf = async (page, sel) => { if (await has(page, sel)) { await page.click(sel); return true; } return false; };

// ======================================================================
// 1) Nebeneinander: Blitzjagd über 3 Runden
{
  const { page, errors } = await openPage(browser, { ns: 'c', store: { me: 'jos', prefs: { mode: 'couch' } } });
  const W = (ms) => page.waitForTimeout(ms);
  await pickWho(page, 'jos'); await page.waitForSelector('.toy.foto'); await W(900);
  check(await has(page, '.toy.foto [data-new="foto"]:not([hidden])'), 'Lobby: Fotojagd-Karte mit „Neu“');
  await page.locator('.toy.foto').scrollIntoViewIfNeeded();
  await page.locator('.toy.foto').screenshot({ path: `${OUT}/fj-lobby-baby.png` });
  await page.click('.toy.foto'); await W(900);
  check(await has(page, '.fj-hero .fj-hp.c'), 'Start: Sofortbilder und Kamera oben');
  check(await page.locator('.rcards').first().locator('.rcard').count() === 4, 'Start: vier Jagd-Arten zur Wahl');
  await page.click('.rcard[data-value="3"]');
  await page.screenshot({ path: `${OUT}/fj-setup-baby.png`, fullPage: true });
  await page.click('[data-a="start"]'); await W(900);

  let judged = 0, heart = false, shots = 0;
  for (let i = 0; i < 40; i++) {
    if (await has(page, '.fj-album')) break;
    if (await clickIf(page, '.handoff .btn')) { await W(500); continue; }
    if (await has(page, '[data-a="shoot"]')) {
      if (shots === 0) await page.screenshot({ path: `${OUT}/fj-blitz-task.png`, fullPage: true });
      await shoot(page, shots % 2 ? '#8b5cff' : '#ff5fa8', shots % 3 ? 480 : 640, shots % 3 ? 640 : 480);
      if (shots === 0) { await W(300); await page.screenshot({ path: `${OUT}/fj-blitz-draft.png`, fullPage: true }); }
      shots++;
      await page.click('[data-a="send"]'); await W(600);
      continue;
    }
    if (await has(page, '.fj-j.ok')) {
      if (judged === 0) { await W(1800); await page.screenshot({ path: `${OUT}/fj-blitz-judge.png`, fullPage: true }); }
      // erstes Foto der Partie wird abgelehnt, das zweite bekommt das goldene Herz, der Rest zählt
      if (judged === 0) await page.locator('.fj-j.no').first().click();
      else {
        if (!heart && await has(page, '.fj-heart')) { await page.locator('.fj-heart').first().click(); heart = true; await W(150); await page.screenshot({ path: `${OUT}/fj-blitz-heart.png`, fullPage: true }); }
        await page.locator('.fj-j.ok').first().click();
      }
      judged++; await W(500);
      continue;
    }
    if (await has(page, '.fj-res')) {
      if (judged <= 2) { await W(1500); await page.screenshot({ path: `${OUT}/fj-blitz-result.png`, fullPage: true }); }
      await page.click('.fj-res .btn.primary'); await W(600);
      continue;
    }
    await W(400);
  }
  const st = await state(page, 'c');
  check(st.phase === 'end' && shots === 6 && judged === 6, `Blitz nebeneinander: fertig nach 6 Fotos (${shots}) und 6 Urteilen (${judged})`);
  check(st.R[0].judge[st.R[0].lead] === false || Object.values(st.R[0].judge).includes(false), 'Blitz: ein Foto wurde abgelehnt');
  check(Object.values(st.hearts).filter((x) => x != null).length >= 1, 'Blitz: goldenes Herz verschenkt');
  check(st.winner && st.score.jos + st.score.joh > 0, `Blitz: Gewinner ${st.winner} (${st.score.jos} : ${st.score.joh})`);
  await W(1200);
  check(await page.locator('.fj-album .fj-aitem').count() === 6, 'Album: 6 Fotos');
  check(await shown(page, '.fj-album .fj-img') === 6, 'Album: alle Fotos geladen');
  await page.screenshot({ path: `${OUT}/fj-blitz-end.png`, fullPage: true });
  await page.locator('.fj-aitem').first().click(); await W(700);
  check(await has(page, '.fj-view img'), 'Album: Foto groß ansehen');
  await page.screenshot({ path: `${OUT}/fj-viewer.png` });
  await page.keyboard.press('Escape'); await W(400);
  allErrors.push(...errors);
  await page.context().close();
}

// ======================================================================
// 2) Nebeneinander, Lila: Farbjagd – Farbe genau treffen
{
  const { page, errors } = await openPage(browser, { ns: 'd', store: { me: 'joh', prefs: { mode: 'couch', themeFor: { joh: 'lila' } } } });
  const W = (ms) => page.waitForTimeout(ms);
  await pickWho(page, 'joh'); await page.waitForSelector('.toy.foto'); await W(1500);
  await page.locator('.toy.foto').scrollIntoViewIfNeeded(); await W(300);
  await page.locator('.toy.foto').screenshot({ path: `${OUT}/fj-lobby-lila.png` });
  await page.click('.toy.foto'); await W(900);
  await page.click('.rcard[data-value="farbe"]'); await W(200);
  await page.click('.rcard[data-value="3"]');
  await page.screenshot({ path: `${OUT}/fj-setup-lila.png`, fullPage: true });
  await page.click('[data-a="start"]'); await W(900);
  let shots = 0;
  for (let i = 0; i < 40; i++) {
    if (await has(page, '.fj-album')) break;
    if (await clickIf(page, '.handoff .btn')) { await W(500); continue; }
    if (await has(page, '[data-a="shoot"]')) {
      const target = (await page.$eval('.fj-swatch', (el) => el.style.getPropertyValue('--c'))).trim();
      if (shots === 0) await page.screenshot({ path: `${OUT}/fj-farbe-task.png`, fullPage: true });
      // joh trifft genau, jos daneben
      const who = (await page.textContent('.fj-kick')).includes('Jo') ? 0 : 0;
      await shoot(page, shots % 2 === 0 ? target : '#777777');
      await W(300);
      // Mitte antippen (dort ist der Kreis)
      const box = await page.locator('.fj-sample').boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await W(200);
      if (shots === 0) await page.screenshot({ path: `${OUT}/fj-farbe-draft.png`, fullPage: true });
      const pct = +(await page.textContent('[data-slot="pct"]')).replace(/\D/g, '');
      if (shots % 2 === 0) check(pct >= 95, `Farbjagd: genaue Farbe misst ${pct} %`);
      shots += 1 + who;
      await page.click('[data-a="send"]'); await W(600);
      continue;
    }
    if (await has(page, '.fj-res')) {
      if (shots === 2) { await W(1500); await page.screenshot({ path: `${OUT}/fj-farbe-result.png`, fullPage: true }); }
      await page.click('.fj-res .btn.primary'); await W(600);
      continue;
    }
    await W(400);
  }
  const st = await state(page, 'd');
  check(st.phase === 'end' && shots === 6, `Farbjagd nebeneinander: fertig nach ${shots} Fotos`);
  check(st.R.every((R) => R.best && R.pts[R.best] >= 3), 'Farbjagd: wer näher dran ist, bekommt 3+ Punkte');
  await W(1000);
  await page.screenshot({ path: `${OUT}/fj-farbe-end-lila.png`, fullPage: true });
  allErrors.push(...errors);
  await page.context().close();
}

// ======================================================================
// 3) Allein: Farbjagd mit Rekord, 340 px (ohne Code für „weit weg“ – darf trotzdem starten)
{
  const { page, errors } = await openPage(browser, { ns: 'e', w: 340, h: 740, store: { me: 'jos', prefs: { mode: 'remote' } } });
  const W = (ms) => page.waitForTimeout(ms);
  await pickWho(page, 'jos', 'solo'); await W(1200);
  await page.click('.toy.foto'); await W(900);
  check(await has(page, '.fj-hero') && !(await has(page, '.rcard[data-value="blitz"]')), 'Allein: direkt Farbjagd, keine Art-Auswahl');
  check(await noHScroll(page), 'Allein 340 px: Startseite ohne seitliches Scrollen');
  await page.click('.rcard[data-value="3"]');
  await page.click('[data-a="start"]'); await W(900);
  check(!(await has(page, '.handoff')), 'Allein: keine Übergabe');
  for (let r = 0; r < 3; r++) {
    const target = (await page.$eval('.fj-swatch', (el) => el.style.getPropertyValue('--c'))).trim();
    await shoot(page, target, 640, 480);
    const box = await page.locator('.fj-sample').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await W(150);
    if (r === 0) { check(await noHScroll(page), 'Allein 340 px: Farbe antippen ohne seitliches Scrollen'); await page.screenshot({ path: `${OUT}/fj-solo-340-draft.png`, fullPage: true }); }
    await page.click('[data-a="send"]'); await W(700);
    if (r === 0) await page.screenshot({ path: `${OUT}/fj-solo-340-result.png`, fullPage: true });
    await page.click('.fj-res .btn.primary'); await W(600);
  }
  await W(800);
  const st = await state(page, 'e');
  check(st.phase === 'end' && st.solo === 'jos' && st.winner === null, 'Allein: Ende ohne Duell-Gewinner');
  const best = await page.evaluate(() => JSON.parse(localStorage.getItem('kk-e:foto:best:farbe:3')));
  check(best >= 90, `Allein: Rekord gespeichert (${best} %)`);
  check(await has(page, '.fj-album'), 'Allein: Album am Ende');
  await page.screenshot({ path: `${OUT}/fj-solo-340-end.png`, fullPage: true });
  allErrors.push(...errors);
  await page.context().close();
}

// ======================================================================
// 4) Weit weg: zwei Handys – Zoom-Rätsel, Nachstellen, Blitzjagd
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const prefs = { mode: 'remote', code: 'testraum-foto' };
  const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs } });
  const B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
  await pickWho(A.page, 'jos'); await pickWho(B.page, 'joh');
  await A.page.waitForTimeout(2500);
  const W = (ms) => A.page.waitForTimeout(ms);
  const start = async (kind, rounds) => {
    await A.page.click('.toy.foto'); await W(800);
    await A.page.click(`.rcard[data-value="${kind}"]`); await W(150);
    await A.page.click(`.rcard[data-value="${rounds}"]`);
    if (await has(A.page, '[data-slot="first-sec"]:not([hidden]) .seg-opt[data-value="jos"]')) await A.page.click('[data-slot="first-sec"] .seg-opt[data-value="jos"]');
    await A.page.click('[data-a="start"]'); await W(900);
    await B.page.click('.invite .btn.primary'); await W(1000);
  };
  const home = async () => {
    for (const P of [A, B]) await P.page.click('.result .btn:not(.primary)').catch(() => {});
    await W(1000);
  };
  const next = async () => { for (const P of [A, B]) await clickIf(P.page, '.fj-res .btn.primary'); await W(700); };

  // ---------- Zoom-Rätsel ----------
  await start('zoom', 2);
  check(await has(B.page, '.wait-card, .waitcard, .wait'), 'Zoom: B wartet, während A fotografiert');
  await shoot(A.page, '#ffb23f');
  // Stelle oben links wählen
  const box = await A.page.locator('.fj-sample').boundingBox();
  await A.page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.15); await W(200);
  await A.page.screenshot({ path: `${OUT}/fj-zoom-pick.png`, fullPage: true });
  await A.page.click('[data-a="send"]'); await W(2500);
  check(await shown(B.page, '.fj-zoom .fj-img.has') === 1, 'Zoom: Foto ist auf Handy B angekommen');
  await B.page.screenshot({ path: `${OUT}/fj-zoom-B-step1.png`, fullPage: true });
  await B.page.fill('.fj-gform input', 'Ein Kissen'); await B.page.click('.fj-gform button'); await W(900);
  check((await B.page.textContent('.fj-bub')).includes('Kissen') && await has(A.page, '[data-a="wrong"]'), 'Zoom: A sieht die Antwort und urteilt');
  await A.page.click('[data-a="wrong"]'); await W(900);
  await B.page.click('[data-a="out"]'); await W(1400);
  await B.page.fill('.fj-gform input', 'Sonne'); await B.page.click('.fj-gform button'); await W(900);
  await A.page.screenshot({ path: `${OUT}/fj-zoom-A-verdict.png`, fullPage: true });
  await A.page.click('[data-a="right"]'); await W(1500);
  let a = await state(A.page, 'a'), b = await state(B.page, 'b');
  check(a.R[0].solved && a.R[0].pts.joh === 3 && a.R[0].pts.jos === 2, `Zoom: auf Stufe 3 erraten → B 3, A 2 (${a.R[0].pts.joh}/${a.R[0].pts.jos})`);
  check(JSON.stringify(a.score) === JSON.stringify(b.score), 'Zoom: beide Handys gleicher Stand');
  await B.page.screenshot({ path: `${OUT}/fj-zoom-B-result.png`, fullPage: true });
  await next();
  // Runde 2: B fotografiert, A gibt auf
  check(await has(B.page, '[data-a="shoot"]') && !(await has(A.page, '[data-a="shoot"]')), 'Zoom: Runde 2 fotografiert B');
  await shoot(B.page, '#4fd08a', 640, 480);
  await B.page.click('[data-a="send"]'); await W(2500);
  check(await shown(A.page, '.fj-zoom .fj-img.has') === 1, 'Zoom: Foto von B ist auf Handy A angekommen');
  await A.page.click('[data-a="giveup"]'); await W(1200);
  await next();
  await W(1200);
  a = await state(A.page, 'a');
  check(a.phase === 'end' && a.winner === 'joh', `Zoom: Ende, B gewinnt (${a.score.jos} : ${a.score.joh})`);
  check(await shown(A.page, '.fj-album .fj-img') === 2 && await shown(B.page, '.fj-album .fj-img') === 2, 'Zoom: Album auf beiden Handys mit 2 Fotos');
  await home();

  // ---------- Nachstellen ----------
  await start('kopie', 2);
  await shoot(A.page, '#ff5fa8');
  await A.page.click('[data-a="send"]'); await W(2500);
  check(await shown(B.page, '.fj-task .fj-img') === 1, 'Nachstellen: Vorbild ist bei B angekommen');
  await B.page.screenshot({ path: `${OUT}/fj-kopie-B-task.png`, fullPage: true });
  await shoot(B.page, '#ff6fb0');
  await B.page.click('[data-a="send"]'); await W(2500);
  check(await shown(A.page, '.fj-wipe .fj-img') === 2, 'Nachstellen: A sieht beide Fotos übereinander');
  // Regler auf dem Bild ziehen
  const wb = await A.page.locator('.fj-wipe').boundingBox();
  await A.page.mouse.click(wb.x + wb.width * 0.25, wb.y + wb.height / 2); await W(200);
  const cut = await A.page.$eval('.fj-wipe', (el) => el.style.getPropertyValue('--cut'));
  check(Math.abs(parseInt(cut, 10) - 25) <= 3, `Nachstellen: Vergleich lässt sich verschieben (${cut})`);
  await A.page.screenshot({ path: `${OUT}/fj-kopie-A-rate.png`, fullPage: true });
  check(!(await has(B.page, '.fj-star')), 'Nachstellen: nur das Vorbild vergibt Sterne');
  await A.page.click('.fj-star[data-n="4"]'); await W(1200);
  await B.page.screenshot({ path: `${OUT}/fj-kopie-B-result.png`, fullPage: true });
  await next();
  await shoot(B.page, '#8b5cff'); await B.page.click('[data-a="send"]'); await W(2500);
  await shoot(A.page, '#8b5cff'); await A.page.click('[data-a="send"]'); await W(2500);
  await B.page.click('.fj-star[data-n="5"]'); await W(1200);
  await next(); await W(1000);
  a = await state(A.page, 'a'); b = await state(B.page, 'b');
  check(a.phase === 'end' && a.score.joh === 4 && a.score.jos === 5 && b.winner === 'jos', `Nachstellen: Ende ${a.score.jos} : ${a.score.joh}, A gewinnt`);
  check(await shown(B.page, '.fj-album .fj-img') === 4, 'Nachstellen: Album auf B mit 4 Fotos');
  await B.page.screenshot({ path: `${OUT}/fj-kopie-B-end.png`, fullPage: true });
  await home();

  // ---------- Blitzjagd weit weg ----------
  await start('blitz', 3);
  check(await has(A.page, '.fj-timer') && await has(B.page, '.fj-timer'), 'Blitz weit weg: beide jagen gleichzeitig mit Uhr');
  for (let r = 0; r < 3; r++) {
    await shoot(A.page, '#ff5fa8'); await A.page.click('[data-a="send"]'); await W(500);
    if (r === 0) {
      check(await has(B.page, '.fj-pstat.done'), 'Blitz weit weg: B sieht „hat schon abgedrückt“');
      await A.page.screenshot({ path: `${OUT}/fj-blitz-remote-A-wait.png`, fullPage: true });
    }
    await shoot(B.page, '#8b5cff'); await B.page.click('[data-a="send"]'); await W(2800);
    check(await shown(A.page, '.fj-pair .fj-img') === 2 && await shown(B.page, '.fj-pair .fj-img') === 2, `Blitz weit weg R${r + 1}: beide sehen beide Fotos`);
    if (r === 0) {
      check(!(await has(A.page, '.fj-side.jos .fj-j')) && await has(A.page, '.fj-side.joh .fj-j'), 'Blitz weit weg: A bewertet nur das Foto von B');
      await B.page.screenshot({ path: `${OUT}/fj-blitz-remote-B-judge.png`, fullPage: true });
    }
    await A.page.locator('.fj-j.ok').first().click(); await W(400);
    await B.page.locator('.fj-j.ok').first().click(); await W(1200);
    await next();
  }
  await W(1000);
  a = await state(A.page, 'a'); b = await state(B.page, 'b');
  check(a.phase === 'end' && a.winner === 'jos' && b.winner === 'jos', `Blitz weit weg: A immer schneller → gewinnt (${a.score.jos} : ${a.score.joh})`);
  const bil = await A.page.evaluate(() => JSON.parse(localStorage.getItem('kk-a:stats') || '[]').filter((r) => r.game === 'foto').length);
  check(bil >= 3, `Bilanz: Fotojagd-Partien gezählt (${bil})`);
  await A.page.screenshot({ path: `${OUT}/fj-blitz-remote-A-end.png`, fullPage: true });
  check(await noHScroll(A.page) && await noHScroll(B.page), 'Weit weg: kein seitliches Scrollen');
  allErrors.push(...A.errors, ...B.errors);
  await ctx.close();
}

const errs = allErrors.filter((e) => !/favicon|net::ERR|Failed to load resource/.test(e));
check(errs.length === 0, 'Keine Fehler in der Konsole' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
await browser.close();
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nAlle Fotojagd-Prüfungen bestanden');
process.exit(fails ? 1 : 0);
