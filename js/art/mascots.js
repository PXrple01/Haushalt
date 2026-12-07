// Maskottchen: Kiki (Einhorn, Baby-Theme) und Oscar Jesse (schwarzer Kater mit blauer Brille, Lila-Theme).
// Klasse no-glasses: Oscar ohne Brille (Stufe „Verspielt“ – ohne Brille sieht er nix).
// Stimmungen über data-mood: idle | happy | shock | sad | hide (Augen zuhalten) | cheer
//   dazu Oscars Launen: purr (schnurrt, Herzchen) | sulk (beleidigt, nur Oscar) | sleep (schläft nachts, Zzz)
// Die Gesichtsteile sind Gruppen, CSS (screens.css) blendet je nach Stimmung um.
// Oscars Geschenke (acc): kleine Bilder, die er trägt – Schleifchen, Hütchen, Umhang … (siehe garden-logic.js)

const PLUM = '#5E2350';
const f1 = (v) => +v.toFixed(1);
const heartP = (x, y, s) => `<path d="M${x} ${f1(y + s * 0.9)} C${f1(x - s * 1.25)} ${f1(y + s * 0.05)} ${f1(x - s * 0.6)} ${f1(y - s * 0.85)} ${x} ${f1(y - s * 0.2)} C${f1(x + s * 0.6)} ${f1(y - s * 0.85)} ${f1(x + s * 1.25)} ${f1(y + s * 0.05)} ${x} ${f1(y + s * 0.9)}Z"/>`;
const star4 = (x, y, r, c) => `<path d="M${x} ${y - r} L${f1(x + r * 0.28)} ${f1(y - r * 0.28)} L${x + r} ${y} L${f1(x + r * 0.28)} ${f1(y + r * 0.28)} L${x} ${y + r} L${f1(x - r * 0.28)} ${f1(y + r * 0.28)} L${x - r} ${y} L${f1(x - r * 0.28)} ${f1(y - r * 0.28)}Z" fill="${c}"/>`;
const star5 = (x, y, R, c, stroke = '') => {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI * i) / 5 - Math.PI / 2, k = i % 2 ? R * 0.45 : R; return `${f1(x + Math.cos(a) * k)},${f1(y + Math.sin(a) * k)}`; }).join(' ');
  return `<polygon points="${pts}" fill="${c}"${stroke ? ` stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"` : ''}/>`;
};
const bloom = (x, y, c) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y - 3.4}" r="3.3" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.3" fill="#FFE27A"/>`;
// Schlaf-Zzz (beide Maskottchen)
const ZZZ = `<g class="m-zzz" fill="none" stroke="#9B7BFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M146 54 h9 l-9 10 h9"/><path d="M162 34 h12 l-12 13 h12"/><path d="M180 10 h15 l-15 17 h15"/></g>`;

// Oscars Geschenke. back: hinter dem Körper. box: Ausschnitt fürs kleine Vorschaubild.
const ACC = {
  schleife: { box: '44 20 40 40', svg: `<g transform="translate(64 40) rotate(-24)">
    <path d="M0 0 L-14 -9 Q-18 0 -14 9 Z M0 0 L14 -9 Q18 0 14 9 Z" fill="#FF7EB8" stroke="#D94F92" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-2 2 L-6 14 M2 2 L6 14" stroke="#FF7EB8" stroke-width="3" stroke-linecap="round"/>
    <circle r="4.2" fill="#FFB3D9" stroke="#D94F92" stroke-width="2"/></g>` },
  wolle: { box: '118 164 56 40', svg: `<path d="M147 190 Q134 199 124 193" fill="none" stroke="#FF8CC6" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="157" cy="184" r="12" fill="#FF8CC6" stroke="#D94F92" stroke-width="2.2"/>
    <path d="M148 177 Q159 185 152 195 M155 173 Q168 181 163 195 M146 186 Q156 179 168 182" fill="none" stroke="#FFD0E6" stroke-width="1.8" stroke-linecap="round"/>` },
  fliege: { box: '78 128 44 40', svg: `<path d="M100 149 L83 139 Q79.5 149 83 159 Z M100 149 L117 139 Q120.5 149 117 159 Z" fill="#FF5D8F" stroke="#B8235A" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="94.5" y="143.5" width="11" height="11" rx="3.4" fill="#FF8CB0" stroke="#B8235A" stroke-width="2"/>` },
  huetchen: { box: '80 2 52 62', svg: `<g transform="rotate(12 104 57)">
    <path d="M87 58 L104 13 L121 58 Z" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M93.5 44 L114.5 44 M98 31 L110 31" stroke="#FF6FB5" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="104" cy="12" r="5.4" fill="#FF6FB5" stroke="#D94F92" stroke-width="2"/></g>` },
  maus: { box: '24 166 48 34', svg: `<path d="M53 190 Q62 197 69 190" fill="none" stroke="#FF8CC6" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="42" cy="187" rx="12.5" ry="8.5" fill="#D2CAE3" stroke="#8B7FA8" stroke-width="2.2"/>
    <circle cx="39" cy="178.5" r="5" fill="#ECE6F6" stroke="#8B7FA8" stroke-width="2"/><circle cx="39" cy="178.5" r="2.2" fill="#FFB3D9"/>
    <circle cx="34" cy="185" r="1.5" fill="#3A2A55"/><circle cx="29.8" cy="188.4" r="2" fill="#FF8CC6"/>` },
  schal: { box: '54 126 94 64', svg: `<path d="M64 138 Q100 160 136 138" fill="none" stroke="#FF7A8A" stroke-width="13" stroke-linecap="round"/>
    <path d="M64 138 Q100 160 136 138" fill="none" stroke="#FFD0D6" stroke-width="13" stroke-dasharray="4 8"/>
    <path d="M75 146 L68 176 L81 178.5 L85 150 Z" fill="#FF7A8A" stroke="#D94F5E" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M69 177 l-.6 5.5 M73.4 177.8 l-.4 5.5 M77.6 178.5 l0 5.5" stroke="#FF7A8A" stroke-width="2.2" stroke-linecap="round"/>` },
  kranz: { box: '60 36 80 34', svg: `<path d="M66 66 Q100 42 134 66" fill="none" stroke="#5DB36F" stroke-width="3.2" stroke-linecap="round"/>
    ${bloom(70, 61, '#FF9DCB')}${bloom(85, 53, '#FFF6B8')}${bloom(100, 50, '#9FD3FF')}${bloom(115, 53, '#FF9DCB')}${bloom(130, 61, '#C9B2FF')}` },
  umhang: { back: true, box: '36 128 128 80', svg: `<path d="M70 135 Q100 148 130 135 L160 193 Q100 208 40 193 Z" fill="#E8456B" stroke="#B02A4D" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M72 140 L52 188 M128 140 L148 188" stroke="#FF8FA8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>` },
  glitzer: { box: '10 6 48 72', svg: `${star4(28, 62, 8, '#FFE27A')}${star4(42, 22, 5.5, '#C9B2FF')}${star4(176, 70, 6.5, '#FF9DCB')}${star4(18, 128, 5, '#9FF0FF')}${star4(186, 140, 5, '#FFE27A')}` },
  zauberhut: { box: '62 -4 76 72', svg: `<g transform="rotate(-6 100 58)">
    <path d="M80 57 L95 9 Q99 1 108 6 L116 13 Q107 11 105 18 L120 57 Z" fill="#6E4CF0" stroke="#3A22A8" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="58" rx="34" ry="7.5" fill="#5B3FD9" stroke="#3A22A8" stroke-width="2.4"/>
    <path d="M82.5 49 Q100 55 117.5 49" fill="none" stroke="#FFD36E" stroke-width="5"/>
    ${star5(101, 33, 6.5, '#FFD36E')}${star4(93, 21, 3.4, '#9FF0FF')}${star4(110, 42, 2.8, '#FF9DCB')}</g>` },
  medaille: { box: '82 140 36 46', svg: `<path d="M89 146 L97.5 165 M111 146 L102.5 165" stroke="#5AA2FF" stroke-width="5.4" stroke-linecap="round"/>
    <circle cx="100" cy="172" r="10" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.4"/>${star5(100, 172.5, 5.6, '#E8B23A')}` },
  krone: { box: '68 18 64 52', svg: `<path d="M78 61 L75 33 L89 46 L100 24 L111 46 L125 33 L122 61 Q100 67 78 61 Z" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="100" cy="24" r="3.6" fill="#FF6FB5"/><circle cx="75" cy="33" r="3.2" fill="#47E5FF"/><circle cx="125" cy="33" r="3.2" fill="#47E5FF"/>
    <circle cx="100" cy="54" r="4" fill="#FF6FB5" stroke="#E0A23A" stroke-width="1.6"/>` },
};
const NECK = ['fliege', 'schal', 'medaille'];
const accG = (a) => `<g class="acc acc-${a}">${ACC[a].svg}</g>`;
// Kleines Bild eines Geschenks (für die Liste im Garten)
export const giftArt = (id, cls = '') => (ACC[id] ? `<svg class="gift-art ${cls}" viewBox="${ACC[id].box}" aria-hidden="true">${ACC[id].svg}</svg>` : '');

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

function kuro(uid) {
  return `
  <defs>
    <radialGradient id="${uid}-eye" cx=".5" cy=".5" r=".6">
      <stop offset="0" stop-color="#E6FDFF"/><stop offset=".55" stop-color="#6FF3FF"/><stop offset="1" stop-color="#2BB8E6"/>
    </radialGradient>
    <filter id="${uid}-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g class="m-tail">
    <path d="M136 176 C178 176 186 136 160 116" fill="none" stroke="#7C4DFF" stroke-width="21" stroke-linecap="round"/>
    <path d="M136 176 C178 176 186 136 160 116" fill="none" stroke="#1E1140" stroke-width="15" stroke-linecap="round"/>
    <circle cx="160" cy="116" r="5" fill="#47E5FF" filter="url(#${uid}-glow)"/>
  </g>
  <ellipse cx="100" cy="160" rx="42" ry="33" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
  <path d="M136 146 Q144 160 136 178" fill="none" stroke="#47E5FF" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
  <g class="m-legs">
    <ellipse cx="83" cy="189" rx="13" ry="8.5" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
    <ellipse cx="117" cy="189" rx="13" ry="8.5" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
  </g>
  <g class="m-ears">
    <path d="M55 82 L58 32 L92 58 Z" fill="#1E1140" stroke="#7C4DFF" stroke-width="3" stroke-linejoin="round"/>
    <path d="M62 70 L63 46 L80 59 Z" fill="#FF6FB5" opacity=".55"/>
    <path d="M145 82 L142 32 L108 58 Z" fill="#1E1140" stroke="#7C4DFF" stroke-width="3" stroke-linejoin="round"/>
    <path d="M138 70 L137 46 L120 59 Z" fill="#FF6FB5" opacity=".55"/>
  </g>
  <ellipse cx="100" cy="99" rx="55" ry="46" fill="#1E1140" stroke="#7C4DFF" stroke-width="3"/>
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
// kind: 'kiki' | 'kuro' (oder nach Theme: 'baby' → kiki, 'lila' → kuro)
// o.acc: Geschenke, die Oscar trägt (Liste von IDs). o.base: Grundlaune, zu der setMood zurückkehrt (sonst idle).
export function mascot(kind, mood = 'idle', cls = '', o = {}) {
  const k = kind === 'baby' ? 'kiki' : kind === 'lila' ? 'kuro' : kind;
  const id = `m${++n}`;
  const label = k === 'kiki' ? 'Kiki, das Einhorn' : 'Oscar Jesse, der Kater mit Brille';
  const acc = k === 'kuro' ? (o.acc || []).filter((a) => ACC[a]) : [];
  const back = acc.filter((a) => ACC[a].back).map(accG).join('');
  const front = acc.filter((a) => !ACC[a].back).map(accG).join('');
  const neck = acc.some((a) => NECK.includes(a)) ? ' acc-neck' : '';
  return `<svg class="masc ${k}${neck} ${cls}" data-mood="${mood}"${o.base ? ` data-base="${o.base}"` : ''} viewBox="0 0 200 200" role="img" aria-label="${label}">${back}${k === 'kiki' ? kiki(id) : kuro(id)}${front}</svg>`;
}

// Laune wechseln; mit ms nur kurz, danach zurück zur Grundlaune (data-base, sonst idle)
export function setMood(node, mood, ms = 0) {
  if (!node) return;
  node.dataset.mood = mood;
  clearTimeout(node._moodT);
  if (ms) node._moodT = setTimeout(() => { node.dataset.mood = node.dataset.base || 'idle'; }, ms);
}
