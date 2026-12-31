// Baukasten für die Fähigkeiten-Icons: kleine Zeichen-Teile, aus denen alle Icons zusammengesetzt sind.
export const D = '#3A1030';
// ---------- Bausteine ----------
export const eye = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${D}"/><circle cx="${x + r * .3}" cy="${y - r * .35}" r="${r * .38}" fill="#fff"/>`;
export const nap = (x, y, s = 5) => `<path d="M${x - s} ${y} Q${x} ${y + s} ${x + s} ${y}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>`;
export const joy = (x, y, s = 5) => `<path d="M${x - s} ${y + 2} Q${x} ${y - s} ${x + s} ${y + 2}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>`;
export const mouth = (x, y, s = 3.6) => `<path d="M${x - s} ${y} Q${x} ${y + s * 1.2} ${x + s} ${y}" fill="none" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>`;
export const cheek = (x, y, r = 4.4) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .66}" fill="#FF6FA8" opacity=".6"/>`;
export const face = (x, y, w = 11, r = 4.2) => `${eye(x - w, y, r)}${eye(x + w, y, r)}${mouth(x, y + 3)}${cheek(x - w - 6, y + 7)}${cheek(x + w + 6, y + 7)}`;
export const shine = (x, y, rx = 7, ry = 4, a = -35) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".75" transform="rotate(${a} ${x} ${y})"/>`;
export const heart = (x, y, s) => `M${x} ${y + s * .9} C${x - s * 1.5} ${y - s * .1} ${x - s * .95} ${y - s * 1.05} ${x} ${y - s * .35} C${x + s * .95} ${y - s * 1.05} ${x + s * 1.5} ${y - s * .1} ${x} ${y + s * .9} Z`;
export const spark = (x, y, s, c = '#FFD34E') => `<path d="M${x} ${y - s} Q${x + s * .18} ${y - s * .18} ${x + s} ${y} Q${x + s * .18} ${y + s * .18} ${x} ${y + s} Q${x - s * .18} ${y + s * .18} ${x - s} ${y} Q${x - s * .18} ${y - s * .18} ${x} ${y - s} Z" fill="${c}"/>`;

// Wollknäuel: Kugel mit gewickelten Fäden (Bündel aus Bögen in drei Richtungen)
export function yarn(x, y, r, c, dark, line, light) {
  const P = (a) => [x + Math.cos(a * Math.PI / 180) * r, y + Math.sin(a * Math.PI / 180) * r];
  const f = (v) => v.toFixed(1);
  const cap = (d, h, k) => { const [ax, ay] = P(d - h), [bx, by] = P(d + h), q = d * Math.PI / 180, m = Math.cos(h * Math.PI / 180) * r + k * r; return `M${f(ax)} ${f(ay)} Q${f(x + Math.cos(q) * m)} ${f(y + Math.sin(q) * m)} ${f(bx)} ${f(by)}`; };
  const w = r * .085;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>
    <g fill="none" stroke="${light}" stroke-width="${f(w * 1.5)}"><path d="${cap(-112, 58, .26)} ${cap(62, 50, .2)}"/></g>
    <g fill="none" stroke="${line}" stroke-width="${f(w)}"><path d="${[68, 50, 36, 22].map((h) => cap(-112, h, .26)).join(' ')} ${[58, 42, 27].map((h) => cap(62, h, .2)).join(' ')} ${[27, 15].map((h) => cap(172, h, .12)).join(' ')}"/></g>
    <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${dark}" stroke-width="3"/>`;
}


// ---------- Teile: jedes Teil ist [Umriss, Zeichnung]; ein einfacher Text ist nur Zeichnung ----------
export const mix = (parts) => { let s = '', a = ''; for (const p of parts.flat(9).length ? parts : []) { if (typeof p === 'string') a += p; else if (typeof p[0] === 'string' && p.length === 2 && !p.multi) { s += p[0]; a += p[1]; } else { const [x, y] = mix(p); s += x; a += y; } } return [s, a]; };
const n1 = (v) => +(+v).toFixed(2);
// Teile verschieben, vergrößern, drehen, spiegeln (der weiße Rand bleibt gleich dick)
export const at = (x, y, s, parts, rot = 0, fx = 1) => { const [sil, art] = mix(parts); const t = `translate(${x} ${y}) rotate(${rot}) scale(${n1(s * fx)} ${s})`; return [`<g transform="${t}" stroke-width="${n1(11 / s)}">${sil}</g>`, `<g transform="${t}">${art}</g>`]; };
export const P = (d, fill, stroke = '#3A1030', w = 3) => [`<path d="${d}"/>`, `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`];
export const p = (d, fill, stroke = 'none', w = 0) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`; // ohne Umriss
export const l = (d, c, w = 3, dash = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
export const L = (d, c, w = 5, o = '') => [`<path d="${d}" fill="none" stroke-width="${w + (o ? 5 : 0) + 10}"/>`, (o ? l(d, o, w + 5) : '') + l(d, c, w)];
export const O = (x, y, r, fill, stroke = '#3A1030', w = 3) => [`<circle cx="${x}" cy="${y}" r="${r}"/>`, `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`];
export const o = (x, y, r, fill, op = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
export const E = (x, y, rx, ry, fill, stroke = '#3A1030', w = 3, rot = 0) => { const e = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})"`; return [`${e}/>`, `${e} fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`]; };
export const B4 = (x, y, w, h, r, fill, stroke = '#3A1030', sw = 3) => { const e = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"`; return [`${e}/>`, `${e} fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`]; };

// Farben: [Fläche, Kontur, Schatten, Licht]
export const COL = {
  pink: ['#FF9CC8', '#C93A7E', '#DE5C98', '#FFC9E0'], hell: ['#FFC1DB', '#D44C87', '#F08FB9', '#FFE3EE'], rot: ['#FF6B8E', '#B51D55', '#DF4570', '#FFB3C6'],
  blau: ['#8CD0FF', '#2A74B8', '#5AAEEA', '#CBEBFF'], mint: ['#8FE0C4', '#2E8E6E', '#4DB592', '#C9F4E4'], gelb: ['#FFDF7A', '#B98309', '#E9B837', '#FFF2BF'],
  lila: ['#C3ABFF', '#6440BD', '#9A7BE8', '#E4D9FF'], gold: ['#FFCB3D', '#A86A00', '#E79A12', '#FFEFA8'], grau: ['#B4BCD1', '#4B5473', '#7F89A8', '#DDE2EE'],
  orange: ['#FFB36B', '#B85C12', '#EC8A38', '#FFDDB8'], nacht: ['#4A3A78', '#1D1433', '#33265A', '#7B68B5'], bombe: ['#A98BF5', '#4B2E93', '#7B5BD6', '#D5C5FF'],
  glas: ['#DDF5FF', '#4C9CCB', '#9FD8F2', '#FFFFFF'], keks: ['#F3C48B', '#8F5524', '#D9A062', '#FFE3BF'], holz: ['#E0A468', '#7E461A', '#C07F42', '#F7CC9C'],
};

// Gesichter: dot normal, joy lachend, nap schlafend, wow staunend, mad entschlossen, sad besorgt, wink
export function fc(t, x, y, w = 11, r = 4.2) {
  if (!t) return '';
  const k = r / 4.2, ck = cheek(x - w - 6 * k, y + 7 * k, 4.4 * k) + cheek(x + w + 6 * k, y + 7 * k, 4.4 * k);
  const ln = (d, sw = 2.6) => l(d, D, n1(sw * Math.max(k, .7)));
  const e2 = eye(x - w, y, r) + eye(x + w, y, r), m = mouth(x, y + 3 * k, 3.6 * Math.max(k, .75));
  if (t === 'joy') return joy(x - w, y, 5 * k) + joy(x + w, y, 5 * k) + m + ck;
  if (t === 'nap') return nap(x - w, y, 5 * k) + nap(x + w, y, 5 * k) + m + ck;
  if (t === 'wow') return e2 + `<ellipse cx="${x}" cy="${n1(y + 7 * k)}" rx="${n1(3.2 * k)}" ry="${n1(4 * k)}" fill="${D}"/><ellipse cx="${x}" cy="${n1(y + 9 * k)}" rx="${n1(1.8 * k)}" ry="${n1(1.6 * k)}" fill="#FF7FB2"/>` + ck;
  if (t === 'mad') return e2 + ln(`M${n1(x - w - 6 * k)} ${n1(y - 9 * k)} L${n1(x - w + 5 * k)} ${n1(y - 6 * k)} M${n1(x + w + 6 * k)} ${n1(y - 9 * k)} L${n1(x + w - 5 * k)} ${n1(y - 6 * k)}`) + m + ck;
  if (t === 'sad') return e2 + ln(`M${n1(x - w - 5 * k)} ${n1(y - 6 * k)} L${n1(x - w + 5 * k)} ${n1(y - 9 * k)} M${n1(x + w + 5 * k)} ${n1(y - 6 * k)} L${n1(x + w - 5 * k)} ${n1(y - 9 * k)} M${n1(x - 3.6 * k)} ${n1(y + 8 * k)} Q${x} ${n1(y + 4 * k)} ${n1(x + 3.6 * k)} ${n1(y + 8 * k)}`) + ck;
  if (t === 'wink') return eye(x - w, y, r) + joy(x + w, y, 5 * k) + m + ck;
  if (t === 'cool') return `<g fill="#2B1B4D" stroke="${D}" stroke-width="${n1(2 * k)}" stroke-linejoin="round"><path d="M${n1(x - w - 9 * k)} ${n1(y - 6 * k)} H${n1(x - 1.5 * k)} Q${n1(x - 2 * k)} ${n1(y + 7 * k)} ${n1(x - w)} ${n1(y + 7 * k)} Q${n1(x - w - 8 * k)} ${n1(y + 6 * k)} ${n1(x - w - 9 * k)} ${n1(y - 6 * k)} Z"/><path d="M${n1(x + w + 9 * k)} ${n1(y - 6 * k)} H${n1(x + 1.5 * k)} Q${n1(x + 2 * k)} ${n1(y + 7 * k)} ${n1(x + w)} ${n1(y + 7 * k)} Q${n1(x + w + 8 * k)} ${n1(y + 6 * k)} ${n1(x + w + 9 * k)} ${n1(y - 6 * k)} Z"/></g>` + l(`M${n1(x - w - 4 * k)} ${n1(y - 2 * k)} l${n1(4 * k)} ${n1(4 * k)} M${n1(x + w - 4 * k)} ${n1(y - 2 * k)} l${n1(4 * k)} ${n1(4 * k)}`, '#fff', 2 * k) + l(`M${n1(x - 5 * k)} ${n1(y + 12 * k)} Q${n1(x + 2 * k)} ${n1(y + 16 * k)} ${n1(x + 6 * k)} ${n1(y + 10 * k)}`, D, 2.4 * k);
  return face(x, y, w, r);
}

// ---------- Figuren ----------
export const Y = (x, y, r, col = 'pink', f = 'dot') => { const [c, dk, ln, li] = COL[col]; return [`<circle cx="${x}" cy="${y}" r="${r}"/>`, yarn(x, y, r, c, dk, ln, li) + fc(f, x, y + r * .13, r * .35, Math.max(2.2, r * .13))]; };
export const BELL = (x, y, r, col = 'blau', f = 'dot') => { const [c, dk, sh] = COL[col], h = r * .21; return [`<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${n1(y - r - h * .7)}" r="${n1(h * 1.4)}"/>`,
  `<circle cx="${x}" cy="${n1(y - r - h * .7)}" r="${n1(h)}" fill="none" stroke="${dk}" stroke-width="${n1(h * 1.05 + 1.5)}"/><circle cx="${x}" cy="${n1(y - r - h * .7)}" r="${n1(h)}" fill="none" stroke="${c}" stroke-width="${n1(h * .4)}"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${n1(x - r * .95)} ${n1(y + r * .3)} Q${x} ${n1(y + r * .74)} ${n1(x + r * .95)} ${n1(y + r * .3)} A${r} ${r} 0 0 1 ${n1(x - r * .95)} ${n1(y + r * .3)} Z" fill="${sh}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${dk}" stroke-width="3"/>
  ${f ? '' : l(`M${x} ${n1(y + r * .6)} V${n1(y + r * .85)}`, dk, 2.4)}${shine(n1(x - r * .55), n1(y - r * .55), r * .24, r * .14)}${fc(f, x, y - r * .1, r * .34, Math.max(2.2, r * .128))}`]; };
export const H = (x, y, s, col = 'pink', f = 'dot') => { const [c, dk] = COL[col], d = heart(x, y, s); return [`<path d="${d}"/>`, p(d, c, dk, 3) + shine(n1(x - s * .62), n1(y - s * .42), s * .2, s * .12) + fc(f, x, y - s * .02, s * .33, Math.max(2.1, s * .14))]; };
export const FUSE = (x, y, s = 1) => at(x, y, s, [L('M0 6 Q0 -9 14 -10', '#FFE3B0', 2.4, '#8A5A2A'), [`<circle cx="18" cy="-11" r="9"/>`, spark(18, -11, 13, '#FF9A2E') + spark(18, -11, 7.5, '#FFF08A')]]);
export const BO = (x, y, r, col = 'bombe', f = 'dot', fuse = 1) => { const [c, dk, sh] = COL[col], k = r / 28; return [fuse ? FUSE(x + 1, y - r - 3 * k, Math.max(.6, k)) : ['', ''], O(x, y, r, c, dk), `<rect x="${n1(x - 8 * k)}" y="${n1(y - r - 4 * k)}" width="${n1(17 * k)}" height="${n1(8.5 * k)}" rx="${n1(3.5 * k)}" fill="${sh}" stroke="${dk}" stroke-width="3"/>` + shine(n1(x - r * .45), n1(y - r * .55), r * .22, r * .13) + fc(f, x, y + r * .06, r * .34, Math.max(2.2, r * .15))]; };
export const CL = (x, y, s, col = 'blau', f = 'dot') => { const [c, dk, , li] = COL[col]; return at(x, y, s, [P('M-32 20 Q-46 19 -45 5 Q-43 -8 -30 -7 Q-25 -23 -8 -20 Q6 -32 20 -19 Q36 -19 37 -4 Q48 0 45 11 Q42 20 32 20 Z', c, dk), l('M-32 -1 Q-27 -10 -18 -9 M0 -18 Q8 -22 14 -17', li, 4), fc(f, 0, 2, 12, 4.4)]); };
export const MOON = (col = 'gelb', f = '') => { const c = col === 'gelb' ? ['#FFE38A', '#B07A12', '#F5C04A'] : [COL[col][0], COL[col][1], COL[col][2]]; return [P('M74 19 A42 42 0 1 0 100 80 Q74 88 66 62 Q59 36 74 19 Z', c[0], c[1]), l('M29 82 Q43 103 72 98', c[2], 5), o(50, 31, 4, c[2]), o(30, 49, 3, c[2]), o(76, 90, 3, c[2]), fc(f, 42, 60, 10, 4.4)]; };
// Körbchen um (0,0): 86 breit, 56 hoch
export const KORB = (f = '', o2 = {}) => [P('M-37 -19 H37 L29 27 Q28 31 22 31 H-22 Q-28 31 -29 27 Z', '#F0B271', '#8A4F1F'), l('M-24 -8 l1 7 M-12 21 l1 6 M-23 19 l1 6 M0 21 v6 M12 21 l-1 6 M23 19 l-1 6 M24 -8 l-1 7', '#D08C48', 2.6), B4(-42, -27, 84, 13, 6.5, '#FFD29B', '#8A4F1F'), l('M-29 -23 l-4 5 M-16 -23 l-4 5 M-3 -23 l-4 5 M10 -23 l-4 5 M23 -23 l-4 5 M35 -23 l-4 5', '#D08C48', 2.6), fc(f, 0, 5, 12, 4.4)];
export const HAND = (col = 'pink') => COL[col];
// Goldfisch um (0,0), schaut nach links
export const FI = (f = 'dot', c = ['#FFB547', '#C25E0B', '#FF9A2E', '#FFDD9A']) => [P('M17 -2 Q34 -18 34 -6 Q30 0 34 7 Q32 17 17 4 Z', c[2], c[1]), E(-4, 0, 25, 18.5, c[0], c[1]), l('M-1 15 Q6 14 9 8', c[3], 4), fc(f, -10, -1, 8.5, 3.8), p('M6 3 Q15 -2 15 6 Q10 10 6 7 Z', c[2], c[1], 2.2)];
// Kekshälften: links Schoko, rechts Erdbeer
export const HL = (f = 'joy') => [P('M2 -31 A31 31 0 0 0 2 31 Q-2 23 2 15 Q-3 7 2 -1 Q-3 -9 2 -16 Q-1 -24 2 -31 Z', '#F3C48B', '#8F5524'), o(-12, -18, 3.6, '#7A4320'), o(-23, 13, 3, '#7A4320'), o(-9, 22, 3.2, '#7A4320'), fc(f, -14, -1, 5.5, 3.4)];
export const HR = (f = 'joy') => [P('M-2 -31 A31 31 0 0 1 -2 31 Q-6 23 -2 15 Q-7 7 -2 -1 Q-7 -9 -2 -16 Q-5 -24 -2 -31 Z', '#FFB1D2', '#C94C86'), l('M9 -20 l5 3', '#fff', 3.4), l('M23 -9 l1 5', '#7CD6FF', 3.4), l('M20 17 l-5 3', '#FFE36E', 3.4), l('M6 24 l5 -1', '#fff', 3.4), fc(f, 13, -1, 5.5, 3.4)];
// Katzenkopf um (0,0), etwa 60 breit
export const CAT = (o2 = {}) => {
  const { fur = COL.nacht, f = 'dot', glasses = 1, inner = '#FF9CC8', eyes = '#fff' } = o2, dark = fur === COL.nacht;
  const ink = dark ? eyes : D, k = l;
  const E1 = { dot: dark ? `<ellipse cx="-11" cy="-1" rx="5" ry="5.6" fill="#BFF6FF"/><ellipse cx="11" cy="-1" rx="5" ry="5.6" fill="#BFF6FF"/><ellipse cx="-11" cy="-1" rx="2" ry="4.4" fill="#0B0520"/><ellipse cx="11" cy="-1" rx="2" ry="4.4" fill="#0B0520"/><circle cx="-9.5" cy="-3" r="1.3" fill="#fff"/><circle cx="12.5" cy="-3" r="1.3" fill="#fff"/>` : eye(-11, -1, 4) + eye(11, -1, 4),
    joy: k('M-16 1 Q-11 -6 -6 1 M6 1 Q11 -6 16 1', ink, 2.8), nap: k('M-16 -1 Q-11 4 -6 -1 M6 -1 Q11 4 16 -1', ink, 2.8), dizzy: k('M-15 -4 L-7 4 M-7 -4 L-15 4 M7 -4 L15 4 M15 -4 L7 4', ink, 2.8), none: '' }[f] ?? '';
  return [P('M-27 2 Q-28 -9 -22 -15 L-22 -32 L-9 -23 Q0 -25 9 -23 L22 -32 L22 -15 Q28 -9 27 2 Q25 19 0 19 Q-25 19 -27 2 Z', fur[0], fur[1]), p('M-18.5 -25 L-12 -20.5 L-18 -16 Z M18.5 -25 L12 -20.5 L18 -16 Z', inner), E1,
    glasses ? `<g fill="none" stroke="#5CC8FF" stroke-width="3"><circle cx="-11" cy="-1" r="8.5"/><circle cx="11" cy="-1" r="8.5"/><path d="M-2.5 -2 Q0 -4 2.5 -2"/></g>` : '', p('M-2.5 7 h5 l-2.5 3 Z', '#FF8CBB'), k('M-4 12 Q-2 14 0 12 Q2 14 4 12', dark ? '#D9CCFF' : D, 2), cheek(-19, 9, 4), cheek(19, 9, 4)];
};
// Pfote von vorn, Arm nach unten
export const PAW = (col = 'nacht', claws = 0) => { const [c, dk] = COL[col]; return [claws ? P('M-20 -14 L-24 -27 L-12 -20 Z M-5 -22 L-4 -36 L4 -23 Z M11 -20 L18 -32 L18 -16 Z', '#fff', dk, 2.4) : ['', ''], P('M-15 44 L-16 11 Q-26 5 -25 -6 Q-23 -16 -14 -15 Q-13 -25 -4 -25 Q1 -25 3 -21 Q8 -26 14 -22 Q18 -18 17 -13 Q25 -13 26 -4 Q26 6 16 11 L15 44 Z', c, dk), `<ellipse cx="0" cy="3" rx="9.5" ry="7.5" fill="#FFA9CC"/><circle cx="-16" cy="-6" r="4" fill="#FFA9CC"/><circle cx="-5" cy="-14" r="4.2" fill="#FFA9CC"/><circle cx="8" cy="-13" r="4.2" fill="#FFA9CC"/><circle cx="17" cy="-4" r="4" fill="#FFA9CC"/>`]; };
// ---------- Kleinkram ----------
export const star = (x, y, r, q = .5, n = 5) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * (i / n - .5), R = i % 2 ? r * q : r; return `${n1(x + Math.cos(a) * R)} ${n1(y + Math.sin(a) * R)}`; }).join(' L') + ' Z';
export const COIN = (x, y, r = 14) => [O(x, y, r, '#FFDB5C', '#A86A00'), p(star(x, y + r * .04, r * .62), '#fff', '#E79A12', 2)]; // Punkte
export const AR = (x, y, s, rot, col = 'orange') => at(x, y, s, [P('M-17 -6 H1 V-15 L18 0 L1 15 V6 H-17 Z', COL[col][0], COL[col][1])], rot);
export const SP = (x, y, s, c = '#FFD34E') => [`<circle cx="${x}" cy="${y}" r="${n1(s * .45)}"/>`, spark(x, y, s, c)];
export const FLAME = [P('M0 24 Q-22 20 -19 -2 Q-17 -11 -10 -16 Q-9 -7 -4 -7 Q-5 -22 6 -31 Q6 -18 14 -11 Q22 -3 19 9 Q15 23 0 24 Z', '#FF9A3D', '#C2410C'), p('M0 20 Q-11 18 -10 6 Q-9 0 -4 -3 Q-3 3 1 2 Q1 -6 5 -10 Q6 -3 10 3 Q13 18 0 20 Z', '#FFE36E')];
export const MAG = [P('M-28 -24 V4 A28 28 0 0 0 28 4 V-24 H11 V4 A11 11 0 0 1 -11 4 V-24 Z', '#FF6B8E', '#9E1B4C'), p('M-28 -24 H-11 V-11 H-28 Z M11 -24 H28 V-11 H11 Z', '#F2F5FF', '#9E1B4C', 3)];
export const SCI = (col = 'pink') => [P('M-9 17 L5 -32 Q13 -26 9 -14 L-1 20 Z M9 17 L-5 -32 Q-13 -26 -9 -14 L1 20 Z', '#E8EDF7', '#4B5473'), ...[-12, 12].map((x) => [`<circle cx="${x}" cy="24" r="9"/>`, `<circle cx="${x}" cy="24" r="8" fill="none" stroke="${COL[col][1]}" stroke-width="8"/><circle cx="${x}" cy="24" r="8" fill="none" stroke="${COL[col][0]}" stroke-width="3.6"/>`]), o(0, 3, 2.6, '#4B5473')];
export const NOTE = (x, y, s = 1, c = '#8B5CFF', dk = '#4B2E93') => at(x, y, s, [P('M-1 6 V-14 Q8 -13 10 -4 Q5 -7 3 -6 V7 A6 5 0 1 1 -1 3 Z', c, dk, 2.2)]);
export const BOLT = (x, y, s, rot = 0) => at(x, y, s, [P('M4 -20 L-11 4 H-2 L-6 20 L11 -5 H2 Z', '#FFE36E', '#A86A00')], rot);
export const CROWN = (x, y, s, rot = 0) => at(x, y, s, [P('M-14 9 L-17 -8 L-7 -1 L0 -13 L7 -1 L17 -8 L14 9 Q0 5 -14 9 Z', '#FFE05A', '#B87A00', 2.8), o(0, 2, 2.6, '#FF5C93')], rot);
// Ziffern und Zeichen als Striche (keine Schrift nötig)
const NUM = { 1: 'M-3 -5 L1 -8 V8', 2: 'M-4 -4 Q-3 -8 1 -8 Q6 -7 4 -1 L-4 8 H5', 3: 'M-4 -8 H4 L-1 -1.5 Q6 -1 4 5 Q0 10 -5 6', 5: 'M4 -8 H-3 L-4 -1 Q4 -3 5 3 Q4 9 -4 7', '?': 'M-5 -4 Q-5 -9 0 -9 Q6 -9 6 -4 Q6 0 0 2 V4 M0 9.5 v.1', '!': 'M0 -9 V2 M0 8.5 v.1', x: 'M-4 -4 L4 4 M4 -4 L-4 4', z: 'M-4 -5 H4 L-4 5 H4' };
export const num = (t, x, y, s = 1, c = '#fff', w = 4, dk = '') => `<g transform="translate(${x} ${y}) scale(${s})">${dk ? l(NUM[t], dk, w + 4) : ''}${l(NUM[t], c, w)}</g>`;
export const ZZZ = (x, y, s = 1) => at(x, y, s, [L('M-10 4 h7 l-7 7 h7', '#7C5CFF', 3), L('M2 -10 h10 l-10 11 h10', '#7C5CFF', 3.6)]);
export const sector = (x, y, r, a0, a1, off = 0) => { const q = Math.PI / 180, m = (a0 + a1) / 2 * q, cx = x + Math.cos(m) * off, cy = y + Math.sin(m) * off; return `M${n1(cx)} ${n1(cy)} L${n1(cx + Math.cos(a0 * q) * r)} ${n1(cy + Math.sin(a0 * q) * r)} A${r} ${r} 0 0 1 ${n1(cx + Math.cos(a1 * q) * r)} ${n1(cy + Math.sin(a1 * q) * r)} Z`; };
export const WALL = (x, y, w, h) => [B4(x, y, w, h, 4, '#F0997E', '#8C3B2A'), l(Array.from({ length: Math.round(h / 13) }, (_, i) => { const yy = y + 13 * (i + 1) - 1; return `${yy < y + h - 3 ? `M${x} ${yy} H${x + w}` : ''} M${x + (i % 2 ? w * .33 : w * .66)} ${yy - 13 + (i ? 0 : 1)} V${Math.min(yy, y + h)}`; }).join(' '), '#8C3B2A', 2.4), l(`M${x + 5} ${y + 5} h6`, '#FFD0C0', 2.6)];
export const BURST = (x, y, r, a = '#FFB347', b = '#FFF08A', q = .62, n = 10) => [P(star(x, y, r, q, n), a, '#B8430C'), p(star(x, y, r * .66, q, n), b)];
export const CHEST = (open = 0) => open ? [P('M-38 -8 L-32 -34 Q-30 -40 -23 -40 H23 Q30 -40 32 -34 L38 -8 Z', '#D9729F', '#8E2F62'), p('M-31 -11 L-27 -31 H27 L31 -11 Z', '#7A2A56'), B4(-39, -6, 78, 36, 7, '#F2A7C9', '#8E2F62'), l('M-39 4 H39', '#8E2F62', 3), l('M-32 -1 H32', '#FFD5E7', 3.4), B4(-8, 0, 16, 16, 5, '#FFDB5C', '#A87400', 2.6), p(heart(0, 7.5, 4), '#A87400')] : [B4(-39, -20, 78, 42, 7, '#F2A7C9', '#8E2F62'), l('M-39 -6 H39', '#8E2F62', 3), l('M-32 -12.5 H32', '#FFD5E7', 3.6), B4(-8, -11, 16, 17, 5, '#FFDB5C', '#A87400', 2.6), p(heart(0, -3, 4), '#A87400')];
