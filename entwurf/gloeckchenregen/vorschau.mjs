// Baut die Vorschau-Seite: node entwurf/gloeckchenregen/vorschau.mjs <ziel.html>
import { writeFileSync } from 'node:fs';
import { FAM } from './faehigkeiten.mjs';
import { ICONS, iconSVG } from './icons.mjs';
const list = FAM.flatMap(([k, , fam, , t]) => t.trim().split('\n').map((l, i) => { const [n, d] = l.split('|'); return { n: n.replace(/\+$/, ''), d, k, fam, r: k === 'fluch' ? 3 : i < 6 ? 0 : i < 12 ? 1 : 2 }; })).filter((a) => ICONS[a.n]);
if (list.length !== Object.keys(ICONS).length) throw new Error('Icon ohne Fähigkeit');
const R = ['gewöhnlich', 'selten', 'legendär', 'verflucht'];
const part = (dark) => `<section class="${dark ? 'lila' : 'baby'}"><h2>${dark ? 'Lila' : 'Hell'}</h2><div class="g">${list.map((a) => `<div class="c">${iconSVG(a.n, a.k, a.r, { dark })}<b>${a.n}</b><span>${a.fam}, ${R[a.r]}</span><p>${a.d}</p></div>`).join('')}</div>
<h3>So klein sind sie während des Spiels</h3><div class="mini">${list.map((a) => iconSVG(a.n, a.k, a.r, { dark })).join('')}</div>
<h3>Mehrfach genommen und noch unentdeckt</h3><div class="ex">${iconSVG('Knallbonbon', 'knall', 0, { dark, stack: 2 })}${iconSVG('Orchester', 'blau', 1, { dark, stack: 3 })}${iconSVG('König Midas', 'gold', 2, { dark, hidden: 1 })}</div></section>`;
writeFileSync(process.argv[2], `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>10 Probe-Icons</title><style>
*{box-sizing:border-box}body{margin:0;font:16px/1.4 "Nunito",ui-rounded,system-ui,sans-serif}section{padding:24px 16px 32px}.baby{background:#FFF0F7;color:#5A1E4B}.lila{background:#160B33;color:#F3ECFF}
h2,h3,.g,.mini,.ex{max-width:900px;margin-inline:auto}h2{font-size:26px;margin-block:0 14px}h3{font-size:17px;margin-block:26px 8px}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(158px,1fr));gap:12px}.c{display:grid;justify-items:center;align-content:start;text-align:center;padding:12px 10px 14px;border-radius:20px;background:#fff}.lila .c{background:#221146}.c .ab{width:132px}.c b{font-size:17px;line-height:1.2;margin-top:4px}.c span{font-size:14px;opacity:.8}.c p{margin:6px 0 0;font-size:15px}
.mini{display:flex;flex-wrap:wrap;gap:4px}.mini .ab{width:46px}.ex{display:flex;gap:10px}.ex .ab{width:104px}
.ab{display:block}.ab-shim{animation:shim 3.6s ease-in-out infinite}@keyframes shim{0%,55%{transform:translateX(0)}100%{transform:translateX(210px)}}@media(prefers-reduced-motion:reduce){.ab-shim{animation:none}}
</style></head><body>${part(false)}${part(true)}</body></html>`);
