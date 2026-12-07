// Start der Kicherkiste: Symbole einsetzen, Theme setzen, Router starten, Offline-Modus anmelden.
import { iconSprite } from './art/icons.js';
import { applyMotion, setTheme, themeForMe } from './core/theme.js';
import { me, prefs, on, get } from './core/store.js';
import { setNicks } from './core/util.js';
import { unlockAudio } from './core/sound.js';
import { startRouter } from './core/router.js';
import './core/sync.js';
import './core/notify.js';
import './core/night.js';
import './core/garden.js';
import './core/photos.js';
import { connect } from './core/net.js';
import { mountChat } from './core/chat-ui.js';
import { latestNews } from './data/news.js';
import { watchUpdates, takeReturnHash } from './core/update.js';

setNicks(prefs.get('nicks'));
on('prefs', ({ k, v }) => { if (k === 'nicks') setNicks(v); });
document.body.insertAdjacentHTML('afterbegin', iconSprite());
applyMotion();
setTheme(themeForMe());
unlockAudio();

// Jeder Start beginnt mit „Wer spielt?“ – außer man lädt mitten in einer laufenden Partie neu.
// (Hat die App sich gerade selbst neu geladen – neue Version –, geht es dorthin zurück, wo man war.)
const startHash = location.hash;
const back = me.get() ? takeReturnHash() : null;
if (back) history.replaceState(null, '', back);
else if (!(me.get() && /^#\/spiel\//.test(startHash)) && startHash !== '#/dev') history.replaceState(null, '', '#/wer');
startRouter(document.getElementById('app'));
connect(); // Weit weg: Verbindung sofort aufbauen (auch beim Neuladen mitten in einer Partie)
mountChat(); // Chat-Bläschen (nur bei „Weit weg“ mit Code sichtbar)

// Sicherheitsnetz: ohne offenes Vollbild-Spiel darf die Lobby nie versteckt bleiben
on('route', () => {
  const root = document.documentElement;
  if (!document.querySelector('.sg-stage')) root.classList.remove('sg-open');
  if (!document.querySelector('.jp-stage')) root.classList.remove('jp-open');
});

// Neuigkeiten nach einem Update: genau einmal, sobald man in der Lobby ankommt
on('route', (hash) => {
  if (hash !== '#/lobby' || !me.get() || get('newsSeen') === latestNews().id) return;
  setTimeout(() => {
    if (location.hash === '#/lobby') import('./screens/news.js').then((m) => m.showNews()).catch((e) => console.error(e));
  }, 650);
});

// Offline-Start (nicht auf dem lokalen Test-Server, damit Änderungen sofort sichtbar sind)
if ('serviceWorker' in navigator && !/^(localhost|127\.)/.test(location.hostname)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
}
watchUpdates(); // neue Version erkennen und in einem ruhigen Moment übernehmen
