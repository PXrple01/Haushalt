// Oscars Traumwelt: von 22 bis 6 Uhr wird die Kicherkiste ruhig und sternig (html.night), Oscar und Kiki schlafen.
// Zum Ausprobieren: ?night=1 (immer Nacht) oder ?night=0 (nie).
import { emit } from './store.js';

const force = new URLSearchParams(location.search).get('night');
export const isNightAt = (d = new Date()) => { const hr = d.getHours(); return hr >= 22 || hr < 6; };
export const isNight = () => (force === '1' ? true : force === '0' ? false : isNightAt());

let was = null;
function check() {
  const n = isNight();
  if (n === was) return;
  was = n;
  document.documentElement.classList.toggle('night', n);
  emit('night', n);
}
check();
setInterval(check, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
