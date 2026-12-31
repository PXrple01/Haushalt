// Glöckchenregen: die Bilder der acht Welten (Hintergrund im Feld) und die Sticker der zehn Bosse.
// Die Welten sind bewusst blass gemalt, damit Glöckchen und Knäuel immer gut zu sehen sind.
// Gemalt wird in Feld-Einheiten (100 × 150) und nur einmal pro Level-Welt (view.js merkt sich das Bild).
import { makeRng } from '../escape/rng.js';
import { mix, at, P, p, l, L, O, o, E, B4, COL, fc, Y, BELL, CAT, PAW, star, D, shine } from './icon-parts.js';

// Himmel je Welt: hell (baby) und dunkel (lila), oben und unten
const SKY = {
  wohn: [['#FFF1DC', '#FFDDE9'], ['#1A0B3E', '#3A1658']], dach: [['#CFEAFF', '#FFE9D6'], ['#0A1240', '#4A1F5E']],
  meer: [['#CDF4F6', '#A9DDF2'], ['#042B40', '#07143F']], mond: [['#DAD4F7', '#F3E3F7'], ['#05030F', '#1C1547']],
  uhr: [['#F8E9CF', '#F3D9C4'], ['#1D1030', '#3B2132']], markt: [['#DCE6FA', '#F4F0FC'], ['#0A1238', '#24205C']],
  candy: [['#FFE3F1', '#E2F7EC'], ['#2B0A3D', '#4B1550']], geist: [['#DDD8EE', '#CFE3DD'], ['#0C0A26', '#1F2B45']],
};
export function paintWorld(g, id, lila) {
  const T = Math.PI * 2, rng = makeRng('welt:' + id);
  const c = (a, b) => (lila ? b : a);                                            // Farbe: hell | dunkel
  const fill = (col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; };
  const box = (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };
  const oval = (x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, T); g.fill(); };
  const path = (d) => g.fill(new Path2D(d));
  const line = (d, col, w, a = 1) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  const stars = (n, y1 = 150) => { fill('#fff', c(0.7, 0.75)); for (let i = 0; i < n; i++) dot(rng() * 100, rng() * y1, c(0.35, 0.18) * (0.6 + rng())); };
  const [s0, s1] = (SKY[id] || SKY.wohn)[lila ? 1 : 0];
  const sky = g.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, s0); sky.addColorStop(1, s1);
  g.globalAlpha = 1; g.fillStyle = sky; g.fillRect(0, 0, 100, 150);

  if (id === 'wohn') { // Tapete, Fenster, Bild, Stehlampe, Teppich
    fill(c('#FFC9DD', '#7A3FA8'), 0.2); for (let x = 5; x < 100; x += 10) box(x, 0, 4, 122);
    fill(c('#BFE3FF', '#0B1550'), 0.8); box(12, 30, 30, 36, 3); fill('#fff', c(0.75, 0.5)); if (lila) dot(33, 41, 4.5); else { oval(22, 44, 6, 3); oval(27, 42, 5, 3); }
    line('M12 33 a3 3 0 0 1 3 -3 h24 a3 3 0 0 1 3 3 v30 a3 3 0 0 1 -3 3 h-24 a3 3 0 0 1 -3 -3 Z M27 30 V66 M12 48 H42', c('#fff', '#A97BE0'), 1.6, c(0.95, 0.55));
    line('M66 34 h20 v16 h-20 Z', c('#E9B98A', '#A97BE0'), 1.6, 0.6); fill(c('#FF9CC8', '#FF6FB5'), 0.4); path('M76 46 C67 41 71 35 76 39 C81 35 85 41 76 46 Z');
    fill(c('#FFD98A', '#FFC93D'), 0.32); path('M74 72 H90 L96 84 H68 Z'); fill(c('#FFE9A8', '#FFD86B'), 0.16); path('M68 84 H96 L104 122 H60 Z');
    line('M82 84 V122', c('#C9A27A', '#7D5AB0'), 1.4, 0.5);
    fill(c('#E9C7A4', '#2A0F4A'), 0.6); box(0, 122, 100, 28); line('M0 122 H100', c('#fff', '#8E5BC8'), 1.4, 0.6);
    fill(c('#FF9CC8', '#B0489B'), 0.35); oval(50, 137, 40, 8); fill('#fff', 0.25); oval(50, 137, 32, 5.6);
  } else if (id === 'dach') { // Sonne/Mond, Häuser, Lichterkette, Blumenkästen
    stars(c(0, 40), 90); fill(c('#FFF4C2', '#FFE9A8'), 0.75); dot(80, 32, 9);
    if (!lila) { fill('#fff', 0.7); for (const [x, y, s] of [[20, 40, 1], [62, 62, 0.8], [12, 84, 0.7]]) { oval(x, y, 11 * s, 4 * s); oval(x + 4 * s, y - 3 * s, 6 * s, 4 * s); } }
    for (const [x, w, h] of [[0, 15, 44], [13, 11, 34], [23, 17, 52], [41, 12, 30], [52, 18, 46], [69, 12, 36], [80, 20, 56]]) {
      fill(c('#B9CBE8', '#2A1C66'), 0.55); box(x, 134 - h, w, h + 4, 1);
      fill(c('#fff', '#FFD86B'), 0.5); for (let yy = 138 - h; yy < 122; yy += 6) for (let xx = x + 2.4; xx < x + w - 3; xx += 4.4) if (rng() < 0.6) box(xx, yy, 2, 3, 0.4);
    }
    line('M0 28 Q25 40 50 28 T100 28', c('#A98AC0', '#B79CFF'), 0.6, 0.6); for (let i = 0; i < 9; i++) { fill(['#FF9CC8', '#FFD86B', '#8FE0C4'][i % 3], 0.7); dot(5 + i * 11.2, 28 + Math.abs(Math.sin((5 + i * 11.2) / 50 * Math.PI)) * (i < 5 ? 5.6 : -5.6), 1.4); }
    fill(c('#D9A47C', '#4A2560'), 0.9); box(0, 132, 100, 18); fill(c('#fff', '#8E5BC8'), 0.4); box(0, 132, 100, 1.6);
    for (let x = 6; x < 100; x += 11) { fill(c('#8ACB9A', '#3E8B6E'), 0.75); oval(x, 131, 3.4, 5, -0.5); oval(x + 3, 131, 3.4, 5, 0.5); fill(['#FF9CC8', '#fff', '#FFD86B'][Math.round(x / 11) % 3], 0.85); dot(x + 1.4, 127.6, 2); }
  } else if (id === 'meer') { // Lichtstrahlen, Fische, Korallen, Sand
    fill('#fff', c(0.28, 0.07)); for (const x of [8, 34, 62, 86]) path(`M${x} 0 h9 l-14 128 h-16 Z`);
    for (const [x, y, s, col, d] of [[18, 52, 1, '#FFB36B', 1], [82, 78, 0.8, '#FF9CC8', -1], [70, 38, 0.6, '#FFDF7A', 1], [24, 100, 0.7, '#C3ABFF', -1]]) { fill(col, 0.5); oval(x, y, 6 * s, 3.8 * s); path(`M${x - d * 5 * s} ${y} l${-d * 5 * s} ${-4 * s} v${8 * s} Z`); fill('#fff', 0.7); dot(x + d * 3 * s, y - s, 0.9 * s); }
    for (let i = 0; i < 7; i++) { const x = 4 + i * 15.5, h = 16 + (i * 7) % 15; line(`M${x} 140 q-5 ${-h / 4} 0 ${-h / 2} t0 ${-h / 2}`, c('#5CBFA0', '#2E8E8E'), 2.4, 0.45); }
    fill(c('#FF8FB4', '#C2459B'), 0.4); for (const [x, s] of [[16, 1], [52, 0.8], [88, 1.1]]) { for (const [a, b] of [[-5, -11], [0, -16], [5, -10]]) { box(x + a * s - 1.6 * s, 140 + b * s, 3.2 * s, -b * s + 2, 1.6 * s); dot(x + a * s, 140 + b * s, 2.4 * s); } }
    fill(c('#F6E2B8', '#1C2A66'), 0.95); path('M0 138 Q25 130 50 138 T100 137 V150 H0 Z');
  } else if (id === 'mond') { // Sterne, Erde, Krater
    stars(90); fill(c('#9CCBF5', '#2F6FD0'), 0.6); dot(22, 42, 11); fill(c('#A7DDB5', '#3FA98A'), 0.6); oval(18, 39, 5, 3.4, 0.5); oval(26, 46, 4, 2.6, -0.4); fill('#fff', 0.35); oval(20, 47, 6, 1.4);
    fill(c('#FFE0A8', '#FFB36B'), 0.45); dot(82, 62, 5); line('M72 66 Q83 58 92 58', c('#E9B98A', '#FFD9A8'), 1, 0.5);
    fill(c('#fff', '#5A4F96'), 0.65); path('M0 128 Q24 114 52 125 T100 120 V150 H0 Z'); fill(c('#CBC3E8', '#3A3270'), 0.7); path('M0 137 Q30 127 60 136 T100 133 V150 H0 Z');
    fill(c('#A79CCF', '#221B4F'), 0.4); for (const [x, y, r] of [[18, 130, 5], [44, 141, 6], [76, 129, 4], [88, 142, 5], [62, 146, 3]]) oval(x, y, r, r * 0.36);
    line('M80 124 V108', c('#8E82B8', '#C9C0F5'), 0.8, 0.7); fill('#FF9CC8', 0.75); path('M80 108 h11 l-3 3.5 l3 3.5 h-11 Z');
  } else if (id === 'uhr') { // Zahnräder und Zifferblatt
    const gear = (x, y, r, n, a) => { fill(c('#D9A062', '#A8743F'), a); g.beginPath(); for (let i = 0; i < n * 4; i++) { const t = (i + 0.5) / (n * 4) * T, R = i % 4 < 2 ? r : r * 0.86; g.lineTo(x + Math.cos(t) * R, y + Math.sin(t) * R); } g.closePath(); g.moveTo(x + r * 0.45, y); g.arc(x, y, r * 0.45, 0, T, true); g.fill(); };
    gear(8, 40, 22, 14, 0.24); gear(96, 74, 26, 16, 0.24); gear(16, 118, 24, 15, 0.24); gear(80, 132, 17, 12, 0.24); gear(60, 26, 13, 10, 0.18);
    fill('#fff', c(0.5, 0.07)); dot(50, 82, 24); line('M50 58 A24 24 0 1 1 49.9 58', c('#C98A4B', '#D9A062'), 1.6, 0.4);
    for (let i = 0; i < 12; i++) { const t = i / 12 * T; line(`M${50 + Math.cos(t) * 20} ${82 + Math.sin(t) * 20} L${50 + Math.cos(t) * 22.5} ${82 + Math.sin(t) * 22.5}`, c('#A8743F', '#E9C08A'), 1, 0.45); }
    line('M50 82 V66 M50 82 L61 88', c('#A8743F', '#E9C08A'), 1.6, 0.4);
  } else if (id === 'markt') { // Buden, Tanne, Lichter, Schnee
    stars(c(0, 30), 80);
    fill(c('#7DBE9A', '#1F6E5C'), 0.5); for (const [y, w] of [[62, 11], [78, 16], [96, 21]]) path(`M50 ${y - 18} L${50 + w} ${y + 8} H${50 - w} Z`); fill(c('#A8743F', '#6E4630'), 0.5); box(47, 104, 6, 24); fill('#FFD86B', 0.85); path('M50 38 l1.6 4 l4.2 .3 l-3.2 2.8 l1 4.1 l-3.6 -2.2 l-3.6 2.2 l1 -4.1 l-3.2 -2.8 l4.2 -.3 Z');
    for (const [x, y, k] of [[45, 60, 0], [55, 66, 1], [42, 78, 2], [52, 82, 0], [61, 92, 1], [40, 98, 1], [51, 100, 2]]) { fill(['#FF7D9C', '#FFD86B', '#8CD0FF'][k], 0.7); dot(x, y, 1.4); }
    for (const [x, col] of [[2, '#FF8FA8'], [70, '#8CD0FF']]) {
      fill(c('#E0B487', '#5A3558'), 0.7); box(x, 100, 28, 34, 1); fill(c('#8F5524', '#1A0B33'), 0.35); box(x + 3, 108, 22, 13, 1); fill('#FFD86B', 0.35); box(x + 3, 108, 22, 13, 1);
      for (let i = 0; i < 6; i++) { fill(i % 2 ? '#fff' : col, 0.75); path(`M${x - 1 + i * 5} 94 h5 v7 a2.5 2.5 0 0 1 -5 0 Z`); }
    }
    fill('#fff', c(0.9, 0.55)); path('M0 134 Q25 127 50 133 T100 131 V150 H0 Z'); fill('#fff', c(0.8, 0.5)); for (let i = 0; i < 55; i++) dot(rng() * 100, rng() * 132, 0.4 + rng() * 0.6);
  } else if (id === 'candy') { // Lutscher, Bonbons, Zuckerhügel
    for (const [x, y, r, col] of [[16, 60, 11, '#FF8CBB'], [86, 48, 9, '#8CD0FF'], [76, 104, 10, '#C3ABFF'], [26, 110, 7, '#8FE0C4']]) {
      line(`M${x} ${y + r} V146`, c('#fff', '#E9C7F5'), 1.8, c(0.95, 0.35)); fill(col, 0.42); dot(x, y, r); line(`M${x} ${y} m-1 0 a1.5 1.5 0 0 1 3 0 a4 4 0 0 1 -7.4 1 a6.4 6.4 0 0 1 6 -7.6 a${r - 2} ${r - 2} 0 0 1 ${r * 0.72} ${r * 0.66}`, '#fff', 1.5, c(0.75, 0.4));
    }
    fill('#fff', c(0.6, 0.12)); for (const [x, y] of [[48, 40], [60, 74], [44, 96]]) { oval(x, y, 9, 4); oval(x + 3, y - 3, 5.5, 4); oval(x - 4, y - 2, 4.5, 3); }
    fill('#FFB1D2', c(0.75, 0.4)); path('M0 132 Q20 118 44 131 T100 126 V150 H0 Z'); fill('#BFF0DB', c(0.85, 0.3)); path('M0 142 Q30 131 62 141 T100 137 V150 H0 Z');
    for (let i = 0; i < 42; i++) { fill(['#FF7DBE', '#8CD0FF', '#FFDF7A', '#fff'][i % 4], 0.8); g.save(); g.translate(rng() * 100, 134 + rng() * 14); g.rotate(rng() * 3); box(-1, -0.35, 2, 0.7, 0.35); g.restore(); }
  } else if (id === 'geist') { // Mond, Schloss, Fledermäuse, Nebel, Geister
    stars(c(0, 45), 90); fill(c('#FFF8DF', '#FFF1B8'), c(0.85, 0.7)); dot(76, 38, 11); fill(c('#EADFC0', '#D9C98A'), 0.4); dot(72, 36, 2.4); dot(80, 42, 1.8);
    fill(c('#A79FC9', '#2B2358'), 0.6); path('M14 134 V84 h-3 v-6 h4 v3 h3 v-3 h4 v3 h3 v-3 h4 v6 h-3 v16 H40 V66 h-3 L49 46 L61 66 h-3 v34 H72 V88 h-3 L79 70 L89 88 h-3 V134 Z');
    fill(c('#FFEFA8', '#FFD86B'), 0.6); for (const [x, y] of [[20, 94], [49, 74], [79, 98], [30, 112], [66, 112]]) path(`M${x - 2} ${y + 6} v-5 a2 2 0 0 1 4 0 v5 Z`); fill(c('#6E6598', '#120C2E'), 0.6); path('M43 134 v-12 a6 6 0 0 1 12 0 v12 Z');
    fill(c('#6E6598', '#6B5FA8'), 0.6); for (const [x, y, s] of [[22, 42, 1], [40, 32, 0.7], [90, 62, 0.8]]) path(`M${x} ${y} q${-3 * s} ${-4 * s} ${-8 * s} ${-2 * s} q${3 * s} ${s} ${3 * s} ${4 * s} q${3 * s} ${-2 * s} ${5 * s} ${s} q${2 * s} ${-3 * s} ${5 * s} ${-s} q0 ${-3 * s} ${3 * s} ${-4 * s} q${-5 * s} ${-2 * s} ${-8 * s} ${2 * s} Z`);
    fill('#fff', c(0.75, 0.22)); for (const [x, y, s] of [[12, 66, 1], [90, 108, 1.2]]) path(`M${x - 5 * s} ${y + 8 * s} V${y} a${5 * s} ${5 * s} 0 0 1 ${10 * s} 0 v${8 * s} l${-2.5 * s} ${-2 * s} l${-2.5 * s} ${2 * s} l${-2.5 * s} ${-2 * s} Z`);
    fill('#fff', c(0.5, 0.08)); for (const [x, y] of [[20, 134], [60, 138], [96, 133], [40, 145], [84, 146]]) oval(x, y, 26, 5);
  }
  g.globalAlpha = 1;
}

// ---------- Boss-Sticker (gleicher Stil wie die Fähigkeiten-Icons, Feld 120 × 120) ----------
const ART = {
  sauger: () => [L('M70 44 Q112 20 104 66 Q100 92 84 98', '#B4BCD1', 7, '#4B5473'), P('M66 90 H106 L112 106 H60 Z', '#FF9CC8', '#C93A7E'), P('M14 96 V60 Q14 34 42 34 H54 Q78 36 78 62 V96 Z', '#FF6B8E', '#8E1230'), p('M16 74 H76 V84 H16 Z', '#FFB3C6'), O(24, 98, 9, '#4B5473', '#1D1433'), O(66, 98, 9, '#4B5473', '#1D1433'), P('M34 34 Q46 20 58 34', 'none', '#8E1230', 5), fc('mad', 45, 58, 13, 5), l('M36 72 h3 M43 73 h3 M50 72 h3', '#fff', 3), shine(26, 48, 6, 3.4)],
  gurke: () => [at(60, 60, 1, [P('M-20 -46 Q0 -60 20 -46 Q30 -10 22 34 Q14 54 -4 52 Q-24 48 -26 26 Q-32 -14 -20 -46 Z', '#7CC96B', '#2F7A34'), l('M-12 -40 Q-20 -4 -13 32 M10 -42 Q18 -8 12 34', '#A9E595', 4), o(-18, 6, 2.2, '#4A9A46'), o(19, 14, 2.2, '#4A9A46'), o(-2, 40, 2.2, '#4A9A46'), o(-2, -42, 2.2, '#4A9A46'), fc('dot', 0, -8, 11, 5)], 12), L('M14 34 L4 26 M12 52 L2 54 M106 34 L116 26 M108 54 L118 56', '#FFD34E', 4, '#A86A00')],
  wasser: () => [P('M8 100 Q4 62 30 48 Q40 14 66 16 Q100 18 102 56 Q122 76 110 102 Q98 94 88 102 Q74 94 62 102 Q48 94 36 102 Q22 94 8 100 Z', '#7CC8FF', '#2A74B8'), p('M34 78 H88 L82 96 H40 Z', '#4B2E63'), P('M36 74 H86 V80 H36 Z', '#F0B271', '#8A4F1F', 2.6), p('M42 80 H80 L77 92 H46 Z', '#E09A55'), l('M52 82 L53 91 M61 82 V91 M70 82 L69 91', '#8A4F1F', 2), fc('joy', 64, 50, 14, 5), P('M40 30 L30 16 L52 22 Z M86 26 L98 14 L98 34 Z', '#5AAEEA', '#2A74B8'), shine(44, 40, 6, 3.6), o(18, 34, 4, '#CBEBFF'), o(110, 38, 3, '#CBEBFF')],
  wecker: () => [P('M30 98 L20 112 M90 98 L100 112', 'none', '#8A5A00', 7), P('M22 40 A18 18 0 0 1 50 22 Z M98 40 A18 18 0 0 0 70 22 Z', '#FF9CC8', '#C93A7E'), L('M60 20 V10', '#FFCB3D', 5, '#A86A00'), O(60, 66, 41, '#FFCB3D', '#A86A00'), O(60, 66, 31, '#fff', '#E79A12', 2.6), l('M60 40 V44 M86 66 H82 M60 92 V88 M34 66 H38', '#A86A00', 3), l('M60 66 V48 M60 66 L72 58', D, 4), o(60, 66, 3, D), fc('mad', 60, 74, 13, 3.8), L('M8 26 L16 32 M112 26 L104 32', '#FF4F6E', 4, '#8E1230')],
  katze: () => [at(58, 58, 1.62, CAT({ fur: COL.orange, f: 'mad', glasses: 0 })), p('M40 26 L46 36 M58 22 V34 M76 26 L70 36', 'none', '#B85C12', 5), at(60, 98, 1, [P('M-40 8 Q-34 -10 -14 -6 L-12 10 Z M40 8 Q34 -10 14 -6 L12 10 Z', '#FFB36B', '#B85C12')]), BELL(60, 98, 13, 'gold', ''), fc('mad', 58, 56, 18, 5)],
  spiegel: () => [P('M50 90 H70 L74 112 H46 Z', '#FFCB3D', '#A86A00'), E(60, 52, 38, 45, '#FFCB3D', '#A86A00'), E(60, 52, 29, 36, '#D3EEFF', '#A86A00', 2.6), l('M42 34 L56 20 M40 50 L68 22', '#fff', 5), fc('wink', 60, 56, 12, 4.8), at(60, 6, .7, [P('M-14 9 L-17 -8 L-7 -1 L0 -13 L7 -1 L17 -8 L14 9 Z', '#FF9CC8', '#C93A7E')]), P('M18 96 L6 88 L18 80 M102 80 L114 88 L102 96', 'none', '#8B5CFF', 5)],
  arzt: () => [P('M22 112 Q22 84 60 84 Q98 84 98 112 Z', '#fff', '#5A9FCE'), O(60, 52, 33, '#FFE0C4', '#B0703A'), P('M27 44 Q30 16 60 16 Q90 16 93 44 Q60 34 27 44 Z', '#8FE0C4', '#2E8E6E'), P('M54 21 H66 V26 H71 V34 H66 V38 H54 V34 H49 V26 H54 Z', '#fff', '#D44C87', 2.4), fc('joy', 60, 58, 13, 4.8), L('M42 86 Q44 104 60 104 Q76 104 78 86', '#7F89A8', 3.4, '#4B5473'), O(60, 104, 6, '#DDE2EE', '#4B5473', 2.6), at(98, 78, 1, [B4(-6, -20, 12, 26, 3, '#CBEBFF', '#2A74B8', 2.6), P('M0 6 V20 M-7 -22 H7', 'none', '#2A74B8', 3), p('M-4 -8 H4 V4 H-4 Z', '#FF9CC8')], 28)],
  motten: () => { const m = (x, y, s, c, f) => at(x, y, s, [P('M-4 -4 Q-34 -34 -40 -8 Q-40 8 -8 8 Q-34 14 -26 28 Q-12 34 -2 10 Z M4 -4 Q34 -34 40 -8 Q40 8 8 8 Q34 14 26 28 Q12 34 2 10 Z', c[0], c[1]), o(-25, -9, 5, c[2]), o(25, -9, 5, c[2]), L('M-4 -18 Q-8 -28 -14 -28 M4 -18 Q8 -28 14 -28', c[2], 2, c[1]), E(0, 2, 11, 18, '#F7E3C4', c[1]), fc(f, 0, -4, 5, 3)]); return [m(32, 34, .72, COL.keks, 'joy'), m(90, 38, .66, COL.grau, 'joy'), m(60, 82, 1.12, COL.lila, 'mad')]; },
  berg: () => [P('M4 106 Q8 72 34 66 Q40 30 62 24 Q86 32 88 66 Q112 74 116 106 Z', '#C3ABFF', '#6440BD'), l('M14 98 Q36 70 62 98 M30 80 Q56 48 84 80 M44 54 Q62 36 80 56 M60 98 Q86 72 106 98', '#9A7BE8', 4), Y(60, 34, 18, 'pink', ''), fc('mad', 60, 76, 16, 5.4)],
  punkt: () => [at(60, 62, 1, [O(0, 0, 44, '#FFC2D2', '#FF4F6E', 2.6)]), O(60, 62, 30, '#FF4F6E', '#8E1230'), shine(48, 46, 7, 4), fc('wink', 60, 62, 11, 4.6), P('M100 10 L112 22 L92 40 L82 30 Z', '#B4BCD1', '#4B5473'), l('M86 36 L74 48', '#FF4F6E', 3, '1 6')],
};
const cache = new Map();
export function bossSVG(id, c = '') {
  if (!cache.has(id)) { const [sil, art] = mix(ART[id]()); cache.set(id, `<g transform="translate(0 3)" fill="#1B0A35" stroke="#1B0A35" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".2">${sil}</g><g fill="#fff" stroke="#fff" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">${sil}</g>${art}`); }
  return `<svg class="gr-bossart ${c}" viewBox="-6 -6 132 132" aria-hidden="true">${cache.get(id)}</svg>`;
}
