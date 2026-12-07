// Chat zwischen zwei Handys + Update-Bildschirm. Prüft: Bläschen nur bei „Weit weg“ (nicht auf „Wer spielt?“),
// rote Zahl + Vorschau beim anderen Handy, Fenster höchstens halb so hoch, „Gesehen“, „tippt …“, großes Emoji,
// Nachricht wartet, wenn das andere Handy weg ist, und kommt beim Wiedersehen an; Tippen im Chat löst kein Spiel aus;
// Update-Diashow kommt einmal, lässt sich durchklicken und kommt danach nicht wieder. Aufruf: node tests/chat.mjs [bilder]
import { chromium, openPage, pickWho } from './helpers.mjs';
const OUT = process.argv[2] || '';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
const prefs = { mode: 'remote', code: 'chattest5' };
const A = await openPage(browser, { context: ctx, ns: 'a', query: 'net=local', store: { me: 'jos', prefs } });
let B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
const a = A.page;
let b = B.page;
const shot = (pg, n) => (OUT ? pg.screenshot({ path: `${OUT}/chat-${n}.png` }) : null);
const fails = [];
const check = (ok, text) => { console.log(`${ok ? '✓' : '✗'} ${text}`); if (!ok) fails.push(text); };
const txt = async (pg, sel) => ((await pg.textContent(sel).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const visible = (pg, sel) => pg.$eval(sel, (e) => !e.hidden && e.getBoundingClientRect().width > 0).catch(() => false);
const badge = (pg) => pg.$eval('.cf-badge', (e) => (e.hidden ? '' : e.textContent)).catch(() => 'x');
const errs = [];

check(!(await visible(a, '.chat-fab')), 'Auf „Wer spielt?“ ist kein Chat-Bläschen');
await pickWho(a, 'jos'); await pickWho(b, 'joh'); await a.waitForTimeout(1800);
check(await visible(a, '.chat-fab') && await visible(b, '.chat-fab'), 'In der Lobby ist das Bläschen da (beide Handys)');
const fb = await a.$eval('.chat-fab', (e) => { const r = e.getBoundingClientRect(); return { l: r.left, b: innerHeight - r.bottom }; });
check(fb.l < 40 && fb.b < 200, `Bläschen unten links (${Math.round(fb.l)} px links, ${Math.round(fb.b)} px unten)`);
check(await badge(b) === '', 'Noch keine rote Zahl');

// A schreibt
await a.click('.chat-fab'); await a.waitForTimeout(450);
const ph = await a.$eval('.chat-panel', (e) => e.getBoundingClientRect().height);
check(ph <= 844 * 0.5 + 1, `Chatfenster höchstens halb so hoch (${Math.round(ph)} px von 844)`);
check(/Johann/.test(await txt(a, '.kc-name')) && /ist gerade da/.test(await txt(a, '.kc-st')), `Kopfzeile: „${await txt(a, '.kc-head')}“`);
await shot(a, '1-leer');
await a.fill('.kc-in', 'hiii 🥹 spielst du gleich mit?');
await a.keyboard.press('Enter');
await a.waitForTimeout(300);
check((await a.$$('.kc-m.me')).length === 1 && (await a.inputValue('.kc-in')) === '', 'Eigene Nachricht steht rechts, Feld ist leer');
check(await until(async () => (await badge(b)) === '1'), 'B: rote Zahl 1');
check(await visible(b, '.chat-peek') && /spielst du gleich mit/.test(await txt(b, '.chat-peek')), `B: Vorschau neben dem Bläschen „${await txt(b, '.chat-peek')}“`);
check(/1 neue Nachricht/.test(await b.getAttribute('.chat-fab', 'aria-label')), 'B: Bläschen sagt „1 neue Nachricht“ (Screenreader)');
await shot(b, '2-zahl');
check(await until(async () => /Angekommen/.test(await txt(a, '.kc-state'))), 'A: „Angekommen“');

// B öffnet → gelesen, A sieht „Gesehen“
await b.click('.chat-fab'); await b.waitForTimeout(400);
check(await badge(b) === '' && (await b.$$('.kc-m.them')).length === 1, 'B: Chat offen, Nachricht da, Zahl weg');
check(await until(async () => /Gesehen/.test(await txt(a, '.kc-state'))), 'A: „Gesehen“');
// B tippt → A sieht „tippt …“
await b.type('.kc-in', 'jaaa');
check(await until(async () => /tippt/.test(await txt(a, '.kc-st')) && !!(await a.$('.kc-typing'))), 'A: „tippt …“');
await shot(a, '3-tippt');
await b.keyboard.press('Enter');
// Schnell-Emoji ohne Text = großes Emoji
await b.click('.kc-quick [data-e="❤️"]');
check(await until(async () => (await a.$$('.kc-m.them')).length === 2 && !!(await a.$('.kc-m.them.big'))), 'A: Antwort + großes Herz kommen an (Chat offen → keine Zahl)');
check(await badge(a) === '', 'A: keine rote Zahl, solange der Chat offen ist');
await shot(a, '4-verlauf');
await shot(b, '5-verlauf-b');

// Schließen, Bläschen verschieben (nach rechts), Position bleibt
await a.click('.kc-x'); await a.waitForTimeout(350);
check(await a.$eval('.chat-panel', (e) => e.hidden), 'A: Chat schließt');
const box = await a.$eval('.chat-fab', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
await a.mouse.move(box.x, box.y); await a.mouse.down(); await a.mouse.move(box.x + 120, box.y - 200, { steps: 6 }); await a.mouse.move(360, 300, { steps: 6 }); await a.mouse.up();
await a.waitForTimeout(350);
const moved = await a.$eval('.chat-fab', (e) => { const r = e.getBoundingClientRect(); return { r: innerWidth - r.right, t: r.top, open: !document.querySelector('.chat-panel').hidden }; });
check(moved.r < 40 && Math.abs(moved.t - 272) < 30 && !moved.open, `Bläschen lässt sich an den rechten Rand schieben (öffnet dabei nicht) ${JSON.stringify(moved)}`);

// B ist weg → A schreibt → „Wartet“ → B kommt wieder → Nachricht kommt an
await b.close();
await a.waitForTimeout(7000);
await a.click('.chat-fab'); await a.waitForTimeout(350);
check(/nicht da/.test(await txt(a, '.kc-st')), `A: Kopfzeile sagt „gerade nicht da“ (${await txt(a, '.kc-st')})`);
await a.fill('.kc-in', 'bist du noch da? 👀');
await a.click('.kc-send'); await a.waitForTimeout(300);
check(/Wartet/.test(await txt(a, '.kc-state')), `A: „${await txt(a, '.kc-state')}“`);
await a.click('.kc-x');
B = await openPage(browser, { context: ctx, ns: 'b', query: 'net=local', store: { me: 'joh', prefs } });
b = B.page;
await pickWho(b, 'joh');
check(await until(async () => (await badge(b)) === '1', 9000), `B (wieder da): rote Zahl 1 für die verpasste Nachricht (${await badge(b)})`);
await a.click('.chat-fab'); await a.waitForTimeout(300);
check(await until(async () => /Angekommen|Gesehen/.test(await txt(a, '.kc-state'))), 'A: verpasste Nachricht jetzt „Angekommen“');
await a.click('.kc-x');

// In Spielen dockt das Bläschen oben neben „?“ an (verdeckt keine Spielknöpfe), auch wenn es in der Lobby verschoben wurde
await a.evaluate(() => { location.hash = '#/neu/hangman'; }); await a.waitForTimeout(900);
const hg = await a.evaluate(() => {
  const f = document.querySelector('.chat-fab').getBoundingClientRect();
  const m = document.querySelector('#app .g-top > [data-a="menu"]').getBoundingClientRect();
  const t = document.querySelector('#app .g-title').getBoundingClientRect();
  return { dock: document.querySelector('.chat-fab').classList.contains('dock'), gap: Math.round(m.left - f.right), dy: Math.round(Math.abs(f.top - m.top)), free: Math.round(f.left - t.right) };
});
check(hg.dock && hg.gap >= 4 && hg.gap <= 14 && hg.dy <= 2 && hg.free >= 0, `Im Spiel: Bläschen sitzt oben links neben „?“, Titel frei ${JSON.stringify(hg)}`);
await a.evaluate(() => { location.hash = '#/lobby'; }); await a.waitForTimeout(900);
check(!(await a.$eval('.chat-fab', (e) => e.classList.contains('dock'))) && await a.$eval('.chat-fab', (e) => innerWidth - e.getBoundingClientRect().right < 40), 'Zurück in der Lobby: Bläschen wieder frei (am rechten Rand, wie verschoben)');

// Im Spiel: Tippen im Chat löst nichts im Spiel aus, das Spiel bleibt sichtbar
await b.click('.toy.flt'); await b.waitForTimeout(1100);
await b.click('[data-a="start"]'); await b.waitForTimeout(500);
check(await visible(b, '.chat-fab'), 'B: Bläschen auch über dem Spiel (Flatterherz)');
const fl = await b.evaluate(() => {
  const f = document.querySelector('.chat-fab').getBoundingClientRect();
  const p = document.querySelector('.fl-stage .sg-pause').getBoundingClientRect();
  return { gap: Math.round(p.left - f.right), dy: Math.round(Math.abs(f.top - p.top)) };
});
check(fl.gap >= 4 && fl.gap <= 14 && fl.dy <= 2, `B: im Flatterherz neben „Pause“ angedockt ${JSON.stringify(fl)}`);
await a.click('.chat-fab'); await a.waitForTimeout(300);
await a.fill('.kc-in', 'flieg schön 💗'); await a.keyboard.press('Enter');
check(await until(async () => (await badge(b)) === '2' && await visible(b, '.chat-peek')), `B: im Spiel rote Zahl (2, eine war noch ungelesen) + Vorschau (${await badge(b)})`);
await b.waitForTimeout(500); // Einblend-Animation der Vorschau abwarten (sonst misst man sie mitten im Sprung)
const pk = await b.evaluate(() => { const f = document.querySelector('.chat-fab').getBoundingClientRect(); const k = document.querySelector('.chat-peek').getBoundingClientRect(); return { below: Math.round(k.top - f.bottom), inside: k.left >= 0 && k.right <= innerWidth }; });
check(pk.below >= 4 && pk.inside, `B: Vorschau erscheint unter dem angedockten Bläschen ${JSON.stringify(pk)}`);
await shot(b, '6a-angedockt');
await a.click('.kc-x');
await b.click('.chat-fab'); await b.waitForTimeout(400);
await b.type('.kc-in', 'w   ');
check(!(await b.$eval('.fl-stage .sg-start', (e) => e.classList.contains('gone'))), 'B: Leertaste im Chat lässt das Herz nicht losfliegen');
const vis = await b.$eval('.chat-panel', (e) => e.getBoundingClientRect().top);
check(vis > 844 * 0.45, `B: obere Hälfte vom Spiel bleibt frei (Chat beginnt bei ${Math.round(vis)} px)`);
await shot(b, '6-im-spiel');
await b.keyboard.press('Escape'); await b.waitForTimeout(300);
check(await b.$eval('.chat-panel', (e) => e.hidden), 'B: Escape schließt den Chat');
// Kopfzeile nach unten wischen schließt auch
await b.click('.chat-fab'); await b.waitForTimeout(400);
const hd = await b.$eval('.kc-name', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + 10, y: r.top + r.height / 2 }; });
await b.mouse.move(hd.x, hd.y); await b.mouse.down(); await b.mouse.move(hd.x, hd.y + 120, { steps: 8 }); await b.mouse.up();
await b.waitForTimeout(350);
check(await b.$eval('.chat-panel', (e) => e.hidden), 'B: Kopfzeile nach unten wischen schließt den Chat');

// Schmales Handy (340 px): lange Spielnamen passen neben das angedockte Bläschen
{
  const c3 = await browser.newContext({ viewport: { width: 340, height: 720 } });
  for (const who of ['jos', 'joh']) {
    const T = await openPage(browser, { context: c3, ns: 't' + who, query: 'net=local', store: { me: who, prefs } });
    await pickWho(T.page, who); await T.page.waitForTimeout(1600);
    const cut = [];
    for (const g of ['ships', 'ttt', 'escape', 'blind', 'hangman']) {
      for (let k = 0; k < 3 && !(await T.page.$(`#app .g-${g} .g-title`)); k++) {
        await T.page.evaluate((g) => { location.hash = '#/neu/' + g; }, g);
        await T.page.waitForSelector(`#app .g-${g} .g-title`, { timeout: 3000 }).catch(() => {});
      }
      await T.page.waitForTimeout(400);
      const r = await T.page.evaluate((g) => { const t = document.querySelector(`#app .g-${g} .g-title`); const s = document.querySelector(`#app .g-${g} .g-sub`); return t && s && { c: t.scrollWidth - t.clientWidth, s: s.getBoundingClientRect().height }; }, g);
      if (!r) cut.push(`${g} (nicht geöffnet)`);
      else if (r.c > 0 || r.s > 24) cut.push(`${g} (${r.c}/${Math.round(r.s)})`);
    }
    check(!cut.length, `340 px ${who === 'jos' ? 'Baby' : 'Lila'}: Titel und Statuszeile passen ${cut.join(', ')}`);
    errs.push(...T.errors);
  }
  await c3.close();
}

// Nebeneinander (ein Handy): kein Chat
await a.goto(a.url().replace(/#.*$/, '#/lobby'));
await a.waitForTimeout(800);
await a.evaluate(() => { const p = JSON.parse(localStorage.getItem('kk-a:prefs')); p.mode = 'couch'; localStorage.setItem('kk-a:prefs', JSON.stringify(p)); });
await a.reload(); await pickWho(a, 'jos'); await a.waitForTimeout(800);
check(!(await visible(a, '.chat-fab')), 'Nebeneinander: kein Chat-Bläschen');

// Update-Bildschirm: einmal, durchklicken, kommt nicht wieder
const N = await openPage(browser, { ns: 'n', news: true, query: 'net=local', store: { me: 'jos', prefs } });
const n = N.page;
await pickWho(n, 'jos');
check(await until(async () => !!(await n.$('.nws .nws-slide')), 9000), `Update-Bildschirm kommt nach „Wer spielt?“ (${await n.evaluate(() => location.hash)} ${JSON.stringify(N.errors).slice(0, 200)})`);
await n.waitForTimeout(1300);
check(/HALLO BABY 🥹✌️‼️/.test(await txt(n, '.nws-slide:not(.nws-leave) .nws-big')), `Folie 1: „${await txt(n, '.nws-slide:not(.nws-leave) .nws-big')}“`);
check(!(await visible(n, '.chat-fab')), 'Während der Diashow kein Chat-Bläschen');
await shot(n, '7-news-1');
const seen = [];
for (let k = 0; k < 12 && await n.$('.nws'); k++) {
  seen.push(await txt(n, '.nws-slide:not(.nws-leave) .nws-big'));
  if (k === 1 || k === 3 || k === 4) { await n.waitForTimeout(1500); await shot(n, `7-news-${k + 1}`); }
  await n.click('.nws-next'); await n.waitForTimeout(520);
}
console.log('  Folien:', seen.join(' | '));
check(seen[1] === 'nicht ausflippen!' && /^Hier ist ein\.{5}$/.test(seen[2]) && /NEUES UPDATEEEEE 😱😱‼️‼️/.test(seen[3]), 'Einleitung in der richtigen Reihenfolge');
check(seen.length >= 8 && !(await n.$('.nws')), `Alle ${seen.length} Folien durch, Diashow zu`);
await n.waitForTimeout(400);
check(await visible(n, '.chat-fab'), 'Danach ist das Bläschen da');
await n.reload(); await pickWho(n, 'jos'); await n.waitForTimeout(1600);
check(!(await n.$('.nws')), 'Nach dem Neuladen kommt der Update-Bildschirm nicht noch einmal');

errs.push(...A.errors, ...B.errors, ...N.errors);
check(errs.length === 0, `Keine Fehler in der Konsole ${JSON.stringify(errs).slice(0, 300)}`);
await browser.close();
console.log(fails.length ? `\n${fails.length} Fehler` : '\nOK: alles geprüft');
process.exit(fails.length ? 1 : 0);
