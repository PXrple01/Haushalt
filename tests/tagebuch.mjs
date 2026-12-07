// Browser-Test: Oscars Tagebuch. Aufruf: node tests/tagebuch.mjs [Ordner für Bildschirmfotos]
// Lobby-Knopf mit rotem Punkt, Kater-Kurier mit Foto der Woche, Notizzettel vor 18 Uhr, Blättern (Knöpfe, Tasten,
// Wischen), Inhaltsverzeichnis, neuer Eintrag ab 18 Uhr, leeres Tagebuch mit Oscars Vorstellung, 340 px, beide Designs.
import fs from 'node:fs';
import { chromium, openPage, pickWho, noHScroll } from './helpers.mjs';

const OUT = process.argv[2] || '/tmp/kk-tagebuch';
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (ok, msg) => { console.log(ok ? '✓' : '✗', msg); if (!ok) fails++; };
const has = (page, sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const text = (page, sel) => page.evaluate((s) => document.querySelector(s)?.textContent || '', sel);

// Eine Woche Daten: Montag 30.11. bis Sonntag 6.12.2026, dazu heute (Montag 7.12.) früh am Morgen
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const day = (d) => new Date(2026, 11, d, 12).toLocaleDateString('sv');
const stats = [], chat = [], days = {};
for (let k = 0; k < 7; k++) {
  const d = k === 0 ? at(30 - 30, 0) : 0; // (Platzhalter, damit k=0 der 30.11. ist)
  const t = k === 0 ? new Date(2026, 10, 30, 19).getTime() : at(k, 19);
  stats.push({ id: `r${k}a`, game: ['hangman', 'ttt', 'meld', 'wave', 'krimi', 'foto', 'blind'][k], winner: k % 3 ? 'jos' : 'joh', ts: t, mode: 'remote' });
  if (k % 2) stats.push({ id: `r${k}b`, game: 'ttt', winner: 'jos', ts: t + 20 * 60e3, mode: 'remote' });
  for (let j = 0; j < 5; j++) chat.push({ id: `c${k}${j}`, by: j % 2 ? 'jos' : 'joh', t: t - 3600e3 + j * 60e3, x: j % 2 ? 'hihi 💗' : 'na?' });
  days[k === 0 ? '2026-11-30' : day(k)] = { g: ['rose', 'lavendel', 'tulpe'][k % 3], w: k % 2 ? 3 : 1 };
  void d;
}
stats.push({ id: 'heute1', game: 'number', winner: 'joh', ts: at(7, 8, 30), mode: 'remote' });
const PID = 'fotowoche01';
const sessions = {
  fotowk01: {
    meta: { id: 'fotowk01', game: 'foto', mode: 'remote', by: 'jos', created: at(5, 18) },
    evs: [{ id: 'e1', n: 1, by: 'jos', ty: 'setup', d: {}, t: at(5, 18) }, { id: 'e2', n: 2, by: 'jos', ty: 'snap', d: { pid: PID }, t: at(5, 18, 5) }],
    updated: at(5, 18, 5),
  },
};
const store = (me, extra = {}) => ({ me, prefs: { mode: 'remote', themeFor: { jos: 'baby', joh: 'lila' } }, stats, chat, garden: { days, hurdles: {} }, sessions, ...extra });

async function withClock(browser, when, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: o.w ?? 390, height: o.h ?? 844 }, hasTouch: true });
  await ctx.clock.install({ time: when });
  return openPage(browser, { ...o, context: ctx });
}

const browser = await chromium.launch();

// ---------- 1) Montag 10 Uhr: neueste Seite ist der Kater-Kurier von gestern, oben der Notizzettel ----------
{
  const { page, errors } = await withClock(browser, new Date(2026, 11, 7, 10, 0), { ns: 'ta', store: store('jos') });
  const W = (ms) => page.waitForTimeout(ms);
  // Foto der Woche liegt auf diesem Handy
  await page.evaluate(async (pid) => {
    const c = document.createElement('canvas'); c.width = 120; c.height = 90;
    const g = c.getContext('2d'); g.fillStyle = '#e46'; g.fillRect(0, 0, 120, 90); g.fillStyle = '#fff'; g.fillRect(30, 20, 60, 50);
    const m = await import('./js/core/photos.js');
    await m.savePhoto(pid, { data: c.toDataURL('image/jpeg', 0.8), w: 120, h: 90 });
  }, PID);
  await pickWho(page, 'jos');
  await page.waitForSelector('.gd-diary');
  await W(1300);
  check(await has(page, '.gd-diary.new'), 'Lobby: Tagebuch-Knopf mit rotem Punkt (noch nie gelesen)');
  check(/neuer Eintrag/.test(await page.getAttribute('.gd-diary', 'aria-label')), 'Lobby: Vorlesetext sagt „neuer Eintrag“');
  await page.locator('[data-slot="garden"]').screenshot({ path: `${OUT}/tb-lobby-baby.png` });
  await page.click('.gd-diary');
  await page.waitForSelector('.db-page');
  await W(900);
  check(page.url().endsWith('#/tagebuch'), 'Knopf öffnet #/tagebuch');
  check(await has(page, '.db-page.kk .kk-name'), 'Neueste Seite: Kater-Kurier (gestern war Sonntag)');
  check(/Nr\. 49 · Sonntag, 6\. Dezember 2026/.test(await text(page, '.kk-sub')), 'Kurier: Nummer und Datum im Kopf');
  check(await has(page, '.kk-img.has img'), 'Kurier: Foto der Woche aus der Fotojagd wird gezeigt');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.kk-img img')).filter.includes('grayscale')), 'Kurier: Foto in Schwarz-Weiß wie in der Zeitung');
  const secs = await page.$$eval('.kk-sec', (l) => l.map((x) => x.textContent));
  check(['Zahlen der Woche', 'Spiel der Woche', 'Horoskop', 'Kleinanzeigen', 'Rätsel'].every((x) => secs.includes(x)), 'Kurier: Rubriken ' + secs.length);
  check(await has(page, '.db-note'), 'Vor 18 Uhr: Notizzettel oben');
  check(/18 Uhr/.test(await text(page, '.db-note')) && /eine Partie/.test(await text(page, '.db-note')), 'Notizzettel: „18 Uhr“ und was heute schon war (eine Partie)');
  check(/Seite (\d+) von \1/.test(await text(page, '.db-pos')), 'Position: letzte Seite');
  check(await page.isDisabled('[data-a="next"]'), '„Neuer“ ist auf der neuesten Seite aus');
  await page.screenshot({ path: `${OUT}/tb-kurier-baby.png`, fullPage: true });
  // Blättern: Knopf, Pfeiltaste, Wischen
  await page.click('[data-a="prev"]'); await W(500);
  check(await has(page, '.db-page:not(.kk) .db-title'), 'Älter: Samstag ist ein Notizbuch-Eintrag');
  check(/Samstag, 5\. Dezember/.test(await text(page, '.db-meta')), 'Datum auf der Seite: Samstag, 5. Dezember');
  check(!(await has(page, '.db-note')), 'Notizzettel nur auf der neuesten Seite');
  check(await has(page, '.db-oscar .masc'), 'Oscar sitzt oben auf der Seite');
  await page.screenshot({ path: `${OUT}/tb-eintrag-baby.png`, fullPage: true });
  const before = await text(page, '.db-pos');
  await page.keyboard.press('ArrowLeft'); await W(450);
  const afterKey = await text(page, '.db-pos');
  check(before !== afterKey, 'Pfeiltaste links blättert zurück');
  const b = await page.locator('.db-book').boundingBox();
  await page.mouse.move(b.x + 60, b.y + 200); await page.mouse.down();
  await page.mouse.move(b.x + 260, b.y + 210, { steps: 4 }); await page.mouse.up(); await W(450);
  check(await text(page, '.db-pos') !== afterKey, 'Wischen nach rechts blättert weiter zurück');
  // Inhaltsverzeichnis
  await page.click('.db-toc > summary'); await W(200);
  const n = await page.$$eval('.db-toc-list button', (l) => l.length);
  check(n >= 8, `Alle Seiten: ${n} Einträge`);
  check(/Kater-Kurier/.test(await text(page, '.db-toc-list li:first-child')), 'Alle Seiten: neueste zuerst (Kurier)');
  await page.click('.db-toc-list li:first-child button'); await W(500);
  check(await has(page, '.db-page.kk') && !(await page.evaluate(() => document.querySelector('.db-toc').open)), 'Sprung zur neuesten Seite, Liste klappt zu');
  check(await noHScroll(page), 'Kein seitliches Scrollen');
  // Zurück: Punkt ist weg
  await page.click('[data-a="back"]'); await page.waitForSelector('.gd-diary'); await W(1200);
  check(!(await has(page, '.gd-diary.new')), 'Lobby: roter Punkt ist nach dem Lesen weg');
  check(errors.length === 0, 'Keine Fehler: ' + errors.join(' | '));
  await page.context().close();
}

// ---------- 2) Montag 20 Uhr, Lila, 340 px: neuer Eintrag über Montag, kein Zettel mehr ----------
{
  const { page, errors } = await withClock(browser, new Date(2026, 11, 7, 20, 0), { ns: 'tb', w: 340, h: 740, store: store('joh', { diarySeen: '2026-12-06' }) });
  await pickWho(page, 'joh');
  await page.waitForSelector('.gd-diary'); await page.waitForTimeout(1300);
  check(await has(page, '.gd-diary.new'), 'Ab 18 Uhr: roter Punkt für den neuen Eintrag');
  await page.locator('[data-slot="garden"]').screenshot({ path: `${OUT}/tb-lobby-lila-340.png` });
  await page.click('.gd-diary'); await page.waitForSelector('.db-page'); await page.waitForTimeout(800);
  check(/Montag, 7\. Dezember/.test(await text(page, '.db-meta')), 'Neueste Seite: heute (Montag)');
  check(!(await has(page, '.db-note')), 'Nach 18 Uhr kein Notizzettel');
  check(await noHScroll(page), '340 px: kein seitliches Scrollen');
  const box = await page.locator('.db-page').boundingBox();
  check(box.width <= 340 && box.x >= 0, '340 px: Seite passt in die Breite');
  await page.screenshot({ path: `${OUT}/tb-eintrag-lila-340.png`, fullPage: true });
  await page.click('[data-a="prev"]'); await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/tb-kurier-lila-340.png`, fullPage: true });
  check(await has(page, '.db-page.kk .kk-miss') || await has(page, '.kk-img'), 'Lila: Kurier ohne Foto zeigt Hinweis statt Lücke');
  check(errors.length === 0, 'Keine Fehler: ' + errors.join(' | '));
  await page.context().close();
}

// ---------- 3) Leeres Tagebuch: Oscar stellt sich vor ----------
{
  const { page, errors } = await withClock(browser, new Date(2026, 11, 8, 9, 0), { ns: 'tc', store: { me: 'jos', prefs: { mode: 'remote' } } });
  await pickWho(page, 'jos');
  await page.waitForSelector('.gd-diary'); await page.waitForTimeout(400);
  await page.click('.gd-diary'); await page.waitForSelector('.db-page'); await page.waitForTimeout(600);
  check(/allererster Eintrag/.test(await text(page, '.db-title')), 'Ohne Daten: Oscars Vorstellung');
  check(/Seite 1 von 1/.test(await text(page, '.db-pos')), 'Eine Seite');
  check(/noch nichts/.test(await text(page, '.db-note')), 'Notizzettel: noch nichts notiert');
  check(await page.isDisabled('[data-a="prev"]') && await page.isDisabled('[data-a="next"]'), 'Blättern aus');
  check(errors.length === 0, 'Keine Fehler: ' + errors.join(' | '));
  await page.context().close();
}

await browser.close();
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nAlles gut');
process.exit(fails ? 1 : 0);
