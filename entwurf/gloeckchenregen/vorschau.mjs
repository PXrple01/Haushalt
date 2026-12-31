// Baut die Übersicht aller Fähigkeiten-Icons: node entwurf/gloeckchenregen/vorschau.mjs <ziel.html>
import { writeFileSync } from 'node:fs';
import { ALL, FAM } from '../../js/games/bells/abilities.js';
import { ICONS, iconSVG } from '../../js/games/bells/icons.js';
const fehlt = ALL.filter((a) => !ICONS[a.n]).map((a) => a.n), zuviel = Object.keys(ICONS).filter((n) => !ALL.some((a) => a.n === n));
console.log(`${ALL.length} Fähigkeiten`, fehlt.length ? `– Icon fehlt: ${fehlt.join(', ')}` : '', zuviel.length ? `– ohne Fähigkeit: ${zuviel.join(', ')}` : '');
const R = ['gewöhnlich', 'selten', 'legendär', 'verflucht'], N = R.map((_, i) => ALL.filter((a) => a.r === i).length);
const fam = ([k, , name, sub], dark) => `<h2 data-r="${[...new Set(ALL.filter((a) => a.k === k).map((a) => a.r))].join('')}">${name}<small>${sub}</small></h2><div class="g">${ALL.filter((a) => a.k === k).map((a) => `<div class="c r${a.r}">${iconSVG(a.n, k, a.r, { dark })}<b>${a.n}</b><span>${R[a.r]}${a.st ? ', mehrfach nehmbar' : ''}</span><p>${a.d}</p></div>`).join('')}</div>`;
const seite = (dark) => `<section class="${dark ? 'lila' : 'baby'}">${FAM.map((f) => fam(f, dark)).join('')}<h2 class="mh">So klein sind sie während des Spiels</h2><div class="mini">${ALL.map((a) => `<i class="r${a.r}">${iconSVG(a.n, a.k, a.r, { dark, mini: 1 })}</i>`).join('')}</div></section>`;
writeFileSync(process.argv[2], `<!doctype html><html lang="de" class="baby"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>125 Fähigkeiten</title><style>
*{box-sizing:border-box}html{background:#FFF0F7;color:#5A1E4B}html.lila{background:#160B33;color:#F3ECFF}body{margin:0;font:16px/1.4 "Nunito",ui-rounded,system-ui,sans-serif}
.baby section.lila,.lila section.baby{display:none}section{padding:4px 14px 40px}h1{font-size:26px;margin:22px 14px 4px;text-align:center}
nav{position:sticky;top:0;z-index:5;display:flex;overflow-x:auto;gap:8px;padding:10px 14px}.baby nav{background:#FFF0F7}.lila nav{background:#160B33}
button{font:inherit;font-weight:700;color:inherit;min-height:44px;padding:0 14px;border-radius:22px;border:2px solid currentColor;background:none;cursor:pointer;white-space:nowrap;flex:none}button[aria-pressed=true]{background:#5A1E4B;color:#fff;border-color:#5A1E4B}.lila button[aria-pressed=true]{background:#F3ECFF;color:#2A1258}
h2,.g,.mini{max-width:980px;margin-inline:auto}h2{font-size:22px;margin-block:30px 12px}h2 small{display:block;font-size:15px;font-weight:500;opacity:.85}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px}.c{display:grid;justify-items:center;align-content:start;text-align:center;padding:12px 10px 14px;border-radius:20px;background:#fff;content-visibility:auto;contain-intrinsic-size:auto 270px}.lila .c{background:#221146}.c .ab{width:138px}.c b{font-size:17px;line-height:1.2;margin-top:4px}.c span{font-size:14px;opacity:.85}.c p{margin:6px 0 0;font-size:15px}
.mini{display:flex;flex-wrap:wrap;gap:4px}.mini .ab{width:48px}
.f0 :is(.r1,.r2,.r3),.f1 :is(.r0,.r2,.r3),.f2 :is(.r0,.r1,.r3),.f3 :is(.r0,.r1,.r2),.f0 h2[data-r]:not([data-r*="0"]),.f1 h2[data-r]:not([data-r*="1"]),.f2 h2[data-r]:not([data-r*="2"]),.f3 h2[data-r]:not([data-r*="3"]){display:none}
.ab{display:block}.ab-shim{animation:shim 3.6s ease-in-out infinite}@keyframes shim{0%,55%{transform:translateX(0)}100%{transform:translateX(210px)}}
.ab-glow{animation:glow 1.8s ease-in-out infinite alternate}@keyframes glow{from{opacity:.55}}.ab-bolt{transform-box:fill-box;transform-origin:50% 80%;animation:bolt 2.6s calc(var(--i)*-.43s) infinite}@keyframes bolt{0%,62%{transform:scale(1);opacity:1}70%{transform:scale(.7);opacity:.35}76%{transform:scale(1.18);opacity:1}84%{transform:scale(.9);opacity:.8}100%{transform:scale(1);opacity:1}}
.ab-arc{animation:arc 1.7s steps(1) infinite}@keyframes arc{0%,40%{opacity:1}41%,60%{opacity:0}61%{opacity:.8}80%,100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.ab-shim,.ab-glow,.ab-bolt,.ab-arc{animation:none}}
</style></head><body><h1>125 Fähigkeiten</h1><nav><button id="t">Lila ansehen</button>${['Alle', ...R.map((r, i) => `${N[i]} ${r}e`)].map((t, i) => `<button data-f="${i - 1}" aria-pressed="${!i}">${t}</button>`).join('')}</nav><main>${seite(false)}${seite(true)}</main>
<script>const h=document.documentElement,m=document.querySelector('main'),t=document.getElementById('t');t.onclick=()=>{const d=h.className==='baby';h.className=d?'lila':'baby';t.textContent=d?'Hell ansehen':'Lila ansehen'};
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{m.className=b.dataset.f<0?'':'f'+b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));scrollTo(0,0)})</script></body></html>`);
