// Figuren für „Herzchen versenken“ – waagerecht gezeichnet (viewBox Länge×100 × 100), senkrecht werden sie gedreht.
const PL = '#5E2350';

const ART = {
  einhorn: `
    <g class="pa-tail">
      <circle cx="44" cy="46" r="15" fill="#FFA6D2" stroke="#F07DB9" stroke-width="3"/>
      <circle cx="30" cy="62" r="12" fill="#C9B2FF" stroke="#A88BF0" stroke-width="3"/>
      <circle cx="26" cy="38" r="10" fill="#9FDCFF" stroke="#72C2F0" stroke-width="3"/>
      <circle cx="40" cy="76" r="9" fill="#A8F0D0" stroke="#74D9AE" stroke-width="3"/>
    </g>
    <g class="pa-legs" fill="#fff" stroke="${PL}" stroke-width="3">
      <rect x="96" y="70" width="22" height="22" rx="10"/><rect x="146" y="72" width="22" height="20" rx="10"/>
      <rect x="226" y="72" width="22" height="20" rx="10"/><rect x="272" y="70" width="22" height="22" rx="10"/>
    </g>
    <path d="M98 84h18v2a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7zM274 84h18v2a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="#FFB8DB"/>
    <ellipse cx="192" cy="60" rx="132" ry="29" fill="#fff" stroke="${PL}" stroke-width="3"/>
    <ellipse cx="200" cy="72" rx="96" ry="11" fill="#F3EAFF" opacity=".9"/>
    <path d="M150 58 l-6 -6 a4 4 0 0 1 6 -5 a4 4 0 0 1 6 5 z M206 50 l-5 -5 a3.4 3.4 0 0 1 5 -4.2 a3.4 3.4 0 0 1 5 4.2 z M238 62 l-5 -5 a3.4 3.4 0 0 1 5 -4.2 a3.4 3.4 0 0 1 5 4.2 z" fill="#FF9DCB"/>
    <path d="M118 52 l2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 z M182 66 l1.6 -4.6 1.6 4.6 4.6 1.6 -4.6 1.6 -1.6 4.6 -1.6 -4.6 -4.6 -1.6 z" fill="#C9B2FF"/>
    <g class="pa-mane">
      <circle cx="292" cy="34" r="13" fill="#FFA6D2" stroke="#F07DB9" stroke-width="3"/>
      <circle cx="281" cy="50" r="11" fill="#C9B2FF" stroke="#A88BF0" stroke-width="3"/>
      <circle cx="276" cy="66" r="9" fill="#9FDCFF" stroke="#72C2F0" stroke-width="3"/>
    </g>
    <path d="M314 22 L322 2 L336 22 Z" fill="#fff" stroke="${PL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M318 18 L322 8 L329 18 Z" fill="#FFC2E0"/>
    <circle cx="334" cy="46" r="32" fill="#fff" stroke="${PL}" stroke-width="3"/>
    <ellipse cx="364" cy="56" rx="24" ry="17" fill="#FFF0F7" stroke="${PL}" stroke-width="3"/>
    <circle cx="372" cy="52" r="2.6" fill="#E879B5"/><circle cx="366" cy="60" r="2.2" fill="#E879B5"/>
    <path class="pa-horn" d="M330 16 L352 -6 L346 20 Z" fill="#FFD966" stroke="${PL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M336 12 L345 9 M340 5 L347 3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
    <path class="pa-eye" d="M326 44 Q333 37 340 44" fill="none" stroke="#3A1030" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="346" cy="58" rx="7" ry="4" fill="#FF8CC6" opacity=".6"/>`,
  wolke: `
    <defs><linearGradient id="pw-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#E9DDFF"/></linearGradient></defs>
    <path d="M52 86 A30 30 0 0 1 46 30 A40 40 0 0 1 120 14 A44 44 0 0 1 202 22 A34 34 0 0 1 262 46 A26 26 0 0 1 250 86 Z" fill="url(#pw-g)" stroke="#B79CFF" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse class="pa-eye" cx="128" cy="56" rx="5" ry="6.5" fill="#5E2350"/><ellipse class="pa-eye" cx="172" cy="56" rx="5" ry="6.5" fill="#5E2350"/>
    <circle cx="130" cy="53" r="1.8" fill="#fff"/><circle cx="174" cy="53" r="1.8" fill="#fff"/>
    <path d="M141 66 Q150 74 159 66" fill="none" stroke="#5E2350" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="112" cy="68" rx="9" ry="5" fill="#FF9DCB" opacity=".7"/><ellipse cx="188" cy="68" rx="9" ry="5" fill="#FF9DCB" opacity=".7"/>`,
  katze: `
    <path class="pa-tail" d="M54 74 C20 74 14 40 34 32" fill="none" stroke="${PL}" stroke-width="16" stroke-linecap="round"/>
    <path class="pa-tail" d="M54 74 C20 74 14 40 34 32" fill="none" stroke="#C9B8F0" stroke-width="10" stroke-linecap="round"/>
    <ellipse cx="140" cy="62" rx="98" ry="29" fill="#C9B8F0" stroke="${PL}" stroke-width="3"/>
    <path d="M96 40 q6 10 0 18 M124 36 q6 12 0 22 M152 38 q6 10 0 20" fill="none" stroke="#9D86DC" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="150" cy="80" rx="60" ry="9" fill="#E6DCFF" opacity=".9"/>
    <path d="M222 30 L226 2 L246 20 Z M268 20 L286 2 L290 30 Z" fill="#C9B8F0" stroke="${PL}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M228 22 L230 10 L239 18 Z M275 18 L283 10 L284 22 Z" fill="#FFB8DB"/>
    <ellipse cx="256" cy="50" rx="38" ry="32" fill="#C9B8F0" stroke="${PL}" stroke-width="3"/>
    <path class="pa-eye" d="M236 48 Q242 42 248 48 M264 48 Q270 42 276 48" fill="none" stroke="#3A1030" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M252 58 L260 58 L256 63 Z" fill="#FF6FB5"/>
    <path d="M249 66 Q252.5 70 256 66 Q259.5 70 263 66" fill="none" stroke="#3A1030" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M226 60 L206 56 M226 66 L208 70 M286 60 L300 56 M286 66 L298 70" stroke="#7B6AB0" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="236" cy="62" rx="6" ry="3.6" fill="#FF8CC6" opacity=".6"/><ellipse cx="276" cy="62" rx="6" ry="3.6" fill="#FF8CC6" opacity=".6"/>`,
  herz: `
    <path d="M62 88 L56 82 C30 60 16 48 16 32 C16 20 26 12 37 12 C45 12 52 16 56 22 C60 16 67 12 75 12 C86 12 96 20 96 32 C96 48 82 60 62 82 Z" fill="#FF6FB1" stroke="#C72A78" stroke-width="3"/>
    <path d="M142 90 L136 84 C110 62 96 50 96 34 C96 22 106 14 117 14 C125 14 132 18 136 24 C140 18 147 14 155 14 C166 14 176 22 176 34 C176 50 162 62 142 84 Z" fill="#B79CFF" stroke="#7B4FD6" stroke-width="3"/>
    <ellipse cx="38" cy="28" rx="10" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 38 28)"/>
    <ellipse cx="118" cy="30" rx="10" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 118 30)"/>
    <path class="pa-crack" d="M62 22 L56 40 L66 52 L58 70" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0"/>`,
  stern: `
    <defs><linearGradient id="ps-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9B2FF" stop-opacity="0"/><stop offset=".6" stop-color="#FFB3D9"/><stop offset="1" stop-color="#FFE27A"/></linearGradient></defs>
    <path class="pa-trail" d="M8 46 Q70 30 128 42 L128 58 Q70 70 8 54 Z" fill="url(#ps-g)" opacity=".95"/>
    <path d="M30 40 Q80 34 120 44 M36 60 Q84 66 120 56" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    <path d="M156 8 L167 33 L194 35 L173 52 L180 79 L156 64 L132 79 L139 52 L118 35 L145 33 Z" fill="#FFD966" stroke="#E9A21F" stroke-width="3.4" stroke-linejoin="round"/>
    <path class="pa-eye" d="M147 44 Q151 40 155 44 M159 44 Q163 40 167 44" fill="none" stroke="#5A3B00" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M151 52 Q156 57 161 52" fill="none" stroke="#5A3B00" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="143" cy="52" rx="4.5" ry="2.8" fill="#FF8CC6" opacity=".7"/><ellipse cx="169" cy="52" rx="4.5" ry="2.8" fill="#FF8CC6" opacity=".7"/>`,
};

// ---------- Kurvige Figuren (Grundausrichtung, 100 Einheiten pro Feld) ----------
const RAINBOW = ['#FF6B8B', '#FFA45C', '#FFD54D', '#7BE08F', '#5CC8FF', '#9B7BFF'];
const arch = (d) => {
  const L = 50 - d, T = 50 - d, R = 250 + d, r = 34 + d;
  return `M${L} 198 V${T + r} Q${L} ${T} ${L + r} ${T} H${R - r} Q${R} ${T} ${R} ${T + r} V198`;
};
// Bogen: Felder (0,0) (1,0) (2,0) und darunter (0,1) (2,1)
ART.regenbogen = `
  <g fill="none" stroke-linecap="butt" stroke-linejoin="round">
    ${RAINBOW.map((c, i) => `<path d="${arch(30 - i * 12)}" stroke="${c}" stroke-width="12.5"/>`).join('')}
  </g>
  <path d="${arch(37)}" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>
  <g class="pa-cloud">
    <path d="M14 196 A16 16 0 0 1 16 166 A22 22 0 0 1 56 156 A20 20 0 0 1 90 172 A14 14 0 0 1 86 196 Z" fill="#fff" stroke="#C9B2FF" stroke-width="3" stroke-linejoin="round"/>
    <path d="M214 196 A16 16 0 0 1 216 166 A22 22 0 0 1 256 156 A20 20 0 0 1 290 172 A14 14 0 0 1 286 196 Z" fill="#fff" stroke="#C9B2FF" stroke-width="3" stroke-linejoin="round"/>
  </g>
  <path class="pa-eye" d="M40 178 Q45 173 50 178 M60 178 Q65 173 70 178" fill="none" stroke="${PL}" stroke-width="3" stroke-linecap="round"/>
  <path d="M50 186 Q55 190 60 186" fill="none" stroke="${PL}" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="34" cy="186" rx="5" ry="3" fill="#FF9DCB" opacity=".7"/><ellipse cx="76" cy="186" rx="5" ry="3" fill="#FF9DCB" opacity=".7"/>
  <path class="pa-spark" d="M150 26 l3 -8 3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 z M112 66 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 z M190 70 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 z" fill="#fff"/>`;

// S-Kurve: Felder (0,0) (1,0) (1,1) (2,1) – Schwanz links oben, Kopf rechts unten
const SNAKE = 'M12 50 H108 Q150 50 150 92 V108 Q150 150 192 150 H232';
ART.schlange = `
  <path d="M14 50 L-2 30 L6 50 L-2 70 Z" fill="#2FB39C" stroke="#1E6F62" stroke-width="3" stroke-linejoin="round"/>
  <path d="${SNAKE}" fill="none" stroke="#1E6F62" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${SNAKE}" fill="none" stroke="#3FD0B4" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${SNAKE}" fill="none" stroke="#B7F5E6" stroke-width="16" stroke-linecap="round" stroke-dasharray="3 15" opacity=".95"/>
  <path d="M60 24 l8 -12 8 12 M100 24 l8 -12 8 12 M178 124 l8 -12 8 12" fill="#FF9DCB" stroke="#E86FA8" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="256" cy="150" rx="42" ry="36" fill="#3FD0B4" stroke="#1E6F62" stroke-width="4"/>
  <path d="M236 118 L230 100 L248 112 Z M264 114 L270 96 L278 116 Z" fill="#FFD54D" stroke="#C9971A" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="282" cy="160" rx="16" ry="12" fill="#B7F5E6"/>
  <circle cx="286" cy="157" r="2.4" fill="#1E6F62"/>
  <path class="pa-eye" d="M244 144 Q251 136 258 144 M262 144 Q269 136 276 144" fill="none" stroke="#163C36" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M262 168 Q270 175 278 168" fill="none" stroke="#163C36" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="240" cy="160" rx="7" ry="4" fill="#FF8CC6" opacity=".65"/>`;

// L-Form: Felder (0,0) (1,0) (2,0) (2,1) – Kopf links, Schwanz unten rechts
const RAUPE_SEG = [[96, 52], [142, 50], [188, 52], [232, 60], [252, 100], [252, 146]];
ART.raupe = `
  <g stroke="${PL}" stroke-width="3" stroke-linecap="round">
    ${RAUPE_SEG.slice(0, 4).map(([x, y]) => `<path d="M${x - 8} ${y + 26} l-4 12 M${x + 8} ${y + 26} l4 12"/>`).join('')}
  </g>
  ${RAUPE_SEG.slice().reverse().map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 0 ? 26 : 31}" fill="${i % 2 ? '#8EE06A' : '#B6F07E'}" stroke="#4E9B35" stroke-width="3.5"/>`).join('')}
  ${RAUPE_SEG.map(([x, y], i) => `<circle cx="${x - 6}" cy="${y - 10}" r="5" fill="${i % 2 ? '#FFB3D9' : '#FFE27A'}"/>`).join('')}
  <path d="M30 22 Q20 4 8 6 M52 20 Q58 2 72 4" fill="none" stroke="${PL}" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="8" cy="6" r="6" fill="#FF6FB1"/><circle cx="72" cy="4" r="6" fill="#FF6FB1"/>
  <circle cx="44" cy="54" r="38" fill="#B6F07E" stroke="#4E9B35" stroke-width="4"/>
  <path class="pa-eye" d="M26 50 Q32 43 38 50 M50 50 Q56 43 62 50" fill="none" stroke="#2D4A1C" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M34 64 Q44 74 54 64" fill="none" stroke="#2D4A1C" stroke-width="3.2" stroke-linecap="round"/>
  <ellipse cx="22" cy="64" rx="6" ry="4" fill="#FF8CC6" opacity=".7"/><ellipse cx="66" cy="64" rx="6" ry="4" fill="#FF8CC6" opacity=".7"/>`;


// ---------- Mit Lücken (nur auf den belegten Feldern gezeichnet, damit andere Figuren in die Lücken passen) ----------
const paw = (cx, cy, c, d) => `<g transform="translate(${cx} ${cy}) rotate(-45)">
    <ellipse cx="0" cy="12" rx="22" ry="19" fill="${c}" stroke="${d}" stroke-width="3.5"/>
    <ellipse cx="-24" cy="-12" rx="9" ry="11" fill="${c}" stroke="${d}" stroke-width="3"/>
    <ellipse cx="-8" cy="-26" rx="9" ry="11" fill="${c}" stroke="${d}" stroke-width="3"/>
    <ellipse cx="10" cy="-26" rx="9" ry="11" fill="${c}" stroke="${d}" stroke-width="3"/>
    <ellipse cx="26" cy="-12" rx="9" ry="11" fill="${c}" stroke="${d}" stroke-width="3"/>
    <ellipse cx="-6" cy="6" rx="7" ry="4" fill="#fff" opacity=".55"/>
  </g>`;
ART.pfote = [0, 1, 2, 3].map((i) => paw(i * 100 + 50, i * 100 + 50, i % 2 ? '#C9B2FF' : '#FF9DCB', i % 2 ? '#7B4FD6' : '#C72A78')).join('')
  + `<path class="pa-eye" d="M332 346 Q338 340 344 346 M354 346 Q360 340 366 346" fill="none" stroke="${PL}" stroke-width="3" stroke-linecap="round"/>`;

const star5 = (cx, cy, r, fill, stroke) => {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`; }).join(' ');
  return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>`;
};
const SB = [[50, 150], [150, 50], [250, 150], [350, 50]];
ART.sternbild = `
  <path d="M${SB.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#FFE27A" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".9"/>
  ${SB.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="40" fill="#FFE27A" opacity=".18"/>${star5(x, y, i === 3 ? 42 : 36, i % 2 ? '#FFD966' : '#FFE9A3', '#E9A21F')}`).join('')}
  <path class="pa-eye" d="M340 50 Q345 45 350 50 M354 50 Q359 45 364 50" fill="none" stroke="#5A3B00" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M346 60 Q352 65 358 60" fill="none" stroke="#5A3B00" stroke-width="2.6" stroke-linecap="round"/>
  <path class="pa-spark" d="M100 100 l2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 z M300 100 l2 -6 2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 z" fill="#fff"/>`;

const bubble = (cx, cy, r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#pb-g${i})" stroke="#7FC8F5" stroke-width="3"/>
  <path d="M${cx - r * .55} ${cy - r * .2} A${r * .6} ${r * .6} 0 0 1 ${cx - r * .1} ${cy - r * .62}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
  <circle cx="${cx + r * .42}" cy="${cy + r * .4}" r="${r * .09}" fill="#fff" opacity=".8"/>`;
ART.blasen = `
  <defs>${[0, 1, 2].map((i) => `<radialGradient id="pb-g${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="${['#D9F1FF', '#F3E2FF', '#FFE3F1'][i]}" stop-opacity=".75"/><stop offset="1" stop-color="${['#9FDCFF', '#C9B2FF', '#FFB3D9'][i]}" stop-opacity=".9"/></radialGradient>`).join('')}</defs>
  ${bubble(50, 50, 42, 0)}${bubble(150, 150, 44, 1)}${bubble(250, 50, 38, 2)}
  <path class="pa-eye" d="M134 148 Q140 141 146 148 M154 148 Q160 141 166 148" fill="none" stroke="${PL}" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M143 160 Q150 166 157 160" fill="none" stroke="${PL}" stroke-width="2.8" stroke-linecap="round"/>
  <ellipse cx="128" cy="160" rx="6" ry="3.5" fill="#FF8CC6" opacity=".65"/><ellipse cx="172" cy="160" rx="6" ry="3.5" fill="#FF8CC6" opacity=".65"/>`;

// ---------- Winzlinge (ein Feld) ----------
ART.kaefer = `
  <circle cx="50" cy="22" r="16" fill="#3A1030"/>
  <path d="M42 10 Q36 -2 28 0 M58 10 Q64 -2 72 0" fill="none" stroke="#3A1030" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="50" cy="58" rx="38" ry="36" fill="#FF4F6E" stroke="#B5193A" stroke-width="3.5"/>
  <path d="M50 24 V94" stroke="#3A1030" stroke-width="3"/>
  <circle cx="32" cy="48" r="7" fill="#3A1030"/><circle cx="68" cy="48" r="7" fill="#3A1030"/><circle cx="34" cy="74" r="6" fill="#3A1030"/><circle cx="66" cy="74" r="6" fill="#3A1030"/>
  <path class="pa-eye" d="M42 22 Q45 18 48 22 M52 22 Q55 18 58 22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="34" cy="38" rx="8" ry="4" fill="#fff" opacity=".5" transform="rotate(-30 34 38)"/>`;
ART.muschel = `
  <path d="M50 92 L14 52 Q10 14 50 8 Q90 14 86 52 Z" fill="#FFCFE3" stroke="#E86FA8" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M50 90 L30 20 M50 90 L50 10 M50 90 L70 20 M50 90 L18 42 M50 90 L82 42" stroke="#F49BC4" stroke-width="3" stroke-linecap="round"/>
  <path d="M38 92 Q50 82 62 92 Z" fill="#FFCFE3" stroke="#E86FA8" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="50" cy="62" r="9" fill="#fff" stroke="#C9B2FF" stroke-width="2.5"/>
  <circle cx="47" cy="59" r="3" fill="#fff"/>`;
ART.bonbon = `
  <path d="M24 50 L4 32 L8 50 L4 68 Z M76 50 L96 32 L92 50 L96 68 Z" fill="#9FDCFF" stroke="#4FA3D9" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="50" cy="50" r="28" fill="#fff" stroke="#E86FA8" stroke-width="3.5"/>
  <path d="M30 32 Q50 50 34 70 M50 22 Q66 46 50 78 M70 32 Q54 52 68 68" fill="none" stroke="#FF6FB1" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="40" cy="36" rx="7" ry="4" fill="#fff" opacity=".8" transform="rotate(-30 40 36)"/>`;


// ======================================================================
// Weitere Designs für die eigene Flotte (vor allem Tiere). Gleiche Regeln: 100 Einheiten pro Feld,
// gezeichnet in der Grundausrichtung aus logic.js; bei Figuren mit Lücken nur auf den belegten Feldern.
// ======================================================================
const eyes = (x1, x2, y, s = 6, c = '#3A1030', w = 3.4) => `<path class="pa-eye" d="M${x1 - s} ${y} Q${x1} ${y - s * 1.1} ${x1 + s} ${y} M${x2 - s} ${y} Q${x2} ${y - s * 1.1} ${x2 + s} ${y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const eye1 = (x, y, s = 6, c = '#3A1030', w = 3.4) => `<path class="pa-eye" d="M${x - s} ${y} Q${x} ${y - s * 1.1} ${x + s} ${y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const smile = (x, y, s = 7, c = '#3A1030', w = 3) => `<path d="M${x - s} ${y} Q${x} ${y + s * .9} ${x + s} ${y}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const blush = (x, y, rx = 7, ry = 4, o = .65) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8CC6" opacity="${o}"/>`;

// ---------- Gerade ----------
ART.igel = `
  <ellipse cx="64" cy="91" rx="11" ry="6" fill="#8A5A36"/><ellipse cx="132" cy="91" rx="11" ry="6" fill="#8A5A36"/>
  <ellipse cx="100" cy="72" rx="80" ry="20" fill="#F6DDB8" stroke="#5C3A1E" stroke-width="3"/>
  <path d="M16 76 Q10 46 34 30 L38 12 L52 26 L62 4 L74 22 L88 0 L98 20 L112 2 L120 22 L136 8 L140 28 L154 20 L154 40 Q162 56 156 76 Z" fill="#A9774E" stroke="#5C3A1E" stroke-width="3" stroke-linejoin="round"/>
  <path d="M40 40 l8 -10 M64 34 l6 -12 M88 30 l6 -12 M112 32 l6 -12 M134 38 l8 -10 M52 56 l8 -10 M78 52 l6 -12 M104 50 l6 -12 M128 56 l8 -10" stroke="#7A4E2C" stroke-width="3" stroke-linecap="round"/>
  <circle cx="92" cy="12" r="11" fill="#FF6B7A" stroke="#C93A52" stroke-width="2.5"/><path d="M92 2 q2 -6 8 -6" fill="none" stroke="#5C3A1E" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="102" cy="-3" rx="6" ry="3" fill="#7BD66B"/>
  <path d="M146 36 Q186 38 196 62 Q186 82 150 82 Z" fill="#F6DDB8" stroke="#5C3A1E" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="194" cy="61" r="6.5" fill="#3A1E10"/>
  ${eye1(168, 54, 6)}${blush(172, 68)}
  <path d="M176 72 Q182 76 188 72" fill="none" stroke="#3A1030" stroke-width="2.6" stroke-linecap="round"/>`;

ART.axolotl = `
  <path d="M70 48 Q30 36 4 56 Q30 80 70 70 Z" fill="#FFD1E3" stroke="#D9578F" stroke-width="3" stroke-linejoin="round"/>
  <path d="M60 36 Q130 18 200 34" fill="none" stroke="#FFD1E3" stroke-width="12" stroke-linecap="round"/>
  <g fill="#FFB3D1" stroke="#D9578F" stroke-width="3"><ellipse cx="96" cy="86" rx="10" ry="8"/><ellipse cx="176" cy="86" rx="10" ry="8"/></g>
  <ellipse cx="134" cy="58" rx="86" ry="25" fill="#FFB3D1" stroke="#D9578F" stroke-width="3"/>
  <ellipse cx="140" cy="70" rx="60" ry="8" fill="#FFE3EE"/>
  <g stroke="#FF6FA5" stroke-width="7" stroke-linecap="round" fill="none"><path d="M206 26 L190 4"/><path d="M200 36 L176 22"/><path d="M204 70 L184 86"/></g>
  <g fill="#FF6FA5"><circle cx="190" cy="4" r="6"/><circle cx="176" cy="22" r="6"/><circle cx="184" cy="86" r="6"/><circle cx="197" cy="14" r="4"/><circle cx="188" cy="29" r="4"/><circle cx="194" cy="79" r="4"/></g>
  <ellipse cx="246" cy="52" rx="50" ry="36" fill="#FFB3D1" stroke="#D9578F" stroke-width="3"/>
  <circle cx="236" cy="44" r="5" fill="#3A1030"/><circle cx="268" cy="44" r="5" fill="#3A1030"/><circle cx="238" cy="42" r="1.8" fill="#fff"/><circle cx="270" cy="42" r="1.8" fill="#fff"/>
  <path d="M236 60 Q252 72 268 60" fill="none" stroke="#3A1030" stroke-width="3" stroke-linecap="round"/>
  ${blush(222, 58)}${blush(282, 58)}`;

ART.reh = `
  <g fill="#B07745" stroke="#6E4322" stroke-width="2.5"><rect x="64" y="58" width="11" height="38" rx="5"/><rect x="88" y="60" width="11" height="36" rx="5"/><rect x="170" y="58" width="11" height="38" rx="5"/><rect x="192" y="60" width="11" height="36" rx="5"/></g>
  <g fill="#4A2C14"><rect x="63" y="90" width="13" height="7" rx="3"/><rect x="87" y="90" width="13" height="7" rx="3"/><rect x="169" y="90" width="13" height="7" rx="3"/><rect x="191" y="90" width="13" height="7" rx="3"/></g>
  <ellipse cx="44" cy="40" rx="11" ry="9" fill="#fff" stroke="#6E4322" stroke-width="2.5"/>
  <ellipse cx="132" cy="50" rx="86" ry="22" fill="#C98B55" stroke="#6E4322" stroke-width="3"/>
  <ellipse cx="132" cy="62" rx="62" ry="8" fill="#F2D6B3"/>
  <g fill="#FFF4E4"><circle cx="96" cy="40" r="4.5"/><circle cx="118" cy="34" r="4"/><circle cx="140" cy="40" r="4.5"/><circle cx="162" cy="34" r="4"/><circle cx="108" cy="50" r="3.5"/><circle cx="152" cy="50" r="3.5"/></g>
  <path d="M196 44 Q214 28 226 14" fill="none" stroke="#6E4322" stroke-width="27" stroke-linecap="round"/>
  <path d="M196 44 Q214 28 226 14" fill="none" stroke="#C98B55" stroke-width="21" stroke-linecap="round"/>
  <ellipse cx="218" cy="-2" rx="9" ry="17" fill="#C98B55" stroke="#6E4322" stroke-width="2.5" transform="rotate(-30 218 -2)"/>
  <ellipse cx="218" cy="-2" rx="4" ry="10" fill="#FFC9DE" transform="rotate(-30 218 -2)"/>
  <ellipse cx="246" cy="24" rx="32" ry="24" fill="#C98B55" stroke="#6E4322" stroke-width="3"/>
  <path d="M262 18 Q290 24 292 40 Q288 50 268 48 Z" fill="#E2B184" stroke="#6E4322" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="288" cy="37" rx="6" ry="5" fill="#3A1E10"/>
  <ellipse cx="258" cy="-6" rx="8" ry="15" fill="#C98B55" stroke="#6E4322" stroke-width="2.5" transform="rotate(20 258 -6)"/>
  ${eye1(244, 22, 5.5)}${blush(238, 34, 6, 3.6)}`;

ART.dackel = `
  <path d="M74 46 Q44 40 30 18" fill="none" stroke="#6B3416" stroke-width="13" stroke-linecap="round"/>
  <path d="M74 46 Q44 40 30 18" fill="none" stroke="#B5622F" stroke-width="7" stroke-linecap="round"/>
  <g fill="#B5622F" stroke="#6B3416" stroke-width="2.5"><rect x="88" y="66" width="20" height="28" rx="9"/><rect x="124" y="68" width="20" height="26" rx="9"/><rect x="258" y="68" width="20" height="26" rx="9"/><rect x="290" y="66" width="20" height="28" rx="9"/></g>
  <rect x="66" y="30" width="248" height="46" rx="23" fill="#B5622F" stroke="#6B3416" stroke-width="3"/>
  <ellipse cx="192" cy="66" rx="100" ry="8" fill="#D88A52"/>
  <path d="M300 30 V76" stroke="#FF5F86" stroke-width="10"/><path d="M308 80 l-5 -5 a3.4 3.4 0 0 1 5 -4.2 a3.4 3.4 0 0 1 5 4.2 z" fill="#FFD54D" stroke="#C9971A" stroke-width="1.5"/>
  <circle cx="334" cy="38" r="32" fill="#B5622F" stroke="#6B3416" stroke-width="3"/>
  <ellipse cx="368" cy="52" rx="28" ry="17" fill="#D88A52" stroke="#6B3416" stroke-width="3"/>
  <circle cx="392" cy="47" r="7" fill="#2A1408"/>
  <path d="M366 62 Q374 68 384 62" fill="none" stroke="#2A1408" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="318" cy="50" rx="13" ry="27" fill="#7A3B17" stroke="#6B3416" stroke-width="2.5" transform="rotate(14 318 50)"/>
  ${eye1(344, 32, 6)}${blush(350, 46, 6, 3.6)}`;

ART.krokodil = `
  <g fill="#6CC25C" stroke="#3E8B37" stroke-width="2.5"><ellipse cx="118" cy="84" rx="12" ry="9"/><ellipse cx="160" cy="86" rx="12" ry="9"/><ellipse cx="248" cy="86" rx="12" ry="9"/><ellipse cx="288" cy="84" rx="12" ry="9"/></g>
  <path d="M4 62 Q60 42 120 38 L300 34 Q334 26 356 40 L392 48 Q400 62 388 70 L300 78 Q200 84 120 80 Q60 76 4 62 Z" fill="#7BD66B" stroke="#3E8B37" stroke-width="3" stroke-linejoin="round"/>
  <path d="M40 62 Q120 70 300 70" fill="none" stroke="#CFF5B8" stroke-width="9" stroke-linecap="round"/>
  <g fill="#5DB44E">${[60, 92, 124, 156, 188, 220, 252, 284].map((x, i) => `<path d="M${x - 10} ${40 - i * .3} q10 -${10 + (i % 2) * 3} 20 0 z"/>`).join('')}</g>
  <path d="M318 62 Q352 68 392 58" fill="none" stroke="#2C5E27" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M340 64 l4 8 4 -7 M358 64 l4 8 4 -8 M376 61 l4 7 3 -8" fill="#fff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="386" cy="48" r="2.6" fill="#2C5E27"/>
  <circle cx="320" cy="30" r="14" fill="#7BD66B" stroke="#3E8B37" stroke-width="3"/><circle cx="346" cy="28" r="13" fill="#7BD66B" stroke="#3E8B37" stroke-width="3"/>
  ${eyes(320, 346, 31, 5.5, '#1F3F1B')}${blush(332, 52, 7, 4)}`;

// ---------- Quadrat (2×2) ----------
ART.panda = `
  <ellipse cx="54" cy="176" rx="26" ry="20" fill="#2B2B3A"/><ellipse cx="146" cy="176" rx="26" ry="20" fill="#2B2B3A"/>
  <ellipse cx="54" cy="180" rx="12" ry="9" fill="#FFC2DA"/><ellipse cx="146" cy="180" rx="12" ry="9" fill="#FFC2DA"/>
  <ellipse cx="100" cy="142" rx="68" ry="50" fill="#fff" stroke="#2B2B3A" stroke-width="4"/>
  <path d="M150 100 L178 196" stroke="#5BBF4E" stroke-width="11" stroke-linecap="round"/>
  <path d="M157 124 l4 -3 M165 152 l4 -3" stroke="#3E8B37" stroke-width="3"/>
  <path d="M168 112 q22 -10 26 4 q-14 8 -26 -4 z M172 160 q22 -4 22 12 q-16 4 -22 -12 z" fill="#7BD66B" stroke="#3E8B37" stroke-width="2"/>
  <ellipse cx="54" cy="136" rx="20" ry="28" fill="#2B2B3A" transform="rotate(-24 54 136)"/>
  <ellipse cx="150" cy="134" rx="20" ry="28" fill="#2B2B3A" transform="rotate(24 150 134)"/>
  <circle cx="48" cy="24" r="21" fill="#2B2B3A"/><circle cx="152" cy="24" r="21" fill="#2B2B3A"/>
  <circle cx="48" cy="24" r="9" fill="#5A5A70"/><circle cx="152" cy="24" r="9" fill="#5A5A70"/>
  <ellipse cx="100" cy="66" rx="60" ry="52" fill="#fff" stroke="#2B2B3A" stroke-width="4"/>
  <ellipse cx="74" cy="66" rx="15" ry="19" fill="#2B2B3A" transform="rotate(30 74 66)"/><ellipse cx="126" cy="66" rx="15" ry="19" fill="#2B2B3A" transform="rotate(-30 126 66)"/>
  <circle cx="77" cy="63" r="5.5" fill="#fff"/><circle cx="123" cy="63" r="5.5" fill="#fff"/>
  <ellipse cx="100" cy="86" rx="8" ry="5.5" fill="#2B2B3A"/>
  <path d="M90 96 Q95 102 100 96 Q105 102 110 96" fill="none" stroke="#2B2B3A" stroke-width="3" stroke-linecap="round"/>
  ${blush(60, 90, 9, 5)}${blush(140, 90, 9, 5)}`;

ART.eule = `
  <path d="M6 184 Q100 176 196 186" fill="none" stroke="#8A5A36" stroke-width="12" stroke-linecap="round"/>
  <path d="M150 180 q14 -16 30 -10 q-10 14 -30 10 z" fill="#7BD66B" stroke="#3E8B37" stroke-width="2"/>
  <path d="M38 34 L46 4 L74 26 Z M162 34 L154 4 L126 26 Z" fill="#9A7BEA" stroke="#5B3DB8" stroke-width="3" stroke-linejoin="round"/>
  <path d="M100 20 C150 20 180 60 178 112 C176 156 146 180 100 180 C54 180 24 156 22 112 C20 60 50 20 100 20 Z" fill="#B79CFF" stroke="#5B3DB8" stroke-width="4"/>
  <path d="M100 98 C134 98 148 124 144 150 C140 170 124 176 100 176 C76 176 60 170 56 150 C52 124 66 98 100 98 Z" fill="#F3EAFF"/>
  <path d="M80 124 q6 6 12 0 M108 124 q6 6 12 0 M70 146 q6 6 12 0 M94 146 q6 6 12 0 M118 146 q6 6 12 0" fill="none" stroke="#C9B2FF" stroke-width="3" stroke-linecap="round"/>
  <path d="M26 110 Q8 132 30 162 Q46 140 40 110 Z M174 110 Q192 132 170 162 Q154 140 160 110 Z" fill="#9A7BEA" stroke="#5B3DB8" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="70" cy="70" r="27" fill="#fff" stroke="#5B3DB8" stroke-width="3.5"/><circle cx="130" cy="70" r="27" fill="#fff" stroke="#5B3DB8" stroke-width="3.5"/>
  <circle cx="74" cy="72" r="13" fill="#2E1A5C"/><circle cx="126" cy="72" r="13" fill="#2E1A5C"/><circle cx="78" cy="67" r="4.5" fill="#fff"/><circle cx="130" cy="67" r="4.5" fill="#fff"/>
  <path d="M92 92 L108 92 L100 106 Z" fill="#FFB84D" stroke="#D98A12" stroke-width="2.5" stroke-linejoin="round"/>
  <g fill="#FFB84D" stroke="#D98A12" stroke-width="2"><path d="M70 174 l-6 10 M78 176 v10 M86 174 l6 10" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M114 174 l-6 10 M122 176 v10 M130 174 l6 10" fill="none" stroke-width="5" stroke-linecap="round"/></g>
  ${blush(46, 100, 8, 4.5)}${blush(154, 100, 8, 4.5)}`;

ART.frosch = `
  <path d="M76 20 L80 2 L92 14 L100 0 L108 14 L120 2 L124 20 Z" fill="#FFD54D" stroke="#C9971A" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="100" cy="4" r="3.5" fill="#FF6FB1"/>
  <ellipse cx="100" cy="128" rx="88" ry="60" fill="#8EDC6A" stroke="#3E8B37" stroke-width="4"/>
  <ellipse cx="100" cy="150" rx="56" ry="34" fill="#D6F7C2"/>
  <circle cx="56" cy="60" r="32" fill="#8EDC6A" stroke="#3E8B37" stroke-width="4"/><circle cx="144" cy="60" r="32" fill="#8EDC6A" stroke="#3E8B37" stroke-width="4"/>
  <circle cx="56" cy="60" r="20" fill="#fff"/><circle cx="144" cy="60" r="20" fill="#fff"/>
  <circle cx="60" cy="62" r="10" fill="#1F3F1B"/><circle cx="140" cy="62" r="10" fill="#1F3F1B"/><circle cx="63" cy="58" r="3.5" fill="#fff"/><circle cx="143" cy="58" r="3.5" fill="#fff"/>
  <path d="M54 112 Q100 146 146 112" fill="none" stroke="#1F3F1B" stroke-width="4" stroke-linecap="round"/>
  <path d="M90 126 Q100 140 110 126 Z" fill="#FF8CB8"/>
  ${blush(40, 116, 11, 6)}${blush(160, 116, 11, 6)}
  <g fill="#8EDC6A" stroke="#3E8B37" stroke-width="3"><ellipse cx="46" cy="184" rx="22" ry="10"/><ellipse cx="154" cy="184" rx="22" ry="10"/></g>
  <path d="M30 186 v-6 M42 188 v-7 M54 186 v-6 M146 186 v-6 M158 188 v-7 M170 186 v-6" stroke="#3E8B37" stroke-width="2.5" stroke-linecap="round"/>`;

// ---------- Bogen ∩: Felder (0,0) (1,0) (2,0) und darunter (0,1) (2,1) ----------
const ARC = 'M50 186 V112 Q50 52 110 52 H190 Q250 52 250 112 V146';
ART.delfin = `
  <path d="M30 120 q-8 -10 -2 -18 M276 124 q10 -8 6 -18" fill="none" stroke="#9FDCFF" stroke-width="4" stroke-linecap="round"/>
  <g fill="#9FDCFF"><circle cx="22" cy="130" r="5"/><circle cx="34" cy="98" r="4"/><circle cx="282" cy="96" r="4"/><circle cx="292" cy="118" r="5"/></g>
  <path d="M140 30 Q156 0 182 16 Q170 22 168 34 Z" fill="#6AB8E6" stroke="#2F6E9A" stroke-width="3" stroke-linejoin="round"/>
  <path d="${ARC}" fill="none" stroke="#2F6E9A" stroke-width="62" stroke-linecap="round"/>
  <path d="${ARC}" fill="none" stroke="#7EC8F0" stroke-width="55" stroke-linecap="round"/>
  <path d="M70 186 V114 Q70 72 110 72 H190 Q230 72 230 112" fill="none" stroke="#DDF2FF" stroke-width="14" stroke-linecap="round"/>
  <path d="M50 176 L18 198 Q36 200 50 192 Q64 200 82 198 Z" fill="#6AB8E6" stroke="#2F6E9A" stroke-width="3" stroke-linejoin="round"/>
  <path d="M72 106 q24 6 28 26 q-20 -2 -28 -26 z" fill="#6AB8E6" stroke="#2F6E9A" stroke-width="2.5"/>
  <circle cx="250" cy="150" r="36" fill="#7EC8F0" stroke="#2F6E9A" stroke-width="3.5"/>
  <ellipse cx="250" cy="186" rx="15" ry="13" fill="#DDF2FF" stroke="#2F6E9A" stroke-width="3"/>
  ${eyes(236, 264, 150, 6, '#163C56')}
  ${smile(250, 166, 8, '#163C56')}${blush(226, 164, 6, 3.6)}${blush(274, 164, 6, 3.6)}`;

ART.fuchs = `
  <path d="${ARC}" fill="none" stroke="#A84E14" stroke-width="58" stroke-linecap="round"/>
  <path d="${ARC}" fill="none" stroke="#FF9A4D" stroke-width="51" stroke-linecap="round"/>
  <path d="M68 112 Q68 72 110 72 H190" fill="none" stroke="#FFE1C2" stroke-width="12" stroke-linecap="round" opacity=".9"/>
  <ellipse cx="50" cy="168" rx="30" ry="32" fill="#FF9A4D" stroke="#A84E14" stroke-width="3.5"/>
  <path d="M24 176 Q50 210 76 176 Q62 186 50 184 Q38 186 24 176 Z" fill="#fff" stroke="#A84E14" stroke-width="3" stroke-linejoin="round"/>
  <path d="M40 150 q10 8 20 0 M38 166 q12 8 24 0" fill="none" stroke="#E0762B" stroke-width="3" stroke-linecap="round"/>
  <path d="M220 126 L200 98 L238 116 Z M280 126 L300 98 L262 116 Z" fill="#FF9A4D" stroke="#A84E14" stroke-width="3" stroke-linejoin="round"/>
  <path d="M222 120 L210 106 L230 116 Z M278 120 L290 106 L270 116 Z" fill="#3A1E10"/>
  <circle cx="250" cy="150" r="34" fill="#FF9A4D" stroke="#A84E14" stroke-width="3.5"/>
  <path d="M222 156 Q236 170 250 194 Q264 170 278 156 Q264 166 250 164 Q236 166 222 156 Z" fill="#fff" stroke="#A84E14" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="250" cy="192" rx="7" ry="5.5" fill="#2A1408"/>
  ${eyes(236, 264, 148, 6, '#2A1408')}${blush(228, 164, 6, 3.6)}${blush(272, 164, 6, 3.6)}
  <g fill="#fff" stroke="#A84E14" stroke-width="2.5"><ellipse cx="214" cy="188" rx="10" ry="8"/><ellipse cx="286" cy="188" rx="10" ry="8"/></g>`;

// ---------- S-Kurve: Felder (0,0) (1,0) (1,1) (2,1) ----------
ART.drache = `
  <path d="M18 50 L-2 26 L4 50 L-2 74 Z" fill="#FFD54D" stroke="#C9971A" stroke-width="3" stroke-linejoin="round"/>
  <g fill="#FFD54D" stroke="#C9971A" stroke-width="2.5" stroke-linejoin="round">${[[40, 20], [76, 20], [112, 22], [166, 96], [200, 120]].map(([x, y]) => `<path d="M${x - 12} ${y + 8} L${x} ${y - 12} L${x + 12} ${y + 8} Z"/>`).join('')}</g>
  <path d="${SNAKE}" fill="none" stroke="#A3203A" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${SNAKE}" fill="none" stroke="#FF5F6E" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${SNAKE}" fill="none" stroke="#FFD54D" stroke-width="14" stroke-linecap="round" stroke-dasharray="10 10" opacity=".95"/>
  <path d="M226 116 Q218 92 230 80 M234 112 Q232 96 244 88 M274 112 Q278 92 268 80 M266 110 Q262 96 254 88" fill="none" stroke="#FFD54D" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="256" cy="150" rx="42" ry="36" fill="#FF5F6E" stroke="#A3203A" stroke-width="4"/>
  <ellipse cx="282" cy="162" rx="17" ry="13" fill="#FFB0A8"/>
  <circle cx="284" cy="158" r="2.6" fill="#A3203A"/><circle cx="292" cy="162" r="2.6" fill="#A3203A"/>
  <path d="M276 172 Q300 184 296 198 M252 176 Q236 192 244 200" fill="none" stroke="#FFD54D" stroke-width="3.5" stroke-linecap="round"/>
  ${eyes(242, 266, 144, 6, '#4A0E18')}
  <path d="M260 168 Q268 174 276 168" fill="none" stroke="#4A0E18" stroke-width="3" stroke-linecap="round"/>${blush(236, 160)}`;

ART.otter = `
  <path d="M60 50 Q30 52 4 40" fill="none" stroke="#6E4322" stroke-width="26" stroke-linecap="round"/>
  <path d="M60 50 Q30 52 4 40" fill="none" stroke="#A86F45" stroke-width="20" stroke-linecap="round"/>
  <path d="${SNAKE}" fill="none" stroke="#6E4322" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${SNAKE}" fill="none" stroke="#A86F45" stroke-width="49" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M40 60 H108 Q138 60 138 92 V108 Q138 160 192 160" fill="none" stroke="#E8C49A" stroke-width="14" stroke-linecap="round" opacity=".9"/>
  <g fill="#A86F45" stroke="#6E4322" stroke-width="2.5"><ellipse cx="72" cy="84" rx="12" ry="9"/><ellipse cx="190" cy="186" rx="12" ry="9"/></g>
  <circle cx="226" cy="116" r="10" fill="#A86F45" stroke="#6E4322" stroke-width="3"/><circle cx="286" cy="116" r="10" fill="#A86F45" stroke="#6E4322" stroke-width="3"/>
  <ellipse cx="256" cy="150" rx="40" ry="36" fill="#A86F45" stroke="#6E4322" stroke-width="4"/>
  <ellipse cx="256" cy="164" rx="24" ry="17" fill="#F2DCC0"/>
  <ellipse cx="256" cy="156" rx="7" ry="5" fill="#2A1408"/>
  <path d="M226 160 L206 156 M226 166 L208 170 M286 160 L304 156 M286 166 L302 170" stroke="#6E4322" stroke-width="2" stroke-linecap="round"/>
  ${eyes(240, 272, 142, 6, '#2A1408')}
  <path d="M248 168 Q252 172 256 168 Q260 172 264 168" fill="none" stroke="#2A1408" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M244 196 Q256 178 268 196 Z" fill="#FFB3D9" stroke="#E86FA8" stroke-width="2.5" stroke-linejoin="round"/>
  ${blush(230, 166, 6, 3.6)}${blush(282, 166, 6, 3.6)}`;

// ---------- L-Form ----------
// Giraffe: Felder (0,0) (0,1) (0,2) (1,2) – Kopf oben links, Körper unten
ART.giraffe = `
  <path d="M188 222 Q198 240 192 258" fill="none" stroke="#C98A1A" stroke-width="4" stroke-linecap="round"/><ellipse cx="192" cy="262" rx="6" ry="9" fill="#8A4F1E"/>
  <g fill="#FFD36B" stroke="#C98A1A" stroke-width="2.5"><rect x="34" y="246" width="13" height="48" rx="6"/><rect x="62" y="248" width="13" height="46" rx="6"/><rect x="140" y="248" width="13" height="46" rx="6"/><rect x="166" y="246" width="13" height="48" rx="6"/></g>
  <g fill="#8A4F1E"><rect x="33" y="288" width="15" height="8" rx="3"/><rect x="61" y="288" width="15" height="8" rx="3"/><rect x="139" y="288" width="15" height="8" rx="3"/><rect x="165" y="288" width="15" height="8" rx="3"/></g>
  <ellipse cx="108" cy="236" rx="86" ry="34" fill="#FFD36B" stroke="#C98A1A" stroke-width="3.5"/>
  <path d="M48 236 Q42 140 50 60" fill="none" stroke="#C98A1A" stroke-width="40" stroke-linecap="round"/>
  <path d="M48 236 Q42 140 50 60" fill="none" stroke="#FFD36B" stroke-width="33" stroke-linecap="round"/>
  <path d="M68 210 Q62 140 68 70" fill="none" stroke="#B5622F" stroke-width="7" stroke-linecap="round" stroke-dasharray="10 6"/>
  <g fill="#E0964F" opacity=".9"><path d="M38 100 q10 -8 16 4 q-4 10 -14 6 z"/><path d="M40 150 q12 -6 16 6 q-6 10 -16 4 z"/><path d="M36 196 q12 -6 16 6 q-6 10 -16 4 z"/><path d="M90 222 q14 -8 22 4 q-6 12 -20 8 z"/><path d="M130 236 q12 -10 22 2 q-4 12 -18 10 z"/><path d="M160 214 q10 -6 16 4 q-4 8 -14 6 z"/><path d="M104 252 q10 -6 16 4 q-4 8 -14 6 z"/></g>
  <path d="M40 18 L38 2 M62 18 L66 2" stroke="#C98A1A" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="2" r="6" fill="#8A4F1E"/><circle cx="66" cy="2" r="6" fill="#8A4F1E"/>
  <ellipse cx="80" cy="30" rx="14" ry="7" fill="#FFD36B" stroke="#C98A1A" stroke-width="2.5" transform="rotate(-20 80 30)"/>
  <ellipse cx="52" cy="48" rx="36" ry="28" fill="#FFD36B" stroke="#C98A1A" stroke-width="3.5"/>
  <ellipse cx="26" cy="60" rx="20" ry="16" fill="#FFE9B0" stroke="#C98A1A" stroke-width="2.5"/>
  <circle cx="18" cy="56" r="2.6" fill="#8A4F1E"/><circle cx="28" cy="56" r="2.6" fill="#8A4F1E"/>
  <path d="M16 68 Q24 74 32 68" fill="none" stroke="#5A3B00" stroke-width="2.6" stroke-linecap="round"/>
  ${eye1(56, 42, 6, '#5A3B00')}${blush(66, 56, 6, 3.6)}`;

// Faultier: Felder (0,0) (1,0) (2,0) (2,1) – Ast oben, Faultier hängt rechts darunter
ART.faultier = `
  <path d="M4 40 Q150 30 296 42" fill="none" stroke="#6E4322" stroke-width="18" stroke-linecap="round"/>
  <path d="M4 40 Q150 30 296 42" fill="none" stroke="#9A6A42" stroke-width="11" stroke-linecap="round"/>
  <g fill="#7BD66B" stroke="#3E8B37" stroke-width="2.5"><path d="M40 36 q-6 -26 16 -30 q4 22 -16 30 z"/><path d="M90 34 q14 24 -6 34 q-10 -20 6 -34 z"/><path d="M138 32 q-4 -26 18 -28 q2 22 -18 28 z"/><path d="M178 36 q14 22 -4 32 q-12 -18 4 -32 z"/></g>
  <g fill="#FFB3D9" stroke="#E86FA8" stroke-width="2"><circle cx="66" cy="26" r="6"/><circle cx="160" cy="48" r="5"/></g>
  <path d="M222 42 Q216 80 228 110 M278 42 Q284 80 272 110" fill="none" stroke="#7A6048" stroke-width="22" stroke-linecap="round"/>
  <path d="M222 42 Q216 80 228 110 M278 42 Q284 80 272 110" fill="none" stroke="#B59A7A" stroke-width="16" stroke-linecap="round"/>
  <path d="M214 36 q8 -6 16 0 M270 36 q8 -6 16 0" fill="none" stroke="#5A4634" stroke-width="3.5" stroke-linecap="round"/>
  <ellipse cx="250" cy="150" rx="44" ry="44" fill="#B59A7A" stroke="#7A6048" stroke-width="4"/>
  <ellipse cx="250" cy="142" rx="34" ry="26" fill="#F0DFC4"/>
  <ellipse cx="234" cy="142" rx="12" ry="8" fill="#6B4F36" transform="rotate(20 234 142)"/><ellipse cx="266" cy="142" rx="12" ry="8" fill="#6B4F36" transform="rotate(-20 266 142)"/>
  ${eyes(234, 266, 144, 5, '#fff', 3)}
  <ellipse cx="250" cy="154" rx="6" ry="4" fill="#3A2A1C"/>
  ${smile(250, 160, 7, '#3A2A1C', 2.8)}${blush(226, 158, 6, 3.6)}${blush(274, 158, 6, 3.6)}
  <ellipse cx="250" cy="184" rx="22" ry="10" fill="#A3876A"/>`;

// ---------- Mit Lücken ----------
// Entenfamilie: schräg – Mama vorne, drei Küken hinterher
const duck = (cx, cy, s, body, beak = '#FF9A3D') => `<g transform="translate(${cx} ${cy}) scale(${s})">
    <ellipse cx="0" cy="30" rx="40" ry="10" fill="#9FDCFF" opacity=".7"/>
    <path d="M-30 14 Q-34 -8 -8 -10 Q20 -14 34 4 Q40 -8 44 2 Q40 26 6 28 Q-26 30 -30 14 Z" fill="${body}" stroke="#C9971A" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M8 6 q14 -4 18 8 q-12 4 -18 -8 z" fill="#fff" opacity=".6"/>
    <circle cx="-16" cy="-20" r="19" fill="${body}" stroke="#C9971A" stroke-width="3.5"/>
    <path d="M-34 -18 Q-50 -16 -46 -8 Q-40 -6 -32 -10 Z" fill="${beak}" stroke="#D9761A" stroke-width="2.5" stroke-linejoin="round"/>
    <path class="pa-eye" d="M-26 -24 Q-21 -29 -16 -24" fill="none" stroke="#3A1030" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse cx="-12" cy="-12" rx="5" ry="3" fill="#FF8CC6" opacity=".7"/>
  </g>`;
ART.enten = duck(54, 52, 1.12, '#FFF3C4') + duck(154, 154, .98, '#FFE066') + duck(254, 254, .94, '#FFE066') + duck(354, 354, .9, '#FFE066')
  + `<path d="M24 18 q4 -14 14 -12" fill="none" stroke="#FF6FB1" stroke-width="5" stroke-linecap="round"/>`;

// Glühwürmchen: schräg, mit leuchtendem Hinterteil
const fly = (cx, cy, r) => `<g transform="translate(${cx} ${cy}) rotate(${r}) scale(1.25)">
    <circle cx="-12" cy="10" r="34" fill="url(#pg-g)"/>
    <ellipse cx="6" cy="-16" rx="20" ry="11" fill="#fff" opacity=".75" stroke="#B9A6F0" stroke-width="2" transform="rotate(-30 6 -16)"/>
    <ellipse cx="-12" cy="-16" rx="18" ry="10" fill="#fff" opacity=".75" stroke="#B9A6F0" stroke-width="2" transform="rotate(30 -12 -16)"/>
    <ellipse cx="-14" cy="12" rx="17" ry="14" fill="#FFE97A" stroke="#E9B21F" stroke-width="3"/>
    <ellipse cx="6" cy="0" rx="16" ry="14" fill="#6E58B8" stroke="#3E2C80" stroke-width="3"/>
    <circle cx="22" cy="-10" r="13" fill="#6E58B8" stroke="#3E2C80" stroke-width="3"/>
    <path d="M24 -22 q4 -14 14 -14 M30 -18 q10 -8 18 -2" fill="none" stroke="#3E2C80" stroke-width="2.5" stroke-linecap="round"/>
    <path class="pa-eye" d="M18 -11 q3 -4 6 0 M26 -11 q3 -4 6 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;
ART.gluehwurm = `<defs><radialGradient id="pg-g"><stop offset="0" stop-color="#FFF6A8" stop-opacity=".95"/><stop offset=".5" stop-color="#FFE45C" stop-opacity=".45"/><stop offset="1" stop-color="#FFE45C" stop-opacity="0"/></radialGradient></defs>
  <path d="M50 50 Q120 120 150 150 Q190 230 250 250 Q320 290 350 350" fill="none" stroke="#FFE45C" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".9"/>
  ${fly(50, 50, -10)}${fly(150, 150, 8)}${fly(250, 250, -6)}${fly(350, 350, 10)}`;

// Quallen: Zickzack (0,1) (1,0) (2,1) (3,0)
const jelly = (cx, cy, c, d, face) => `<g transform="translate(${cx} ${cy}) scale(1.12)">
    <path d="M-26 6 q-4 18 4 34 M-10 8 q6 18 -2 36 M8 8 q-6 18 2 36 M24 6 q6 16 -2 32" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round" opacity=".85"/>
    <path d="M-38 6 Q-40 -40 0 -40 Q40 -40 38 6 Q30 14 22 6 Q14 14 6 6 Q-2 14 -10 6 Q-18 14 -26 6 Q-32 14 -38 6 Z" fill="${c}" stroke="${d}" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="-16" cy="-24" rx="9" ry="5" fill="#fff" opacity=".7" transform="rotate(-30 -16 -24)"/>
    ${face ? `<path class="pa-eye" d="M-14 -10 q4 -5 8 0 M6 -10 q4 -5 8 0" fill="none" stroke="#3A1030" stroke-width="3" stroke-linecap="round"/><path d="M-5 -2 q5 4 10 0" fill="none" stroke="#3A1030" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="-20" cy="-2" rx="5" ry="3" fill="#FF8CC6" opacity=".7"/><ellipse cx="20" cy="-2" rx="5" ry="3" fill="#FF8CC6" opacity=".7"/>` : `<circle cx="-8" cy="-12" r="3" fill="#3A1030"/><circle cx="8" cy="-12" r="3" fill="#3A1030"/>`}
  </g>`;
ART.quallen = jelly(50, 144, '#FFB3D9', '#E86FA8', false) + jelly(150, 44, '#D7C4FF', '#8A6BE0', false) + jelly(250, 144, '#B8ECFF', '#4FA3D9', false) + jelly(350, 44, '#FFC9E4', '#E86FA8', true);

// Fledermäuse: Zickzack
const bat = (cx, cy, c = '#7A5CC7', d = '#3E2C80') => `<g transform="translate(${cx} ${cy}) scale(1.05)">
    <path d="M-14 -4 Q-30 -30 -48 -14 Q-42 -6 -46 4 Q-36 0 -32 10 Q-24 4 -16 12 Z M14 -4 Q30 -30 48 -14 Q42 -6 46 4 Q36 0 32 10 Q24 4 16 12 Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-16 -16 L-14 -36 L-2 -22 Z M16 -16 L14 -36 L2 -22 Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="0" cy="-2" r="22" fill="${c}" stroke="${d}" stroke-width="3.5"/>
    <ellipse cx="0" cy="6" rx="13" ry="10" fill="#C9B2FF"/>
    <path class="pa-eye" d="M-12 -6 q4 -5 8 0 M4 -6 q4 -5 8 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <path d="M-5 6 l2 5 2 -5 M3 6 l2 5 2 -5" fill="#fff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
    <ellipse cx="-14" cy="4" rx="4.5" ry="2.8" fill="#FF8CC6" opacity=".8"/><ellipse cx="14" cy="4" rx="4.5" ry="2.8" fill="#FF8CC6" opacity=".8"/>
  </g>`;
ART.fledermaus = bat(50, 152) + bat(150, 52, '#9479DA') + bat(250, 152) + bat(350, 52, '#9479DA')
  + `<path d="M340 22 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 z M150 120 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 z" fill="#FFE27A"/>`;

// Vogelschwarm: V (0,0) (1,1) (2,0)
const bird = (cx, cy, c, d, flip = 1) => `<g transform="translate(${cx} ${cy}) scale(${flip} 1)">
    <path d="M-30 4 L-46 -6 L-42 8 L-48 18 Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="4" rx="34" ry="28" fill="${c}" stroke="${d}" stroke-width="3.5"/>
    <ellipse cx="4" cy="14" rx="20" ry="12" fill="#fff" opacity=".6"/>
    <path d="M-16 -4 Q-4 -24 10 -6 Q-2 4 -16 -4 Z" fill="${d}" opacity=".45"/>
    <path d="M30 -2 L46 4 L30 10 Z" fill="#FFB84D" stroke="#D98A12" stroke-width="2.5" stroke-linejoin="round"/>
    <path class="pa-eye" d="M14 -6 q5 -6 10 0" fill="none" stroke="#3A1030" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="20" cy="8" rx="5" ry="3" fill="#FF8CC6" opacity=".7"/>
    <path d="M-2 -24 q2 -10 10 -10" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
ART.voegel = bird(50, 52, '#9FDCFF', '#3C86B8') + bird(150, 150, '#FFB3D9', '#C72A78') + bird(250, 52, '#FFE27A', '#C9971A');

// Schmetterlinge: V
const bfly = (cx, cy, c1, c2, d, r = 0) => `<g transform="translate(${cx} ${cy}) rotate(${r})">
    <ellipse cx="-20" cy="-14" rx="22" ry="18" fill="${c1}" stroke="${d}" stroke-width="3" transform="rotate(-20 -20 -14)"/>
    <ellipse cx="20" cy="-14" rx="22" ry="18" fill="${c1}" stroke="${d}" stroke-width="3" transform="rotate(20 20 -14)"/>
    <ellipse cx="-16" cy="16" rx="14" ry="13" fill="${c2}" stroke="${d}" stroke-width="3"/>
    <ellipse cx="16" cy="16" rx="14" ry="13" fill="${c2}" stroke="${d}" stroke-width="3"/>
    <circle cx="-22" cy="-16" r="6" fill="#fff" opacity=".8"/><circle cx="22" cy="-16" r="6" fill="#fff" opacity=".8"/>
    <ellipse cx="0" cy="2" rx="7" ry="24" fill="#5E2350"/>
    <path d="M-3 -20 q-6 -14 -14 -16 M3 -20 q6 -14 14 -16" fill="none" stroke="#5E2350" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="-17" cy="-36" r="3" fill="#5E2350"/><circle cx="17" cy="-36" r="3" fill="#5E2350"/>
  </g>`;
ART.schmetterling = bfly(50, 54, '#FFB3D9', '#C9B2FF', '#C72A78', -12) + bfly(150, 152, '#9FDCFF', '#FFE27A', '#3C86B8', 0) + bfly(250, 54, '#C9B2FF', '#B8F2D8', '#7B4FD6', 12)
  + `<path class="pa-eye" d="M144 150 q3 -4 6 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;


// ---------- Ecke: Felder (0,0) (0,1) (1,1) ----------
ART.schnecke = `
  <path d="M10 188 Q4 150 36 140 L150 136 Q192 130 194 166 Q194 190 168 192 Z" fill="#F7D9B5" stroke="#C98A5A" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M30 172 Q100 180 170 176" fill="none" stroke="#FCEBD6" stroke-width="8" stroke-linecap="round"/>
  <path d="M158 138 L148 110 M176 136 L186 110" stroke="#C98A5A" stroke-width="5" stroke-linecap="round"/>
  <circle cx="147" cy="106" r="9" fill="#fff" stroke="#C98A5A" stroke-width="3"/><circle cx="187" cy="106" r="9" fill="#fff" stroke="#C98A5A" stroke-width="3"/>
  <circle cx="149" cy="107" r="4" fill="#3A1030"/><circle cx="185" cy="107" r="4" fill="#3A1030"/>
  ${smile(170, 160, 8)}${blush(150, 164, 6, 3.6)}${blush(188, 158, 5, 3.2)}
  <circle cx="54" cy="84" r="50" fill="#FFB3D9" stroke="#C72A78" stroke-width="4"/>
  <path d="M54 84 m0 -6 a6 6 0 1 1 -6 8 a14 14 0 1 1 20 -16 a24 24 0 1 1 -34 26 a34 34 0 1 1 48 -38" fill="none" stroke="#E06AA8" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="30" cy="54" rx="11" ry="6" fill="#fff" opacity=".7" transform="rotate(-35 30 54)"/>`;

ART.seepferd = `
  <path d="M36 150 Q8 140 14 112 Q30 116 34 128 Q20 104 30 86" fill="#FFE27A" stroke="#C9971A" stroke-width="3" stroke-linejoin="round"/>
  <path d="M56 150 Q66 192 116 188 Q164 184 166 148 Q166 120 140 122 Q118 126 124 146 Q128 158 142 154" fill="none" stroke="#6E4FC7" stroke-width="24" stroke-linecap="round"/>
  <path d="M56 150 Q66 192 116 188 Q164 184 166 148 Q166 120 140 122 Q118 126 124 146 Q128 158 142 154" fill="none" stroke="#C9B2FF" stroke-width="17" stroke-linecap="round"/>
  <ellipse cx="54" cy="118" rx="30" ry="42" fill="#C9B2FF" stroke="#6E4FC7" stroke-width="4"/>
  <path d="M62 92 q10 6 4 14 M66 116 q10 6 4 14 M62 140 q8 6 2 12" fill="none" stroke="#F3EAFF" stroke-width="5" stroke-linecap="round"/>
  <path d="M28 22 L34 4 L44 18 L52 0 L60 16 L70 4 L72 24 Z" fill="#FFE27A" stroke="#C9971A" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M60 36 L94 44 Q100 52 92 58 L62 58 Z" fill="#C9B2FF" stroke="#6E4FC7" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="50" cy="46" r="28" fill="#C9B2FF" stroke="#6E4FC7" stroke-width="4"/>
  ${eye1(46, 42, 6, '#2E1A5C')}${blush(56, 56, 6, 3.6)}
  <circle cx="92" cy="20" r="6" fill="#fff" stroke="#9FDCFF" stroke-width="2.5"/><circle cx="84" cy="4" r="4" fill="#fff" stroke="#9FDCFF" stroke-width="2"/>`;

ART.eichhorn = `
  <path d="M110 186 Q40 194 22 140 Q8 96 30 62 Q40 26 74 14 Q100 8 98 30 Q96 44 78 44 Q58 48 56 80 Q54 120 86 150 Q104 166 120 170 Z" fill="#E08A4A" stroke="#9A4E1C" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M96 176 Q50 176 38 134 Q28 98 46 72 Q56 56 72 52" fill="none" stroke="#F5B57A" stroke-width="12" stroke-linecap="round"/>
  <ellipse cx="144" cy="170" rx="36" ry="26" fill="#D9783A" stroke="#9A4E1C" stroke-width="3.5"/>
  <ellipse cx="150" cy="176" rx="20" ry="14" fill="#FBE0C4"/>
  <path d="M126 108 L128 96 L140 106 Z M168 106 L176 94 L180 108 Z" fill="#D9783A" stroke="#9A4E1C" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="154" cy="130" r="27" fill="#D9783A" stroke="#9A4E1C" stroke-width="3.5"/>
  <ellipse cx="164" cy="140" rx="14" ry="10" fill="#FBE0C4"/>
  <circle cx="176" cy="136" r="3.5" fill="#3A1E10"/>
  ${eyes(144, 164, 126, 5, '#3A1E10')}${blush(138, 140, 5, 3.2)}
  <ellipse cx="178" cy="172" rx="10" ry="12" fill="#C98A5A" stroke="#7A4E2C" stroke-width="2.5"/><path d="M168 164 Q178 154 188 164 Z" fill="#8A5A36"/>
  <ellipse cx="166" cy="170" rx="7" ry="5" fill="#D9783A" stroke="#9A4E1C" stroke-width="2"/>`;

// ---------- T-Form: Felder (1,0) und darunter (0,1) (1,1) (2,1) ----------
ART.krabbe = `
  <path d="M130 120 L124 48 M170 120 L176 48" stroke="#C2413A" stroke-width="6" stroke-linecap="round"/>
  <circle cx="124" cy="40" r="17" fill="#fff" stroke="#C2413A" stroke-width="3.5"/><circle cx="176" cy="40" r="17" fill="#fff" stroke="#C2413A" stroke-width="3.5"/>
  <circle cx="127" cy="42" r="8" fill="#3A1030"/><circle cx="173" cy="42" r="8" fill="#3A1030"/><circle cx="130" cy="38" r="3" fill="#fff"/><circle cx="176" cy="38" r="3" fill="#fff"/>
  <g stroke="#C2413A" stroke-width="6" stroke-linecap="round"><path d="M86 176 l-16 18 M110 184 l-8 14 M190 184 l8 14 M214 176 l16 18"/></g>
  <path d="M64 150 Q40 130 34 116" stroke="#C2413A" stroke-width="12" stroke-linecap="round"/>
  <path d="M236 150 Q260 130 266 116" stroke="#C2413A" stroke-width="12" stroke-linecap="round"/>
  <path d="M34 120 Q4 112 8 136 Q18 152 40 140 Q28 130 34 120 Z M34 120 Q40 96 22 98 Q8 104 14 120 Z" fill="#FF7A6B" stroke="#C2413A" stroke-width="3" stroke-linejoin="round"/>
  <path d="M266 120 Q296 112 292 136 Q282 152 260 140 Q272 130 266 120 Z M266 120 Q260 96 278 98 Q292 104 286 120 Z" fill="#FF7A6B" stroke="#C2413A" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="150" cy="150" rx="96" ry="40" fill="#FF7A6B" stroke="#C2413A" stroke-width="4"/>
  <ellipse cx="128" cy="132" rx="22" ry="8" fill="#fff" opacity=".45" transform="rotate(-10 128 132)"/>
  ${smile(150, 156, 12, '#5A1410', 3.4)}${blush(112, 158, 9, 5)}${blush(188, 158, 9, 5)}`;

ART.wal = `
  <path d="M150 112 Q148 70 150 44" fill="none" stroke="#9FDCFF" stroke-width="10" stroke-linecap="round"/>
  <path d="M150 50 Q126 20 104 32 M150 50 Q174 20 196 32 M150 46 Q150 18 150 8" fill="none" stroke="#9FDCFF" stroke-width="7" stroke-linecap="round"/>
  <g fill="#C9EDFF" stroke="#6EC3F5" stroke-width="2"><circle cx="104" cy="34" r="8"/><circle cx="196" cy="34" r="8"/><circle cx="150" cy="8" r="7"/><circle cx="124" cy="62" r="5"/><circle cx="178" cy="66" r="5"/></g>
  <path d="M40 150 L8 112 Q20 106 30 118 Q30 102 44 104 L52 140 Z" fill="#5E8FE0" stroke="#2F5AA8" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44 150 Q60 112 150 110 Q260 108 290 150 Q296 186 240 190 L80 190 Q44 186 44 150 Z" fill="#6FA0EE" stroke="#2F5AA8" stroke-width="4" stroke-linejoin="round"/>
  <path d="M90 186 Q170 166 284 166 Q280 186 240 188 L90 188 Z" fill="#DDEBFF"/>
  <path d="M120 176 v10 M150 172 v14 M180 170 v16 M210 168 v18 M240 168 v18" stroke="#B9D2F5" stroke-width="3" stroke-linecap="round"/>
  <path d="M170 150 q14 14 30 10" fill="none" stroke="#2F5AA8" stroke-width="3" stroke-linecap="round"/>
  ${eye1(240, 140, 6.5, '#17305E')}
  <path d="M256 160 Q268 168 280 158" fill="none" stroke="#17305E" stroke-width="3" stroke-linecap="round"/>${blush(244, 156, 7, 4)}`;

ART.maulwurf = `
  <path d="M150 116 m-4 -86 q-8 -14 4 -18 q4 10 -4 18 z M150 30 q10 -16 20 -8 q-8 10 -20 8 z" fill="#7BD66B" stroke="#3E8B37" stroke-width="2"/>
  <path d="M150 34 V24" stroke="#3E8B37" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="150" cy="96" rx="44" ry="50" fill="#6B5A6E" stroke="#3E3042" stroke-width="4"/>
  <ellipse cx="150" cy="112" rx="28" ry="24" fill="#8C7A90"/>
  <ellipse cx="150" cy="96" rx="13" ry="10" fill="#FF8CB8" stroke="#D9578F" stroke-width="2.5"/>
  ${eyes(132, 168, 78, 6, '#1E1420')}${blush(122, 102, 7, 4)}${blush(178, 102, 7, 4)}
  <path d="M144 112 Q150 118 156 112" fill="none" stroke="#1E1420" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M2 196 Q20 140 80 128 Q120 120 150 140 Q180 120 220 128 Q280 140 298 196 Z" fill="#A9774E" stroke="#6E4322" stroke-width="4" stroke-linejoin="round"/>
  <g fill="#8A5A36"><circle cx="60" cy="168" r="6"/><circle cx="96" cy="150" r="4"/><circle cx="210" cy="158" r="5"/><circle cx="246" cy="176" r="6"/><circle cx="150" cy="176" r="5"/></g>
  <g fill="#FFC2DA" stroke="#D9578F" stroke-width="2.5"><ellipse cx="114" cy="132" rx="16" ry="11"/><ellipse cx="186" cy="132" rx="16" ry="11"/></g>
  <path d="M106 128 v8 M114 126 v10 M122 128 v8 M178 128 v8 M186 126 v10 M194 128 v8" stroke="#D9578F" stroke-width="2" stroke-linecap="round"/>
  <path d="M30 150 l-4 -14 M36 148 l2 -16 M42 150 l6 -12 M262 148 l-4 -14 M268 146 l2 -16 M274 148 l6 -12" stroke="#5DB44E" stroke-width="3.5" stroke-linecap="round"/>`;

// ---------- Kreuz: Mitte + oben, links, rechts, unten ----------
ART.biene = `
  <ellipse cx="62" cy="140" rx="58" ry="40" fill="#E8F6FF" opacity=".9" stroke="#8FC6EA" stroke-width="3.5" transform="rotate(-12 62 140)"/>
  <ellipse cx="238" cy="140" rx="58" ry="40" fill="#E8F6FF" opacity=".9" stroke="#8FC6EA" stroke-width="3.5" transform="rotate(12 238 140)"/>
  <path d="M30 136 Q62 124 96 140 M270 136 Q238 124 204 140" fill="none" stroke="#B9DDF5" stroke-width="3" stroke-linecap="round"/>
  <path d="M150 286 L140 266 L160 266 Z" fill="#3A2A10"/>
  <ellipse cx="150" cy="190" rx="44" ry="84" fill="#FFD54D" stroke="#3A2A10" stroke-width="4"/>
  <path d="M110 160 Q150 172 190 160 L192 180 Q150 192 108 180 Z M108 206 Q150 218 192 206 L188 226 Q150 238 112 226 Z M120 246 Q150 256 180 246 L170 262 Q150 268 130 262 Z" fill="#3A2A10"/>
  <path d="M130 22 Q120 6 108 6 M170 22 Q180 6 192 6" fill="none" stroke="#3A2A10" stroke-width="4" stroke-linecap="round"/><circle cx="108" cy="6" r="6" fill="#3A2A10"/><circle cx="192" cy="6" r="6" fill="#3A2A10"/>
  <circle cx="150" cy="62" r="38" fill="#FFD54D" stroke="#3A2A10" stroke-width="4"/>
  ${eyes(136, 164, 60, 7, '#3A2A10')}${smile(150, 74, 9, '#3A2A10')}${blush(124, 76, 7, 4)}${blush(176, 76, 7, 4)}`;

ART.schildkroete = `
  <ellipse cx="48" cy="140" rx="48" ry="20" fill="#7BD66B" stroke="#3E8B37" stroke-width="3.5" transform="rotate(-18 48 140)"/>
  <ellipse cx="252" cy="140" rx="48" ry="20" fill="#7BD66B" stroke="#3E8B37" stroke-width="3.5" transform="rotate(18 252 140)"/>
  <ellipse cx="122" cy="232" rx="16" ry="26" fill="#7BD66B" stroke="#3E8B37" stroke-width="3" transform="rotate(30 122 232)"/>
  <ellipse cx="178" cy="232" rx="16" ry="26" fill="#7BD66B" stroke="#3E8B37" stroke-width="3" transform="rotate(-30 178 232)"/>
  <path d="M150 250 L142 284 L158 284 Z" fill="#7BD66B" stroke="#3E8B37" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="150" cy="56" r="34" fill="#7BD66B" stroke="#3E8B37" stroke-width="4"/>
  ${eyes(136, 164, 52, 6.5, '#1F3F1B')}${smile(150, 66, 8, '#1F3F1B')}${blush(126, 68, 6, 3.6)}${blush(174, 68, 6, 3.6)}
  <ellipse cx="150" cy="160" rx="64" ry="72" fill="#2FB39C" stroke="#1E6F62" stroke-width="4.5"/>
  <path d="M150 112 L178 130 L178 164 L150 182 L122 164 L122 130 Z" fill="#5ED3BE" stroke="#1E6F62" stroke-width="3" stroke-linejoin="round"/>
  <path d="M150 112 V92 M178 130 L204 118 M178 164 L206 178 M150 182 V226 M122 164 L94 178 M122 130 L96 118" stroke="#1E6F62" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="124" cy="110" rx="12" ry="6" fill="#fff" opacity=".5" transform="rotate(-30 124 110)"/>`;

ART.pinguin = `
  <path d="M110 144 Q50 120 6 150 Q50 170 110 168 Z" fill="#2E3350" stroke="#151829" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M190 144 Q250 120 294 150 Q250 170 190 168 Z" fill="#2E3350" stroke="#151829" stroke-width="3.5" stroke-linejoin="round"/>
  <g fill="#FFB84D" stroke="#D98A12" stroke-width="3" stroke-linejoin="round"><path d="M112 238 Q104 262 120 266 Q140 268 144 244 Z"/><path d="M188 238 Q196 262 180 266 Q160 268 156 244 Z"/></g>
  <ellipse cx="150" cy="176" rx="56" ry="70" fill="#2E3350" stroke="#151829" stroke-width="4"/>
  <ellipse cx="150" cy="186" rx="38" ry="54" fill="#fff"/>
  <path d="M110 112 Q150 128 190 112 L194 128 Q150 144 106 128 Z" fill="#FF5F86" stroke="#C72A55" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M176 130 l8 26 l-14 -2 z" fill="#FF5F86" stroke="#C72A55" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="150" cy="64" r="44" fill="#2E3350" stroke="#151829" stroke-width="4"/>
  <path d="M150 34 Q118 30 112 64 Q114 94 150 100 Q186 94 188 64 Q182 30 150 34 Z" fill="#fff"/>
  <path d="M140 72 L160 72 L150 86 Z" fill="#FFB84D" stroke="#D98A12" stroke-width="2.5" stroke-linejoin="round"/>
  ${eyes(132, 168, 62, 6.5, '#151829')}${blush(124, 80, 7, 4)}${blush(176, 80, 7, 4)}`;

// ---------- Gerade 5 ----------
ART.hai = `
  <path d="M60 50 L10 10 Q4 50 14 92 Z" fill="#7F9CC8" stroke="#3E5A8A" stroke-width="3" stroke-linejoin="round"/>
  <path d="M220 30 Q236 -6 268 -2 Q252 14 262 34 Z" fill="#7F9CC8" stroke="#3E5A8A" stroke-width="3" stroke-linejoin="round"/>
  <path d="M52 50 Q120 20 300 22 Q440 24 492 52 Q460 84 300 82 Q140 80 52 50 Z" fill="#9DB8E2" stroke="#3E5A8A" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M120 60 Q260 84 470 62 Q440 80 300 80 Q170 80 120 60 Z" fill="#F3F8FF"/>
  <path d="M250 66 Q262 92 288 92 Q280 74 276 66 Z" fill="#7F9CC8" stroke="#3E5A8A" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M380 38 q-6 10 0 20 M392 38 q-6 10 0 20 M404 38 q-6 10 0 20" fill="none" stroke="#3E5A8A" stroke-width="2.6" stroke-linecap="round"/>
  ${eye1(442, 40, 6.5, '#1E2E4A')}
  <path d="M424 60 Q450 70 478 58" fill="none" stroke="#1E2E4A" stroke-width="3" stroke-linecap="round"/>
  <path d="M440 64 l3 6 3 -5 M454 64 l3 6 3 -6" fill="#fff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>${blush(430, 54, 7, 4)}`;

const SEG = ['#FFB3D9', '#C9B2FF', '#B8F2D8', '#FFE27A', '#9FDCFF'];
ART.tausendfuss = `
  <g stroke="#7B4FD6" stroke-width="3" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<path d="M${40 + i * 44} 70 l-6 18 M${52 + i * 44} 70 l6 18"/>`).join('')}</g>
  <g fill="#FF6FB1">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${34 + i * 44}" cy="90" rx="6" ry="4"/><ellipse cx="${58 + i * 44}" cy="90" rx="6" ry="4"/>`).join('')}</g>
  ${Array.from({ length: 9 }, (_, i) => `<circle cx="${46 + i * 44}" cy="${50 + (i % 2 ? -3 : 3)}" r="27" fill="${SEG[i % 5]}" stroke="#7B4FD6" stroke-width="3"/><circle cx="${38 + i * 44}" cy="${40 + (i % 2 ? -3 : 3)}" r="5" fill="#fff" opacity=".7"/>`).join('')}
  <path d="M462 14 Q456 -6 444 -6 M478 16 Q486 -4 498 -4" fill="none" stroke="#7B4FD6" stroke-width="3.5" stroke-linecap="round"/><circle cx="444" cy="-6" r="5" fill="#FF6FB1"/><circle cx="498" cy="-4" r="5" fill="#FF6FB1"/>
  <circle cx="466" cy="46" r="31" fill="#FFB3D9" stroke="#7B4FD6" stroke-width="3.5"/>
  ${eyes(454, 478, 42, 6, '#3A1030')}${smile(466, 56, 8)}${blush(448, 58, 6, 3.6)}${blush(486, 58, 6, 3.6)}`;

ART.frettchen = `
  <path d="M84 52 Q40 50 8 34" fill="none" stroke="#5A3A24" stroke-width="18" stroke-linecap="round"/>
  <g fill="#6B4630" stroke="#3E2616" stroke-width="2.5"><rect x="92" y="62" width="20" height="30" rx="9"/><rect x="126" y="64" width="20" height="28" rx="9"/><rect x="340" y="64" width="20" height="28" rx="9"/><rect x="372" y="62" width="20" height="30" rx="9"/></g>
  <rect x="70" y="26" width="340" height="48" rx="24" fill="#F5E6D3" stroke="#8A6A4E" stroke-width="3"/>
  <path d="M90 30 Q120 22 150 28" fill="none" stroke="#E2CDB2" stroke-width="6" stroke-linecap="round"/>
  <circle cx="420" cy="22" r="11" fill="#F5E6D3" stroke="#8A6A4E" stroke-width="3"/><circle cx="420" cy="22" r="5" fill="#FFC2DA"/>
  <circle cx="440" cy="46" r="34" fill="#F5E6D3" stroke="#8A6A4E" stroke-width="3"/>
  <path d="M410 40 Q440 26 472 40 Q474 54 460 56 Q440 46 420 56 Q408 52 410 40 Z" fill="#8A6A4E"/>
  <ellipse cx="478" cy="58" rx="20" ry="14" fill="#fff" stroke="#8A6A4E" stroke-width="2.5"/>
  <ellipse cx="494" cy="54" rx="6" ry="5" fill="#FF8CB8"/>
  ${eyes(428, 456, 46, 5.5, '#fff', 3)}
  <path d="M474 68 Q480 72 486 68" fill="none" stroke="#3E2616" stroke-width="2.4" stroke-linecap="round"/>${blush(450, 66, 6, 3.6)}`;

// ---------- Rechteck 3×2 ----------
ART.elefant = `
  <path d="M32 100 Q8 96 6 120" fill="none" stroke="#7A6E9E" stroke-width="5" stroke-linecap="round"/>
  <g fill="#B6AEDB" stroke="#7A6E9E" stroke-width="3"><rect x="40" y="140" width="34" height="54" rx="14"/><rect x="88" y="146" width="34" height="48" rx="14"/><rect x="150" y="146" width="34" height="48" rx="14"/><rect x="196" y="140" width="34" height="54" rx="14"/></g>
  <g fill="#fff"><ellipse cx="57" cy="190" rx="12" ry="4"/><ellipse cx="105" cy="190" rx="12" ry="4"/><ellipse cx="167" cy="190" rx="12" ry="4"/><ellipse cx="213" cy="190" rx="12" ry="4"/></g>
  <ellipse cx="130" cy="110" rx="104" ry="58" fill="#C4BDE6" stroke="#7A6E9E" stroke-width="4"/>
  <path d="M60 70 Q90 58 120 64" fill="none" stroke="#DDD7F5" stroke-width="8" stroke-linecap="round"/>
  <path d="M256 104 Q286 120 284 156 Q282 178 266 180 Q252 180 256 168 Q266 166 266 154 Q264 130 236 120 Z" fill="#C4BDE6" stroke="#7A6E9E" stroke-width="3.5" stroke-linejoin="round"/>
  <circle cx="240" cy="82" r="50" fill="#C4BDE6" stroke="#7A6E9E" stroke-width="4"/>
  <ellipse cx="198" cy="86" rx="38" ry="50" fill="#C4BDE6" stroke="#7A6E9E" stroke-width="4"/>
  <ellipse cx="200" cy="88" rx="24" ry="34" fill="#FFC9DE"/>
  ${eye1(252, 72, 6.5, '#2E2650')}${blush(262, 94, 8, 4.5)}
  <path d="M232 118 q8 10 18 2" fill="none" stroke="#2E2650" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M276 46 q6 -14 18 -10" fill="none" stroke="#FF6FB1" stroke-width="5" stroke-linecap="round"/><circle cx="270" cy="40" r="9" fill="#FF6FB1"/>`;

ART.nilpferd = `
  <g fill="#E79AB5" stroke="#A3506E" stroke-width="3"><rect x="40" y="146" width="36" height="48" rx="14"/><rect x="92" y="150" width="36" height="44" rx="14"/><rect x="156" y="150" width="36" height="44" rx="14"/><rect x="200" y="146" width="36" height="48" rx="14"/></g>
  <path d="M22 110 L8 118" stroke="#A3506E" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="130" cy="116" rx="110" ry="60" fill="#F5B3C8" stroke="#A3506E" stroke-width="4"/>
  <ellipse cx="120" cy="150" rx="80" ry="16" fill="#FBD3E0"/>
  <circle cx="214" cy="52" r="15" fill="#F5B3C8" stroke="#A3506E" stroke-width="3"/><circle cx="214" cy="52" r="7" fill="#E07FA0"/>
  <circle cx="232" cy="78" r="44" fill="#F5B3C8" stroke="#A3506E" stroke-width="4"/>
  <circle cx="222" cy="44" r="13" fill="#F5B3C8" stroke="#A3506E" stroke-width="3"/><circle cx="250" cy="42" r="13" fill="#F5B3C8" stroke="#A3506E" stroke-width="3"/>
  ${eyes(222, 250, 44, 5.5, '#4A1A2C')}
  <ellipse cx="254" cy="122" rx="44" ry="36" fill="#FBD3E0" stroke="#A3506E" stroke-width="4"/>
  <ellipse cx="240" cy="108" rx="5" ry="7" fill="#A3506E"/><ellipse cx="268" cy="108" rx="5" ry="7" fill="#A3506E"/>
  <path d="M226 136 Q254 152 282 136" fill="none" stroke="#4A1A2C" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M238 140 v10 h8 v-7 M262 143 v7 h8 v-10" fill="#fff" stroke="#A3506E" stroke-width="2" stroke-linejoin="round"/>
  ${blush(206, 100, 8, 4.5)}`;

const wool = (pts, f, st) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${st}" stroke-width="3.5"/>`).join('');
const WOOL = [[48, 80, 34], [90, 52, 38], [140, 48, 38], [188, 60, 36], [214, 104, 34], [184, 142, 36], [134, 150, 38], [82, 146, 36], [40, 120, 32]];
ART.schaf = `
  <g fill="#4A3A4E"><rect x="56" y="160" width="20" height="36" rx="8"/><rect x="96" y="166" width="20" height="30" rx="8"/><rect x="152" y="166" width="20" height="30" rx="8"/><rect x="190" y="160" width="20" height="36" rx="8"/></g>
  ${wool(WOOL, '#fff', '#C9B8DE')}
  <ellipse cx="128" cy="100" rx="90" ry="58" fill="#fff"/>
  <path d="M86 84 q10 -10 20 0 M140 76 q10 -10 20 0 M110 120 q10 -10 20 0 M60 110 q10 -10 20 0 M168 118 q10 -10 20 0" fill="none" stroke="#E6DDF2" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="220" cy="84" rx="16" ry="9" fill="#4A3A4E" transform="rotate(-25 220 84)"/>
  <ellipse cx="280" cy="84" rx="16" ry="9" fill="#4A3A4E" transform="rotate(25 280 84)"/>
  <ellipse cx="250" cy="104" rx="32" ry="40" fill="#4A3A4E"/>
  ${wool([[232, 66, 14], [250, 60, 15], [268, 66, 14]], '#fff', '#C9B8DE')}
  ${eyes(239, 261, 100, 6, '#fff', 3.2)}
  <ellipse cx="250" cy="122" rx="6" ry="4" fill="#FF8CB8"/>
  ${blush(231, 116, 6, 3.6)}${blush(269, 116, 6, 3.6)}
  <circle cx="232" cy="54" r="7" fill="#FFE27A" stroke="#E9A21F" stroke-width="2"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(232 + 11 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(54 + 11 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="6" fill="#FFB3D9" stroke="#E86FA8" stroke-width="1.5"/>`).join('')}<circle cx="232" cy="54" r="6" fill="#FFE27A"/>`;

const DIMS = { einhorn: [4, 1], wolke: [3, 1], katze: [3, 1], herz: [2, 1], stern: [2, 1], regenbogen: [3, 2], schlange: [3, 2], raupe: [3, 2], pfote: [4, 4], sternbild: [4, 2], blasen: [3, 2], kaefer: [1, 1], muschel: [1, 1], bonbon: [1, 1],
  igel: [2, 1], axolotl: [3, 1], reh: [3, 1], dackel: [4, 1], krokodil: [4, 1], panda: [2, 2], eule: [2, 2], frosch: [2, 2],
  delfin: [3, 2], fuchs: [3, 2], drache: [3, 2], otter: [3, 2], giraffe: [2, 3], faultier: [3, 2],
  enten: [4, 4], gluehwurm: [4, 4], quallen: [4, 2], fledermaus: [4, 2], voegel: [3, 2], schmetterling: [3, 2],
  schnecke: [2, 2], seepferd: [2, 2], eichhorn: [2, 2], krabbe: [3, 2], wal: [3, 2], maulwurf: [3, 2],
  biene: [3, 3], schildkroete: [3, 3], pinguin: [3, 3], hai: [5, 1], tausendfuss: [5, 1], frettchen: [5, 1],
  elefant: [3, 2], nilpferd: [3, 2], schaf: [3, 2] };

export function pieceSVG(id) {
  const [bw, bh] = DIMS[id] || [1, 1];
  const w = bw * 100;
  const vb = bh === 1 ? `0 -8 ${w} 108` : `0 0 ${w} ${bh * 100}`;
  return `<svg class="pa pa-${id}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART[id]}</svg>`;
}
