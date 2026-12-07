// Maskottchen: Kiki (Einhorn, Baby-Theme) und Oscar Jesse (schwarzer Kater mit blauer Brille, Lila-Theme).
// Klasse no-glasses: Oscar ohne Brille (Stufe „Verspielt“ – ohne Brille sieht er nix).
// Stimmungen über data-mood: idle | happy | shock | sad | hide (Augen zuhalten) | cheer
//   dazu Oscars Launen: purr (schnurrt, Herzchen) | sulk (beleidigt, nur Oscar) | sleep (schläft nachts, Zzz)
// Die Gesichtsteile sind Gruppen, CSS (screens.css) blendet je nach Stimmung um.
// Oscars Sachen (look): was er aus dem Kleiderschrank trägt – Bilder in oscar-items.js, Regeln in wardrobe-logic.js.

import { heartP, star4 } from './shapes.js';
import { ART, SETFX, flame } from './oscar-items.js';
import { ITEM } from '../core/wardrobe-logic.js';

const PLUM = '#5E2350';
// Schlaf-Zzz (beide Maskottchen)
const ZZZ = `<g class="m-zzz" fill="none" stroke="#9B7BFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M146 54 h9 l-9 10 h9"/><path d="M162 34 h12 l-12 13 h12"/><path d="M180 10 h15 l-15 17 h15"/></g>`;

function kiki(uid) {
  return `
  <defs>
    <linearGradient id="${uid}-horn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF4B8"/><stop offset=".55" stop-color="#FFD966"/><stop offset="1" stop-color="#FFB547"/>
    </linearGradient>
    <linearGradient id="${uid}-body" x1="0" y1="0" x2="1" y2="1">
      <stop offset=".45" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EEE3FF"/>
    </linearGradient>
  </defs>
  <g class="m-tail">
    <circle cx="150" cy="156" r="13" fill="#FFA6D2" stroke="#F07DB9" stroke-width="2.5"/>
    <circle cx="160" cy="140" r="11" fill="#C9B2FF" stroke="#A88BF0" stroke-width="2.5"/>
    <circle cx="164" cy="124" r="9" fill="#9FDCFF" stroke="#72C2F0" stroke-width="2.5"/>
    <circle cx="160" cy="110" r="7" fill="#A8F0D0" stroke="#74D9AE" stroke-width="2.5"/>
  </g>
  <ellipse cx="100" cy="160" rx="44" ry="33" fill="url(#${uid}-body)" stroke="${PLUM}" stroke-width="3"/>
  <g class="m-legs">
    <rect x="73" y="166" width="21" height="28" rx="10.5" fill="#fff" stroke="${PLUM}" stroke-width="3"/>
    <rect x="106" y="166" width="21" height="28" rx="10.5" fill="#fff" stroke="${PLUM}" stroke-width="3"/>
    <path d="M74.5 184h18v1.5a7.5 7.5 0 0 1-7.5 7.5h-3a7.5 7.5 0 0 1-7.5-7.5z" fill="#FFB8DB"/>
    <path d="M107.5 184h18v1.5a7.5 7.5 0 0 1-7.5 7.5h-3a7.5 7.5 0 0 1-7.5-7.5z" fill="#FFB8DB"/>
  </g>
  <g class="m-mane-back">
    <circle cx="62" cy="62" r="16" fill="#FFA6D2" stroke="#F07DB9" stroke-width="2.5"/>
    <circle cx="48" cy="82" r="15" fill="#C9B2FF" stroke="#A88BF0" stroke-width="2.5"/>
    <circle cx="44" cy="104" r="14" fill="#9FDCFF" stroke="#72C2F0" stroke-width="2.5"/>
    <circle cx="50" cy="124" r="12" fill="#A8F0D0" stroke="#74D9AE" stroke-width="2.5"/>
    <circle cx="62" cy="140" r="10" fill="#FFE58F" stroke="#F2C94C" stroke-width="2.5"/>
  </g>
  <g class="m-ears">
    <path d="M60 64 L54 24 L88 46 Z" fill="#fff" stroke="${PLUM}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M63 54 L60 34 L78 46 Z" fill="#FFC2E0"/>
    <path d="M140 64 L146 24 L112 46 Z" fill="#fff" stroke="${PLUM}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M137 54 L140 34 L122 46 Z" fill="#FFC2E0"/>
  </g>
  <ellipse cx="100" cy="94" rx="56" ry="49" fill="#fff" stroke="${PLUM}" stroke-width="3"/>
  <path class="m-horn" d="M89.5 50 L100 6 L110.5 50 Z" fill="url(#${uid}-horn)" stroke="${PLUM}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M92.5 40.5 L106.5 35.5 M94.8 30.5 L104.6 27 M97 20.5 L102.6 18.6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>
  <g class="m-mane-front">
    <circle cx="84" cy="50" r="13" fill="#FFA6D2" stroke="#F07DB9" stroke-width="2.5"/>
    <circle cx="71" cy="57" r="11" fill="#C9B2FF" stroke="#A88BF0" stroke-width="2.5"/>
    <circle cx="117" cy="51" r="10" fill="#A8F0D0" stroke="#74D9AE" stroke-width="2.5"/>
    <circle cx="128" cy="57" r="8" fill="#9FDCFF" stroke="#72C2F0" stroke-width="2.5"/>
  </g>
  <g class="m-cheeks">
    <ellipse cx="62" cy="114" rx="10" ry="6" fill="#FF8CC6" opacity=".5"/>
    <ellipse cx="138" cy="114" rx="10" ry="6" fill="#FF8CC6" opacity=".5"/>
  </g>
  <g class="e-open">
    <ellipse cx="78" cy="97" rx="8.5" ry="11" fill="#3A1030"/>
    <ellipse cx="122" cy="97" rx="8.5" ry="11" fill="#3A1030"/>
    <circle cx="81.2" cy="92" r="3.4" fill="#fff"/><circle cx="125.2" cy="92" r="3.4" fill="#fff"/>
    <circle cx="75.6" cy="101.5" r="1.7" fill="#fff"/><circle cx="119.6" cy="101.5" r="1.7" fill="#fff"/>
    <path d="M70.5 89 L65 85 M73 86 L69.5 80.5 M129.5 89 L135 85 M127 86 L130.5 80.5" stroke="#3A1030" stroke-width="2.6" stroke-linecap="round"/>
  </g>
  <g class="e-happy" fill="none" stroke="#3A1030" stroke-width="4.2" stroke-linecap="round">
    <path d="M69 99 Q78 86 87 99"/><path d="M113 99 Q122 86 131 99"/>
  </g>
  <g class="e-shock">
    <circle cx="78" cy="96" r="11" fill="#fff" stroke="#3A1030" stroke-width="3"/><circle cx="78" cy="97" r="4" fill="#3A1030"/>
    <circle cx="122" cy="96" r="11" fill="#fff" stroke="#3A1030" stroke-width="3"/><circle cx="122" cy="97" r="4" fill="#3A1030"/>
  </g>
  <g class="e-sad" fill="none" stroke="#3A1030" stroke-width="4" stroke-linecap="round">
    <path d="M69 94 Q78 103 87 94"/><path d="M113 94 Q122 103 131 94"/>
    <path d="M128 104 q5 9 0 13 q-5 -4 0 -13z" fill="#9FDCFF" stroke="none"/>
  </g>
  <g class="e-sleep" fill="none" stroke="#3A1030" stroke-width="4" stroke-linecap="round">
    <path d="M69 98 Q78 105 87 98"/><path d="M113 98 Q122 105 131 98"/>
  </g>
  <path class="mo-smile" d="M91 113 Q95.5 118.5 100 113 Q104.5 118.5 109 113" fill="none" stroke="#3A1030" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="mo-open"><path d="M90 112 Q100 130 110 112 Z" fill="#B3185E" stroke="#3A1030" stroke-width="2.6" stroke-linejoin="round"/><path d="M95 120 Q100 116 105 120 Q102 125 100 125 Q98 125 95 120z" fill="#FF8CC6"/></g>
  <ellipse class="mo-o" cx="100" cy="118" rx="5" ry="6.5" fill="#3A1030"/>
  <path class="mo-sad" d="M92 120 Q100 112 108 120" fill="none" stroke="#3A1030" stroke-width="3" stroke-linecap="round"/>
  <g class="m-paws">
    <path d="M58 168 Q50 132 76 104" fill="none" stroke="${PLUM}" stroke-width="24" stroke-linecap="round"/>
    <path d="M58 168 Q50 132 76 104" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/>
    <path d="M142 168 Q150 132 124 104" fill="none" stroke="${PLUM}" stroke-width="24" stroke-linecap="round"/>
    <path d="M142 168 Q150 132 124 104" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/>
    <ellipse cx="80" cy="98" rx="17" ry="14" fill="#fff" stroke="${PLUM}" stroke-width="3"/>
    <ellipse cx="120" cy="98" rx="17" ry="14" fill="#fff" stroke="${PLUM}" stroke-width="3"/>
    <path d="M65 92 a16 13 0 0 1 30 0" fill="#FFB8DB"/><path d="M105 92 a16 13 0 0 1 30 0" fill="#FFB8DB"/>
  </g>
  <path class="m-spark" d="M150 18 l3 -10 l3 10 l10 3 l-10 3 l-3 10 l-3 -10 l-10 -3 z" fill="#FFE27A" stroke="#F2B53C" stroke-width="1.5" stroke-linejoin="round"/>${ZZZ}`;
}

function kuro(uid, fur = {}, fl = '') {
  return `
  <defs>
    <radialGradient id="${uid}-eye" cx=".5" cy=".5" r=".6">
      <stop offset="0" stop-color="#E6FDFF"/><stop offset=".55" stop-color="#6FF3FF"/><stop offset="1" stop-color="#2BB8E6"/>
    </radialGradient>
    <filter id="${uid}-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <clipPath id="${uid}-hc"><ellipse cx="100" cy="99" rx="53.5" ry="44.5"/></clipPath>
    <clipPath id="${uid}-bc"><ellipse cx="100" cy="160" rx="40.5" ry="31.5"/></clipPath>
  </defs>
  <g class="m-tail">
    <path d="M136 176 C178 176 186 136 160 116" fill="none" stroke="#7C4DFF" stroke-width="21" stroke-linecap="round"/>
    <path d="M136 176 C178 176 186 136 160 116" fill="none" stroke="#1E1140" stroke-width="15" stroke-linecap="round"/>${fur.tail || ''}
    <circle cx="160" cy="116" r="5" fill="#47E5FF" filter="url(#${uid}-glow)"/>${fl}
  </g>
  <ellipse cx="100" cy="160" rx="42" ry="33" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>${fur.body || ''}
  <path d="M136 146 Q144 160 136 178" fill="none" stroke="#47E5FF" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
  <g class="m-legs">
    <ellipse cx="83" cy="189" rx="13" ry="8.5" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
    <ellipse cx="117" cy="189" rx="13" ry="8.5" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>${fur.feet || ''}
  </g>
  <g class="m-ears">
    <path d="M55 82 L58 32 L92 58 Z" fill="#1E1140" stroke="#7C4DFF" stroke-width="3" stroke-linejoin="round"/>
    <path d="M62 70 L63 46 L80 59 Z" fill="#FF6FB5" opacity=".55"/>
    <path d="M145 82 L142 32 L108 58 Z" fill="#1E1140" stroke="#7C4DFF" stroke-width="3" stroke-linejoin="round"/>
    <path d="M138 70 L137 46 L120 59 Z" fill="#FF6FB5" opacity=".55"/>${fur.ears || ''}
  </g>
  <ellipse cx="100" cy="99" rx="55" ry="46" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>${fur.head || ''}
  <path d="M149 82 Q158 102 146 126" fill="none" stroke="#47E5FF" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <path d="M70 62 Q100 50 130 62" fill="none" stroke="#9B6BFF" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  <g class="m-cheeks">
    <ellipse cx="62" cy="116" rx="9" ry="5" fill="#FF6FB5" opacity=".35"/>
    <ellipse cx="138" cy="116" rx="9" ry="5" fill="#FF6FB5" opacity=".35"/>
  </g>
  <g class="m-whisk" stroke="#B8A6E6" stroke-width="2" stroke-linecap="round" opacity=".75">
    <path d="M58 114 L34 109 M58 121 L36 124 M142 114 L166 109 M142 121 L164 124"/>
  </g>
  <g class="e-open" filter="url(#${uid}-glow)">
    <path d="M63 101 Q78 83 93 101 Q78 117 63 101 Z" fill="url(#${uid}-eye)"/>
    <path d="M107 101 Q122 83 137 101 Q122 117 107 101 Z" fill="url(#${uid}-eye)"/>
    <ellipse cx="78" cy="101" rx="2.8" ry="9.5" fill="#0B0520"/><ellipse cx="122" cy="101" rx="2.8" ry="9.5" fill="#0B0520"/>
    <circle cx="82.5" cy="96" r="2.2" fill="#fff"/><circle cx="126.5" cy="96" r="2.2" fill="#fff"/>
  </g>
  <g class="e-happy" fill="none" stroke="#6FF3FF" stroke-width="4.2" stroke-linecap="round" filter="url(#${uid}-glow)">
    <path d="M66 103 Q78 89 90 103"/><path d="M110 103 Q122 89 134 103"/>
  </g>
  <g class="e-shock" filter="url(#${uid}-glow)">
    <circle cx="78" cy="99" r="12" fill="url(#${uid}-eye)"/><circle cx="78" cy="99" r="3.5" fill="#0B0520"/>
    <circle cx="122" cy="99" r="12" fill="url(#${uid}-eye)"/><circle cx="122" cy="99" r="3.5" fill="#0B0520"/>
  </g>
  <g class="e-sad" fill="none" stroke="#6FF3FF" stroke-width="4" stroke-linecap="round" filter="url(#${uid}-glow)">
    <path d="M66 97 Q78 106 90 97"/><path d="M110 97 Q122 106 134 97"/>
    <path d="M131 108 q5 9 0 13 q-5 -4 0 -13z" fill="#6FF3FF" stroke="none"/>
  </g>
  <g class="e-sleep" fill="none" stroke="#6FF3FF" stroke-width="4" stroke-linecap="round" filter="url(#${uid}-glow)">
    <path d="M66 100 Q78 108 90 100"/><path d="M110 100 Q122 108 134 100"/>
  </g>
  <g class="e-sulk" filter="url(#${uid}-glow)">
    <path d="M63 96 L93 101 Q78 116 63 96 Z" fill="url(#${uid}-eye)"/><path d="M107 101 L137 96 Q122 116 107 101 Z" fill="url(#${uid}-eye)"/>
    <ellipse cx="71" cy="104" rx="2.4" ry="5" fill="#0B0520"/><ellipse cx="115" cy="104" rx="2.4" ry="5" fill="#0B0520"/>
    <path d="M61 95.5 L95 101.5 M105 101.5 L139 95.5" stroke="#6FF3FF" stroke-width="3.4" stroke-linecap="round"/>
  </g>
  <path d="M95.5 113 L104.5 113 L100 118.5 Z" fill="#FF6FB5"/>
  <path class="mo-smile" d="M91 122 Q95.5 127 100 122 Q104.5 127 109 122" fill="none" stroke="#D9CCFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="mo-open"><path d="M91 121 Q100 136 109 121 Z" fill="#FF6FB5" stroke="#D9CCFF" stroke-width="2.2" stroke-linejoin="round"/></g>
  <ellipse class="mo-o" cx="100" cy="125" rx="4.5" ry="6" fill="#0B0520" stroke="#D9CCFF" stroke-width="2"/>
  <path class="mo-sad" d="M92 128 Q100 120 108 128" fill="none" stroke="#D9CCFF" stroke-width="2.6" stroke-linecap="round"/>
  <g class="m-collar">
    <path d="M66 140 Q100 156 134 140" fill="none" stroke="#5AA2FF" stroke-width="6.5" stroke-linecap="round"/>
    <g class="m-tag"><circle cx="100" cy="155" r="7" fill="#FFD36E" stroke="#E8B23A" stroke-width="2"/>
    <path d="M96 157.5 h8" stroke="#B9851F" stroke-width="1.6" stroke-linecap="round"/><circle cx="100" cy="153" r="1.4" fill="#B9851F"/></g>
  </g>
  <g class="m-glasses" fill="none" stroke="#5AA2FF" stroke-width="3.6" stroke-linecap="round">
    <circle cx="78" cy="101" r="19" fill="rgba(255,255,255,.08)"/><circle cx="122" cy="101" r="19" fill="rgba(255,255,255,.08)"/>
    <path d="M97 98 Q100 93 103 98"/><path d="M59 97 L47 91"/><path d="M141 97 L153 91"/>
    <path d="M67 89 L72 85" stroke="#fff" stroke-width="2.2" opacity=".75"/><path d="M111 89 L116 85" stroke="#fff" stroke-width="2.2" opacity=".75"/>
  </g>
  <g class="m-paws">
    <path d="M60 170 Q50 134 76 106" fill="none" stroke="#7C4DFF" stroke-width="24" stroke-linecap="round"/>
    <path d="M60 170 Q50 134 76 106" fill="none" stroke="#1E1140" stroke-width="18" stroke-linecap="round"/>
    <path d="M140 170 Q150 134 124 106" fill="none" stroke="#7C4DFF" stroke-width="24" stroke-linecap="round"/>
    <path d="M140 170 Q150 134 124 106" fill="none" stroke="#1E1140" stroke-width="18" stroke-linecap="round"/>
    <ellipse cx="80" cy="100" rx="17" ry="14" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
    <ellipse cx="120" cy="100" rx="17" ry="14" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
    <circle cx="80" cy="103" r="5" fill="#FF6FB5" opacity=".8"/><circle cx="72" cy="94" r="2.6" fill="#FF6FB5" opacity=".8"/><circle cx="80" cy="91" r="2.6" fill="#FF6FB5" opacity=".8"/><circle cx="88" cy="94" r="2.6" fill="#FF6FB5" opacity=".8"/>
    <circle cx="120" cy="103" r="5" fill="#FF6FB5" opacity=".8"/><circle cx="112" cy="94" r="2.6" fill="#FF6FB5" opacity=".8"/><circle cx="120" cy="91" r="2.6" fill="#FF6FB5" opacity=".8"/><circle cx="128" cy="94" r="2.6" fill="#FF6FB5" opacity=".8"/>
  </g>
  <path class="m-spark" d="M156 26 l2.6 -9 l2.6 9 l9 2.6 l-9 2.6 l-2.6 9 l-2.6 -9 l-9 -2.6 z" fill="#47E5FF" filter="url(#${uid}-glow)"/>
  <g class="m-hearts" fill="#FF6FB5">${heartP(158, 56, 8)}${heartP(40, 46, 6)}${heartP(170, 92, 5)}</g>${ZZZ}`;
}

let n = 0;
const part = (v, c) => (typeof v === 'function' ? v(c) : v || '');
const BACK = ['aura', 'platz', 'ruecken'];                                     // von hinten nach vorn
const FRONT = ['ruecken', 'hals', 'platz', 'gesicht', 'kopf', 'pfote', 'aura'];

// Oscar anziehen. look: { ids, shiny: {id: 1}, joined, me, flame: 0–3, set, live }
// Gibt Teile für hinten/vorn, Fell-Muster (in Oscar hinein), Zusatz-Bilder (defs) und Klassen zurück.
function dress(look, uid) {
  const ids = (look?.ids || []).filter((id) => ART[id] && ITEM[id]);
  const c = { uid, joined: !!look?.joined, me: look?.me === 'joh' ? 'joh' : 'jos' };
  const sh = look?.shiny || {};
  const wrap = (id, svg) => (svg ? `<g class="it it-${id}${sh[id] ? ' shiny' : ''}"${sh[id] ? ` filter="url(#${uid}-sh)"` : ''}>${svg}</g>` : '');
  const layer = (slots, key) => slots.flatMap((s) => ids.filter((id) => ITEM[id].slot === s)).map((id) => wrap(id, part(ART[id][key], c))).join('');
  const fur = {};
  for (const id of ids) for (const [k, v] of Object.entries(ART[id].fur || {})) fur[k] = (fur[k] || '') + wrap(id, part(v, c));
  const hide = new Set(ids.flatMap((id) => ART[id].hide || []));
  const fx = look?.set && SETFX[look.set];
  // schillernde Teile: Farben wandern (in großen Bildern), dazu ein Glanzpunkt
  const shinies = ids.filter((id) => sh[id]);
  const glints = shinies.map((id) => {
    const [x, y, w, h] = ART[id].box.split(' ').map(Number);
    return `<g class="it-glint">${star4(Math.round(x + w * 0.82), Math.round(y + h * 0.18), 6, '#fff')}</g>`;
  }).join('');
  const defs = shinies.length ? `<defs><filter id="${uid}-sh" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="150">${look?.live ? '<animate attributeName="values" values="150;510" dur="7s" repeatCount="indefinite"/>' : ''}</feColorMatrix></filter></defs>` : '';
  return {
    back: (fx ? part(fx.back, c) : '') + layer(BACK, 'back'),
    front: layer(FRONT, 'front') + (fx ? part(fx.front, c) : '') + glints,
    fur, defs,
    fl: flame(look?.flame || 0),
    cls: `${hide.has('glasses') ? ' hide-glasses' : ''}${hide.has('tag') ? ' acc-neck' : ''}${fx ? ` set-${look.set}` : ''}${c.joined ? ' joined' : ''}`,
  };
}

// kind: 'kiki' | 'kuro' (oder nach Theme: 'baby' → kiki, 'lila' → kuro)
// o.look: was Oscar trägt (siehe dress; aus wardrobe.js look()). o.acc: nur eine Liste von Teilen (älter, geht weiter).
// o.base: Grundlaune, zu der setMood zurückkehrt (sonst idle).
export function mascot(kind, mood = 'idle', cls = '', o = {}) {
  const k = kind === 'baby' ? 'kiki' : kind === 'lila' ? 'kuro' : kind;
  const id = `m${++n}`;
  const label = k === 'kiki' ? 'Kiki, das Einhorn' : 'Oscar Jesse, der Kater mit Brille';
  const d = k === 'kuro' ? dress(o.look || { ids: o.acc || [] }, id) : null;
  const body = k === 'kiki' ? kiki(id) : kuro(id, d.fur, d.fl);
  return `<svg class="masc ${k}${d ? d.cls : ''} ${cls}" data-mood="${mood}"${o.base ? ` data-base="${o.base}"` : ''} viewBox="0 0 200 200" role="img" aria-label="${label}">${d ? d.defs : ''}<g class="m-all">${d ? d.back : ''}${body}${d ? d.front : ''}</g></svg>`;
}

// Kleines Bild eines Teils (für Schrank, Garten, Pakete). Rücken, Aura, Fell und Platz zeigen einen kleinen Oscar damit.
// o: { shiny, live, me, joined }
export function itemArt(id, cls = '', o = {}) {
  const a = ART[id], x = ITEM[id];
  if (!a || !x) return '';
  const look = { ids: [id], shiny: o.shiny ? { [id]: 1 } : {}, me: o.me, joined: o.joined, live: o.live };
  if (['ruecken', 'aura', 'fell', 'platz'].includes(x.slot)) return mascot('kuro', 'idle', `it-oscar gift-art ${cls}`, { look });
  const uid = `i${++n}`;
  const d = dress(look, uid);
  return `<svg class="gift-art it-art ${cls}" viewBox="${a.box}" aria-hidden="true">${d.defs}${d.back}${d.front}</svg>`;
}
export const giftArt = itemArt;

// Laune wechseln; mit ms nur kurz, danach zurück zur Grundlaune (data-base, sonst idle)
export function setMood(node, mood, ms = 0) {
  if (!node) return;
  node.dataset.mood = mood;
  clearTimeout(node._moodT);
  if (ms) node._moodT = setTimeout(() => { node.dataset.mood = node.dataset.base || 'idle'; }, ms);
}
