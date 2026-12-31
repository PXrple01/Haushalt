// Lobby: Begrüßung mit Maskottchen, Modus-Schalter (Nebeneinander / Weit weg), Verbindung, Spiele, Duell-Bilanz.
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { logo, miniHalf, fullHeart, HEART } from '../art/heart.js';
import { mascot, setMood } from '../art/mascots.js';
import { me, prefs, on, get, set } from '../core/store.js';
import { nameOf, other, pick, rint } from '../core/util.js';
import { currentTheme, motionOK } from '../core/theme.js';
import { buildScene } from '../core/scene.js';
import { segmented, toast, sheet } from '../core/ui.js';
import { burst, anticipate } from '../core/fx.js';
import { sfx, haptic } from '../core/sound.js';
import { nav } from '../core/router.js';
import { connect, netState, setWhere, reconnect } from '../core/net.js';
import { sendFx, allSessions } from '../core/sync.js';
import { tally, records } from '../core/stats.js';
import { GAMES, gameTitle, ADVENTURES } from '../games/info.js';
import { HURDLES } from '../games/hurdle.js';
import { openSettings } from './settings.js';
import { resumeList } from './resume.js';
import { isSolo, setPlay, rival, cpuLevel, CPU_LEVELS, levelInfo, soloTally, soloStats, CPU_GAMES, RIVALS } from '../core/solo.js';
import { say, levelLine, levelHint, tailLine, zoomies, remark, schoolOf } from '../cpu/persona.js';
import { VIEW } from '../games/registry.js';
import { flowerSVG } from '../art/flowers.js';
import { garden, oscarMood } from '../core/garden.js';
import { flowerDays } from '../core/garden-logic.js';
import { look, lookKey, pending, wardrobe, pigeonDue, pigeonShown, poke as pokeOscar } from '../core/wardrobe.js';
import { unbox, pigeonFly } from '../core/unbox.js';
import { isNight } from '../core/night.js';
import { dailyGame, weightOf } from '../core/daily.js';
import { dayKey } from '../games/hurdle.js';

// Wirklich neue Spiele: bis zu diesem Tag „Neu“ und ganz oben (danach wieder in ihrer Gruppe)
const NEW_UNTIL = { foto: '2026-12-21' };


// Oscars Laune in Worten (Garten-Karte)
const MOOD_TXT = {
  purr: 'Ihr wart heute beide da – Oscar schnurrt.',
  happy: 'Oscar passt auf eure Blumen auf.',
  sulk: 'Oscar ist beleidigt. Spielt mal wieder zusammen!',
  sleep: 'Psst … Oscar schläft zwischen den Blumen.',
};
// Antippen bei besonderer Laune (sonst die normalen Sprüche aus persona.js)
const POKE = {
  sleep: { kuro: ['Zzz … 💤', '*gähn* … schon so spät?', 'Psst … ich träum grad von Fisch 🐟', 'Gute Nacht, ihr zwei 🌙'], kiki: ['Zzz … 💤', '*gähn* … Regenbogenträume 🌈', 'Psst … ich schlaf schon fast', 'Gute Nacht, ihr zwei 🌙'] },
  sulk: { kuro: ['Hmpf. 😾', 'Ich red nicht mit dir. … Okay, doch. Spielt was!', 'Pff. So lange kein Spiel …', 'Ich bin NICHT beleidigt. 😾'] },
  purr: { kuro: ['*schnurr* 💗', 'Ihr zwei seid die Besten 🥰', '*kopfstups*', 'Heute war ein schöner Tag 😻'] },
};
const SPROUT = '<svg class="flower sprout" viewBox="0 0 40 64" aria-hidden="true"><path d="M20 64 V46" stroke="#5DB36F" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M20 50 Q10 40 6 46 Q12 54 20 50Z M20 48 Q30 36 34 42 Q28 52 20 48Z" fill="#7BD197"/></svg>';

function greeting() {
  if (isNight()) return 'Zeit für ein Gute-Nacht-Spiel?';
  const hr = new Date().getHours();
  if (hr >= 5 && hr < 11) return 'Guten Morgen! Was spielen wir?';
  if (hr >= 11 && hr < 17) return 'Was spielen wir heute?';
  if (hr >= 17 && hr < 22) return 'Gemütlicher Spieleabend?';
  return 'Noch eine Runde vor dem Schlafen?';
}

export function mount(root) {
  const p = me.get();
  const partner = other(p);
  const theme = currentTheme();
  buildScene(theme);
  setWhere('lobby');
  connect();

  const solo = isSolo();
  const rv = rival(p);
  const s = h('section', { class: 'screen lobby stack' + (solo ? ' solo' : '') + (sessionStorage.getItem('kk-lobby-seen') ? '' : ' enter') });
  sessionStorage.setItem('kk-lobby-seen', '1');
  let mk = theme === 'lila' ? 'kuro' : 'kiki';
  // Grundlaune: nachts schlafen beide; Oscar (Lila) zeigt außerdem seine Laune und trägt seine Geschenke
  const helloBase = () => (isNight() ? 'sleep' : mk === 'kuro' ? ({ purr: 'purr', sulk: 'sulk' })[oscarMood()] || 'idle' : 'idle');
  const helloMascot = (mood) => mascot(mk, mood || helloBase(), '', { look: mk === 'kuro' ? look() : null, base: helloBase() });
  const num = rint(1, 100);
  s.innerHTML = `
    <header class="lobby-top" style="--i:0">
      ${logo()}
      <button class="who-chip" type="button" data-a="who" aria-label="Person wechseln (jetzt: ${nameOf(p)})">${miniHalf(p)}<span>${nameOf(p)}</span></button>
      <button class="iconbtn" type="button" data-a="settings" aria-label="Einstellungen">${icon('gear')}</button>
    </header>
    <div class="hello" style="--i:1">
      <div class="hello-text"><h1>Hallo ${nameOf(p)}!</h1><p>${greeting()}</p><button class="score-pill" type="button" data-a="score" data-slot="pill"></button></div>
      ${helloMascot()}
    </div>
    ${solo ? `
    <div class="mode-box rival-box panel" style="--i:2">
      <div class="rv-top">
        <span class="rv-m" data-a="rival" role="button" tabindex="0" aria-label="${esc(rv.name)} antippen">${mascot(rv.kind, 'idle', 'rv-masc' + (cpuLevel() === 'leicht' ? ' no-glasses' : ''))}</span>
        <div class="rv-text">
          <b class="rv-h">Du gegen ${esc(rv.name)}</b>
          <button class="rv-score" type="button" data-a="soloscore" data-slot="solo-score"></button>
        </div>
        <button class="rv-swap" type="button" data-a="swaprival" aria-label="lieber ${rv.kind === 'kuro' ? 'Kiki' : 'Oscar'} als Gegner">${mascot(rv.kind === 'kuro' ? 'kiki' : 'kuro', 'happy', 'rv-mini')}<span>lieber ${rv.kind === 'kuro' ? 'Kiki' : 'Oscar'}</span></button>
      </div>
      <div data-slot="lvl"></div>
      <p class="mode-hint" data-slot="lvl-hint"></p>
      <button class="rv-duo" type="button" data-a="duo">${miniHalf(p)}${miniHalf(partner)}<span>Lieber zu zweit mit ${esc(nameOf(partner))}</span></button>
    </div>` : `
    <div class="mode-box" style="--i:2">
      <div data-slot="seg"></div>
      <p class="mode-hint" data-slot="hint"></p>
      <div data-slot="link"></div>
      <button class="rv-solo" type="button" data-a="solo">${mascot(rv.kind, 'happy', 'rv-mini')}<span>Allein gegen ${esc(rv.name)} spielen</span></button>
    </div>`}
    <div data-slot="garden" style="--i:3"></div>
    <button class="toy portal" type="button" style="--i:3" data-a="adventures" aria-label="Abenteuer öffnen: Escape-Abenteuer und Krimi für zwei">
      <span class="t-text">
        <span class="t-title">Abenteuer</span>
        <span class="t-sub">Escape und Krimi: zusammen statt gegeneinander, jeder am eigenen Handy.</span>
      </span>
      <span class="portal-door" aria-hidden="true"><span class="pd-light"></span><span class="pd-wing l"></span><span class="pd-wing r"></span></span>
    </button>
    <div data-slot="resume" style="--i:4"></div>
    <nav class="toy-jump" style="--i:5" aria-label="Zu den Spielen springen"><button type="button" data-a="jump-to" data-g="solo">Hürden</button><button type="button" data-a="jump-to" data-g="kurz">Kurz</button><button type="button" data-a="jump-to" data-g="raten">Raten</button><button type="button" data-a="jump-to" data-g="malen">Malen</button></nav>
    <div class="toys" style="--i:5">
      <h2 class="toy-h" data-g="solo"><span>Tages-Hürden</span><small>Allein spielen – jede geschaffte Hürde ist ein Punkt fürs Duell.</small></h2>
      <button class="toy jump" type="button" data-game="jump">
        <span class="t-text">
          <span class="t-badge duel" data-slot="jp-badge"></span>
          <span class="t-title">${GAMES.jump.title}</span>
          <span class="t-sub" data-slot="jp-sub"></span>
        </span>
        <span class="jpt" aria-hidden="true">
          <i class="jpt-c a"></i><i class="jpt-c b"></i><i class="jpt-c c"></i>
          <i class="jpt-bunt"><b></b><b></b><b></b><b></b><b></b></i>
          <svg class="jpt-h ${p}" viewBox="${p === 'jos' ? '8 12 126 200' : '106 12 126 200'}"><path d="${p === 'jos' ? HEART.left : HEART.right}"/></svg>
        </span>
      </button>
      <button class="toy solo-t kub" type="button" data-game="block">
        <span class="kbt" aria-hidden="true"><i class="ku-c k1"></i><i class="ku-c k2"></i><i class="ku-c"></i><i class="ku-c k5"></i><i class="ku-c k3"></i><i class="ku-c k3 fish"></i><i class="ku-c"></i><i class="ku-c k4"></i><i class="ku-c k6"></i><i class="ku-c k6"></i><i class="ku-c k6"></i><i class="ku-c k6"></i></span>
        <span class="t-badge duel" data-slot="badge-block"></span>
        <span class="t-title">${GAMES.block.title}</span>
        <span class="t-sub" data-slot="sub-block"></span>
      </button>
      <button class="toy solo-t grt" type="button" data-game="bells">
        <span class="grl" aria-hidden="true"><i class="b p"></i><i class="b"></i><i class="b g"></i><i class="b p"></i><i class="b"></i><i class="y"></i></span>
        <span class="t-badge duel" data-slot="badge-bells"></span>
        <span class="t-title">${GAMES.bells.title}</span>
        <span class="t-sub" data-slot="sub-bells"></span>
      </button>
      <button class="toy flt" type="button" data-game="flap">
        <span class="t-text">
          <span class="t-badge duel" data-slot="badge-flap"></span>
          <span class="t-title">${GAMES.flap.title}</span>
          <span class="t-sub" data-slot="sub-flap"></span>
        </span>
        <span class="flt-art" aria-hidden="true">
          <i class="fp t a"></i><i class="fp b a"></i><i class="fp t c"></i><i class="fp b c"></i>
          <span class="flt-h"><i class="flt-w"></i><svg class="${p}" viewBox="${p === 'jos' ? '8 12 140 200' : '100 12 140 200'}"><path d="${p === 'jos' ? HEART.left : HEART.right}"/></svg></span>
        </span>
      </button>
      <h2 class="toy-h" data-g="kurz"><span>Kurz &amp; knackig</span><small>${solo ? 'Schnelle Runden.' : 'Schnelle Runden zu zweit.'}</small></h2>
      <button class="toy meld" type="button" data-game="meld">
        <svg class="t-art mlt" viewBox="0 0 240 220" aria-hidden="true"><path class="l" d="${HEART.left}"/><path class="r" d="${HEART.right}"/></svg>
        <span class="t-title">${GAMES.meld.title}</span><span class="t-sub">Findet gleichzeitig dasselbe Wort.</span>
      </button>
      <button class="toy wave" type="button" data-game="wave">
        <svg class="t-art wvt" viewBox="0 0 120 66" aria-hidden="true">
          ${['#FF9DCB', '#FFC48A', '#FFE27A', '#8EE6C1', '#8FD3FF'].map((c, i) => `<path class="arc" style="--c:${c}" d="M${8 + i * 8} 62 A${52 - i * 8} ${52 - i * 8} 0 0 1 ${112 - i * 8} 62"/>`).join('')}
          <path class="tg" d="M60 62 L84 16 A52 52 0 0 1 96 26 Z"/>
          <g class="nd"><path d="M60 62 L60 16"/><circle cx="60" cy="15" r="5"/></g><circle class="pv" cx="60" cy="62" r="6"/>
        </svg>
        <span class="t-title">${GAMES.wave.title}</span><span class="t-sub">Ein Hinweis, ein Zeiger.</span>
      </button>
      <button class="toy ttt" type="button" data-game="ttt">
        <span class="t-text">
          <span class="t-title"><span class="nw">Super-</span><span class="nw">Tic-Tac-Toe</span></span>
          <span class="t-sub">Neun Felder in einem – jeder Zug schickt weiter.</span>
        </span>
        <span class="ttt-mini" aria-hidden="true">${Array.from({ length: 9 }, (_, b) => `<span class="${b === 4 ? 'won' : b === 2 ? 'on' : ''}">${b === 4 ? `<svg viewBox="6 8 142 204"><path d="${HEART.left}"/></svg>` : Array.from({ length: 9 }, (_, c) => `<i class="${({ 0: [0, 8], 1: [4], 3: [2], 5: [6], 6: [4], 7: [0], 8: [8] })[b]?.includes(c) ? (b + c) % 2 ? 'j' : 'o' : ''}"></i>`).join('')}</span>`).join('')}</span>
      </button>
      <h2 class="toy-h" data-g="raten"><span>Raten &amp; Rätseln</span><small>Wörter, Sprüche, Zahlen und Ranglisten.</small></h2>
      <button class="toy cute" type="button" data-game="cutepresso">
          <span class="t-text">
            <span class="t-badge" data-slot="cute-new" hidden>Neu</span>
            <span class="t-title">${GAMES.cutepresso.title}</span>
            <span class="t-sub">Erratet die Redewendung in sechs Versuchen.</span>
          </span>
          <span class="cute-tiles" aria-hidden="true"><span><i class="g">H</i><i class="y">A</i><i class="g">L</i><i class="p">S</i></span><span><i class="x">Ü</i><i class="g">B</i><i class="p">E</i><i class="g">R</i></span><span><i class="g">K</i><i class="y">O</i><i class="g">P</i><i class="g">F</i></span></span>
        </button>
      <button class="toy hang" type="button" data-game="hangman">
        <svg class="t-art" viewBox="0 0 100 110" aria-hidden="true">
          <path d="M8 102 Q50 95 92 102"/><path d="M28 101 V10"/><path d="M28 10 H74"/><path d="M28 30 L47 10"/><path d="M74 10 V23"/>
          <circle cx="74" cy="33" r="10"/><path d="M74 43 V70"/><path d="M74 52 L62 63 M74 52 L86 63"/><path d="M74 70 L64 88 M74 70 L84 88"/>
        </svg>
        <span class="t-text"><span class="t-title">${GAMES.hangman.title}</span><span class="t-sub">Wort raten, Buchstabe für Buchstabe.</span>
          <span class="t-blanks" aria-hidden="true"><i class="f"></i><i></i><i class="f"></i><i></i><i></i><i class="f"></i></span></span>
      </button>
      <button class="toy who" type="button" data-game="whoami">
        <svg class="t-art" viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21" fill="none" stroke="currentColor" stroke-width="3" opacity=".6"/><text x="25" y="35" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="30" fill="currentColor">?</text></svg>
        <span class="t-title">${GAMES.whoami.title}</span><span class="t-sub">Erratet, wer ihr seid.</span>
      </button>
      <button class="toy num" type="button" data-game="number">
        <span class="t-big" aria-hidden="true">${num}?</span>
        <span class="t-title">${GAMES.number.title}</span><span class="t-sub">Erratet die Zahl von 1 bis 100.</span>
      </button>
      <button class="toy blind" type="button" data-game="blind">
        <span class="t-text">
          <span class="t-title"><span class="nw">Blind-</span><span class="nw">Rangliste</span></span>
          <span class="t-sub">Blind sortieren: Zahlen, Essen, Filme und mehr.</span>
        </span>
        <span class="blt" aria-hidden="true"><span class="blt-ball">?</span><span class="blt-lad"><i><b>7</b></i><i class="nx"></i><i><b>42</b></i><i></i><i><b>96</b></i></span></span>
      </button>
      <h2 class="toy-h" data-g="malen"><span>Malen, Spielen, Knipsen</span><small>Kritzeln, Darstellen, Verstecken und Fotografieren.</small></h2>
      <i class="toy-home" data-home="foto" hidden></i>
      <button class="toy foto" type="button" data-game="foto">
        <span class="t-text">
          <span class="t-badge" data-new="foto">Neu</span>
          <span class="t-title">${GAMES.foto.title}</span>
          <span class="t-sub">${solo ? 'Jag Farben mit der Kamera.' : 'Mit der Kamera auf Jagd – vier Spielarten.'}</span>
        </span>
        <span class="fjt" aria-hidden="true">
          <span class="fjt-p a"><i></i></span><span class="fjt-p b"><i></i></span>
          <svg class="fjt-cam" viewBox="0 0 64 52"><rect class="b" x="3" y="12" width="58" height="37" rx="9"/><path class="t" d="M20 12l4-7h16l4 7"/><rect class="f" x="47" y="17" width="9" height="6" rx="2"/><circle class="l1" cx="32" cy="30" r="13"/><circle class="l2" cx="32" cy="30" r="8"/><circle class="l3" cx="28.5" cy="26.5" r="2.6"/></svg>
        </span>
      </button>
      <button class="toy draw" type="button" data-game="draw">
        <svg class="t-art" viewBox="0 0 100 70" aria-hidden="true">
          <path class="dd" pathLength="1" d="M30 36 C18 22 32 8 44 22 C54 8 70 20 58 36 L44 52 Z"/>
          <path class="dd2" d="M66 52 c6 -10 14 -10 18 -2 c3 6 -4 10 -7 4 M12 60 q14 -8 26 0 t26 0"/>
        </svg>
        <span class="t-title">${GAMES.draw.title}</span><span class="t-sub">Einer kritzelt, einer rät.</span>
      </button>
      <button class="toy mime" type="button" data-game="mime">
        <svg class="t-art" viewBox="0 0 100 80" aria-hidden="true">
          <path class="sp" d="M50 6 L82 80 H18 Z"/>
          <path class="cu" d="M0 0 H34 C31 26 26 52 14 80 H0 Z M100 0 H66 C69 26 74 52 86 80 H100 Z"/>
          <path class="va" d="M0 0 H100 V9 Q87.5 17 75 9 Q62.5 17 50 9 Q37.5 17 25 9 Q12.5 17 0 9 Z"/>
          <g class="fig"><circle cx="50" cy="40" r="6"/><path d="M50 46 V62 M50 50 L40 42 M50 50 L60 44 M50 62 L43 74 M50 62 L57 74"/></g>
        </svg>
        <span class="t-title">${GAMES.mime.title}</span><span class="t-sub">Darstellen ohne Worte.</span>
      </button>
      <button class="toy ships" type="button" data-game="ships">
        <span class="t-text"><span class="t-title">${GAMES.ships.title}</span><span class="t-sub">Versteckt Einhörner, Wolken und Katzen.</span></span>
        <span class="mini-sea" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i class="${[3, 4, 13].includes(i) ? 'hit' : [7, 10, 17, 20].includes(i) ? 'miss' : ''}"></i>`).join('')}</span>
      </button>
    </div>
    <section class="panel score" style="--i:7" aria-label="Duell-Bilanz" data-slot="score"></section>`;
  root.append(s);

  // ---------- Modus ----------
  const seg = segmented({
    label: 'Spielmodus', cls: 'big', value: prefs.get('mode'),
    options: [{ value: 'couch', label: 'Nebeneinander', icon: 'sofa' }, { value: 'remote', label: 'Weit weg', icon: 'remote' }],
    onChange: (v) => { prefs.set('mode', v); renderMode(); },
  });
  s.querySelector('[data-slot="seg"]')?.append(seg);
  const hintEl = s.querySelector('[data-slot="hint"]') || h('p');
  const linkEl = s.querySelector('[data-slot="link"]') || h('div');

  // ---------- Allein: Gegner-Karte mit Stufe und eigener Bilanz ----------
  const rvMasc = () => s.querySelector('.rv-masc');
  if (solo) {
    const lvlSeg = segmented({
      label: 'Stufe', cls: 'big', value: cpuLevel(),
      options: CPU_LEVELS.map((l) => ({ value: l.id, label: l.title })),
      onChange: (v) => {
        prefs.set('cpuLevel', v);
        renderLevel();
        rvMasc()?.classList.toggle('no-glasses', v === 'leicht'); // Verspielt: Brille ab
        setMood(rvMasc(), v === 'schwer' ? 'shock' : v === 'leicht' ? 'happy' : 'cheer', 1300);
        sayRival(levelLine(rv.kind, v, p));
      },
    });
    s.querySelector('[data-slot="lvl"]').append(lvlSeg);
  }
  function renderLevel() {
    const el = s.querySelector('[data-slot="lvl-hint"]');
    if (!el) return;
    const l = levelInfo(cpuLevel());
    // um 23 Uhr hat Oscar Zoomies und spielt schneller
    el.innerHTML = rv.kind === 'kuro' && zoomies()
      ? `${icon('sparkle')}<span>Es ist 23 Uhr: Oscar hat Zoomies 💨 und spielt extra schnell.</span>`
      : `${icon('sparkle')}<span>${esc(rv.name)} ist „${esc(l.title)}“: ${esc(levelHint(rv.kind, l.id) || l.sub)}.</span>`;
  }
  function renderRivalScore() {
    const b = s.querySelector('[data-slot="solo-score"]');
    if (!b) return;
    const t = soloTally();
    b.innerHTML = t.w + t.l + t.d
      ? `<span>Du <b class="tnum">${t.w}</b></span><i>:</i><span><b class="tnum">${t.l}</b> ${esc(rv.name)}</span>`
      : `<span>Noch keine Runde gegen ${esc(rv.ihn)}</span>`;
    b.setAttribute('aria-label', `Bilanz gegen ${rv.name}: du ${t.w}, ${rv.name} ${t.l}. Alle Spiele anzeigen`);
  }
  // Bilanz als Zeugnis: Sternchen zeigen, wie gut der Gegner im jeweiligen Spiel gegen dich ist
  function showSoloScore() {
    const S = soloStats().g;
    const stars = (v) => {
      const n = v.w + v.l + v.d;
      const k = n ? Math.max(1, Math.min(5, Math.round(1 + 4 * (v.l + v.d / 2) / n))) : 0;
      return k ? `<span class="zg-stars" aria-label="${k} von 5 Sternchen">${'★'.repeat(k)}<i>${'★'.repeat(5 - k)}</i></span>` : '';
    };
    const rows = Object.entries(S).filter(([, v]) => v.n).map(([g, v]) => `<li><span class="zg-g">${esc(gameTitle(g))}${stars(v)}</span><b class="tnum">${v.w + v.l + v.d ? `${v.w} : ${v.l}${v.d ? ` <small>(${v.d}× gleich)</small>` : ''}` : `${v.n}× zusammen`}</b></li>`).join('');
    const t = soloTally();
    sheet({ title: `Zeugnis von ${rv.name}`, body: `<div class="stack zeugnis">
      <div class="zg-head">${mascot(rv.kind, t.l > t.w ? 'cheer' : t.w > t.l ? 'sad' : 'happy', 'zg-masc' + (cpuLevel() === 'leicht' ? ' no-glasses' : ''))}<div><b>${esc(rv.full)}</b><span>${esc(schoolOf(rv.kind))}</span></div></div>
      ${rows ? `<p class="zg-legend"><span>Spiel · Sternchen für ${esc(rv.name)}</span><span>Du : ${esc(rv.name)}</span></p><ul class="solo-rows">${rows}</ul>` : ''}
      <p class="zg-remark"><b>Bemerkung der ${rv.kind === 'kuro' ? 'Kittengärtnerin' : 'Glitzerlehrerin'}:</b> ${esc(remark(rv.kind, t))}</p>
      <p class="soft small">Nur auf diesem Handy. Spiele gegen ${esc(rv.ihn)} zählen nie für die Duell-Bilanz mit ${esc(nameOf(partner))}.</p></div>` });
  }
  // Antippen: ein Spruch; jedes siebte Mal erschrickt er vor seinem eigenen Schwanz
  let pokes = 0;
  function pokeRival() {
    pokes++;
    const m = rvMasc();
    if (pokes % 7 === 0) {
      setMood(m, 'shock', 1500);
      m?.classList.remove('spin'); void m?.getBoundingClientRect(); m?.classList.add('spin');
      sayRival(tailLine(rv.kind));
      sfx.pop(); haptic([10, 40, 10]);
      return;
    }
    setMood(m, 'cheer', 1200);
    sayRival(say(rv.kind, 'poke', p));
    sfx.sparkle(); haptic(8);
  }
  s.querySelector('.rv-m')?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pokeRival(); } });
  let rvBubbleT;
  function sayRival(text) {
    const box = s.querySelector('.rival-box');
    if (!box) return;
    box.querySelector('.bubble')?.remove();
    const b = h('div', { class: 'bubble rv-bubble', role: 'status' }, text);
    box.append(b);
    clearTimeout(rvBubbleT);
    rvBubbleT = setTimeout(() => b.remove(), 2600);
  }

  function renderMode() {
    if (solo) return;
    const remote = prefs.get('mode') === 'remote';
    hintEl.innerHTML = remote
      ? `${icon('remote')}<span>Jeder spielt am eigenen Handy.</span>`
      : `${icon('sofa')}<span>Ein Handy für euch beide.</span>`;
    renderLink();
  }

  function renderLink() {
    if (solo || prefs.get('mode') !== 'remote') { linkEl.replaceChildren(); return; }
    const code = prefs.get('code');
    const n = netState();
    const box = h('div', { class: 'panel link-card' });
    if (!code) {
      box.innerHTML = `
        <label class="label" for="kk-code">Euer gemeinsamer Code</label>
        <div class="row"><input id="kk-code" class="field grow" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" placeholder="einhorn42">
        <button class="btn primary" type="button" data-a="code">${icon('link')}<span>Verbinden</span></button></div>
        <p class="hint">Gebt auf beiden Handys denselben Code ein – ein Wort, das nur ihr kennt.</p>`;
    } else {
      let dot = 'wait', text = 'Verbinde …', sub = '';
      if (n.status === 'online' && n.partner) {
        dot = 'on'; text = `${nameOf(partner)} ist online`;
        sub = n.partner.at?.startsWith('spiel:') ? `spielt gerade ${esc(gameTitle(n.partner.at.split(':')[2]))}` : 'ist in der Lobby';
      } else if (n.status === 'online') {
        text = `Warte auf ${nameOf(partner)} …`;
        sub = `Auf ${nameOf(partner)}s Handy die Kicherkiste öffnen und „Weit weg“ wählen.`;
      } else if (n.status === 'offline') { dot = 'off'; text = 'Kein Internet'; sub = 'Sobald das Netz zurück ist, verbinde ich neu.'; }
      else if (n.status === 'error') { dot = 'off'; text = 'Verbindung klappt gerade nicht'; sub = 'Prüft das Internet und versucht es nochmal.'; }
      box.innerHTML = `
        <div class="link-row"><span class="dot ${dot}"></span><span class="grow">${text}${sub ? `<small>${sub}</small>` : ''}</span>
          ${n.status === 'error' || n.status === 'offline' ? `<button class="btn small" type="button" data-a="retry">${icon('refresh')}<span>Nochmal</span></button>` : ''}
          ${n.status === 'online' && n.partner ? `<button class="btn small" type="button" data-a="poke" aria-label="${nameOf(partner)} anstupsen">${icon('poke')}<span>Anstupsen</span></button>` : ''}
        </div>
        ${n.dupe ? `<p class="note">${icon('info')}<span>Auf dem anderen Handy ist auch ${nameOf(p)} gewählt. Einer von euch tippt oben auf den Namen und wechselt.</span></p>` : ''}`;
    }
    linkEl.replaceChildren(box);
  }

  // ---------- Bilanz ----------
  const scoreEl = s.querySelector('[data-slot="score"]');
  const pillEl = s.querySelector('[data-slot="pill"]');
  // Am Handy steht die Bilanz nur im Knopf unter der Begrüßung (tippen = Blatt mit allen Spielen),
  // am großen Bildschirm als Kasten in der linken Spalte.
  const scoreHTML = () => {
    const t = tally();
    const total = t.jos + t.joh + t.draw;
    const per = Object.entries(t.games).map(([g, v]) => `<span>${esc(gameTitle(g))} ${v.jos}:${v.joh}</span>`).join('');
    return `
      <div class="score-main">
        <div class="score-side jos"><b class="tnum">${t.jos}</b><span>${esc(nameOf('jos'))}</span></div>
        <div class="hrt">${fullHeart()}</div>
        <div class="score-side joh"><b class="tnum">${t.joh}</b><span>${esc(nameOf('joh'))}</span></div>
      </div>
      ${total ? `<div class="score-games">${per}${t.draw ? `<span>Unentschieden ${t.draw}</span>` : ''}</div>` : '<p class="score-empty">Noch keine Runde gespielt. Wer holt sich den ersten Punkt?</p>'}
      ${dailyGame() ? `<p class="score-daily">${icon('star')}<span>Heute ist <b>${esc(gameTitle(dailyGame()))}</b> das Spiel des Tages: ${GAMES[dailyGame()]?.solo ? 'jede Hürde' : 'jeder Sieg'} zählt doppelt.</span></p>` : ''}`;
  };
  let scoreSheet = null;
  // Himmelhüpfer-Karte: heutige Hürde und Punkte (die Hürde beginnt jeden Tag wieder bei 100 m)
  // Einzelspiele mit Tages-Hürde: Punkte heute und die nächste Hürde
  // (w = Duell-Punkte je Hürde: am Spiel des Tages 2)
  const one = (n, w) => (w === 2 ? (n ? 'noch zwei' : 'zwei') : (n ? 'noch ein' : 'ein'));
  // Kurz: worum es geht + die Hürde heute (dass es Duell-Punkte gibt, sagt die Überschrift der Gruppe)
  const SOLO_SUB = {
    jump: (v) => `Hüpf in den Himmel. Hürde heute: ${v} m.`,
    block: (v) => `Kissen aufs Sofa. Hürde heute: ${v.toLocaleString('de-DE')} Punkte.`,
    bells: (v) => `Oscar wirft Wolle, Truhen mit Fähigkeiten. Hürde heute: Level ${v}.`,
    flap: (v) => `Tippen zum Flattern. Hürde heute: ${v} Tore.`,
  };
  function renderHurdles() {
    for (const [game, H] of Object.entries(HURDLES)) {
      const n = H.today(get('stats', []) || [], p);
      const w = weightOf(game);
      const dp = H.points(get('stats', []) || [], p); // Duell-Punkte (Glöckchenregen: ab Level 40 doppelt)
      const badge = s.querySelector(game === 'jump' ? '[data-slot="jp-badge"]' : `[data-slot="badge-${game}"]`);
      const sub = s.querySelector(game === 'jump' ? '[data-slot="jp-sub"]' : `[data-slot="sub-${game}"]`);
      if (badge) {
        badge.classList.toggle('t-daily', w === 2);
        badge.innerHTML = w === 2
          ? `${icon('star')}<span>Tagesspiel ×2${n ? ` · heute ${dp * w}` : ''}</span>`
          : n ? `${icon('trophy')}<span>Heute ${dp} ${dp === 1 ? 'Punkt' : 'Punkte'}</span>` : '';
        badge.hidden = !n && w !== 2; // „Punkte fürs Duell“ steht schon in der Überschrift der Gruppe
      }
      if (sub && SOLO_SUB[game]) sub.textContent = SOLO_SUB[game](H.at(n), n, w);
    }
  }

  function renderScore() {
    const t = tally();
    pillEl.hidden = !(t.jos + t.joh + t.draw);
    pillEl.setAttribute('aria-label', `Duell-Bilanz: ${nameOf('jos')} ${t.jos}, ${nameOf('joh')} ${t.joh}. Alle Spiele anzeigen`);
    pillEl.innerHTML = `<span class="sp-n jos tnum">${t.jos}</span>${fullHeart()}<span class="sp-n joh tnum">${t.joh}</span>`;
    scoreEl.innerHTML = scoreHTML();
    if (scoreSheet) scoreSheet.el.querySelector('.score-body').innerHTML = scoreHTML();
  }
  function showScore() {
    if (scoreEl.offsetParent) { // Kasten ist sichtbar (großer Bildschirm): hinspringen
      scoreEl.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'center' });
      if (motionOK()) scoreEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 500, delay: 350, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      return;
    }
    scoreSheet = sheet({ title: 'Duell-Bilanz', cls: 'score-sheet', body: `<div class="score-body">${scoreHTML()}</div>`, onClose: () => { scoreSheet = null; } });
  }

  // ---------- Große Karte oben: zuletzt gespielt → Revanche ----------
  // Steht über dem Raster, sobald ein Minispiel beendet wurde (letzte 14 Tage). Sonst führt Cutepresso („Neu“) an.
  const toysEl = s.querySelector('.toys');
  function renderFeat() {
    toysEl.querySelector('[data-feat]')?.remove();
    // (Himmelhüpfer-Hürden sind keine Partien – dafür gibt es keine „Revanche“)
    const recent = records().filter((r) => GAMES[r.game] && !ADVENTURES.includes(r.game) && !GAMES[r.game].solo && Date.now() - r.ts < 14 * 864e5);
    const last = recent.reduce((a, r) => (!a || r.ts > a.ts ? r : a), null);
    const t = tally();
    // „Neu“ nur für wirklich neue Spiele (NEW_UNTIL) und nur, bis es einmal gestartet wurde.
    // Solange steht das Spiel ganz oben unter „Neu dazugekommen“, danach wieder in seiner Gruppe.
    const played = new Set(allSessions().map((x) => x.meta.game));
    const fresh = (g) => !played.has(g) && !t.games[g] && dayKey() <= (NEW_UNTIL[g] || '');
    s.querySelectorAll('[data-new]').forEach((b) => { b.hidden = !fresh(b.dataset.new); });
    toysEl.querySelector('.toy-h[data-g="neu"]')?.remove();
    const newCards = [];
    for (const g of Object.keys(NEW_UNTIL)) {
      const card = toysEl.querySelector(`.toy[data-game="${g}"]:not([data-feat])`);
      if (!card) continue;
      if (fresh(g)) newCards.push(card);
      else toysEl.querySelector(`[data-home="${g}"]`)?.after(card);
    }
    if (newCards.length) {
      const nh = h('h2', { class: 'toy-h', 'data-g': 'neu' });
      nh.innerHTML = '<span>Neu dazugekommen</span><small>Probiert’s aus!</small>';
      toysEl.querySelector('.toy-h[data-g="solo"]').before(nh, ...newCards);
    }
    if (!last || solo) return;
    const v = t.games[last.game] || { jos: 0, joh: 0 };
    const line = last.winner === 'draw' ? 'Zuletzt unentschieden – wer holt sich die Revanche?' : `${nameOf(last.winner)} hat zuletzt gewonnen – Revanche?`;
    const card = h('button', { class: 'toy again', type: 'button', 'data-game': last.game, 'data-feat': '' });
    card.innerHTML = `
      <span class="t-text">
        <span class="t-badge">Zuletzt gespielt</span>
        <span class="t-title">${esc(gameTitle(last.game))}</span>
        <span class="t-sub">${esc(line)}</span>
      </span>
      <span class="ag-score" aria-hidden="true"><b class="jos tnum">${v.jos}</b>${fullHeart()}<b class="joh tnum">${v.joh}</b></span>
      <span class="sr-only">Stand in diesem Spiel: ${esc(nameOf('jos'))} ${v.jos}, ${esc(nameOf('joh'))} ${v.joh}</span>`;
    const nt = toysEl.querySelector('.toy.night-t'); // nachts bleibt das Gute-Nacht-Spiel ganz oben
    if (nt) nt.after(card); else toysEl.prepend(card);
  }

  // ---------- Laufende Partien ----------
  const resumeEl = s.querySelector('[data-slot="resume"]');
  const renderResume = () => resumeEl.replaceChildren(...resumeList({ cpu: solo, title: solo ? `Laufende Partien gegen ${rv.name}` : undefined }));

  // ---------- Spiel des Tages: goldenes Abzeichen auf der Karte ----------
  function renderDaily() {
    s.querySelectorAll('.toy.daily').forEach((el) => el.classList.remove('daily'));
    s.querySelectorAll('.t-badge.t-daily:not([data-slot])').forEach((el) => el.remove());
    s.querySelectorAll('[data-new][data-hide-daily]').forEach((el) => { delete el.dataset.hideDaily; el.style.display = ''; });
    const dg = dailyGame();
    if (solo && CPU_GAMES.includes(dg)) return; // gegen Oscar/Kiki zählt nichts fürs Duell
    const card = toysEl.querySelector(`.toy[data-game="${dg}"]:not([data-feat])`);
    if (!card) return;
    card.classList.add('daily');
    if (HURDLES[dg]) return; // Einzelspiele: steht im Abzeichen der Tages-Hürde
    const nw = card.querySelector('[data-new]');
    if (nw) { nw.dataset.hideDaily = '1'; nw.style.display = 'none'; }
    card.querySelector('.t-title').insertAdjacentHTML('beforebegin', `<span class="t-badge t-daily">${icon('star')}<span>Tagesspiel ×2</span></span>`);
  }

  // ---------- Nachts: Gute-Nacht-Spiel ganz oben ----------
  function renderNight() {
    toysEl.querySelector('.toy.night-t')?.remove();
    if (!isNight() || solo) return;
    const card = h('button', { class: 'toy night-t', type: 'button', 'data-game': 'stars' });
    card.innerHTML = `
      <span class="t-text">
        <span class="t-badge">🌙 Nur nachts</span>
        <span class="t-title">${GAMES.stars.title}</span>
        <span class="t-sub">Das Gute-Nacht-Spiel für euch zwei: abwechselnd tippen, bis ein Sternbild leuchtet.</span>
      </span>
      <svg class="nt-art" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 34 L35 21 L18 30 L21 51 L50 82 L79 51 L82 30 L65 21 Z" pathLength="1"/>
        ${[[50, 34], [35, 21], [18, 30], [21, 51], [50, 82], [79, 51], [82, 30], [65, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}
      </svg>`;
    toysEl.prepend(card);
  }

  // ---------- Euer Garten (mit Oscar und seiner Laune) ----------
  const gardenEl = s.querySelector('[data-slot="garden"]');
  function renderGarden() {
    const G = garden();
    const days = flowerDays(G.days);
    const mood = isNight() ? 'sleep' : oscarMood();
    const nParts = Object.keys(wardrobe().own).length;
    const pk = pending().length;
    const today = dayKey();
    const fresh = days.at(-1) === today && get('gardenSeen') !== today;
    const flowers = days.slice(-16).map((d) => flowerSVG(G.days[d].g, { both: G.days[d].w === 3, cls: fresh && d === today ? 'grow' : '' })).join('');
    if (fresh) set('gardenSeen', today);
    const count = days.length ? `${days.length} ${days.length === 1 ? 'Blume' : 'Blumen'}${nParts ? ` · ${nParts} ${nParts === 1 ? 'Teil' : 'Teile'}` : ''}` : '';
    const sub = days.length ? MOOD_TXT[mood] : 'Spielt etwas – dann wächst hier eure erste Blume.';
    gardenEl.innerHTML = `
      <button class="toy garden-t m-${mood}" type="button" data-a="garden" aria-label="Euer Garten öffnen. ${esc(count)} ${esc(sub)}">
        <span class="gd-text">
          <span class="t-title">Euer Garten</span>
          <span class="t-sub">${esc(sub)}</span>
          ${count ? `<span class="gd-count">${esc(count)}</span>` : ''}
        </span>
        <span class="gd-bed" aria-hidden="true"><span class="gd-flowers">${flowers || SPROUT}</span></span>
        <span class="gd-oscar" aria-hidden="true">${mascot('kuro', mood === 'happy' ? 'idle' : mood, 'gd-masc', { look: look() })}</span>
        ${mood === 'sulk' ? '<span class="gd-hmpf" aria-hidden="true">Hmpf. 😾</span>' : ''}
      </button>
      <span class="gd-pills">
        ${pk ? `<button class="gd-closet pkg" type="button" data-a="pkg"><span aria-hidden="true">📦</span> ${pk} ${pk === 1 ? 'Paket' : 'Pakete'}</button>`
    : '<button class="gd-closet" type="button" data-a="schrank" aria-label="Oscars Schrank öffnen"><span aria-hidden="true">🧥</span> Schrank</button>'}
        <button class="gd-closet gd-diary${diaryNew ? ' new' : ''}" type="button" data-a="tagebuch" aria-label="Oscars Tagebuch öffnen${diaryNew ? ' – neuer Eintrag' : ''}"><span aria-hidden="true">📔</span> Tagebuch</button>
      </span>`;
    // Neues Paket? Dann bringt es die Brieftaube (einmal je Paket)
    const due = pigeonDue();
    if (due && !pigeonT) pigeonT = setTimeout(() => {
      pigeonT = 0;
      const pill = gardenEl.querySelector('.gd-closet:not(.gd-diary)');
      if (!pill || !s.isConnected || document.hidden) return;
      pigeonShown(due);
      pigeonFly(pill, () => pill.classList.add('land'));
    }, 900);
  }
  let pigeonT = 0;
  // Tagebuch: roter Punkt, wenn Oscar etwas Neues geschrieben hat (Modul lädt erst nach dem Anzeigen der Lobby)
  let diaryNew = false;
  const checkDiary = () => import('../core/diary.js').then((D) => {
    const n = D.unread();
    if (n !== diaryNew && s.isConnected) { diaryNew = n; renderGarden(); }
  }).catch(() => {});
  function refreshHello() {
    const key = `${mk}|${helloBase()}|${mk === 'kuro' ? lookKey() : ''}`;
    if (masc.dataset.key === key) return;
    swapMascot(currentTheme(), true);
    masc.dataset.key = key;
  }

  renderMode();
  renderLevel();
  renderRivalScore();
  renderHurdles();
  renderScore();
  renderFeat();
  renderDaily();
  renderNight();
  renderGarden();
  setTimeout(checkDiary, 700);
  renderResume();

  // ---------- Aktionen ----------
  let masc = s.querySelector('.hello .masc');
  masc.dataset.key = `${mk}|${helloBase()}|${mk === 'kuro' ? lookKey() : ''}`;
  let bubbleT;
  // Design gewechselt → passendes Maskottchen (Kiki ↔ Oscar); quiet: nur neu anziehen (Geschenk, Laune, Nacht)
  function swapMascot(t, quiet = false) {
    mk = t === 'lila' ? 'kuro' : 'kiki';
    const fresh = document.createRange().createContextualFragment(helloMascot(quiet ? null : 'happy')).firstElementChild;
    masc.replaceWith(fresh);
    masc = fresh;
    masc.dataset.key = `${mk}|${helloBase()}|${mk === 'kuro' ? lookKey() : ''}`;
    masc.addEventListener('click', poke);
    if (!quiet) setTimeout(() => setMood(masc, masc.dataset.base || 'idle'), 1200);
  }
  masc.addEventListener('click', poke);
  function poke() {
    if (mk === 'kuro') pokeOscar();
    const r = masc.getBoundingClientRect();
    const base = masc.dataset.base || 'idle';
    setMood(masc, base === 'sleep' ? 'happy' : 'cheer', 1400);
    burst(r.left + r.width / 2, r.top + r.height * .3, { count: 16, emoji: true });
    sfx.sparkle(); haptic(10);
    s.querySelector('.hello .bubble')?.remove();
    const lines = POKE[base]?.[mk];
    const b = h('div', { class: 'bubble', role: 'status' }, lines ? pick(lines) : say(mk, 'poke', p));
    s.querySelector('.hello').append(b);
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => b.remove(), 2600);
  }

  s.addEventListener('click', (e) => {
    const g = e.target.closest('[data-game]');
    if (g) {
      if (g.classList.contains('go')) return;
      sfx.pop(); haptic(10);
      const vsCpu = solo && CPU_GAMES.includes(g.dataset.game);
      // Einzelspiele (Himmelhüpfer, Kuschelblock, Glöckchenregen, Flatterherz) brauchen nie einen Code
      if (!vsCpu && !GAMES[g.dataset.game]?.solo && !(solo && g.dataset.game === 'foto') && prefs.get('mode') === 'remote' && !prefs.get('code')) {
        toast('Gebt zuerst euren gemeinsamen Code ein.', { icon: 'link' });
        s.querySelector('#kk-code')?.focus();
        return;
      }
      const sel = g.hasAttribute('data-feat') ? '[data-feat]' : `[data-game="${g.dataset.game}"]:not([data-feat])`;
      anticipate(g).then(() => nav('#/neu/' + g.dataset.game, { origin: g, sel }));
      return;
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'adventures') openDoor(e.target.closest('[data-a]'));
    else if (a === 'jump-to') {
      const g = e.target.closest('[data-a]').dataset.g;
      s.querySelector(`.toy-h[data-g="${g}"]`)?.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' });
    }
    else if (a === 'garden') { sfx.pop(); haptic(10); const c = e.target.closest('[data-a]'); anticipate(c).then(() => nav('#/garten', { origin: c, sel: '[data-a="garden"]' })); }
    else if (a === 'schrank') { sfx.pop(); haptic(10); nav('#/schrank', { origin: e.target.closest('[data-a]'), sel: '.gd-closet' }); }
    else if (a === 'tagebuch') { sfx.pop(); haptic(10); nav('#/tagebuch', { origin: e.target.closest('[data-a]'), sel: '.gd-diary' }); }
    else if (a === 'pkg') { sfx.pop(); haptic(10); unbox(null, () => { renderGarden(); refreshHello(); }); }
    else if (a === 'score') showScore();
    else if (a === 'soloscore') showSoloScore();
    else if (a === 'rival') pokeRival();
    else if (a === 'swaprival') { sfx.pop(); haptic(12); prefs.set('rivalKind', rv.kind === 'kuro' ? 'kiki' : 'kuro'); }
    else if (a === 'solo' || a === 'duo') { sfx.pop(); haptic(12); setPlay(a); }
    else if (a === 'who') nav('#/wer', { replace: true });
    else if (a === 'settings') openSettings();
    else if (a === 'retry') reconnect();
    else if (a === 'poke') {
      if (sendFx({ kind: 'poke' })) { toast(`Du hast ${nameOf(partner)} angestupst.`, { icon: 'poke' }); haptic(15); setMood(masc, 'happy', 1200); }
    } else if (a === 'code') saveCode();
  });
  s.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'kk-code') saveCode(); });
  // Schon beim Berühren der Karte das Spiel laden – bis der Finger loslässt, ist es meist da
  s.addEventListener('pointerdown', (e) => { const g = e.target.closest('[data-game]'); if (g) VIEW[g.dataset.game]?.().catch(() => {}); }, { passive: true });
  // Die Tür geht auf, Licht fällt heraus – dann wächst der Abenteuer-Bereich aus der Karte
  let opening = false;
  async function openDoor(card) {
    if (opening) return;
    opening = true;
    sfx.door(); haptic([10, 30, 16]);
    if (motionOK()) {
      card.classList.add('open');
      const d = card.querySelector('.portal-door').getBoundingClientRect();
      setTimeout(() => burst(d.left + d.width / 2, d.top + d.height * .55, { count: 18, speed: [80, 260], gravity: -40, size: [5, 11], shapes: ['sparkle', 'star'] }), 260);
      await new Promise((r) => setTimeout(r, 420));
    }
    await nav('#/abenteuer', { origin: card, sel: '[data-a="adventures"]' });
    opening = false;
  }

  function saveCode() {
    const v = (s.querySelector('#kk-code')?.value || '').trim();
    if (v.length < 4) { toast('Der Code braucht mindestens 4 Zeichen.', { icon: 'info' }); return; }
    prefs.set('code', v);
    sfx.good();
    renderLink();
  }

  const offs = [
    on('net', renderLink),
    on('theme', swapMascot),
    on('stats', () => { renderScore(); renderFeat(); renderHurdles(); renderDaily(); checkDiary(); }),
    on('diary', checkDiary),
    on('session', renderResume),
    on('soloStats', renderRivalScore),
    on('garden', () => { renderGarden(); refreshHello(); }),
    on('ward', () => { renderGarden(); refreshHello(); }),
    on('partner-join', refreshHello),
    on('partner-leave', refreshHello),
    on('night', () => { renderNight(); renderGarden(); refreshHello(); s.querySelector('.hello p').textContent = greeting(); }),
    on('prefs', ({ k }) => {
      if (k === 'code' || k === 'mode') { seg.setValue(prefs.get('mode')); renderMode(); }
      if (k === 'play' || k === 'rivalKind') nav('#/lobby', { replace: true });
      if (k === 'nicks') nav('#/lobby', { replace: true, vt: false });
    }),
  ];
  // Laune und Spiel des Tages ändern sich auch ohne Ereignis (Mitternacht, 48 Stunden ohne Spiel)
  const tick = setInterval(() => { renderGarden(); refreshHello(); renderDaily(); renderHurdles(); checkDiary(); }, 5 * 60e3);
  return () => { offs.forEach((f) => f()); clearTimeout(bubbleT); clearTimeout(rvBubbleT); clearInterval(tick); clearTimeout(pigeonT); };
}
