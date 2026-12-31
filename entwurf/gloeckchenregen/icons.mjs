// Entwurf: Icons für die Fähigkeiten im Glöckchenregen („Sticker“: weißer Rand, runde Formen, Pastell, Gesicht).
// Jedes Icon: sil = Umriss für den weißen Rand und den Schatten, art = die eigentliche Zeichnung. Feld 120 × 120.
const D = '#3A1030';
// ---------- Bausteine ----------
const eye = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${D}"/><circle cx="${x + r * .3}" cy="${y - r * .35}" r="${r * .38}" fill="#fff"/>`;
const nap = (x, y, s = 5) => `<path d="M${x - s} ${y} Q${x} ${y + s} ${x + s} ${y}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>`;
const joy = (x, y, s = 5) => `<path d="M${x - s} ${y + 2} Q${x} ${y - s} ${x + s} ${y + 2}" fill="none" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>`;
const mouth = (x, y, s = 3.6) => `<path d="M${x - s} ${y} Q${x} ${y + s * 1.2} ${x + s} ${y}" fill="none" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>`;
const cheek = (x, y, r = 4.4) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .66}" fill="#FF6FA8" opacity=".6"/>`;
const face = (x, y, w = 11, r = 4.2) => `${eye(x - w, y, r)}${eye(x + w, y, r)}${mouth(x, y + 3)}${cheek(x - w - 6, y + 7)}${cheek(x + w + 6, y + 7)}`;
const shine = (x, y, rx = 7, ry = 4, a = -35) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".75" transform="rotate(${a} ${x} ${y})"/>`;
const heart = (x, y, s) => `M${x} ${y + s * .9} C${x - s * 1.5} ${y - s * .1} ${x - s * .95} ${y - s * 1.05} ${x} ${y - s * .35} C${x + s * .95} ${y - s * 1.05} ${x + s * 1.5} ${y - s * .1} ${x} ${y + s * .9} Z`;
const spark = (x, y, s, c = '#FFD34E') => `<path d="M${x} ${y - s} Q${x + s * .18} ${y - s * .18} ${x + s} ${y} Q${x + s * .18} ${y + s * .18} ${x} ${y + s} Q${x - s * .18} ${y + s * .18} ${x - s} ${y} Q${x - s * .18} ${y - s * .18} ${x} ${y - s} Z" fill="${c}"/>`;

// Wollknäuel: Kugel mit gewickelten Fäden (Bündel aus Bögen in drei Richtungen)
function yarn(x, y, r, c, dark, line, light) {
  const P = (a) => [x + Math.cos(a * Math.PI / 180) * r, y + Math.sin(a * Math.PI / 180) * r];
  const f = (v) => v.toFixed(1);
  const cap = (d, h, k) => { const [ax, ay] = P(d - h), [bx, by] = P(d + h), q = d * Math.PI / 180, m = Math.cos(h * Math.PI / 180) * r + k * r; return `M${f(ax)} ${f(ay)} Q${f(x + Math.cos(q) * m)} ${f(y + Math.sin(q) * m)} ${f(bx)} ${f(by)}`; };
  const w = r * .085;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>
    <g fill="none" stroke="${light}" stroke-width="${f(w * 1.5)}"><path d="${cap(-112, 58, .26)} ${cap(62, 50, .2)}"/></g>
    <g fill="none" stroke="${line}" stroke-width="${f(w)}"><path d="${[68, 50, 36, 22].map((h) => cap(-112, h, .26)).join(' ')} ${[58, 42, 27].map((h) => cap(62, h, .2)).join(' ')} ${[27, 15].map((h) => cap(172, h, .12)).join(' ')}"/></g>
    <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${dark}" stroke-width="3"/>`;
}

export const ICONS = {
  // Wolle – Neun Leben
  'Neun Leben': {
    sil: `<circle cx="58" cy="68" r="32"/><ellipse cx="58" cy="24" rx="20" ry="7"/><path d="M34 90 Q22 104 34 105 Q44 106 50 101" fill="none" stroke-width="18"/><path d="${heart(91, 91, 16)}"/>`,
    art: `<path d="M34 90 Q22 104 34 105 Q44 106 50 101" fill="none" stroke="#C93A7E" stroke-width="7.5" stroke-linecap="round"/><path d="M34 90 Q22 104 34 105 Q44 106 50 101" fill="none" stroke="#FF9CC8" stroke-width="3" stroke-linecap="round"/>
      ${yarn(58, 68, 32, '#FF9CC8', '#C93A7E', '#DE5C98', '#FFC9E0')}
      ${face(58, 72)}
      <ellipse cx="58" cy="24" rx="18" ry="5.5" fill="none" stroke="#E39A12" stroke-width="7.5"/><ellipse cx="58" cy="24" rx="18" ry="5.5" fill="none" stroke="#FFDB5C" stroke-width="4"/>
      <path d="${heart(91, 91, 16)}" fill="#FF4F86" stroke="#B51D55" stroke-width="3" stroke-linejoin="round"/>
      <path d="M95.5 88 A4.6 4.6 0 1 0 91 92.4 Q95.5 92.4 95.5 88 Q95.8 96 89.5 98.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>`,
  },
  // Hälften – Wieder vereint
  'Wieder vereint': {
    sil: `<path d="M57 40 A31 31 0 0 0 57 102 Z"/><path d="M63 40 A31 31 0 0 1 63 102 Z"/><path d="M50 40 H70 V102 H50 Z"/><path d="${heart(60, 23, 12)}"/>`,
    art: `<path d="M58 40 A31 31 0 0 0 58 102 Q54 94 58 86 Q53 78 58 70 Q53 62 58 55 Q55 47 58 40 Z" fill="#F3C48B" stroke="#8F5524" stroke-width="3" stroke-linejoin="round"/>
      <path d="M62 40 A31 31 0 0 1 62 102 Q58 94 62 86 Q57 78 62 70 Q57 62 62 55 Q59 47 62 40 Z" fill="#FFB1D2" stroke="#C94C86" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#7A4320"><circle cx="44" cy="52" r="3.6"/><circle cx="35" cy="86" r="3"/><circle cx="48" cy="95" r="3.2"/></g>
      <g stroke-width="3.4" stroke-linecap="round"><path d="M73 50 l5 3" stroke="#fff"/><path d="M84 60 l1 5" stroke="#7CD6FF"/><path d="M82 87 l-5 3" stroke="#FFE36E"/><path d="M69 95 l5 -1" stroke="#fff"/></g>
      ${joy(38, 70, 4.5)}${joy(50, 70, 4.5)}${mouth(44, 75, 3)}${cheek(34, 77, 3.8)}
      ${joy(70, 70, 4.5)}${joy(82, 70, 4.5)}${mouth(76, 75, 3)}${cheek(87, 77, 3.8)}
      <path d="M50 86 Q60 91 70 86" fill="none" stroke="#8F5524" stroke-width="7.5" stroke-linecap="round"/><path d="M50 86 Q60 91 70 86" fill="none" stroke="#F3C48B" stroke-width="3.6" stroke-linecap="round"/>
      <path d="${heart(60, 23, 12)}" fill="#FF5C93" stroke="#C2255F" stroke-width="2.6" stroke-linejoin="round"/>${shine(54, 19, 3, 2)}`,
  },
  // Körbchen – Mitdenkendes Körbchen
  'Mitdenkendes Körbchen': {
    sil: `<path d="M22 54 H98 L89 98 Q88 103 82 103 H38 Q32 103 31 98 Z"/><rect x="17" y="47" width="86" height="15" rx="7.5"/><circle cx="60" cy="38" r="22"/>`,
    art: `${yarn(60, 38, 21, '#8FE0C4', '#2E8E6E', '#4DB592', '#C9F4E4')}
      <path d="M23 56 H97 L89 98 Q88 102 82 102 H38 Q32 102 31 98 Z" fill="#F0B271" stroke="#8A4F1F" stroke-width="3" stroke-linejoin="round"/>
      <g stroke="#D08C48" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M36 67 l1 9 M48 92 l1 7 M36 90 l1 7 M60 92 v7 M72 92 l-1 7 M84 90 l-1 7 M84 67 l-1 9"/></g>
      <rect x="18" y="48" width="84" height="13" rx="6.5" fill="#FFD29B" stroke="#8A4F1F" stroke-width="3"/>
      <g stroke="#D08C48" stroke-width="2.6" stroke-linecap="round"><path d="M31 52 l-4 5 M44 52 l-4 5 M57 52 l-4 5 M70 52 l-4 5 M83 52 l-4 5 M95 52 l-4 5"/></g>
      ${eye(47, 77, 4)}${eye(73, 77, 4)}
      <g fill="#D8F4FF" fill-opacity=".45" stroke="#2F8FE0" stroke-width="3.6"><circle cx="47" cy="77" r="10.5"/><circle cx="73" cy="77" r="10.5"/><path d="M57.5 76 Q60 73.5 62.5 76" fill="none"/></g>
      ${mouth(60, 87, 3.4)}${cheek(34, 86, 3.6)}${cheek(86, 86, 3.6)}`,
  },
  // Goldfisch – König Midas
  'König Midas': {
    sil: `<circle cx="60" cy="64" r="40"/><rect x="33" y="17" width="54" height="14" rx="7"/>`,
    art: `<circle cx="60" cy="64" r="39" fill="#E9FAFF" stroke="#4C9CCB" stroke-width="3"/>
      <path d="M23 53 Q32 47 41 53 T60 53 T79 53 T97 53 A38 38 0 1 1 23 53 Z" fill="#9FE2FF"/>
      <path d="M34 91 Q60 82 86 91 Q75 102 60 102 Q45 102 34 91 Z" fill="#FFE3A8"/>
      <circle cx="60" cy="64" r="39" fill="none" stroke="#4C9CCB" stroke-width="3"/>
      <rect x="34" y="18" width="52" height="12" rx="6" fill="#CDEFFF" stroke="#4C9CCB" stroke-width="3"/>
      <path d="M77 69 Q92 54 92 65 Q88 70 92 77 Q90 86 77 74 Z" fill="#FF9A2E" stroke="#C25E0B" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="56" cy="71" rx="25" ry="18.5" fill="#FFB547" stroke="#C25E0B" stroke-width="3"/>
      <path d="M59 87 Q66 86 69 80" fill="none" stroke="#FFDD9A" stroke-width="4" stroke-linecap="round"/>
      ${face(50, 71, 8.5, 3.8)}
      <path d="M66 74 Q75 69 75 77 Q70 81 66 78 Z" fill="#FF9A2E" stroke="#C25E0B" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M37 55 L34 38 L43.5 45 L51 33 L58.5 45 L68 38 L65 55 Q51 50 37 55 Z" fill="#FFE05A" stroke="#C28A00" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="51" cy="47" r="2.8" fill="#FF5C93"/>
      <path d="M29 74 Q27 60 33 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <circle cx="86" cy="46" r="3" fill="#fff" opacity=".85"/><circle cx="80" cy="39" r="2" fill="#fff" opacity=".85"/>`,
  },
  // Rosa – Seelenverwandt
  Seelenverwandt: {
    sil: `<path d="${heart(39, 48, 26)}"/><path d="${heart(82, 71, 25)}"/><path d="M36 74 Q34 104 58 101 Q74 98 80 96" fill="none" stroke-width="18"/>`,
    art: `<path d="M39 72 Q30 104 55 102 Q73 100 82 92" fill="none" stroke="#C2255F" stroke-width="5" stroke-linecap="round"/><path d="M39 72 Q30 104 55 102 Q73 100 82 92" fill="none" stroke="#FF6FA5" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${heart(39, 48, 26)}" fill="#FF7FB2" stroke="#C2255F" stroke-width="3" stroke-linejoin="round"/>
      <path d="${heart(82, 71, 25)}" fill="#FFC1DB" stroke="#D44C87" stroke-width="3" stroke-linejoin="round"/>
      ${shine(23, 37, 5.5, 3.4)}${shine(66, 60, 5, 3)}
      ${face(39, 48, 8.5, 3.7)}${joy(74, 71, 4.4)}${joy(90, 71, 4.4)}${mouth(82, 75, 3.2)}${cheek(68, 78, 3.8)}${cheek(96, 78, 3.8)}
      <g fill="#FFE05A" stroke="#C28A00" stroke-width="2.4" stroke-linejoin="round"><path d="M56 101 L43 93 V109 Z"/><path d="M56 101 L69 93 V109 Z"/><circle cx="56" cy="101" r="4"/></g>`,
  },
  // Blau – Orchester
  Orchester: {
    sil: `<circle cx="54" cy="66" r="34"/><circle cx="54" cy="27" r="9"/><path d="M82 70 L104 30" fill="none" stroke-width="18"/><path d="M27 22 h2" stroke-width="22"/>`,
    art: `<path d="M83 73 L104 31" stroke="#8A5A2A" stroke-width="6" stroke-linecap="round"/><path d="M83 73 L104 31" stroke="#FFF1D6" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="54" cy="27" r="7" fill="none" stroke="#2A74B8" stroke-width="7"/><circle cx="54" cy="27" r="7" fill="none" stroke="#8CD0FF" stroke-width="2.6"/>
      <circle cx="54" cy="66" r="33" fill="#8CD0FF" stroke="#2A74B8" stroke-width="3"/>
      <path d="M23 76 Q54 90 85 76 A33 33 0 0 1 23 76 Z" fill="#62B6F2"/>
      <circle cx="54" cy="66" r="33" fill="none" stroke="#2A74B8" stroke-width="3"/>
      ${shine(35, 47, 8, 4.5)}${face(54, 61)}
      <g fill="#3B2A63" stroke="#1F1440" stroke-width="2" stroke-linejoin="round"><path d="M54 82 L40 75 V90 Z"/><path d="M54 82 L68 75 V90 Z"/></g><circle cx="54" cy="82" r="4" fill="#FF7DBE" stroke="#1F1440" stroke-width="2"/>
      <circle cx="85" cy="70" r="7" fill="#fff" stroke="#2A74B8" stroke-width="2.6"/>
      <g fill="#8B5CFF"><ellipse cx="21" cy="28" rx="4.6" ry="3.6" transform="rotate(-20 21 28)"/><ellipse cx="34" cy="25" rx="4.6" ry="3.6" transform="rotate(-20 34 25)"/><path d="M23.6 27 V14 L38 11 V24 h-2.6 V16.5 L26 18.5 V27 Z"/></g>`,
  },
  // Knall – Knallbonbon
  Knallbonbon: {
    sil: `<circle cx="60" cy="68" r="28"/><path d="M34 68 L10 50 Q16 68 10 88 Z"/><path d="M86 68 L110 50 Q104 68 110 88 Z"/><path d="M60 40 Q62 24 76 24" fill="none" stroke-width="18"/><circle cx="80" cy="23" r="9"/>`,
    art: `<g stroke-width="3" stroke-linejoin="round"><path d="M36 68 L10 50 Q12 57 17 60 Q11 68 17 76 Q12 81 10 88 Z" fill="#FFD0E4" stroke="#C94C86"/><path d="M84 68 L110 50 Q108 57 103 60 Q109 68 103 76 Q108 81 110 88 Z" fill="#FFD0E4" stroke="#C94C86"/></g>
      <g stroke="#FF7FB2" stroke-width="3.4" stroke-linecap="round"><path d="M31 67 L20 62 M31 70 L20 74 M89 67 L100 62 M89 70 L100 74"/></g>
      <path d="M61 41 Q62 25 77 24" fill="none" stroke="#8A5A2A" stroke-width="5.5" stroke-linecap="round"/><path d="M61 41 Q62 25 77 24" fill="none" stroke="#FFE3B0" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="4 5"/>
      <circle cx="60" cy="68" r="28" fill="#A98BF5" stroke="#4B2E93" stroke-width="3"/>
      <path d="M37 53 Q40 83 47 92 M83 53 Q80 83 73 92" fill="none" stroke="#FFC1DB" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="68" r="28" fill="none" stroke="#4B2E93" stroke-width="3"/>
      <rect x="52" y="36" width="17" height="8.5" rx="3.5" fill="#7B5BD6" stroke="#4B2E93" stroke-width="3"/>
      ${shine(48, 51, 5.5, 3.2)}${eye(51, 68)}${eye(69, 68)}${cheek(46, 76, 4)}${cheek(74, 76, 4)}<ellipse cx="60" cy="75" rx="3.4" ry="4" fill="${D}"/><ellipse cx="60" cy="77" rx="2" ry="1.6" fill="#FF7FB2"/>
      ${spark(80, 23, 13, '#FF9A2E')}${spark(80, 23, 7.5, '#FFF08A')}`,
  },
  // Schwung – Geisterwolle
  Geisterwolle: {
    sil: `<path d="M31 88 V54 Q31 20 60 20 Q89 20 89 54 V88 Z"/><path d="M26 104 Q17 103 18 94 Q20 85 30 86 Q34 78 44 82 Q51 77 60 82 Q70 76 79 83 Q90 79 96 87 Q104 91 101 99 Q99 104 92 104 Z"/>`,
    art: `<path d="M32 92 V54 Q32 21 60 21 Q88 21 88 54 V92 Z" fill="#DDD2FF" stroke="#7A5FC9" stroke-width="3" stroke-linejoin="round"/>
      <g fill="none" stroke="#fff" stroke-width="4"><path d="M35 45 Q58 26 80 35"/><path d="M34 80 Q56 88 86 72"/></g>
      <g fill="none" stroke="#A78DEB" stroke-width="2.6"><path d="M33 49 Q56 29 82 38"/><path d="M36 39 Q53 24 74 28"/><path d="M33 76 Q58 84 87 66"/><path d="M34 84 Q60 91 87 77"/><path d="M84 42 Q80 50 88 58"/></g>
      <ellipse cx="33" cy="71" rx="6" ry="4.5" fill="#DDD2FF" stroke="#7A5FC9" stroke-width="2.8" transform="rotate(-28 33 71)"/><ellipse cx="87" cy="71" rx="6" ry="4.5" fill="#DDD2FF" stroke="#7A5FC9" stroke-width="2.8" transform="rotate(28 87 71)"/>
      ${eye(50, 56, 4.8)}${eye(70, 56, 4.8)}<ellipse cx="60" cy="64" rx="3" ry="3.8" fill="${D}"/>${cheek(43, 65)}${cheek(77, 65)}
      <path d="M26 104 Q17 103 18 94 Q20 85 30 86 Q34 78 44 82 Q51 77 60 82 Q70 76 79 83 Q90 79 96 87 Q104 91 101 99 Q99 104 92 104 Z" fill="#CDEBFF" stroke="#5A9FCE" stroke-width="3" stroke-linejoin="round"/>
      <path d="M31 93 Q37 88 43 91 M66 90 Q73 86 80 91" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  },
  // Oscar hilft – Mittagsschlaf
  Mittagsschlaf: {
    sil: `<path d="M20 70 Q20 62 28 62 H92 Q100 62 100 70 V100 Q100 104 96 104 H24 Q20 104 20 100 Z"/><path d="M27 66 Q24 40 34 36 L33 20 L46 28 Q60 26 72 32 Q98 34 98 58 L96 66 Z"/><path d="M84 18 h16" stroke-width="20"/>`,
    art: `<rect x="21" y="64" width="78" height="39" rx="7" fill="#F2A7C9" stroke="#8E2F62" stroke-width="3"/>
      <path d="M21 77 H99" stroke="#8E2F62" stroke-width="3"/><path d="M28 71 H92" stroke="#FFD5E7" stroke-width="3.6" stroke-linecap="round"/>
      <g fill="#FFDB5C" stroke="#A87400" stroke-width="2.6"><rect x="52" y="72" width="16" height="17" rx="5"/></g><path d="${heart(60, 80, 4)}" fill="#A87400"/>
      <path d="M88 60 Q106 62 103 76 Q101 86 94 82" fill="none" stroke="#1D1433" stroke-width="10" stroke-linecap="round"/><path d="M88 60 Q106 62 103 76 Q101 86 94 82" fill="none" stroke="#4A3A78" stroke-width="5" stroke-linecap="round"/>
      <path d="M48 66 Q48 34 74 34 Q97 35 97 57 Q97 66 90 66 Z" fill="#4A3A78" stroke="#1D1433" stroke-width="3" stroke-linejoin="round"/>
      <path d="M70 41 Q84 40 89 51" fill="none" stroke="#7B68B5" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M26 53 Q25 42 31 37 L31 21 L43 30 Q48 29 54 30 L66 21 L66 38 Q71 43 70 53 Q69 67 48 67 Q27 67 26 53 Z" fill="#4A3A78" stroke="#1D1433" stroke-width="3" stroke-linejoin="round"/>
      <path d="M34.5 28 L40 32 L35 36 Z M62.5 28 L57 32 L62 36 Z" fill="#FF9CC8"/>
      <g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M34 50 Q38 54 42 50"/><path d="M54 50 Q58 54 62 50"/></g>
      <g fill="none" stroke="#5CC8FF" stroke-width="3"><circle cx="38" cy="50" r="8"/><circle cx="58" cy="50" r="8"/><path d="M46 49 Q48 47 50 49"/></g>
      <path d="M46 57 h4 l-2 2.4 Z" fill="#FF9CC8"/>${cheek(31, 60, 3.6)}${cheek(65, 60, 3.6)}
      <g fill="none" stroke="#7C5CFF" stroke-linecap="round" stroke-linejoin="round"><path d="M80 26 h7 l-7 7 h7" stroke-width="3"/><path d="M92 12 h10 l-10 11 h10" stroke-width="3.6"/></g>`,
  },
  // Flüche – Gierige Pfoten
  'Gierige Pfoten': {
    sil: `<path d="M74 19 A42 42 0 1 0 100 80 Q74 88 66 62 Q59 36 74 19 Z"/><circle cx="86" cy="56" r="16"/><circle cx="102" cy="49" r="4"/><path d="M60 50 L80 45 L82 80 L66 80 Z"/>`,
    art: `<path d="M74 19 A42 42 0 1 0 100 80 Q74 88 66 62 Q59 36 74 19 Z" fill="#FFE38A" stroke="#B07A12" stroke-width="3" stroke-linejoin="round"/>
      <path d="M29 82 Q43 103 72 98" fill="none" stroke="#F5C04A" stroke-width="5" stroke-linecap="round"/>
      <g fill="#F5C04A"><circle cx="50" cy="31" r="4"/><circle cx="30" cy="49" r="3"/><circle cx="76" cy="90" r="3"/></g>
      <ellipse cx="28" cy="70" rx="9" ry="8" fill="#FFB0B8"/><ellipse cx="58" cy="72" rx="9.5" ry="8.5" fill="#FFB0B8"/>
      ${eye(33, 58, 4.6)}${eye(52, 58, 4.6)}<path d="M27 50 l9 3 M58 50 l-9 3" stroke="${D}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M37 69 Q43 74 49 69" fill="none" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/><path d="M45 71.5 l1.5 4 2.2 -4.6 Z" fill="#fff" stroke="${D}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M80 41 A16 16 0 1 0 102.5 60 Q97 61 96 55 Q89 55 90 48 Q83 47 84 40.5 Z" fill="#E2A25E" stroke="#7E461A" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#6B3714"><circle cx="79" cy="52" r="2.8"/><circle cx="86" cy="63" r="3"/><circle cx="77" cy="62" r="2.2"/></g>
      <circle cx="98" cy="46" r="2.4" fill="#E2A25E"/><circle cx="104" cy="51" r="1.8" fill="#E2A25E"/>
      <g fill="#8C6AE0" stroke="#3E2379" stroke-width="2.6"><ellipse cx="75" cy="72" rx="9" ry="7.5" transform="rotate(-25 75 72)"/></g><path d="M71 67 l2 3 M76 65.5 l1.5 3" stroke="#3E2379" stroke-width="2.2" stroke-linecap="round"/>`,
  },
};

// ---------- Rahmen (Seltenheit) + Aufkleber ----------
const FAMC = { wolle: ['#FFE0EE', '#4A1E48'], haelften: ['#FFEBD3', '#4A2B33'], korb: ['#DDF6EA', '#173F48'], gold: ['#D9F2FF', '#173B63'], rosa: ['#FFE3EC', '#56183F'], blau: ['#FFF3CF', '#40305A'], knall: ['#FFE9D6', '#4B2440'], physik: ['#E6F6FF', '#23356B'], oscar: ['#EAF7D9', '#2A3A52'], fluch: ['#E6DAFF', '#2C0F55'] };
let uid = 0;
// r: 0 gewöhnlich, 1 selten, 2 legendär, 3 verflucht · o.stack: ×2/×3 · o.hidden: noch nicht entdeckt
export function iconSVG(name, fam, r = 0, o = {}) {
  const I = ICONS[name], u = `ab${++uid}`, [hell, dunkel] = FAMC[fam];
  const bg = o.dark ? dunkel : hell;
  const line = [o.dark ? '#9C8AC9' : '#E3B7D0', '#3E9BF0', `url(#${u}g)`, '#7C4DFF'][r];
  const wing = `<path d="M8 34 Q-8 18 -18 24 Q-13 30 -15 37 Q-9 36 -8 43 Q-2 41 1 48 Q5 44 8 48 Z" fill="${o.dark ? '#B79CFF' : '#7C4DFF'}" stroke="#3E2379" stroke-width="2.4" stroke-linejoin="round"/>`;
  const deco = r === 1 ? [[14, 13, 9], [107, 108, 8], [108, 14, 5]].map(([x, y, s]) => `${spark(x, y, s + 3, '#fff')}${spark(x, y, s, '#3E9BF0')}`).join('')
    : r === 2 ? `<path d="M46 4 L49 -9 L55 -2 L60 -12 L65 -2 L71 -9 L74 4 Z" fill="#FFE05A" stroke="#B87A00" stroke-width="2.4" stroke-linejoin="round"/>${spark(15, 105, 10, '#fff')}${spark(15, 105, 7, '#F2A81D')}${spark(106, 15, 9, '#fff')}${spark(106, 15, 6, '#F2A81D')}` : '';
  return `<svg class="ab ab-r${r}" viewBox="-20 -14 160 148" role="img" aria-label="${o.hidden ? 'Noch nicht entdeckt' : name}">
    <defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE98A"/><stop offset=".45" stop-color="#F2A81D"/><stop offset=".6" stop-color="#FFF6CF"/><stop offset="1" stop-color="#E08A00"/></linearGradient>
    <clipPath id="${u}c"><rect x="4" y="4" width="112" height="112" rx="28"/></clipPath></defs>
    ${r === 3 ? `${wing}<g transform="translate(120 0) scale(-1 1)">${wing}</g>` : ''}
    <rect x="4" y="4" width="112" height="112" rx="28" fill="${bg}"/>
    <g clip-path="url(#${u}c)"><path d="M4 4 H116 V30 Q60 52 4 34 Z" fill="#fff" opacity="${o.dark ? .07 : .5}"/>${r === 2 ? `<path class="ab-shim" d="M-30 0 L-8 0 L-40 120 L-62 120 Z" fill="#fff" opacity=".45"/>` : ''}</g>
    <rect x="4" y="4" width="112" height="112" rx="28" fill="none" stroke="${line}" stroke-width="${r === 0 ? 4 : 5.5}"/>
    <g transform="translate(60 61) scale(.93) translate(-60 -62)">
      <g transform="translate(0 4)" fill="#1B0A35" stroke="#1B0A35" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity="${o.dark ? .45 : .16}">${I.sil}</g>
      <g fill="#fff" stroke="#fff" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">${I.sil}</g>
      ${o.hidden ? `<g fill="#8E7DB8" stroke="#8E7DB8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${I.sil}</g><path d="M50 54 Q50 43 60 43 Q71 43 71 53 Q71 60 60 65 V70 M60 81 v.5" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : I.art}
    </g>${deco}
    ${o.stack ? `<g transform="translate(97 103)"><path d="M-21 -11 H21 L16 0 L21 11 H-21 L-16 0 Z" fill="#FF4F9A" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/><path d="M-9 -4 l7 8 M-2 -4 l-7 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${o.stack === 2 ? '<path d="M3 -3 Q4 -6 7 -6 Q11 -5 9 -1 L3 5 H11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M3 -6 H10 L6 -1 Q11 -1 10 3 Q8 7 3 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'}</g>` : ''}
  </svg>`;
}
