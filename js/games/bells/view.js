// Glöckchenregen – Oberfläche. Ein Einzelspiel: Oscar wirft Wollknäuel durch ein Feld aus Halsband-Glöckchen.
// Zielen mit dem Finger (Vorschau der Flugbahn), loslassen = werfen. Rosa Glöckchen alle läuten → Level geschafft.
// Nach jedem 2. Level Truhe oder Oscars Laden, alle 10 Level eine neue Welt und ein Boss (worlds.js, gemalt in scenes.js).
// Ein Lauf wird nach jedem Wurf gespeichert und geht später weiter.
// Punkte für die Duell-Bilanz über die Tages-Hürde (hurdle.js): Level 10 in einem Lauf, dann 15, 20 …
// Spielregeln und Physik: logic.js, Fähigkeiten: abilities.js, ihre Icons: icons.js. Hier: Zeichnen (Canvas), Töne, Karten.
import { icon } from '../../art/icons.js';
import { mascot, setMood } from '../../art/mascots.js';
import { me, get, set, del, on } from '../../core/store.js';
import { nameOf, other, uid } from '../../core/util.js';
import { announce } from '../../core/ui.js';
import { motionOK, currentTheme } from '../../core/theme.js';
import { burst, celebrate } from '../../core/fx.js';
import { sfx, haptic } from '../../core/sound.js';
import { nav } from '../../core/router.js';
import { makeRng } from '../escape/rng.js';
import { glowDisc, gradCache } from '../glow.js';
import { shell } from '../common.js';
import { HURDLES, dayKey } from '../hurdle.js';
import { todayOf, todayHTML, award, resultLine, countUp, stageFrame, fmtNum, pts, dw, plusDuel } from '../solo-ui.js';
import { canvasDpr, frameWatch } from '../quality.js';
import { makeRun, botAim, botTake, canResume, bucketPts, W, H as FH, BR, LAUNCH, BASKET, BUCKETS, WHEEL, WHEEL_AT, STASH, SLOTS, aimVec } from './logic.js';
import { BY, RARITY } from './abilities.js';
import { iconSVG } from './icons.js';
import { CHEST, FI, mix } from './icon-parts.js';
import { WORLD, WORLDS, BOSS, BOSSES, bossAhead } from './worlds.js';
import { paintWorld, bossSVG } from './scenes.js';

const HU = HURDLES.bells;
const RULES = [
  'Oscar wirft Wollknäuel. Zieh den Finger übers Feld zum Zielen – die gestrichelte Linie zeigt den Weg. Loslassen = werfen (oder Pfeiltasten und Leertaste).',
  '<b>Alle rosa Glöckchen</b> müssen läuten, dann ist das Level geschafft und du bekommst neue Knäuel. Die Level sind kurz, werden aber immer schwerer. Es gibt unendlich viele.',
  '🎁 <b>Nach jedem 2. Level wählst du deinen Weg.</b> In der <b>Truhe</b> suchst du dir eine von drei Fähigkeiten aus, einmal darfst du neu würfeln. In <b>Oscars Laden</b> kaufst du mit Fischen, was du brauchst. Fähigkeiten helfen dir bis zum Ende des Laufs.',
  '🐟 <b>Fische</b> bekommst du für jedes geschaffte Level, jedes goldene Glöckchen und jeden Wurf mit 12 oder mehr Glöckchen. Sie gelten nur in diesem Lauf.',
  `🌍 <b>Alle 10 Level kommst du in eine neue Welt</b> mit eigener Regel. Es gibt ${WORLDS.length} Welten, die Reihenfolge ist jedes Mal anders.`,
  `👑 <b>Jedes 10. Level ist ein Boss.</b> Es gibt ${BOSSES.length} Bosse. Zwei Level vorher siehst du oben rechts, wer kommt. Danach wartet eine große Truhe mit etwas Legendärem.`,
  `🎀 <b>Oscars Halsband hat ${SLOTS} Plätze.</b> Ist es voll, musst du für eine neue Fähigkeit eine alte abgeben. Dieselbe noch einmal nehmen kostet keinen Platz. Flüche kleben fest, die wirst du nicht wieder los.`,
  '⭐ <b>Punkte-Leiste:</b> Jedes Glöckchen bringt Punkte, mit vielen rosa Glöckchen bis zu ×10. Ist die Leiste voll, gibt es ein Knäuel. Jedes Mal dauert es etwas länger.',
  '🧺 Fällt das Knäuel in Oscars <b>Körbchen</b>, bekommst du es zurück (pro Level höchstens 4-mal, später seltener). 🐟 Das <b>goldene Glöckchen</b> bringt eine Überraschung.',
  '<b>Später im Lauf:</b> Dicke rosa Glöckchen brauchen mehrere Treffer (die Zahl steht darauf), Steine läuten nie, manche Reihen wandern, das Körbchen wird kleiner und die Ziellinie kürzer.',
  `Mehr als ${STASH} Knäuel passen nicht in den Vorrat. Auch Fähigkeiten schenken pro Level nur begrenzt viele, sonst wäre ein starker Lauf unendlich.`,
  '🔎 <b>Rückblick:</b> Am Ende (und in der Pause) siehst du, wie viel jede Fähigkeit gebracht hat, und bekommst einen Tipp für eine gute Kombination.',
  '💾 Der Lauf wird <b>nach jedem Wurf gespeichert</b>. Du kannst jederzeit aufhören und später weiterspielen.',
  `<b>Tages-Hürde:</b> Schaffst du in einem Lauf Level ${HU.first}, bekommst du einen Punkt fürs Duell, danach alle ${HU.step} Level wieder einen. Jeden Tag beginnt die Hürde wieder bei Level ${HU.first}. <b>Ab Level ${HU.doubleAt} zählt jede doppelt.</b>`,
  `🎡 <b>Oscars Glücksrad:</b> Nach Level ${WHEEL_AT} darfst du einmal drehen und bekommst 1 bis 6 Knäuel dazu.`,
];
const recKey = (p) => `bellsLevel_${p}`;  // weitestes Level
const runKey = (p) => `bellsRun_${p}`;    // angefangener Lauf
const qs = () => new URLSearchParams(location.search);
// Der gespeicherte Lauf geht dabei verloren: erst nachfragen, beim zweiten Tippen gilt es
function twice(btn, ask) {
  if (btn.dataset.sure) return true;
  const t = btn.querySelector('span'), old = t.textContent;
  btn.dataset.sure = '1';
  t.textContent = ask;
  setTimeout(() => { delete btn.dataset.sure; t.textContent = old; }, 3500);
  return false;
}
const saved = (p) => { const d = get(runKey(p)); return canResume(d) ? d : null; };

export function setup(root) {
  const p = me.get();
  const q = other(p);
  const { body, cleanup } = shell({ root, game: 'bells', rules: RULES, solo: true });
  let open = null;
  body.innerHTML = `
    <div class="setup stack gr-setup sg-setup">
      <div class="gr-hero" aria-hidden="true">
        <span class="gr-hero-osc">${mascot('kuro', 'happy', 'gr-osc')}</span>
        <svg class="gr-hero-path" viewBox="0 0 300 150" preserveAspectRatio="none"><path d="M150 30 Q 200 60 214 92 Q 226 70 250 118"/></svg>
        <span class="gr-yarn y1"></span>
        <i class="gr-b n" style="left:22%;top:58%"></i><i class="gr-b p" style="left:40%;top:74%"></i><i class="gr-b n" style="left:58%;top:52%"></i>
        <i class="gr-b p lit" style="left:70%;top:62%"></i><i class="gr-b g" style="left:84%;top:46%"></i><i class="gr-b n" style="left:30%;top:84%"></i>
        <span class="gr-hero-basket"></span>
      </div>
      <section class="sg-today" data-slot="today" aria-live="polite"></section>
      <ul class="sg-how">
        <li><span class="sg-how-ic">${icon('swap')}</span><span><b>Zielen und loslassen.</b> Die Linie zeigt, wo das Knäuel hinfliegt.</span></li>
        <li><span class="sg-how-ic pink">🔔</span><span><b>Alle rosa Glöckchen</b> läuten = Level geschafft.</span></li>
        <li><span class="sg-how-ic gold">🎁</span><span><b>Alle 2 Level Truhe oder Laden:</b> Sammle Fähigkeiten. Alle 10 Level wartet ein Boss.</span></li>
        <li><span class="sg-how-ic gold">${icon('flag')}</span><span><b>Level ${HU.first} in einem Lauf</b> = 1 Punkt fürs Duell, danach alle ${HU.step} Level. Ab Level ${HU.doubleAt} zählt jede Hürde doppelt.</span></li>
      </ul>
      <p class="sg-rec" data-slot="rec"></p>
      <div class="gr-start" data-slot="start"></div>
    </div>`;
  const todayEl = body.querySelector('[data-slot="today"]');
  const recEl = body.querySelector('[data-slot="rec"]');
  const startEl = body.querySelector('[data-slot="start"]');
  const nAb = (run) => { const n = Object.values(run.have).reduce((a, b) => a + b, 0); return n === 1 ? 'einer Fähigkeit' : `${n} Fähigkeiten`; };
  function render() {
    todayEl.innerHTML = todayHTML(HU, p, q, 'Level');
    const rec = get(recKey(p), 0) || 0, run = saved(p);
    recEl.hidden = !rec;
    recEl.innerHTML = rec ? `${icon('crown')}<span>Dein Rekord: <b>Level ${rec}</b></span>` : '';
    startEl.innerHTML = run ? `
      <p class="gr-saved">Dein Lauf wartet: <b>Level ${run.level}</b> mit ${run.balls} Knäueln${Object.keys(run.have || {}).length ? ` und ${nAb(run)}` : ''}. Nächste Hürde: Level ${HU.nextMark(run.levels, todayOf(HU, p).n)}.</p>
      <button class="btn primary big block" type="button" data-a="start">${icon('next')}<span>Weiterspielen</span></button>
      <button class="btn quiet block" type="button" data-a="fresh">${icon('refresh')}<span>Neuer Lauf</span></button>`
      : `<button class="btn primary big block" type="button" data-a="start">${icon('sparkle')}<span>Los geht’s</span></button>`;
  }
  render();
  startEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    sfx.pop(); haptic(12);
    if (b.dataset.a === 'fresh' && !twice(b, 'Alten Lauf wirklich löschen?')) return;
    if (b.dataset.a === 'fresh') del(runKey(p));
    go();
  });
  function go() { open = stage({ p, onClose: (again) => { open = null; render(); if (again) go(); } }); }
  const offs = [on('stats', () => { if (!open) render(); })];
  const onVis = () => { if (!document.hidden && !open) render(); };
  document.addEventListener('visibilitychange', onVis);
  return () => { open?.close(); offs.forEach((f) => f()); document.removeEventListener('visibilitychange', onVis); cleanup(); };
}

// Farben je Theme (die Welten malt scenes.js)
const FISCH = (() => { const [, art] = mix(FI('dot')); return `<svg class="gr-fisch" viewBox="-32 -22 70 44" aria-hidden="true">${art}</svg>`; })();
function palette() {
  const lila = currentTheme() === 'lila';
  return lila
    ? { lila, n: '#47E5FF', p: '#FF6FB5', g: '#FFE066', c: '#FFE066', b: '#A98BF5', s: '#7D7A9E', line: 'rgba(255,255,255,.7)', yarn: ['#FF6FB5', '#FFB3D9'], kiki: ['#9C7BFF', '#D8CAFF'], gold: ['#FFC93D', '#FFF2B0'], basket: '#7C4DFF', rim: '#47E5FF', text: '#fff', stroke: '#160B33' }
    : { lila, n: '#7CC8FF', p: '#FF7DBE', g: '#FFC94D', c: '#FFC94D', b: '#9A78EE', s: '#A9A6B8', line: 'rgba(60,40,90,.55)', yarn: ['#FF5FA8', '#FFB3D9'], kiki: ['#8B5CFF', '#CFBEFF'], gold: ['#FFB91F', '#FFEFA8'], basket: '#C98A4B', rim: '#8B5A2B', text: '#fff', stroke: '#5A1E4B' };
}

// =====================================================================
// Glöckchen-Bühne (Vollbild, Canvas)
// =====================================================================
function stage({ p, onClose }) {
  const day = dayKey();
  const n0 = todayOf(HU, p, day).n;
  let got = 0, gotPts = 0; // Hürden und Duell-Punkte, seit die Bühne offen ist
  const F = stageFrame({ cls: 'gr-stage', label: 'Glöckchenregen', p, help: 'Zielen und loslassen' });
  const isBot = qs().has('bellsbot');
  const seed = qs().get('bellsseed') || uid(8);
  const from = isBot ? null : saved(p);
  const S = makeRun(seed, { from, wheelAt: +qs().get('bellswheel') || undefined }); // Testhilfe: Glücksrad schon nach so vielen Leveln
  for (const x of (qs().get('bellshave') || '').split(',')) if (x) S.learn(x);      // Testhilfe: mit diesen Fähigkeiten starten
  // Spielstand sichern: beim Werfen den Stand vor dem Wurf (der Wurf wird beim Laden genau so wiederholt), sonst den jetzigen
  const store = (d) => { if (!isBot && !closed) set(runKey(p), d); };
  const botRnd = makeRng(`bot:${seed}`);
  const pal = palette();
  F.play.innerHTML = `
    <div class="gr-bar" role="img"><i></i><span>⭐ <b class="tnum">0</b></span><em aria-hidden="true">+1 <i class="gr-yarn"></i></em></div>
    <div class="gr-meta">
      <span class="gr-balls" aria-label="Knäuel übrig"><i class="gr-yarn"></i><b class="tnum">${S.balls}</b></span>
      <span class="gr-pink" aria-label="Rosa Glöckchen"><span class="gr-pink-bar"><i></i></span><b class="tnum"></b></span>
      <span class="gr-mult" aria-label="Multiplikator"><b class="tnum">×1</b></span>
      <span class="gr-fish" aria-label="Fische">${FISCH}<b class="tnum">0</b></span>
    </div>
    <div class="gr-wrap">
      <div class="gr-field">
        <span class="gr-osc-wrap">${mascot('kuro', 'idle', 'gr-osc')}</span>
        <canvas class="gr-canvas" aria-label="Spielfeld mit Glöckchen. Pfeiltasten zum Zielen, Leertaste zum Werfen." role="img"></canvas>
        <span class="gr-tags"><span class="gr-world"></span><span class="gr-throws" hidden></span></span>
        <span class="gr-boss" hidden></span>
      </div>
    </div>
    <button class="gr-strip" type="button" data-slot="strip" aria-label="Deine Fähigkeiten ansehen" hidden></button>`;
  F.el.querySelector('.sg-score').innerHTML = '<small>Level</small><b class="tnum">1</b>';
  F.scoreEl = F.el.querySelector('.sg-score b');
  const field = F.play.querySelector('.gr-field');
  const wrap = F.play.querySelector('.gr-wrap');
  const cv = F.play.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const osc = F.play.querySelector('.gr-osc');
  const ballsEl = F.play.querySelector('.gr-balls b');
  const pinkEl = F.play.querySelector('.gr-pink');
  const multEl = F.play.querySelector('.gr-mult');
  const throwsEl = F.play.querySelector('.gr-throws');
  const worldEl = F.play.querySelector('.gr-world');
  const bossEl = F.play.querySelector('.gr-boss');
  const fishEl = F.play.querySelector('.gr-fish');
  const barEl = F.play.querySelector('.gr-bar');
  const barFill = barEl.querySelector('i');
  const barPts = barEl.querySelector('b');
  const stripEl = F.play.querySelector('.gr-strip');
  const dark = pal.lila;
  const abIcon = (a, o = {}) => iconSVG(a.n, a.k, a.r, { dark, ...o });
  const FONT = getComputedStyle(F.el).fontFamily || 'sans-serif';
  let closed = false, started = false, paused = false, ended = false;
  let scale = 1, dpr = 1;
  let shown = 0; // angezeigter Punktestand
  // Effekte im Feld (in Feld-Einheiten)
  const pops = [];   // platzende Glöckchen nach dem Wurf
  const rings = [];  // Schallringe bei Treffern
  const texts = [];  // schwebende Punkte
  const booms = [];  // Explosionen
  const beams = [];  // Funken von Glöckchen zu Glöckchen
  const runners = []; // Oscar rennt durchs Feld, rosa Welle
  const trail = [];
  const shards = [];  // Eissplitter
  const moths = [];   // Motten holen sich ein Glöckchen
  let beat = null;    // gerade besiegter Boss (für die große Truhe)
  const ringT = new Map(); // Glöckchen-ID → Zeit des Läutens (Schwingen)
  let ts = 1, zoom = 1, zx = 50, zy = 75; // Zeitlupe und Zoom
  let feverT = 0, holdSlow = 0, flyT = 0;
  let now = 0;
  let intro = null, introAt = 0; // neue Welt oder Boss: erst die Karte, dann der erste Wurf

  // ---------- Größe ----------
  function fit() {
    const r = wrap.getBoundingClientRect();
    const w = Math.max(120, Math.min(r.width - 8, (r.height - 4) * W / FH));
    field.style.width = `${w}px`;
    field.style.height = `${w * FH / W}px`;
    dpr = canvasDpr();
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(w * FH / W * dpr);
    scale = w / W;
    F.el.style.setProperty('--u', `${scale}px`);
    // Meldungen legen sich kurz über die Hürden-Zeile: so verdecken sie weder die Punkte-Leiste noch das fliegende Knäuel
    F.el.style.setProperty('--say', `${F.tryEl.getBoundingClientRect().top - F.el.getBoundingClientRect().top - 3}px`);
  }
  const ro = new ResizeObserver(fit);
  ro.observe(wrap);
  fit();
  const watch = frameWatch(fit); // Sparmodus: ruckelt es, wird etwas weniger scharf gezeichnet

  // ---------- Anzeige oben ----------
  let lastMult = 1, stripKey = '';
  function meta() {
    ballsEl.textContent = S.balls;
    const left = S.pinkLeft();
    pinkEl.querySelector('b').textContent = left;
    pinkEl.querySelector('.gr-pink-bar i').style.width = `${(S.pinkHit / S.pinkTotal) * 100}%`;
    pinkEl.setAttribute('aria-label', `Noch ${left} rosa Glöckchen`);
    const m = S.mult();
    multEl.querySelector('b').textContent = `×${m}`;
    multEl.dataset.m = m >= 10 ? 10 : m;
    if (m > lastMult) {
      multEl.classList.remove('bump'); void multEl.offsetWidth; multEl.classList.add('bump');
      if (m <= 10) sfx.sparkle();
    }
    lastMult = m;
    F.scoreEl.textContent = S.level;
    const next = HU.nextMark(S.levels, n0 + got), miss = next - S.levels;
    F.tryEl.innerHTML = `${icon('flag')}<span>Hürde Level ${next}${HU.factor(next) === 2 ? ' (×2)' : ''} · noch <b class="tnum">${miss}</b> Level</span>`;
    barFill.style.transform = `scaleX(${Math.min(1, S.barFrac()).toFixed(3)})`;
    barEl.setAttribute('aria-label', `Punkte-Leiste zu ${Math.floor(S.barFrac() * 100)} Prozent voll. Ist sie voll, gibt es ein Knäuel.`);
    if (S.score !== shown) { countUp(barPts, shown, S.score, 300); shown = S.score; }
    const few = S.n('Alles oder nichts') > 0;
    throwsEl.hidden = !few;
    if (few) throwsEl.textContent = `Wurf ${Math.min(5, S.lvShots + (S.phase === 'aim' ? 1 : 0))} von 5`;
    fishEl.querySelector('b').textContent = S.wallet();
    fishEl.setAttribute('aria-label', `${S.wallet()} Fische für Oscars Laden`);
    worldEl.textContent = WORLD.get(S.world).n;
    boss();
    strip();
  }
  // Oben rechts: der Boss dieses Levels oder wer als Nächstes kommt (zwei Level vorher)
  let bossKey = '';
  function boss() {
    const a = S.boss ? { id: S.boss, in: 0 } : bossAhead(S.seed, S.level);
    const on = !!a && (S.boss || a.in > 0);
    const t = !on ? '' : a.in ? `in ${a.in === 1 ? 'einem' : 'zwei'} Level${a.in === 1 ? '' : 'n'}` : S.boss === 'wecker' ? `${Math.ceil(S.clock)} s` : S.boss === 'arzt' && S.held ? `${S.held} warten` : 'Boss!';
    const hot = S.boss === 'wecker' && S.clock <= 10, key = on ? `${a.id}|${t}|${hot}` : '';
    if (key === bossKey) return;
    if (!bossKey.startsWith(`${a?.id}|`)) bossEl.innerHTML = on ? `${bossSVG(a.id)}<b class="tnum"></b>` : '';
    bossKey = key;
    bossEl.hidden = !on;
    if (!on) return;
    bossEl.classList.toggle('now', !a.in); bossEl.classList.toggle('hot', hot);
    bossEl.querySelector('b').textContent = t;
    bossEl.setAttribute('aria-label', a.in ? `Boss ${t}: ${BOSS.get(a.id).n}` : `Boss: ${BOSS.get(a.id).n}`);
  }
  // Leiste mit den Fähigkeiten: die neuesten zuerst, der Rest als „+4“. Antippen zeigt alle mit Erklärung.
  function strip() {
    const list = S.owned(), key = list.map((o) => o.a.n + o.c).join() + (S.temp || '');
    if (key === stripKey) return;
    stripKey = key;
    stripEl.hidden = !list.length && !S.temp;
    const all = list.slice().reverse(), room = Math.max(5, Math.floor((F.play.clientWidth - 60) / 38));
    const show = all.slice(0, room), temp = S.temp && BY.get(S.temp);
    stripEl.innerHTML = (temp ? `<span class="temp">${abIcon(temp, { mini: 1 })}</span>` : '')
      + show.map((o) => abIcon(o.a, { mini: 1, stack: o.c > 1 ? o.c : 0 })).join('') + (all.length > show.length ? `<b>+${all.length - show.length}</b>` : '');
  }
  // Level geschafft: Bringt es heute einen Punkt fürs Duell?
  function hurdle(level) {
    if (!HU.isMark(level, n0 + got)) return;
    const f = HU.factor(level);
    award(HU, p, day, n0 + got, f);
    const w = f * dw('bells');
    got++; gotPts += w;
    F.got(gotPts);
    sfx.win(); haptic([20, 40, 20]);
    F.say(`Level ${level} geschafft! ${plusDuel('bells', f)}`, 'pass', 2600);
    announce(`Level ${level} geschafft. ${w === 1 ? 'Ein Punkt' : `${w} Punkte`} für ${nameOf(p)}.`);
    if (motionOK()) { const r = field.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.3, { count: 30 }); }
  }
  shown = S.score; barPts.textContent = fmtNum(shown);
  meta();

  // ---------- Ereignisse aus der Physik ----------
  const toPx = (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + ((x - zx) * zoom + zx) * scale, r.top + ((y - zy) * zoom + zy) * scale]; };
  const GOLD = { multi: '🐟 Das Knäuel teilt sich!', big: '🐟 Riesen-Knäuel!', extra: '🐟 Ein Knäuel extra!', dud: '🐟 Niete! Die Schwarze Katze lacht.' };
  // (lange Texte am Rand etwas nach innen schieben)
  const text = (x, y, s, o = {}) => { const m = Math.min(40, s.length * (o.big ? 1.6 : 1.2)); if (texts.length < 26) texts.push({ x: Math.max(m, Math.min(W - m, x)), y, t: now, s, ...o }); };
  const boost = (x, y, o) => { if (motionOK()) { const [a, b] = toPx(x, y); burst(a, b, o); } };
  function handle(evs) {
    let bells = 0, bangs = 0, save = false;
    for (const e of evs) {
      if (e.k === 'hit') {
        ringT.set(e.id, now);
        if (rings.length < 40) rings.push({ x: e.x, y: e.y, t: now, c: pal[e.kind] || pal.n });
        text(e.x, e.y - 4, `+${fmtNum(e.pts)}`, { big: e.kind !== 'n' });
        if (bells++ < 3) sfx.bell(Math.min(e.n - 1, 22), e.kind === 'g'); // viele auf einmal: nicht alle gleichzeitig klingeln
        if (bells === 1) haptic(e.kind === 'n' ? 3 : 8);
        if (e.kind === 'p') setMood(osc, 'happy', 700);
      } else if (e.k === 'crack') {
        rings.push({ x: e.x, y: e.y, t: now, c: pal.p }); ringT.set(e.id, now);
        if (e.ice && rings.length < 40) for (let i = 0; i < 3; i++) shards.push({ x: e.x, y: e.y, a: i * 2.1 + e.id, t: now });
        if (bells++ < 3) { if (e.ice) sfx.sparkle(); else sfx.bonk(); } haptic(6);
      } else if (e.k === 'gold') {
        if (e.power === 'dud') { sfx.fizzle(); setMood(osc, 'shock', 900); }
        else { sfx.fish(); setTimeout(() => sfx.meow(), 120); setMood(osc, 'cheer', 1500); }
        haptic([10, 30, 10]);
        F.say(GOLD[e.power], 'fish', 1600);
        boost(e.x, e.y, { count: 14, colors: ['#FFD36E', '#FFB347', '#fff'] });
      } else if (e.k === 'boom') {
        booms.push({ x: e.x, y: e.y, r: e.r, t: now });
        if (bangs++ < 1) { sfx.boom(); haptic([15, 20, 25]); }
      } else if (e.k === 'spark') beams.push({ ...e, t: now });
      else if (e.k === 'wave') { runners.push({ y: e.y, t: now, wave: true }); sfx.whoosh(); }
      else if (e.k === 'zoomies') { runners.push({ y: e.y, t: now }); sfx.meow(); haptic([10, 20, 10, 20]); F.say('Zoomies! Oscar rennt los 🐾', 'oscar', 1600); }
      else if (e.k === 'kiki') F.say('Kiki wirft ein Knäuel dazu 🦄', 'good', 1400);
      else if (e.k === 'rain') F.say('Wollregen!', 'good', 1300);
      else if (e.k === 'join') { sfx.sparkle(); text(e.x, e.y - 5, 'Vereint! ×2', { big: true }); boost(e.x, e.y, { count: 14 }); }
      else if (e.k === 'echo') text(e.x, e.y - 8, `Echo +${fmtNum(e.pts)}`);
      else if (e.k === 'floor') sfx.spring();
      else if (e.k === 'dull') { ringT.set(e.id, now); if (bells++ < 3) sfx.wall(); }
      else if (e.k === 'scare') { setMood(osc, 'shock', 900); sfx.meow(); text(LAUNCH.x + 14, LAUNCH.y + 4, 'Huch!', { big: true }); }
      else if (e.k === 'steal') { runners.push({ x: e.x, y: e.y, t: now, paw: true }); sfx.meow(); haptic([10, 20, 10]); F.say('Die Nachbarskatze klaut das goldene Glöckchen!', 'bad', 1800); }
      else if (e.k === 'moth') { for (const b of e.list) moths.push({ ...b, t: now + 0.25 }); sfx.puff(); F.say(`Die Motten fressen ${e.list.length} Glöckchen auf`, 'bad', 1400); }
      else if (e.k === 'ring') { sfx.bad?.(); haptic([40, 30, 40, 30, 40]); if (S.phase === 'fly') F.say('Der Wecker klingelt! Letzter Wurf.', 'bad', 1800); }
      else if (e.k === 'beaten') { beat = e.boss; setTimeout(() => { if (!closed && F.over.hidden) F.say(`${BOSS.get(e.boss).n}: besiegt!`, 'pass', 1500); }, 250); }
      else if (e.k === 'fish') {
        if (!e.n) continue;
        fishEl.classList.remove('bump'); void fishEl.offsetWidth; fishEl.classList.add('bump');
        if (e.x != null) text(e.x, e.y + 5, `+${e.n} 🐟`);
      } else if (e.k === 'way' || e.k === 'shop') { save = true; setTimeout(resumeCard, isBot && !qs().has('bellschest') ? 0 : F.over.hidden && pops.length ? 1100 : 0); }
      else if (e.k === 'paw') { sfx.meow(); text(e.x, Math.min(e.y ?? FH - 12, FH - 12), '🐾', { huge: true }); }
      else if (e.k === 'basket') {
        sfx.pop(); if (e.back) sfx.meow(); haptic([10, 20, 10]);
        if (!e.back) text(e.x, BASKET.y - 6, 'Gefangen!', { big: true });
      } else if (e.k === 'ball') gift(e);
      else if (e.k === 'bar') { barEl.classList.remove('full'); void barEl.offsetWidth; barEl.classList.add('full'); sfx.good(); }
      else if (e.k === 'bonus') {
        if (e.small) text(e.x, e.y, `+${fmtNum(e.pts)}`);
        else F.say(`${e.why}! +${fmtNum(e.pts)}`, 'good', 1600);
      } else if (e.k === 'wall') sfx.wall();
      else if (e.k === 'stuck') sfx.puff();
      else if (e.k === 'fever') {
        feverT = now; holdSlow = now + 0.7;
        sfx.fever(); haptic([30, 40, 30, 40, 60]);
        setMood(osc, 'cheer', 2500);
        F.say(`Level ${S.level} geschafft! 🎉`, 'pass', 2000);
        boost(e.x, e.y, { count: 34, speed: [200, 560] });
      } else if (e.k === 'bucket') {
        sfx.win(); haptic([20, 30, 40]);
        text(e.x, FH - 12, `+${fmtNum(e.pts)}`, { big: true, huge: true });
        boost(e.x, FH - 6, { count: 18, angle: -Math.PI / 2, spread: 0.8 });
      } else if (e.k === 'shotEnd') {
        flyT = 0; save = true;
        // die geläuteten Glöckchen platzen nacheinander
        e.lit.forEach((b, i) => pops.push({ x: b.x, y: b.y, kind: b.kind, r: b.r, t: now + Math.min(0.9, i * 0.04) }));
        if (e.bonus) F.say(`Glöckchen-Kaskade! +${fmtNum(e.bonus)}`, 'good', 1800);
        if (e.mercy) { F.say('Daneben? Oscar wirft das Knäuel zurück 🐾', 'oscar', 2000); sfx.meow(); }
        if (!e.n && !e.mercy) setMood(osc, 'sad', 900);
      } else if (e.k === 'level') hurdle(e.level);
      else if (e.k === 'next') {
        save = true; lastMult = 1; ringT.clear();
        sfx.unlock();
        if (e.world || e.boss) { intro = { world: e.world, boss: e.boss }; introAt = now + (isBot && !qs().has('bellschest') ? 0 : pops.length ? 1.3 : 0.25); }
        const t = e.temp ? `Level ${e.level}, geliehen: ${e.temp}` : e.lost?.length ? `Oscar hat ${e.lost[0]} vergessen. ${['', 'Eine neue ist da!', 'Zwei neue sind da!'][e.learnt.length]}` : `Level ${e.level}`;
        setTimeout(() => { if (!closed && F.over.hidden && !(intro && !e.temp && !e.lost?.length)) F.say(t, 'pass', e.temp || e.lost?.length ? 2600 : 1300); }, got && e.level > 1 && HU.isMark(e.level - 1, 0) ? 2200 : 500);
      } else if (e.k === 'wheel') { save = true; setTimeout(openWheel, isBot && !qs().has('bellswheel') ? 0 : 1100); }
      else if (e.k === 'chest') { save = true; setTimeout(openChest, isBot && !qs().has('bellschest') ? 0 : 1100); }
      else if (e.k === 'over') {
        ended = true;
        del(runKey(p)); save = false;
        setMood(osc, 'sad');
        if (e.why === 'time') F.say('Rrrring! Die Zeit ist um.', 'bad', 1800);
        if (e.why === 'throws') F.say('5 Würfe verbraucht. Alles oder nichts!', 'bad', 1800);
        setTimeout(() => showResult(e.why), 1000);
      }
    }
    if (save && !ended) store(S.save());
    if (evs.length) meta();
  }
  // Ein Knäuel geschenkt bekommen: kurz sagen, woher es kommt
  const WHY = { bar: 'Punkte-Leiste voll', basket: 'Ins Körbchen', gold: 'Goldenes Glöckchen' };
  function gift(e) {
    ballsEl.parentElement.classList.remove('bump'); void ballsEl.offsetWidth; ballsEl.parentElement.classList.add('bump');
    if (e.x != null) text(e.x, e.y - 10, `+${e.n} Knäuel`, { big: true });
    if (['level', 'mercy', 'wheel', 'gold', 'skip', 'shop'].includes(e.why)) return;
    sfx.pop();
    F.say(`${WHY[e.why] || e.why}! +${e.n} Knäuel`, e.why === 'Neun Leben' ? 'pass' : 'good', 1600);
  }

  // ---------- Zeichnen ----------
  let bgCache = null, bgKey = '';
  function background() {
    const key = `${cv.width}x${cv.height}x${S.world}`;
    if (bgCache && bgKey === key) return bgCache;
    bgKey = key;
    const c = document.createElement('canvas');
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d');
    g.scale(c.width / W, c.height / FH);
    paintWorld(g, S.world, pal.lila);
    bgCache = c;
    return c;
  }
  const grads = gradCache(); // Glanz-Verlauf je Farbe nur einmal bauen
  let unit = 1; // echte Pixel pro Spiel-Einheit im aktuellen Bild (wegen Zoom)
  function bellPath(r) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
  function drawStone(b) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate((b.id * 1.7) % 6);
    ctx.fillStyle = 'rgba(20,10,50,.16)'; ctx.beginPath(); ctx.ellipse(0.3, 0.5, b.r * 1.02, b.r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.s; ctx.beginPath(); ctx.ellipse(0, 0, b.r, b.r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-b.r * 0.3, -b.r * 0.35, b.r * 0.4, b.r * 0.22, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(30,20,60,.25)';
    for (const [x, y, q] of [[0.35, 0.2, 0.16], [-0.15, 0.4, 0.12], [0.45, -0.3, 0.1]]) { ctx.beginPath(); ctx.arc(x * b.r, y * b.r, q * b.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawBell(b, a = 1, sc = 1) {
    if (b.kind === 's') { drawStone(b); return; }
    if (b.giant) { drawBerg(b, a, sc); return; }
    if (b.gh != null && !b.lit) a *= 0.12 + 0.88 * S.seen(b); // Geisterschloss: weg heißt fast durchsichtig, nicht unsichtbar
    if (S.C.dot && b.kind === 'p' && !b.lit && b.id !== S.dot && b.id >= 0) a *= 0.5;
    const bomb = b.kind === 'b', gold = b.kind === 'g' || b.kind === 'c';
    const col = pal[b.kind] || pal.n;
    const t = ringT.get(b.id);
    const sw = t != null ? Math.sin((now - t) * 28) * Math.exp(-(now - t) * 4) * 0.45 : 0;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(sw);
    ctx.scale(sc, sc);
    ctx.globalAlpha = a;
    const r = b.r || BR;
    if (gold || b.lit) {
      ctx.fillStyle = b.lit ? 'rgba(255,255,255,.55)' : 'rgba(255,211,110,.35)';
      ctx.beginPath(); ctx.arc(0, 0, r * (gold && !b.lit ? (b.kind === 'g' ? 1.6 : 1.3) + Math.sin(now * 5) * 0.15 : 1.55), 0, Math.PI * 2); ctx.fill();
    }
    // Aufhänger
    if (bomb) { // Zündschnur mit Funken
      ctx.strokeStyle = '#8A5A2A'; ctx.lineWidth = 0.55; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(0.2, -r - 1.7, 1.7, -r - 1.5); ctx.stroke();
      ctx.fillStyle = Math.sin(now * 18 + b.id) > 0 ? '#FFD34E' : '#FF8A3D';
      ctx.beginPath(); ctx.arc(1.9, -r - 1.5, 0.75, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = col; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.arc(0, -r - 0.5, 0.75, 0, Math.PI * 2); ctx.stroke();
    }
    // Kugel mit Glanz
    ctx.fillStyle = grads(`${col}|${b.lit ? 1 : 0}|${r}`, () => {
      const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
      gr.addColorStop(0, '#fff');
      gr.addColorStop(0.35, b.lit ? '#fff' : col);
      gr.addColorStop(1, col);
      return gr;
    });
    if (pal.lila) glowDisc(ctx, unit * sc, r, col, (b.lit ? 18 : 8) * dpr); // Leuchten (vorgemalt statt shadowBlur)
    bellPath(r); ctx.fill();
    if (b.hp - (b.ice ? 1 : 0) > 1) { // dickes Glöckchen: zeigt, wie viele Treffer es noch braucht
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.arc(0, 0, r - 0.25, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(-sw);
      ctx.font = `900 ${r * 1.35}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7A0F45'; ctx.fillText(b.hp - (b.ice ? 1 : 0), 0, r * 0.1);
    } else if (bomb) {
      ctx.fillStyle = 'rgba(30,10,60,.75)';
      ctx.beginPath(); ctx.arc(-r * 0.32, 0, 0.38, 0, Math.PI * 2); ctx.arc(r * 0.32, 0, 0.38, 0, Math.PI * 2); ctx.fill();
    } else {
      // Band und Schlitz
      ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 0.35;
      ctx.beginPath(); ctx.moveTo(-r * 0.92, -r * 0.15); ctx.quadraticCurveTo(0, r * 0.12, r * 0.92, -r * 0.15); ctx.stroke();
      ctx.lineWidth = 0.45;
      ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.lineTo(0, r * 0.85); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.arc(0, r * 0.35, 0.42, 0, Math.PI * 2); ctx.fill();
      if (b.kind === 'g' && !b.lit) { ctx.font = `${r * 1.15}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText('🐟', 0, -r * 0.15); }
    }
    if (b.lit) { ctx.restore(); return; }
    if (b.ice) { // Eis: heller Würfel mit Glanz
      const q = r + 1.1;
      ctx.fillStyle = pal.lila ? 'rgba(170,225,255,.38)' : 'rgba(214,241,255,.62)'; ctx.strokeStyle = pal.lila ? '#BFEBFF' : '#6DB6E3'; ctx.lineWidth = 0.42;
      ctx.beginPath(); ctx.roundRect(-q, -q, q * 2, q * 2, 1.1); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-q + 0.9, -q + 2.3); ctx.lineTo(-q + 2.3, -q + 0.9); ctx.moveTo(q - 1.9, q - 0.9); ctx.lineTo(q - 0.9, q - 1.9); ctx.stroke();
    } else if (b.z === 'sirup') { // Sirup tropft herunter
      ctx.fillStyle = '#B5651D'; ctx.globalAlpha = a * 0.9;
      ctx.beginPath(); ctx.arc(0, 0, r + 0.35, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(r * 0.8, r * 0.5, r * 0.55, 0); ctx.quadraticCurveTo(r * 0.25, r * 0.95, -r * 0.1, 0); ctx.quadraticCurveTo(-r * 0.45, r * 0.6, -r * 0.65, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.55, r * 0.3, r * 0.14, -0.5, 0, Math.PI * 2); ctx.fill();
      if (b.hp > 1) { ctx.lineWidth = 0.9; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.strokeText(b.hp, 0, r * 0.1); ctx.fillStyle = '#7A0F45'; ctx.fillText(b.hp, 0, r * 0.1); }
    } else if (b.z === 'pudding') { // Wackelpudding: gewellter grüner Ring
      const w = 0.35 * Math.sin(now * 6 + b.id);
      ctx.strokeStyle = pal.lila ? '#7CF5B4' : '#3DBB7E'; ctx.lineWidth = 0.75;
      ctx.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI * 2, q = r + 0.95 + Math.cos(t * 8) * (0.4 + w * 0.4); ctx.lineTo(Math.cos(t) * q, Math.sin(t) * q); } ctx.closePath(); ctx.stroke();
    }
    if (S.C.dot && b.id === S.dot) { // Roter Punkt
      const q = 1 + Math.sin(now * 7) * 0.12;
      ctx.strokeStyle = '#FF2F55'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, 0, (r + 2.2) * q, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#FF2F55'; ctx.beginPath(); ctx.arc(0, 0, 1.25 * q, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(-0.35, -0.4, 0.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // Riesen-Wollberg: ein großes Knäuel mit Gesicht, der Ring zeigt, wie viel noch fehlt
  function drawBerg(b, a = 1, sc = 1) {
    const t = ringT.get(b.id), k = t != null ? Math.exp(-(now - t) * 7) : 0;
    ctx.save(); ctx.globalAlpha = a;
    ctx.translate(b.x, b.y); ctx.scale(sc * (1 + k * 0.05), sc * (1 - k * 0.05));
    drawYarn(0, 0, b.r - 0.9, 0, 0, pal.yarn);
    ctx.strokeStyle = 'rgba(40,10,60,.28)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, b.r - 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#FFC93D'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, b.r - 0.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.lit ? 0 : b.hp / b.max)); ctx.stroke();
    ctx.fillStyle = '#3A1030'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 4.2, -4.4, 1.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#3A1030'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-6, -7.6); ctx.lineTo(-2.8, -6.4); ctx.moveTo(6, -7.6); ctx.lineTo(2.8, -6.4); ctx.stroke();
    ctx.font = `900 8px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round';
    const h = b.lit ? '0' : String(b.hp); ctx.strokeText(h, 0, 3.4); ctx.fillStyle = '#7A0F45'; ctx.fillText(h, 0, 3.4);
    ctx.restore();
  }
  function drawYarn(x, y, r, spin = 0, half = 0, col = pal.yarn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    if (half) { // Hälfte: nur ein Halbkreis, etwas größer gezeichnet, damit man sie gut erkennt
      r *= 1.35;
      ctx.translate(half * -r * 0.4, 0);
      ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, half < 0); ctx.closePath(); ctx.clip();
    }
    if (pal.lila && !half) glowDisc(ctx, unit, r, col[0], 12 * dpr);
    ctx.fillStyle = col[0];
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col[1]; ctx.lineWidth = r * 0.18;
    for (const k of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.85, r * (0.35 + Math.abs(k)), k * 2, 0, Math.PI * 2); ctx.stroke(); }
    if (half) { ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.3; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke(); } // Schnittkante
    ctx.restore();
  }
  // Wind (Sturmwarnung, Dachgarten, Staubsauger) und Aufwind in der Mitte (Windkanal): dünne Striche, die mitziehen
  function air() {
    const C = S.C, side = C.suck ? S.suckSide() : 0;
    if (C.bubbles) for (const q of S.bubbles()) { // Unterwasser: aufsteigende Blasen, blass = gerade aus
      ctx.fillStyle = pal.lila ? 'rgba(120,220,255,.12)' : 'rgba(255,255,255,.4)'; ctx.globalAlpha = q.lift;
      ctx.fillRect(q.x - q.w, 46, q.w * 2, FH - 46);
      ctx.strokeStyle = pal.lila ? '#9FE6FF' : '#4AA6CF'; ctx.lineWidth = 0.35; ctx.globalAlpha = 0.15 + 0.75 * q.lift;
      ctx.beginPath(); for (let i = 0; i < 11; i++) { const y = FH - ((now * 30 + i * 47) % (FH - 44)), x = q.x + Math.sin(i * 2.4) * q.w * 0.75, z = 0.7 + (i % 3) * 0.45; ctx.moveTo(x + z, y); ctx.arc(x, y, z, 0, Math.PI * 2); } ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (S.world === 'uhr') { // Zahnräder unter den Glöckchen
      const seen = new Set();
      ctx.strokeStyle = pal.lila ? 'rgba(233,192,138,.45)' : 'rgba(168,116,63,.42)';
      for (const b of S.bells) if (b.o) {
        const [cx, cy, rad, , w] = b.o, key = `${cx},${cy},${rad}`;
        if (seen.has(key)) continue;
        seen.add(key);
        ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); for (let i = 0, m = Math.round(rad * 1.2); i < m; i++) { const t = S.t * w + i / m * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); ctx.moveTo(cx + x * rad, cy + y * rad); ctx.lineTo(cx + x * (rad + 1.5), cy + y * (rad + 1.5)); }
        for (let i = 0; i < 4; i++) { const t = S.t * w + i * Math.PI / 2; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t) * rad * 0.8, cy + Math.sin(t) * rad * 0.8); }
        ctx.stroke();
      }
    }
    if (!C.wind && !C.breeze && !C.up && !side) return;
    ctx.strokeStyle = pal.lila ? 'rgba(190,225,255,.5)' : 'rgba(70,115,180,.45)'; ctx.lineWidth = 0.5; ctx.lineCap = 'round';
    ctx.beginPath();
    if (C.up) for (let i = 0; i < 9; i++) { const y = FH - ((now * 26 + i * 31) % (FH + 14)), x = 40 + (i * 7) % 21; ctx.moveTo(x, y); ctx.lineTo(x, y + 7); }
    const v = side || S.windAt() / 26; // Stärke und Richtung
    if (C.wind || C.breeze || side) for (let i = 0; i < 12; i++) { const y = 24 + (i * 37) % 112, x = (((i * 29 + (side ? now * side * 46 : S.t * v * 40)) % 110) + 110) % 110 - 5; ctx.moveTo(x, y); ctx.lineTo(x + v * 8, y); }
    ctx.stroke();
    // Fahne neben Oscar: so weht der Wind gerade
    if (C.breeze) { const z = v * 11; ctx.strokeStyle = pal.lila ? '#D8CAFF' : '#7A5AA0'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(66, 8); ctx.lineTo(66, 20); ctx.stroke(); ctx.fillStyle = pal.p; ctx.beginPath(); ctx.moveTo(66, 8); ctx.quadraticCurveTo(66 + z * 0.5, 7.4 + Math.sin(now * 7) * 0.7, 66 + z, 10); ctx.quadraticCurveTo(66 + z * 0.5, 13 + Math.sin(now * 7) * 0.7, 66, 13.5); ctx.closePath(); ctx.fill(); }
    if (side) { // Düse an der Wand
      const x = side > 0 ? W : 0, y = 78;
      ctx.fillStyle = '#B4BCD1'; ctx.strokeStyle = '#4B5473'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x - side * 3, y - 6); ctx.lineTo(x - side * 5, y - 12); ctx.lineTo(x - side * 5, y + 12); ctx.lineTo(x - side * 3, y + 6); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF6B8E'; ctx.fillRect(side > 0 ? x - 6.4 : 4.6, y - 12.5, 1.8, 25);
    }
  }
  function draw() {
    const W2 = cv.width, H2 = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(background(), 0, 0);
    const s = scale * dpr;
    unit = s * zoom;
    ctx.setTransform(s * zoom, 0, 0, s * zoom, s * (zx - zx * zoom), s * (zy - zy * zoom));
    // Fieber-Körbchen oder Oscars Körbchen
    if (S.fever) {
      const bw = W / BUCKETS.length;
      BUCKETS.forEach((v, i) => {
        ctx.fillStyle = i % 2 ? (pal.lila ? 'rgba(255,111,181,.35)' : 'rgba(255,125,190,.45)') : (pal.lila ? 'rgba(71,229,255,.3)' : 'rgba(124,200,255,.5)');
        if (v === Math.max(...BUCKETS)) ctx.fillStyle = pal.lila ? 'rgba(255,224,102,.5)' : 'rgba(255,201,77,.7)';
        ctx.fillRect(i * bw + 0.4, FH - 7, bw - 0.8, 7);
        ctx.fillStyle = pal.lila ? '#fff' : '#3A1F5C';
        ctx.font = `bold 2.6px ${FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(fmtNum(bucketPts(i, S.level)), i * bw + bw / 2, FH - 3.4);
      });
    } else for (const { x: bx, w } of S.baskets()) {
      ctx.fillStyle = pal.basket;
      ctx.beginPath();
      ctx.moveTo(bx - w / 2, BASKET.y); ctx.lineTo(bx + w / 2, BASKET.y);
      ctx.lineTo(bx + w / 2 - 1.5, FH + 1); ctx.lineTo(bx - w / 2 + 1.5, FH + 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 0.4;
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(bx - w / 2 + i * w / 6, BASKET.y + 0.4); ctx.lineTo(bx - w / 2 + i * w / 6 - 0.2, FH); ctx.stroke(); }
      ctx.strokeStyle = pal.rim; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx - w / 2 - 0.4, BASKET.y); ctx.lineTo(bx + w / 2 + 0.4, BASKET.y); ctx.stroke();
      // Pfoten: so oft gibt das Körbchen in diesem Level noch ein Knäuel zurück
      const paws = S.backsLeft();
      ctx.globalAlpha = paws ? 1 : 0.35;
      ctx.font = '2.7px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🐾'.repeat(Math.max(1, Math.min(paws, Math.floor(w / 3.4)))), bx, BASKET.y + 2.7);
      ctx.globalAlpha = 1;
    }
    air();
    // Seelenverwandt: gepunktete Linie zwischen den beiden
    if (S.soul) {
      const [q, z] = S.soul.map((id) => S.bells[id]);
      if (q && z) { ctx.strokeStyle = pal.p; ctx.globalAlpha = 0.6; ctx.lineWidth = 0.5; ctx.setLineDash([0.2, 1.8]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(z.x, z.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
    }
    // Zielhilfe
    if (S.phase === 'aim' && started && !paused && F.over.hidden) {
      const pv = S.preview();
      ctx.fillStyle = pal.line;
      pv.pts.forEach(([x, y], i) => { if (i % 2) return; ctx.globalAlpha = Math.max(0.15, 1 - i / pv.pts.length); ctx.beginPath(); ctx.arc(x, y, 0.55, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      if (pv.hit) { ctx.strokeStyle = pal.line; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(pv.hit.x, pv.hit.y, pv.hit.r + 1.3, 0, Math.PI * 2); ctx.stroke(); }
      const v = aimVec(S.aim);
      const big = S.C.blind || (S.n('Jeder Dritte ein Riese') && S.shots % 3 === 2);
      drawYarn(LAUNCH.x + v.x * 3, LAUNCH.y + v.y * 3, S.C.r * (big ? S.C.giant : 1), 0);
      if (S.C.hurry) { // Eiliger Kater: Uhr um das Knäuel
        ctx.strokeStyle = S.aimT > 2 ? '#FF4F6E' : pal.g; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(LAUNCH.x + v.x * 3, LAUNCH.y + v.y * 3, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - S.aimT / 3)); ctx.stroke();
      }
    }
    // Glöckchen
    for (const b of S.bells) if (b.alive) drawBell(b);
    // platzende Glöckchen
    for (let i = pops.length - 1; i >= 0; i--) {
      const q = pops[i], k = (now - q.t) / 0.35;
      if (k < 0) { drawBell({ ...q, id: -1, lit: true }); continue; }
      if (k > 1) { pops.splice(i, 1); continue; }
      drawBell({ ...q, id: -1, lit: true }, 1 - k, 1 + k * 0.8);
    }
    // Schallringe
    for (let i = rings.length - 1; i >= 0; i--) {
      const q = rings[i], k = (now - q.t) / 0.45;
      if (k > 1) { rings.splice(i, 1); continue; }
      ctx.strokeStyle = q.c; ctx.globalAlpha = 1 - k; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(q.x, q.y, BR + k * 6, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = shards.length - 1; i >= 0; i--) {
      const q = shards[i], k = (now - q.t) / 0.5;
      if (k > 1) { shards.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - k; ctx.fillStyle = pal.lila ? '#BFEBFF' : '#8FCBEF';
      ctx.save(); ctx.translate(q.x + Math.cos(q.a) * k * 9, q.y + Math.sin(q.a) * k * 7 + k * k * 9); ctx.rotate(q.a + k * 6); ctx.fillRect(-0.9, -0.6, 1.8, 1.2); ctx.restore();
    }
    for (let i = moths.length - 1; i >= 0; i--) { // Motte flattert mit dem Glöckchen davon
      const q = moths[i], k = (now - q.t) / 0.9;
      if (k > 1) { moths.splice(i, 1); continue; }
      const u = Math.max(0, k), f = Math.abs(Math.sin(now * 26 + i));
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(q.x + Math.sin(u * 9 + i) * 4 * u, q.y - u * 40); ctx.globalAlpha = 1 - u * u;
      ctx.fillStyle = pal.n; ctx.beginPath(); ctx.arc(0, 2.6, BR * (1 - u * 0.5), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C3ABFF'; ctx.strokeStyle = '#6440BD'; ctx.lineWidth = 0.35;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 2 * (0.4 + f * 0.6), -0.8, 2.3 * (0.35 + f * 0.65), 2, s * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#F7E3C4'; ctx.beginPath(); ctx.ellipse(0, 0, 0.8, 1.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (let i = booms.length - 1; i >= 0; i--) {
      const q = booms[i], k = (now - q.t) / 0.42;
      if (k > 1) { booms.splice(i, 1); continue; }
      const e = 1 - (1 - k) ** 3;
      ctx.globalAlpha = (1 - k) * 0.55;
      ctx.fillStyle = '#FFB347'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * e, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF08A'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * e * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FF7A3D'; ctx.lineWidth = 1.2 * (1 - k) + 0.2;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r * e, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      const q = beams[i], k = (now - q.t) / 0.4;
      if (k > 1) { beams.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FFC93D'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
      const h = Math.min(1, k * 2.4);
      ctx.beginPath(); ctx.moveTo(q.x + (q.tx - q.x) * Math.max(0, h - 0.5), q.y + (q.ty - q.y) * Math.max(0, h - 0.5)); ctx.lineTo(q.x + (q.tx - q.x) * h, q.y + (q.ty - q.y) * h); ctx.stroke();
    }
    for (let i = runners.length - 1; i >= 0; i--) {
      const q = runners[i], k = (now - q.t) / (q.paw ? 0.9 : 0.65);
      if (k > 1) { runners.splice(i, 1); continue; }
      ctx.globalAlpha = q.wave ? 0.35 * (1 - k) : 1;
      if (q.paw) { // Nachbarskatze: Pfote kommt von der nächsten Seite und nimmt das Glöckchen mit
        const s = q.x < 50 ? -1 : 1, edge = 50 + s * 58, z = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55, x = edge + (q.x - edge) * z;
        ctx.strokeStyle = '#B85C12'; ctx.lineWidth = 8.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(edge, q.y + 5); ctx.lineTo(x + s * 3, q.y); ctx.stroke();
        ctx.strokeStyle = '#FFB36B'; ctx.lineWidth = 7; ctx.stroke();
        ctx.fillStyle = pal.g; ctx.beginPath(); ctx.arc(x - s * 1.5, q.y, BR, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      if (q.wave) { ctx.fillStyle = pal.p; ctx.fillRect(0, q.y - 3.5, W * Math.min(1, k * 2), 7); }
      else { ctx.save(); ctx.translate(-8 + k * 116, q.y - Math.abs(Math.sin(k * 18)) * 2); ctx.scale(-1, 1); ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText('🐈‍⬛', 0, 0); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    const hot = S.shot && S.shot.n >= 15 && S.n('Kombo-Fieber') > 0; // brennendes Knäuel
    // Spur und Knäuel
    for (let i = 0; i < trail.length; i++) {
      const q = trail[i];
      ctx.globalAlpha = (i / trail.length) * 0.35;
      ctx.fillStyle = hot ? '#FF8A3D' : pal.yarn[1];
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (hot ? 1 : 0.7), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (S.shot?.ghost > 0) ctx.globalAlpha = 0.55; // Geisterwolle
    for (const b of S.flying) drawYarn(b.x, b.y, b.r, (b.x + b.y) * (b.half ? 0.1 : 0.25), b.half, b.dbl || hot ? pal.gold : b.kiki ? pal.kiki : pal.yarn);
    ctx.globalAlpha = 1;
    // schwebende Punkte
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = texts.length - 1; i >= 0; i--) {
      const q = texts[i], k = (now - q.t) / 1.0;
      if (k > 1) { texts.splice(i, 1); continue; }
      ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.font = `900 ${q.huge ? 6 : q.big ? 3.6 : 2.6}px ${FONT}`;
      ctx.lineWidth = 0.9; ctx.strokeStyle = pal.stroke; ctx.lineJoin = 'round';
      ctx.strokeText(q.s, q.x, q.y - k * 6);
      ctx.fillStyle = q.huge ? '#FFD36E' : '#fff';
      ctx.fillText(q.s, q.x, q.y - k * 6);
    }
    ctx.globalAlpha = 1;
    // Fieber: Lichtstrahlen vom Rand
    if (S.fever && motionOK()) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const k = Math.min(1, (now - feverT) / 0.4);
      ctx.fillStyle = `rgba(255, 211, 110, ${0.12 * k + Math.sin(now * 8) * 0.04})`;
      ctx.fillRect(0, 0, W2, H2);
    }
    void H2;
  }

  // ---------- Schleife ----------
  let raf = 0, last = 0;
  const fast = Math.max(1, Math.min(10, +(qs().get('bellsfast') || 1)));
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const real = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    if (closed || paused) return;
    now += real;
    // Testhilfe: der Bot zielt (immer gleich zu einem Startwert) und wirft sofort
    if (isBot && started && F.over.hidden && S.phase === 'aim' && !ended && !intro) { S.setAim(botAim(S, 20, botRnd), true); throwIt(); }
    S.ready = started && F.over.hidden && !intro;
    if (intro && started && now >= introAt && F.over.hidden) openIntro(); // kommt, sobald keine andere Karte mehr offen ist
    if (S.boss === 'wecker') boss();
    // Zeitlupe und Zoom kurz vor dem letzten rosa Glöckchen
    const f = isBot ? null : S.focus();
    const slow = (f || now < holdSlow) && motionOK();
    if (S.phase === 'fly') flyT += real;
    const tsT = slow ? 0.25 : flyT > 11 ? 2.4 : flyT > 6 ? 1.6 : 1; // lange Flüge laufen nach und nach schneller
    ts += (tsT - ts) * (slow ? 0.25 : 0.08);
    const zT = slow && f ? 1.55 : 1;
    zoom += (zT - zoom) * 0.08;
    if (f) { zx += (f.x - zx) * 0.1; zy += (f.y - zy) * 0.1; }
    else if (zoom < 1.02) { zx += (50 - zx) * 0.1; zy += (75 - zy) * 0.1; }
    if (!started) { draw(); return; } // vor dem Countdown-Ende steht alles still (auch das Körbchen)
    if (!isBot) watch.tick(t);
    const dt = isBot ? (1 / 60) * fast : real * ts;
    const evs = S.step(dt);
    if (evs.length) handle(evs);
    for (const b of S.flying) { trail.push({ x: b.x, y: b.y, r: b.r }); }
    while (trail.length > Math.min(120, 14 * Math.max(1, S.flying.length))) trail.shift();
    if (S.phase !== 'fly' && trail.length) trail.splice(0, 2);
    draw();
  }
  raf = requestAnimationFrame(loop);

  // ---------- Zielen und Werfen ----------
  function aimAt(clientX, clientY) {
    const r = cv.getBoundingClientRect();
    const x = ((clientX - r.left) / scale - zx) / zoom + zx;
    const y = ((clientY - r.top) / scale - zy) / zoom + zy;
    S.setAim(Math.atan2(y - LAUNCH.y, x - LAUNCH.x));
  }
  function throwIt() {
    if (!started || paused || intro || S.phase !== 'aim' || ended) return;
    if (S.shoot()) {
      store(S.snap);
      sfx.toss(); haptic(10);
      setMood(osc, 'happy', 600);
      meta();
    }
  }
  let down = null;
  cv.addEventListener('pointerdown', (e) => {
    if (!started || paused || S.phase !== 'aim' || isBot) return;
    e.preventDefault();
    cv.setPointerCapture?.(e.pointerId);
    down = { id: e.pointerId, type: e.pointerType };
    aimAt(e.clientX, e.clientY);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!started || paused || S.phase !== 'aim' || isBot) return;
    if (down && e.pointerId === down.id) aimAt(e.clientX, e.clientY);
    else if (e.pointerType === 'mouse') aimAt(e.clientX, e.clientY);
  });
  const up = (e) => {
    if (!down || e.pointerId !== down.id) return;
    down = null;
    if (e.type === 'pointercancel') return;
    aimAt(e.clientX, e.clientY);
    throwIt();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  F.el.addEventListener('keydown', (e) => {
    if (!started || !F.over.hidden) return;
    const step = (e.shiftKey ? 0.3 : 1.5) * Math.PI / 180;
    if (e.key === 'ArrowLeft') { e.preventDefault(); S.setAim(S.aim + (S.C.mirror ? -step : step), true); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); S.setAim(S.aim - (S.C.mirror ? -step : step), true); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); throwIt(); }
    else if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); showPause(); }
  });

  // ---------- Oscars Glücksrad (einmal pro Lauf nach Level 15) ----------
  const WCOL = ['#FF7DBE', '#7CC8FF', '#FFC94D', '#B79CFF', '#7FDDB0', '#FF9E6B'];
  const SEG = 360 / WHEEL.length;
  function wheelSVG() {
    const pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(100 + Math.cos(a) * r).toFixed(2)} ${(100 + Math.sin(a) * r).toFixed(2)}`; };
    return `<svg viewBox="0 0 200 200" aria-hidden="true">${WHEEL.map((n, i) => {
      const [tx, ty] = pt(i * SEG, 64).split(' ');
      return `<path d="M100 100 L${pt((i - 0.5) * SEG, 96)} A96 96 0 0 1 ${pt((i + 0.5) * SEG, 96)} Z" fill="${WCOL[i]}" stroke="#fff" stroke-width="3"/>
        <text x="${tx}" y="${ty}" transform="rotate(${i * SEG} ${tx} ${ty})" text-anchor="middle" dominant-baseline="central">${n}</text>`;
    }).join('')}</svg>`;
  }
  function openWheel() {
    if (closed || paused || ended || S.phase !== 'wheel' || !F.over.hidden) return;
    if (isBot && !qs().has('bellswheel')) { S.spin(); S.wheelOk(); meta(); return; }
    sfx.unlock(); haptic([20, 30, 40]);
    setMood(osc, 'cheer', 3000);
    F.card(`<h2>Oscars Glücksrad</h2><p class="soft" data-slot="wheel" aria-live="polite">${S.levels} Level geschafft! Dreh für 1 bis 6 Knäuel.</p>
      <div class="gr-wheel"><i class="gr-wheel-pin"></i><div class="gr-wheel-disc">${wheelSVG()}</div><span class="gr-wheel-hub">🐾</span></div>
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="spin">${icon('refresh')}<span>Drehen</span></button></div>`);
  }
  function spinWheel(btn) {
    if (S.phase === 'wheel' && S.wheelDone) { wheelOk(); return; } // schon gedreht, dann App zugemacht
    const res = S.spin(); // sofort gutgeschrieben – das Drehen ist nur Schau
    if (!res) return;
    store(S.save());
    btn.disabled = true;
    const disc = F.over.querySelector('.gr-wheel-disc');
    const ms = motionOK() ? 3600 : 0;
    const wobble = (Math.random() - 0.5) * SEG * 0.6;
    disc.style.transition = ms ? `transform ${ms}ms cubic-bezier(.12, .7, .12, 1)` : 'none';
    disc.style.transform = `rotate(${(ms ? 360 * 5 : 0) - res.i * SEG + wobble}deg)`;
    if (ms) for (let i = 0; i < 16; i++) setTimeout(() => { if (!closed) { sfx.tick(); haptic(4); } }, 2900 * (i / 16) ** 1.9);
    setTimeout(() => {
      if (closed) return;
      sfx.win(); haptic([20, 40, 20, 40, 60]);
      F.over.querySelector('[data-slot="wheel"]').innerHTML = `<b class="gr-wheel-win">+${res.n} Knäuel!</b>`;
      btn.dataset.a = 'wheel-ok';
      btn.disabled = false;
      btn.innerHTML = `${icon('next')}<span>Weiterspielen</span>`;
      btn.focus({ preventScroll: true });
      meta();
      if (motionOK()) { const r = F.over.querySelector('.gr-wheel').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { count: 36 }); }
    }, ms + 100);
  }

  function wheelOk() { sfx.pop(); F.hideCard(); S.wheelOk(); F.el.focus({ preventScroll: true }); }

  // ---------- Neue Welt, Boss: kurze Karte vor dem ersten Wurf ----------
  const ruleHTML = (w, b) => `${w ? `<b>${w.n}:</b> ${w.d}` : ''}${w && b ? '<br>' : ''}${b ? `<b>${b.n}:</b> ${b.d}` : ''}`;
  function openIntro() {
    if (!intro || closed || paused || ended || !F.over.hidden) return;
    if (isBot && !qs().has('bellschest')) { intro = null; return; }
    const b = intro.boss && BOSS.get(intro.boss), w = intro.world && WORLD.get(intro.world);
    if (b) {
      F.card(`<p class="gr-intro-k">Level ${S.level}, Boss</p>${bossSVG(b.id, 'big')}<h2>${b.n}</h2><p>${b.d}</p>
        <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="intro">${icon('next')}<span>Los geht’s</span></button></div>`, 'gr-intro boss');
      sfx.boom(); haptic([30, 40, 60]); setMood(osc, 'shock', 1600);
    } else {
      F.card(`<canvas class="gr-post" width="560" height="380" aria-hidden="true"></canvas><p class="gr-intro-k">Ab Level ${S.level}: neue Welt</p><h2>${w.n}</h2><p>${w.d}</p>
        <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="intro">${icon('next')}<span>Los geht’s</span></button></div>`, 'gr-intro');
      const g = F.over.querySelector('canvas').getContext('2d');
      g.scale(5.6, 5.6); g.translate(0, -76); paintWorld(g, w.id, pal.lila);
      sfx.fever(); haptic([15, 25, 15]);
    }
    announce(b ? `Boss: ${b.n}. ${b.d}` : `Neue Welt: ${w.n}. ${w.d}`);
  }

  // ---------- Truhe oder Laden ----------
  const PRICE = (n) => `<b class="gr-price">${FISCH}<span class="tnum">${n}</span></b>`;
  const stall = `<svg class="gr-stall" viewBox="0 0 120 96" aria-hidden="true"><path d="M14 40 V92 M106 40 V92" stroke="#8F5524" stroke-width="6" stroke-linecap="round"/><rect x="8" y="62" width="104" height="30" rx="5" fill="#E0A468" stroke="#7E461A" stroke-width="3"/><path d="M12 76 H108" stroke="#C07F42" stroke-width="3"/>
    <g stroke="#8E2F62" stroke-width="3" stroke-linejoin="round">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${6 + i * 18} 10 h18 v26 a9 9 0 0 1 -18 0 Z" fill="${i % 2 ? '#fff' : '#FF9CC8'}"/>`).join('')}</g><g transform="translate(58 77) scale(.62)">${mix(FI('joy'))[1]}</g></svg>`;
  function openWay() {
    if (closed || paused || ended || S.phase !== 'way' || !F.over.hidden) return;
    if (isBot && !qs().has('bellschest')) { botTake(S, true, botRnd); meta(); return; }
    const a = bossAhead(S.seed, S.level + 1), k = S.wallet();
    F.card(`<h2>Wohin geht’s?</h2>
      <div class="gr-ways">
        <button class="gr-way" type="button" data-way="chest">${chestSVG(sil0, art0, '')}<b>Truhe</b><span>Nimm eine von drei Fähigkeiten.</span></button>
        <button class="gr-way shop" type="button" data-way="shop">${stall}<b>Oscars Laden</b><span>Kauf mit Fischen, was du brauchst.</span>${PRICE(k)}</button>
      </div>
      ${a && a.in ? `<p class="gr-warn">${bossSVG(a.id)}<span>Im übernächsten Level wartet <b>${BOSS.get(a.id).n.replace(/^Der /, 'der ').replace(/^Die /, 'die ').replace(/^Das /, 'das ')}</b>. ${BOSS.get(a.id).d}</span></p>` : ''}`, 'gr-way-card');
    sfx.unlock(); haptic(12);
    lock = true; setTimeout(() => { lock = false; }, motionOK() ? 350 : 0); // gegen versehentliches Antippen
    announce(`Truhe oder Oscars Laden? Du hast ${k} Fische.`);
    F.over.querySelector('.gr-way')?.focus({ preventScroll: true });
  }
  function goWay(where) {
    if (lock || !S.go(where)) return;
    sfx.pop(); store(S.save());
    F.hideCard(); resumeCard();
  }
  function openShop() {
    if (closed || paused || ended || S.phase !== 'shop' || !F.over.hidden) return;
    if (isBot && !qs().has('bellschest')) { botTake(S, true, botRnd); meta(); return; }
    F.card(`<div class="gr-shop-top">${stall}<span class="gr-shop-osc">${mascot('kuro', 'happy')}</span></div><h2>Oscars Laden</h2><div class="gr-picks" data-slot="picks"></div>`, 'gr-chest-card gr-shop');
    sfx.door();
    shelf(true);
  }
  function shelf(first = false) {
    const el = F.over.querySelector('[data-slot="picks"]'), sh = S.shop, k = S.wallet();
    if (!el || !sh) return;
    swapIn = swapOut = null;
    F.over.querySelector('.sg-card').classList.remove('swapping');
    F.over.querySelector('.sg-card h2').textContent = 'Oscars Laden';
    const full = S.balls >= (S.n('Letzter Faden') ? 5 : STASH), poor = (x) => (S.price(x) > k ? ' poor' : '');
    const small = (what, ic, name, sub, off = false) => `<button class="gr-ware${poor(what)}" type="button" data-buy="${what}"${off ? ' disabled' : ''}>${ic}<span><b>${name}</b><span>${sub}</span></span>${PRICE(S.price(what))}</button>`;
    el.innerHTML = `<p class="soft gr-purse">Du hast ${PRICE(k)} ${k === 1 ? 'Fisch' : 'Fische'}. ${S.worn().length < SLOTS ? `<span class="gr-free">Halsband: ${S.worn().length} von ${SLOTS} Plätzen.</span>` : '<b>Halsband voll:</b> nur im Tausch.'}</p>
      ${sh.goods.map((x, i) => pickHTML(x, i).replace('class="gr-pick ', `class="gr-pick${poor(x)}${first ? '' : ' still'} `).replace('</button>', `${PRICE(S.price(x))}</button>`)).join('') || '<p class="soft">Alle Fähigkeiten verkauft.</p>'}
      <div class="gr-wares">${small('wool', '<i class="gr-yarn"></i>', '3 Knäuel', full ? 'Vorrat ist voll' : `Du hast ${S.balls}`, full)}
      ${sh.curse ? small('curse', abIcon(BY.get(sh.curse), { mini: 1 }), 'Fluch lösen', sh.curse) : small('roll', icon('refresh'), 'Neue Ware', 'Andere Fähigkeiten')}</div>
      <div class="gr-pick-acts">${sh.curse ? `<button class="btn quiet" type="button" data-buy="roll">${icon('refresh')}<span>Neue Ware (${S.price('roll')})</span></button>` : ''}
        <button class="btn primary" type="button" data-a="leave">${icon('next')}<span>Fertig</span></button></div>`;
    if (first) { announce(`Oscars Laden. Du hast ${k} Fische. Im Regal: ${sh.goods.join(', ')}.`); el.querySelector('.gr-pick')?.focus({ preventScroll: true }); }
  }
  function broke(btn, what) { // zu wenig Fische: kurz sagen, wie viele fehlen
    const miss = S.price(what) - S.wallet(), el = F.over.querySelector('.gr-purse');
    sfx.fizzle(); haptic(8);
    el.innerHTML = `Dafür fehlen dir noch ${PRICE(miss)} ${miss === 1 ? 'Fisch' : 'Fische'}.`;
    btn.classList.remove('no'); void btn.offsetWidth; btn.classList.add('no');
    announce(`Dafür fehlen noch ${miss} Fische.`);
  }
  function buy(what, btn, out = null) {
    if (lock || S.phase !== 'shop') return;
    if (S.price(what) > S.wallet()) { broke(btn, what); return; }
    if (BY.has(what) && !S.fits(what) && !out) { sfx.tap(); haptic(8); swap(what); return; }
    const res = S.buy(what, out);
    if (!res) return;
    store(S.save());
    sfx.fish(); haptic([12, 20, 12]);
    setMood(F.over.querySelector('.gr-shop-osc .masc'), 'cheer', 1200);
    if (BY.has(what)) { sfx.win(); announce(`${what} gekauft${out ? `, ${out} abgegeben` : ''}. ${BY.get(what).d}`); }
    else announce(what === 'wool' ? `${res.balls} Knäuel gekauft.` : what === 'curse' ? `${res.lost} ist weg.` : `Neue Ware: ${S.shop.goods.join(', ')}.`);
    meta(); shelf();
    if (what === 'curse') F.over.querySelector('.gr-purse').innerHTML = `Der Fluch <b>${res.lost}</b> ist weg.`;
    else if (res.gift) F.over.querySelector('.gr-purse').innerHTML = `Der Mond schenkt dir: <b>${res.gift}</b>`;
    (F.over.querySelector(`[data-buy="${what}"]:not(:disabled)`) || F.over.querySelector('[data-a="leave"]')).focus({ preventScroll: true });
  }
  function leave() {
    if (lock || !S.leave()) return;
    sfx.pop(); store(S.save());
    F.hideCard(); F.el.focus({ preventScroll: true }); meta();
  }

  // ---------- Truhe ----------
  // Kurz wackeln, aufspringen, dann die Fähigkeiten zeigen. Bei etwas Legendärem wackelt sie stärker, es blitzt und Oscar staunt.
  const [sil0, art0] = mix(CHEST(0)), [sil1, art1] = mix(CHEST(1));
  const chestSVG = (sil, art, c) => `<svg class="gr-chest ${c}" viewBox="-52 -54 104 96" aria-hidden="true"><g fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round">${sil}</g>${art}</svg>`;
  const pickHTML = (name, i) => {
    const a = BY.get(name), have = S.have[name] || 0;
    return `<button class="gr-pick r${a.r}" type="button" data-pick="${name}" style="--i:${i}">${abIcon(a, { stack: have ? have + 1 : 0 })}
      <span class="gr-pick-t"><b>${name}</b><em>${a.fam}, ${RARITY[a.r]}${a.r === 3 ? ', klebt fest' : have ? `, hast du schon${have > 1 ? ` ${have}-mal` : ''}` : S.fits(name) || S.phase === 'shop' ? '' : ', nur im Tausch'}</em><span>${a.d}</span></span></button>`;
  };
  let lock = false;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function openChest() {
    if (closed || paused || ended || S.phase !== 'chest' || !F.over.hidden) return;
    if (isBot && !qs().has('bellschest')) { botTake(S, true, botRnd); meta(); return; }
    const c = S.chest, legend = c.offer.some((x) => BY.get(x).r === 2);
    lock = true;
    if (!c.big) beat = null;
    F.card(`<div class="gr-chest-top"><span class="gr-chest-osc">${mascot('kuro', legend ? 'shock' : 'happy')}</span>${chestSVG(sil0, art0, `shut${legend ? ' wild' : ''}`)}</div>
      ${c.big && beat ? `<p class="gr-beat">${bossSVG(beat)}<span>${BOSS.get(beat).n}: besiegt!</span></p>` : ''}<h2>${c.big ? 'Große Truhe!' : 'Oscars Truhe'}</h2><div class="gr-picks" data-slot="picks"></div>`, `gr-chest-card${c.big ? ' big' : ''}`);
    sfx.door(); haptic(legend ? [20, 30, 20, 30, 40] : 15);
    if (motionOK()) await wait(legend ? 900 : 480);
    if (closed || S.phase !== 'chest') { lock = false; return; }
    F.over.querySelector('.gr-chest').outerHTML = chestSVG(sil1, art1, 'open');
    if (legend) {
      sfx.fever(); haptic([40, 30, 60]);
      if (motionOK()) {
        F.over.querySelector('.sg-card').insertAdjacentHTML('beforeend', '<i class="gr-flash" aria-hidden="true"></i>');
        const r = F.over.querySelector('.gr-chest').getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, { count: 36, colors: ['#FFE98A', '#F2A81D', '#fff'] });
      }
    } else sfx.unlock();
    offer(true);
    if (motionOK()) await wait(420); // gegen versehentliches Antippen
    lock = false;
  }
  function offer(first = false) {
    const c = S.chest, el = F.over.querySelector('[data-slot="picks"]');
    if (!el) return;
    const best = Math.max(...c.offer.map((x) => (BY.get(x).r === 2 ? 2 : 0))), worn = S.worn().length;
    swapIn = swapOut = null;
    F.over.querySelector('.sg-card').classList.remove('swapping');
    F.over.querySelector('.sg-card h2').textContent = c.big ? 'Große Truhe!' : 'Oscars Truhe';
    el.innerHTML = `<p class="soft">${best === 2 ? 'Oscar staunt: etwas <b>Legendäres!</b>' : c.picks === 2 ? 'Nimm zwei davon.' : 'Nimm eine davon mit. Sie bleibt bis zum Ende des Laufs.'}${c.cost ? ` Die hungrige Truhe hat ${c.cost} Knäuel gefressen.` : ''} ${worn < SLOTS ? `Halsband: ${worn} von ${SLOTS} Plätzen.` : `<b>Halsband voll:</b> Für eine neue gibst du eine alte ab.`}</p>
      ${c.offer.map(pickHTML).join('')}
      <div class="gr-pick-acts">
        ${c.rolls > 0 ? `<button class="btn quiet" type="button" data-a="reroll">${icon('refresh')}<span>Neu würfeln${c.rolls > 1 ? ` (${c.rolls})` : ''}</span></button>` : ''}
        <button class="btn quiet" type="button" data-a="skip">${icon('next')}<span>Lieber +${S.skipBalls()} Knäuel</span></button>
      </div>`;
    setMood(F.over.querySelector('.gr-chest-osc .masc'), best === 2 ? 'shock' : 'happy');
    announce(`${S.chest.big ? 'Große Truhe' : 'Truhe'}. Zur Wahl: ${c.offer.join(', ')}.`);
    if (first) el.querySelector('.gr-pick')?.focus({ preventScroll: true });
  }
  async function pick(btn) {
    const name = btn.dataset.pick;
    if (S.phase === 'shop') { buy(name, btn); return; }
    if (lock || S.phase !== 'chest') return;
    if (!S.fits(name)) { sfx.tap(); haptic(8); swap(name); return; }
    await take(name, null, btn);
  }
  async function take(name, out, btn) {
    lock = true;
    const a = BY.get(name), res = S.take(name, out); // sofort genommen – der Rest ist nur Schau
    store(S.save());
    sfx.win(); haptic([15, 25, 15]);
    if (a.r === 2) sfx.sparkle();
    if (btn) {
      btn.classList.add('taken');
      F.over.querySelectorAll('.gr-pick:not(.taken), .gr-pick-acts').forEach((x) => x.classList.add('gone'));
      if (motionOK()) await wait(420);
    }
    lock = false;
    if (closed) return;
    if (S.phase === 'chest') { offer(); meta(); return; } // zwei auf einmal
    beat = null;
    F.hideCard(); F.el.focus({ preventScroll: true });
    if (res?.gift) F.say(`Der Mond schenkt dir: ${res.gift}`, 'fish', 2600);
    announce(`${name} genommen${out ? `, ${out} abgegeben` : ''}. ${a.d}`);
    meta();
  }
  // Halsband voll: Welche Fähigkeit kommt weg? Erst antippen (zeigt, was sie bisher gebracht hat), dann bestätigen.
  let swapIn = null, swapOut = null;
  function swap(name) {
    const a = BY.get(name), el = F.over.querySelector('[data-slot="picks"]'), loose = S.loose().length;
    swapIn = name; swapOut = null;
    F.over.querySelector('.sg-card').classList.add('swapping');
    F.over.querySelector('.sg-card h2').textContent = 'Halsband voll';
    el.innerHTML = `<div class="gr-new">${abIcon(a)}<span><b>${name}</b><span>${a.d}</span></span></div>
      <p class="soft">${loose ? `Welche Fähigkeit gibst du für ${name} ab?` : 'Du trägst nur Flüche, und die kleben fest.'}</p>
      <div class="gr-collar" role="group" aria-label="Oscars Halsband">${S.worn().map((o) => `<button type="button" data-drop="${o.a.n}" aria-pressed="false"${o.a.r === 3 ? ' class="stuck"' : ''}>${abIcon(o.a, { mini: 1, stack: o.c > 1 ? o.c : 0 })}<span lang="de">${o.a.n}</span></button>`).join('')}</div>
      <p class="gr-out" data-slot="out" aria-live="polite">Tippe eine an, dann siehst du, was sie bisher gebracht hat.</p>
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="swap-ok" disabled><span>Tauschen</span></button>
      <button class="btn quiet block" type="button" data-a="swap-back">${icon('back')}<span>${S.phase === 'shop' ? 'Zurück zum Laden' : 'Zurück zur Truhe'}</span></button></div>`;
    F.over.scrollTop = 0;
    announce(`Halsband voll. Welche Fähigkeit gibst du für ${name} ab?`);
    el.querySelector('[data-drop]')?.focus({ preventScroll: true });
  }
  function drop(btn) {
    const u = S.review().find((x) => x.a.n === btn.dataset.drop), stuck = u.a.r === 3, ok = F.over.querySelector('[data-a="swap-ok"]');
    sfx.tap(); haptic(6);
    swapOut = stuck ? null : u.a.n;
    F.over.querySelectorAll('[data-drop]').forEach((x) => x.setAttribute('aria-pressed', String(x === btn)));
    F.over.querySelector('[data-slot="out"]').innerHTML = `<b>${u.a.n}${u.c > 1 ? ` ×${u.c}` : ''}</b> ${u.a.d} ${stuck ? '<em>Klebt fest: Flüche wirst du nicht los.</em>' : `<em>Bisher: ${gain(u)}${u.c > 1 ? `. Alle ${u.c} gehen weg` : ''}.</em>`}`;
    ok.disabled = stuck;
    ok.querySelector('span').textContent = stuck ? 'Tauschen' : `${u.a.n} abgeben`;
  }

  // ---------- Pause, Fähigkeiten-Liste, Ergebnis ----------
  // Was hat eine Fähigkeit gebracht? In Worten
  const gain = (u) => {
    const l = [];
    const sign = (v, what) => { if (v) l.push(`${v < 0 ? '−' : '+'}${fmtNum(Math.abs(v))} ${what}`); };
    sign(u.b, 'Knäuel'); sign(u.p, 'Punkte');
    if (u.f) l.push(`+${fmtNum(Math.round(u.f))} ${Math.round(u.f) === 1 ? 'Fisch' : 'Fische'}`);
    if (u.g) l.push(`${fmtNum(u.g)} Glöckchen`);
    return l.join(', ') || (u.s ? `in ${u.s === 1 ? 'einem Wurf' : `${u.s} Würfen`} dabei` : 'noch kein Wurf');
  };
  const listHTML = () => {
    const temp = S.temp && BY.get(S.temp), own = S.owned().reverse();
    if (!own.length && !temp) return '';
    const row = (a, c, more = '') => `<li>${abIcon(a, { mini: 1, stack: c > 1 ? c : 0 })}<span><b>${a.n}${c > 1 ? ` ×${c}` : ''}</b>${more}<span>${a.d}</span></span></li>`;
    const use = new Map(S.review().map((u) => [u.a.n, u]));
    return `<h3 class="gr-list-h">Oscars Halsband <small>${S.worn().length} von ${SLOTS}</small></h3><ul class="gr-list" tabindex="0">${temp ? row(temp, 1, '<em>nur in diesem Level</em>') : ''}${own.map((o) => row(o.a, o.c, `<em>${gain(use.get(o.a.n))}</em>`)).join('')}</ul>`;
  };
  // Rückblick auf der Ergebnis-Karte: die drei wertvollsten, auf Wunsch alle, dazu ein Tipp
  const reviewHTML = () => {
    const list = S.review(), top = Math.max(...list.map((u) => u.w), 0.001), tip = S.tip();
    if (!list.length) return '';
    const row = (u, i) => `<li${i > 2 ? ' class="more"' : ''}>${abIcon(u.a, { mini: 1, stack: u.c > 1 ? u.c : 0 })}<span><b>${u.a.n}${u.c ? '' : ' <small>(abgegeben)</small>'}</b><span>${gain(u)}</span>${u.w > 0 ? `<i style="--w:${Math.max(0.03, u.w / top).toFixed(3)}"></i>` : ''}</span></li>`;
    return `<section class="gr-rev" data-slot="rev"><h3 class="gr-list-h">Das hat dir geholfen</h3><ol>${list.map(row).join('')}</ol>
      ${list.length > 3 ? `<button class="btn quiet" type="button" data-a="rev" aria-expanded="false"><span>Alle ${list.length} Fähigkeiten zeigen</span></button>` : ''}
      <p class="gr-rev-note soft">Gezählt ist, was es ohne die Fähigkeit nicht gegeben hätte. Hilfe beim Zielen, Fliegen oder Aussuchen lässt sich nicht zählen, dort steht nur, wie oft sie dabei war.</p>
      ${tip ? `<p class="gr-tip"><b>Tipp fürs nächste Mal:</b> Zu ${tip.name} ${tip.pals.length > 1 ? 'passen' : 'passt'} auch ${tip.pals.join(' und ')}.</p>` : ''}</section>`;
  };
  function showPause() {
    if (closed || !F.over.hidden || !started || ended) return;
    paused = true;
    F.card(`<h2>Pause</h2><p class="soft">${got ? `Schon ${gotPts === 1 ? 'ein Punkt' : gotPts + ' Punkte'} fürs Duell. ` : ''}Dein Lauf ist gespeichert, du kannst jederzeit später weiterspielen.</p>
      <p class="gr-rule">${S.boss ? bossSVG(S.boss) : ''}<span>${ruleHTML(WORLD.get(S.world), BOSS.get(S.boss))}</span></p>
      ${listHTML()}
      <div class="sg-res-acts"><button class="btn primary big block" type="button" data-a="go">${icon('next')}<span>Weiterspielen</span></button>
      <button class="btn quiet block" type="button" data-a="later">${icon('check')}<span>Später weiter</span></button>
      <button class="btn quiet block" type="button" data-a="end">${icon('flag')}<span>Lauf beenden</span></button></div>`, 'gr-pause');
  }
  F.el.querySelector('.sg-pause').addEventListener('click', (e) => { e.stopPropagation(); sfx.tap(); showPause(); });
  stripEl.addEventListener('click', () => { sfx.tap(); showPause(); });
  F.over.addEventListener('click', (e) => {
    const pk = e.target.closest('[data-pick]');
    if (pk) { pick(pk); return; }
    const wy = e.target.closest('[data-way]');
    if (wy) { goWay(wy.dataset.way); return; }
    const by = e.target.closest('[data-buy]');
    if (by) { buy(by.dataset.buy, by); return; }
    const dr = e.target.closest('[data-drop]');
    if (dr) { drop(dr); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'go') { F.hideCard(); paused = false; last = 0; F.el.focus({ preventScroll: true }); resumeCard(); }
    else if (a === 'intro') { intro = null; sfx.pop(); haptic(10); F.hideCard(); last = 0; F.el.focus({ preventScroll: true }); }
    else if (a === 'leave') leave();
    else if (a === 'spin') spinWheel(e.target.closest('button'));
    else if (a === 'wheel-ok') wheelOk();
    else if (a === 'reroll') { if (!lock && S.reroll()) { sfx.toss(); haptic(12); store(S.save()); offer(); } }
    else if (a === 'skip') { if (!lock && S.skip()) { sfx.pop(); store(S.save()); F.hideCard(); F.el.focus({ preventScroll: true }); meta(); } }
    else if (a === 'swap-ok') { if (!lock && swapIn && swapOut) { if (S.phase === 'shop') buy(swapIn, null, swapOut); else take(swapIn, swapOut); } }
    else if (a === 'swap-back') { if (!lock) { const old = swapIn; sfx.tap(); if (S.phase === 'shop') shelf(); else offer(); F.over.querySelector(`[data-pick="${old}"]`)?.focus({ preventScroll: true }); } }
    else if (a === 'rev') {
      const b = e.target.closest('button');
      sfx.tap();
      b.closest('.gr-rev').classList.add('all');
      b.remove();
    } else if (a === 'later') close(false);
    else if (a === 'end') { if (twice(e.target.closest('button'), 'Wirklich beenden?')) { del(runKey(p)); showResult('stop'); } }
    else if (a === 'again') { sfx.pop(); close(true); }
    else if (a === 'close') close(false);
  });
  // Offenes Rad, Truhe, Wegwahl oder Laden (nach Pause oder beim Weiterspielen)
  function resumeCard() { ({ wheel: openWheel, chest: openChest, way: openWay, shop: openShop })[S.phase]?.(); }
  function showResult(why) {
    if (closed) return;
    ended = true; paused = true;
    const allTime = get(recKey(p), 0) || 0, best = S.levels;
    const isRec = best > allTime;
    if (isRec) set(recKey(p), best);
    const t = todayOf(HU, p, day), next = HU.nextMark(best, t.n);
    F.card(`
      <p class="sg-res-k">${why === 'stop' ? 'Lauf beendet' : why === 'time' ? 'Der Wecker hat geklingelt' : why === 'throws' ? '5 Würfe verbraucht' : 'Keine Knäuel mehr'}</p>
      <p class="sg-res-h"><b class="tnum">${best}</b><span>Level geschafft</span></p>
      ${resultLine(gotPts, best, next, 'Level')}
      ${isRec ? `<p class="sg-res-all">${icon('crown')}<span>Neuer Rekord!</span></p>` : allTime ? `<p class="soft">Dein Rekord: Level ${allTime}</p>` : ''}
      ${S.beaten.length ? `<div class="gr-beaten"><span>${S.beaten.length === 1 ? 'Ein Boss besiegt' : `${S.beaten.length} Bosse besiegt`}</span>${S.beaten.slice(-6).map((x) => bossSVG(x)).join('')}</div>` : ''}
      ${reviewHTML()}
      <p class="soft">${fmtNum(S.score)} Punkte · ${S.shots === 1 ? '1 Wurf' : `${S.shots} Würfe`} · bester Wurf ${S.bestN} Treffer</p>
      <p class="sg-res-day">Heute: <b>${t.pts * dw('bells')}</b> ${pts(t.pts * dw('bells'))} fürs Duell · nächste Hürde <b>Level ${t.next}</b></p>
      <div class="sg-res-acts">
        <button class="btn primary big block" type="button" data-a="again">${icon('refresh')}<span>Nochmal spielen</span></button>
        <button class="btn quiet block" type="button" data-a="close">${icon('check')}<span>Fertig</span></button>
      </div>`, got || isRec ? 'rec' : '');
    if ((got || isRec) && motionOK()) setTimeout(() => celebrate(), 200);
  }
  function close(again = false) {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    F.remove();
    onClose?.(again);
  }

  (async () => {
    if (!(await F.countdown(() => closed, from ? ['Weiter!'] : ['3', '2', '1', 'Los!']))) return;
    started = true;
    F.el.tabIndex = -1;
    F.el.focus({ preventScroll: true });
    announce(`Level ${S.level}. ${S.pinkLeft()} rosa Glöckchen, ${S.balls} Knäuel.`);
    if (S.replayed) { const ev = S.replayed; S.replayed = null; handle(ev); } // der Wurf, bei dem die App zuging, ist inzwischen gelandet
    else resumeCard();
  })();
  return { close: () => close(false) };
}

// Den Glöckchenregen gibt es nur allein – alte Links führen zum Start
export function play() {
  nav('#/neu/bells', { replace: true });
  return () => {};
}
