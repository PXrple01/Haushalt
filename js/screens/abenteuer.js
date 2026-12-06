// Abenteuer: der Raum hinter der Tür in der Lobby. Hier wohnen die langen Spiele für zwei Handys
// (Escape-Abenteuer, Krimi für zwei) – getrennt von den schnellen Minispielen.
import { h, esc } from '../core/dom.js';
import { icon } from '../art/icons.js';
import { me, prefs, on } from '../core/store.js';
import { nameOf, other } from '../core/util.js';
import { currentTheme } from '../core/theme.js';
import { buildScene } from '../core/scene.js';
import { sfx, haptic } from '../core/sound.js';
import { anticipate } from '../core/fx.js';
import { nav, goBack } from '../core/router.js';
import { connect, netState, setWhere } from '../core/net.js';
import { GAMES } from '../games/info.js';
import { resumeList } from './resume.js';
import { isSolo, rival, cpuLevel } from '../core/solo.js';
import { mascot } from '../art/mascots.js';
import { say } from '../cpu/persona.js';

export function mount(root) {
  const p = me.get();
  const partner = other(p);
  buildScene(currentTheme());
  setWhere('lobby');
  // Allein: Oscar kommt mit (kein zweites Handy nötig). Zu zweit brauchen Abenteuer zwei Handys: sobald ein Code da ist, verbinden.
  const solo = isSolo();
  const rv = solo ? rival() : null;
  if (!solo && prefs.get('code')) connect();

  const s = h('section', { class: 'screen adv stack' });
  s.innerHTML = `
    <header class="g-top">
      <button class="iconbtn" type="button" data-a="back" aria-label="Zur Lobby">${icon('back')}</button>
      <div class="g-head"><p class="g-title">Abenteuer</p></div>
      <span class="slot" aria-hidden="true"></span>
    </header>
    <div class="adv-hero">
      <h1 class="adv-title">${solo ? `Du und ${esc(rv.name)}` : 'Nur zusammen schafft ihr das'}</h1>
      <p class="adv-lead">${solo ? `${esc(rv.name)} kommt mit! Seine Pfoten haben leider keine Daumen – du bedienst, er hält Buch und Karte.` : 'Jeder spielt am eigenen Handy und sieht etwas anderes. Redet miteinander!'}</p>
      <p class="adv-status" data-slot="status" role="status"></p>
    </div>
    <div data-slot="resume"></div>
    <div class="adv-cards">
      <button class="toy escape" type="button" data-game="escape">
        <span class="t-text">
          <span class="t-badge">7 Geschichten</span>
          <span class="t-title">${GAMES.escape.title}</span>
          <span class="t-sub">${solo ? `Du hast die Hände, ${esc(rv.name)} hält dir das Buch hin.` : 'Einer hat die Hände, der andere das Wissen – nur wer redet, kommt raus.'}</span>
        </span>
        <svg class="t-art door" viewBox="0 0 120 150" aria-hidden="true">
          <defs><radialGradient id="kh-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="var(--door-glow)"/><stop offset="1" stop-color="var(--door-glow)" stop-opacity="0"/></radialGradient></defs>
          <path class="d-frame" d="M8 150 V62 A52 52 0 0 1 112 62 V150 Z"/>
          <path class="d-door" d="M18 150 V64 A42 42 0 0 1 102 64 V150 Z"/>
          <path class="d-line" d="M60 22 V150 M30 84 H50 M70 84 H90 M30 120 H50 M70 120 H90"/>
          <circle class="d-glowc" cx="60" cy="100" r="34" fill="url(#kh-glow)"/>
          <path class="d-hole" d="M60 90 a8 8 0 0 1 4.5 14.6 L67 118 H53 l2.5 -13.4 A8 8 0 0 1 60 90 z"/>
          <path class="d-spark s1" d="M100 18 l2.4 -7 2.4 7 7 2.4 -7 2.4 -2.4 7 -2.4 -7 -7 -2.4 z"/>
          <path class="d-spark s2" d="M14 36 l1.8 -5 1.8 5 5 1.8 -5 1.8 -1.8 5 -1.8 -5 -5 -1.8 z"/>
        </svg>
      </button>
      <button class="toy krimi" type="button" data-game="krimi">
        <span class="t-text">
          <span class="t-badge">Zwei Fälle, ab 16</span>
          <span class="t-title">${GAMES.krimi.title}</span>
          <span class="t-sub">${solo ? `Du steuerst beide Ermittler – dich und ${esc(rv.name)}. Schwer und blutig.` : '»Blutnacht im Hotel Edelweiß« und »Seid ihr alle da?«. Schwer und blutig.'}</span>
        </span>
        <svg class="t-art lens" viewBox="0 0 120 130" aria-hidden="true">
          <g class="k-drops"><circle cx="30" cy="102" r="7"/><circle cx="46" cy="114" r="3.4"/><circle cx="18" cy="118" r="2.6"/><circle cx="58" cy="100" r="2"/></g>
          <path class="k-print" d="M70 30a14 14 0 0 1 28 0v12M76 30a8 8 0 0 1 16 0v18M84 30v22M64 42v-10a20 20 0 0 1 40 0v6"/>
          <circle class="k-glass" cx="52" cy="58" r="30"/><circle class="k-shine" cx="52" cy="58" r="22"/>
          <path class="k-handle" d="M74 80l26 26"/>
        </svg>
      </button>
    </div>`;
  root.append(s);

  // Verbindungs-Zeile: Was fehlt noch, damit ihr loslegen könnt?
  const statusEl = s.querySelector('[data-slot="status"]');
  function renderStatus() {
    if (solo) {
      const html = `${mascot(rv.kind, 'happy', 'adv-m' + (cpuLevel() === 'leicht' ? ' no-glasses' : ''))}<span>${esc(say(rv.kind, 'paws', p))}</span>`;
      if (!statusEl.dataset.solo) { statusEl.innerHTML = html; statusEl.dataset.solo = '1'; }
      return;
    }
    const n = netState();
    const pron = partner === 'jos' ? 'sie' : 'er';
    let dot = 'wait', text;
    if (!prefs.get('code')) { dot = 'off'; text = 'Ihr braucht einen gemeinsamen Code – ihr gebt ihn beim Start ein.'; }
    else if (n.status === 'online' && n.partner) { dot = 'on'; text = `${nameOf(partner)} ist online – ihr könnt loslegen.`; }
    else if (n.status === 'online') text = `${nameOf(partner)} ist noch nicht da. Die Einladung kommt an, sobald ${pron} die Kicherkiste öffnet.`;
    else if (n.status === 'offline' || n.status === 'error') { dot = 'off'; text = 'Keine Verbindung. Prüft das Internet.'; }
    else text = 'Verbinde …';
    const html = `<span class="dot ${dot}"></span><span>${esc(text)}</span>`;
    if (statusEl.innerHTML !== html) statusEl.innerHTML = html; // nur bei echter Änderung (sonst sagt der Screenreader es ständig neu an)
  }

  const resumeEl = s.querySelector('[data-slot="resume"]');
  const renderResume = () => resumeEl.replaceChildren(...resumeList({ only: ['escape', 'krimi'], cpu: solo, title: solo ? `Laufende Abenteuer mit ${rv.name}` : 'Laufende Abenteuer' }));

  renderStatus();
  renderResume();

  s.addEventListener('click', (e) => {
    const g = e.target.closest('[data-game]');
    if (g) {
      if (g.classList.contains('go')) return;
      sfx.pop(); haptic(10);
      anticipate(g).then(() => nav('#/neu/' + g.dataset.game, { origin: g, sel: `[data-game="${g.dataset.game}"]` }));
      return;
    }
    if (e.target.closest('[data-a="back"]')) { sfx.tap(); goBack('#/lobby'); }
  });

  const offs = [on('net', renderStatus), on('session', renderResume), on('prefs', ({ k }) => { if (k === 'code') renderStatus(); })];
  return () => offs.forEach((f) => f());
}
