// Oscars Sachen als Bilder (Koordinaten wie Oscar: 200×200, Kopf-Mitte 100/99, Augen 78/101 und 122/101,
// Halsband ~y 148, Körper 100/160, Füße 83/189 und 117/189, Schwanzspitze 160/116).
// Je Teil: box = Ausschnitt fürs Vorschaubild, back = hinter Oscar, front = vor Oscar,
// fur = Fell-Muster (wird in Oscar hineingezeichnet: head, body, tail, feet, ears), hide = was es verdeckt
// ('glasses' = seine Brille, 'tag' = Halsband-Marke). Teile dürfen Funktionen sein: ctx = { uid, joined, me }.
import { heartP, star4, star5, bloom, qpt, mirror, f1 } from './shapes.js';

const TAIL = 'M136 176 C178 176 186 136 160 116';
const HC = (u) => `clip-path="url(#${u}-hc)"`; // Kopf-Umriss
const BC = (u) => `clip-path="url(#${u}-bc)"`; // Körper-Umriss
const along = (n, f) => Array.from({ length: n }, (_, i) => f(i, n)).join('');
const pearls = along(11, (i, n) => { const [x, y] = qpt(66, 142, 100, 162, 134, 142, (i + 0.5) / n); return `<circle cx="${x}" cy="${y}" r="3.8" fill="#FFF8F0" stroke="#D9CCE8" stroke-width="1.2"/><circle cx="${f1(x - 1.2)}" cy="${f1(y - 1.2)}" r="1.1" fill="#fff"/>`; });
const BULB = ['#FF4F67', '#FFE27A', '#5DDB8A', '#47B5FF', '#FF8CC6'];
const bulbs = along(7, (i, n) => { const [x, y] = qpt(62, 140, 100, 164, 138, 140, (i + 0.5) / n); return `<path d="M${x} ${y} l0 3" stroke="#2E7D4F" stroke-width="2"/><ellipse class="bulb" style="--k:${i}" cx="${x}" cy="${f1(y + 7)}" rx="3.6" ry="5" fill="${BULB[i % 5]}"/>`; });
const flake = (x, y, r, c = '#fff') => `<g stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M${x} ${y - r}V${y + r}M${f1(x - r * 0.87)} ${f1(y - r / 2)}L${f1(x + r * 0.87)} ${f1(y + r / 2)}M${f1(x - r * 0.87)} ${f1(y + r / 2)}L${f1(x + r * 0.87)} ${f1(y - r / 2)}"/></g>`;
const note = (x, y, c) => `<g fill="${c}" stroke="${c}"><path d="M${x + 3} ${y} v-13 l7 -2.5 v12.5" fill="none" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="3.6" ry="2.8"/><ellipse cx="${x + 7}" cy="${y - 2.5}" rx="3.6" ry="2.8"/></g>`;
const bubble = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,.14)" stroke="#9FF0FF" stroke-width="1.6"/><path d="M${f1(x - r * 0.55)} ${f1(y - r * 0.2)} Q${f1(x - r * 0.5)} ${f1(y - r * 0.6)} ${f1(x - r * 0.1)} ${f1(y - r * 0.65)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`;
const ff = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="rgba(255,245,158,.28)"/><circle cx="${x}" cy="${y}" r="2.6" fill="#FFF59E"/>`;
// Halbes Herz: linke Hälfte (jos) / rechte Hälfte (joh), Bruchkante in der Mitte
const HX = 100, HY = 168, HS = 13;
const halfL = `M${HX} ${f1(HY + HS * 0.9)} C${f1(HX - HS * 1.25)} ${f1(HY + HS * 0.05)} ${f1(HX - HS * 0.6)} ${f1(HY - HS * 0.85)} ${HX} ${f1(HY - HS * 0.2)} L${HX + 2} ${f1(HY + HS * 0.1)} L${HX - 2} ${f1(HY + HS * 0.4)} L${HX + 2} ${f1(HY + HS * 0.65)} Z`;
const halfR = `M${HX} ${f1(HY + HS * 0.9)} C${f1(HX + HS * 1.25)} ${f1(HY + HS * 0.05)} ${f1(HX + HS * 0.6)} ${f1(HY - HS * 0.85)} ${HX} ${f1(HY - HS * 0.2)} L${HX + 2} ${f1(HY + HS * 0.1)} L${HX - 2} ${f1(HY + HS * 0.4)} L${HX + 2} ${f1(HY + HS * 0.65)} Z`;

export const ART = {
  // =================== Kopf ===================
  schleife: { box: '44 20 40 40', front: `<g transform="translate(64 40) rotate(-24)">
    <path d="M0 0 L-14 -9 Q-18 0 -14 9 Z M0 0 L14 -9 Q18 0 14 9 Z" fill="#FF7EB8" stroke="#D94F92" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M-2 2 L-6 14 M2 2 L6 14" stroke="#FF7EB8" stroke-width="3" stroke-linecap="round"/>
    <circle r="4.2" fill="#FFB3D9" stroke="#D94F92" stroke-width="2"/></g>` },
  huetchen: { box: '80 2 52 62', front: `<g transform="rotate(12 104 57)">
    <path d="M87 58 L104 13 L121 58 Z" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M93.5 44 L114.5 44 M98 31 L110 31" stroke="#FF6FB5" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="104" cy="12" r="5.4" fill="#FF6FB5" stroke="#D94F92" stroke-width="2"/></g>` },
  kochmuetze: { box: '64 4 72 62', front: `<path d="M78 58 L80 40 Q68 36 71 25 Q75 13 88 17 Q92 7 102 8 Q114 7 116 17 Q129 13 131 26 Q132 37 120 40 L122 58 Z" fill="#fff" stroke="#C9B8E8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M79 50 Q100 56 121 50" fill="none" stroke="#E6DCF7" stroke-width="2.2"/>
    <path d="M90 22 Q93 33 90 41 M110 22 Q107 33 110 41" fill="none" stroke="#E6DCF7" stroke-width="2" stroke-linecap="round"/>` },
  pilz: { box: '62 14 76 50', front: `<path d="M66 60 Q66 22 100 19 Q134 22 134 60 Q100 52 66 60 Z" fill="#FF5D6C" stroke="#C2303F" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="86" cy="35" r="5.5" fill="#fff"/><circle cx="108" cy="29" r="4.5" fill="#fff"/><circle cx="121" cy="45" r="4" fill="#fff"/><circle cx="97" cy="48" r="3.4" fill="#fff"/><circle cx="76" cy="50" r="3" fill="#fff"/>` },
  erdbeere: { box: '66 6 68 58', front: `<path d="M72 60 Q70 28 100 24 Q130 28 128 60 Q100 54 72 60 Z" fill="#FF4F7B" stroke="#C22656" stroke-width="2.4" stroke-linejoin="round"/>
    <g fill="#FFE27A">${[[84, 40], [96, 34], [110, 38], [120, 50], [90, 50], [104, 47], [78, 52], [114, 28]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="2.4"/>`).join('')}</g>
    <path d="M100 26 L87 17 L96 21 L93 10 L101 19 L108 10 L106 21 L115 17 Z" fill="#5DB36F" stroke="#3D8A4E" stroke-width="1.8" stroke-linejoin="round"/>` },
  kranz: { box: '60 36 80 34', front: `<path d="M66 66 Q100 42 134 66" fill="none" stroke="#5DB36F" stroke-width="3.2" stroke-linecap="round"/>
    ${bloom(70, 61, '#FF9DCB')}${bloom(85, 53, '#FFF6B8')}${bloom(100, 50, '#9FD3FF')}${bloom(115, 53, '#FF9DCB')}${bloom(130, 61, '#C9B2FF')}` },
  piratenhut: { box: '56 24 88 40', front: `<path d="M58 60 Q64 32 100 28 Q136 32 142 60 Q122 50 100 52 Q78 50 58 60 Z" fill="#2A1A3E" stroke="#0E0718" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M62 56 Q100 43 138 56" fill="none" stroke="#FFD36E" stroke-width="3"/>
    <path d="M92 50 L108 42 M92 42 L108 50" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="100" cy="39" r="5.6" fill="#fff"/><rect x="96.6" y="42" width="6.8" height="4" rx="1.4" fill="#fff"/>
    <circle cx="97.8" cy="38.6" r="1.5" fill="#2A1A3E"/><circle cx="102.2" cy="38.6" r="1.5" fill="#2A1A3E"/>` },
  detektiv: { box: '58 18 84 56', front: `<path d="M72 58 Q72 30 100 27 Q128 30 128 58 Z" fill="#B07A4A" stroke="#6E4524" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M86 30 L84 58 M100 27 L100 58 M114 30 L116 58 M74 46 Q100 40 126 46 M76 36 Q100 31 124 36" stroke="#8A5A32" stroke-width="1.8" fill="none"/>
    <path d="M70 57 Q100 63 130 57 L140 62 Q100 74 60 62 Z" fill="#9A6538" stroke="#6E4524" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M100 27 Q103 21 109 23" stroke="#6E4524" stroke-width="2.6" fill="none" stroke-linecap="round"/>` },
  stirnband: { box: '44 30 112 56', front: `<path d="M50 80 Q100 54 150 80" fill="none" stroke="#FF5D6C" stroke-width="10" stroke-linecap="round"/>
    <path d="M50 80 Q100 54 150 80" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="5 6" opacity=".85"/>
    <g class="it-angry" stroke="#FF3B5C" stroke-width="3.2" fill="none" stroke-linecap="round"><path d="M128 40 Q133 41 133 36"/><path d="M140 36 Q139 41 144 41"/><path d="M144 48 Q139 47 139 52"/><path d="M133 52 Q133 47 128 48"/></g>` },
  zauberhut: { box: '62 -4 76 72', front: `<g transform="rotate(-6 100 58)">
    <path d="M80 57 L95 9 Q99 1 108 6 L116 13 Q107 11 105 18 L120 57 Z" fill="#6E4CF0" stroke="#3A22A8" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="100" cy="58" rx="34" ry="7.5" fill="#5B3FD9" stroke="#3A22A8" stroke-width="2.4"/>
    <path d="M82.5 49 Q100 55 117.5 49" fill="none" stroke="#FFD36E" stroke-width="5"/>
    ${star5(101, 33, 6.5, '#FFD36E')}${star4(93, 21, 3.4, '#9FF0FF')}${star4(110, 42, 2.8, '#FF9DCB')}</g>` },
  helm: { box: '26 2 148 160', hide: ['tag'], front: `<circle cx="100" cy="92" r="68" fill="rgba(190,235,255,.16)" stroke="#D6EEFF" stroke-width="4"/>
    <path d="M50 64 Q60 42 84 33" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    <path d="M140 132 Q154 120 160 102" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    <ellipse cx="100" cy="148" rx="48" ry="9" fill="#E9EEF7" stroke="#8FA3C7" stroke-width="2.6"/>
    <path d="M100 24 L100 11" stroke="#8FA3C7" stroke-width="3"/><circle class="it-blink" cx="100" cy="9" r="4.6" fill="#FF5D8F"/>` },
  heiligenschein: { box: '52 12 96 30', front: `<ellipse cx="100" cy="26" rx="32" ry="8" fill="none" stroke="#FFE27A" stroke-width="5"/>
    <ellipse cx="100" cy="26" rx="32" ry="8" fill="none" stroke="#FFF9D6" stroke-width="1.6"/>
    <g stroke="#FFE27A" stroke-width="2.2" stroke-linecap="round">${[84, 92, 100, 108, 116].map((x) => { const y = 26 + 8 * Math.sqrt(1 - ((x - 100) / 32) ** 2); return `<path d="M${x} ${f1(y - 3.6)}V${f1(y + 3.6)}"/>`; }).join('')}</g>
    <path d="M69 26 Q65 19 58 22 Q55 26 58 30 Q65 33 69 26Z" fill="#FFE27A"/><circle cx="61" cy="25" r="1.3" fill="#8A6A1A"/>
    <path d="M131 26 L140 20 L138 26 L140 32 Z" fill="#FFE27A"/>` },
  krone: { box: '68 18 64 52', front: `<path d="M78 61 L75 33 L89 46 L100 24 L111 46 L125 33 L122 61 Q100 67 78 61 Z" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="100" cy="24" r="3.6" fill="#FF6FB5"/><circle cx="75" cy="33" r="3.2" fill="#47E5FF"/><circle cx="125" cy="33" r="3.2" fill="#47E5FF"/>
    <circle cx="100" cy="54" r="4" fill="#FF6FB5" stroke="#E0A23A" stroke-width="1.6"/>` },
  horn: { box: '76 2 50 62', front: `<path d="M91 58 L100 9 L109 58 Z" fill="#FFE68A" stroke="#E0A23A" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M92.6 50 L107 45.5 M94.6 39 L105.4 35 M96.6 28 L103.4 25 M98.3 18 L101.7 16.5" stroke="#E0A23A" stroke-width="2" stroke-linecap="round"/>
    <g class="it-twinkle">${star4(118, 20, 4.4, '#FF9DCB')}${star4(83, 27, 3.2, '#9FF0FF')}${star4(113, 6, 2.6, '#fff')}</g>` },
  weihnachtsmuetze: { box: '62 10 92 58', front: `<path d="M72 58 Q78 22 108 17 Q132 17 143 40 L134 45 Q124 30 112 34 Q122 44 128 58 Z" fill="#E8344E" stroke="#A81F35" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="67" y="52" width="66" height="12" rx="6" fill="#fff" stroke="#E6DCF7" stroke-width="2"/>
    <circle cx="142" cy="45" r="7.4" fill="#fff" stroke="#E6DCF7" stroke-width="2"/>` },
  geweih: { box: '48 10 104 112', front: `<g fill="none" stroke="#8A5A32" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M80 60 Q72 40 63 25 M69 35 L56 31 M74 45 L62 47 M65 29 L65 15"/><path d="M120 60 Q128 40 137 25 M131 35 L144 31 M126 45 L138 47 M135 29 L135 15"/></g>
    <circle class="it-glow" cx="100" cy="115.5" r="6" fill="#FF3B3B" stroke="#B81E1E" stroke-width="1.6"/><circle cx="98.2" cy="113.6" r="1.8" fill="#fff" opacity=".85"/>` },
  herzreif: { box: '54 4 92 70', front: `<path d="M60 70 Q100 44 140 70" fill="none" stroke="#FF6FB5" stroke-width="5" stroke-linecap="round"/>
    <path d="M84 53 Q79 38 76 27 M116 53 Q121 38 124 27" stroke="#FF6FB5" stroke-width="2.4" fill="none"/>
    <g class="it-bob" fill="#FF3B6B" stroke="#C22656" stroke-width="2">${heartP(76, 20, 9)}${heartP(124, 20, 9)}</g>` },
  hasenohren: { box: '58 0 84 68', front: `<path d="M64 66 Q100 46 136 66" fill="none" stroke="#FF8CC6" stroke-width="5" stroke-linecap="round"/>
    <path d="M86 58 Q70 30 78 5 Q93 13 94 55 Z" fill="#fff" stroke="#D9CCFF" stroke-width="2.4" stroke-linejoin="round"/><path d="M87.5 50 Q78 30 81 14 Q89 20 90 48 Z" fill="#FFB3D9"/>
    <path d="M114 58 Q130 30 122 5 Q107 13 106 55 Z" fill="#fff" stroke="#D9CCFF" stroke-width="2.4" stroke-linejoin="round"/><path d="M112.5 50 Q122 30 119 14 Q111 20 110 48 Z" fill="#FFB3D9"/>` },
  kuerbis: { box: '62 6 76 60', front: `<path d="M72 58 Q65 30 88 27 Q100 21 112 27 Q135 30 128 58 Q100 64 72 58 Z" fill="#FF9A3D" stroke="#C9661A" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M90 29 Q84 44 88 60 M110 29 Q116 44 112 60" stroke="#C9661A" stroke-width="1.8" fill="none"/>
    <path d="M100 25 Q99 15 106 11" stroke="#5DB36F" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M86 41 l5 -6 l5 6 Z M104 41 l5 -6 l5 6 Z M86 48 Q100 57 114 48 Q100 53 86 48 Z" fill="#5A2A10"/>` },

  // =================== Gesicht ===================
  herzbrille: { box: '42 80 116 42', hide: ['glasses'], front: `<g fill="rgba(255,111,181,.42)" stroke="#FF3B8E" stroke-width="3.4" stroke-linejoin="round">${heartP(78, 101, 15)}${heartP(122, 101, 15)}</g>
    <path d="M95 96 Q100 92 105 96 M59 95 L46 90 M141 95 L154 90" stroke="#FF3B8E" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <path d="M66 94 Q68 90 72 89" stroke="#fff" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>` },
  sonnenbrille: { box: '42 84 116 34', hide: ['glasses'], front: `<g fill="#3A2470" stroke="#FFD36E" stroke-width="3"><rect x="58" y="90" width="38" height="24" rx="10"/><rect x="104" y="90" width="38" height="24" rx="10"/></g>
    <path d="M96 97 Q100 93 104 97 M58 96 L46 91 M142 96 L154 91" stroke="#FFD36E" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M64 97 L76 92 M110 97 L122 92" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>` },
  schnurrbart: { box: '62 104 76 30', front: `<path d="M100 119 Q92 112 83 116 Q75 122 68 115 Q70 127 84 126 Q94 125 100 121.5 Q106 125 116 126 Q130 127 132 115 Q125 122 117 116 Q108 112 100 119 Z" fill="#C98A4B" stroke="#6E4524" stroke-width="1.6" stroke-linejoin="round"/>` },
  pflaster: { box: '116 100 44 36', front: `<g transform="rotate(-30 137 118)"><rect x="123" y="112.5" width="28" height="11" rx="5" fill="#FFD6A8" stroke="#D9A066" stroke-width="1.8"/><rect x="132" y="113.5" width="10" height="9" rx="1.5" fill="#F5BD86"/></g>
    <g transform="rotate(30 137 118)"><rect x="123" y="112.5" width="28" height="11" rx="5" fill="#FFD6A8" stroke="#D9A066" stroke-width="1.8"/><rect x="132" y="113.5" width="10" height="9" rx="1.5" fill="#F5BD86"/></g>` },
  monokel: { box: '98 80 52 72', hide: ['glasses'], front: `<circle cx="122" cy="101" r="17" fill="rgba(255,255,255,.12)" stroke="#FFD36E" stroke-width="3.4"/>
    <path d="M136 112 Q148 128 140 147" fill="none" stroke="#FFD36E" stroke-width="1.8" stroke-dasharray="3 2.4"/>
    <path d="M112 92 L117 88" stroke="#fff" stroke-width="2.2" opacity=".7" stroke-linecap="round"/>` },
  dreid: { box: '42 84 116 32', hide: ['glasses'], front: `<path d="M54 90 H146 V112 H112 Q106 104 100 104 Q94 104 88 112 H54 Z" fill="#fff" stroke="#D9CCFF" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="60" y="94" width="30" height="14" rx="2" fill="#FF3B5C" opacity=".85"/><rect x="110" y="94" width="30" height="14" rx="2" fill="#3BD8FF" opacity=".85"/>
    <path d="M54 94 L44 90 M146 94 L156 90" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },
  augenklappe: { box: '48 72 104 46', hide: ['glasses'], front: `<path d="M52 84 L148 76" stroke="#8B7FA8" stroke-width="3" stroke-linecap="round"/>
    <path d="M63 92 Q78 85 93 92 Q95 109 78 115 Q61 109 63 92 Z" fill="#0B0520" stroke="#8B7FA8" stroke-width="2.2"/>
    <path d="M72 97 l11 7 M83 97 l-11 7" stroke="#FFD36E" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>` },
  schlafmaske: { box: '42 80 116 38', hide: ['glasses'], front: `<path d="M54 92 Q100 78 146 92 Q148 112 126 114 Q112 114 100 106 Q88 114 74 114 Q52 112 54 92 Z" fill="#FFB3D9" stroke="#D94F92" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M66 100 Q76 106 86 100 M114 100 Q124 106 134 100" stroke="#5E2350" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M66 100 l-3 4 M71 103 l-2 4 M134 100 l3 4 M129 103 l2 4" stroke="#5E2350" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M54 94 L45 90 M146 94 L155 90" stroke="#FFB3D9" stroke-width="4" stroke-linecap="round"/>` },
  sternbrille: { box: '40 76 120 50', hide: ['glasses'], front: `${star5(78, 101, 21, 'rgba(255,226,122,.35)', '#FFC23D').replace('stroke-width="1.4"', 'stroke-width="3.2"')}${star5(122, 101, 21, 'rgba(255,226,122,.35)', '#FFC23D').replace('stroke-width="1.4"', 'stroke-width="3.2"')}
    <path d="M96 99 Q100 95 104 99 M58 95 L46 90 M142 95 L154 90" stroke="#FFC23D" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <g class="it-twinkle">${star4(58, 80, 3.4, '#fff')}${star4(146, 116, 3, '#fff')}</g>` },
  nachteule: { box: '48 66 104 60', hide: ['glasses'], front: `<path d="M62 84 L54 68 L70 79 Z M138 84 L146 68 L130 79 Z" fill="#8A5A32"/>
    <g fill="rgba(255,214,110,.3)" stroke="#8A5A32" stroke-width="5"><circle cx="78" cy="101" r="20.5"/><circle cx="122" cy="101" r="20.5"/></g>
    <path d="M95 93 Q100 87 105 93" stroke="#8A5A32" stroke-width="4" fill="none"/>
    <path d="M100 76 a5.5 5.5 0 1 0 4.5 8.6 a4.2 4.2 0 1 1 -4.5 -8.6 z" fill="#FFE27A"/>` },
  visier: { box: '44 78 112 36', hide: ['glasses'], front: `<path d="M50 92 Q100 80 150 92 L146 110 Q100 100 54 110 Z" fill="rgba(71,229,255,.55)" stroke="#47E5FF" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M60 98 Q100 89 140 98" stroke="#E6FDFF" stroke-width="2" fill="none" opacity=".9"/>
    <circle class="it-scan" cx="70" cy="99" r="3.2" fill="#fff"/>` },
  taucherbrille: { box: '50 32 118 92', hide: ['glasses'], front: `<path d="M146 98 L157 94 Q163 92 163 84 V46" fill="none" stroke="#3BA0FF" stroke-width="5" stroke-linecap="round"/><path d="M163 46 V38" stroke="#FF8A3D" stroke-width="6.4" stroke-linecap="round"/>
    <rect x="54" y="84" width="92" height="34" rx="14" fill="rgba(159,240,255,.35)" stroke="#FF8A3D" stroke-width="4"/>
    <path d="M100 86 V116" stroke="#FF8A3D" stroke-width="3"/><path d="M62 92 L72 88" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>` },

  // =================== Hals ===================
  fliege: { box: '78 128 44 40', hide: ['tag'], front: `<path d="M100 149 L83 139 Q79.5 149 83 159 Z M100 149 L117 139 Q120.5 149 117 159 Z" fill="#FF5D8F" stroke="#B8235A" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="94.5" y="143.5" width="11" height="11" rx="3.4" fill="#FF8CB0" stroke="#B8235A" stroke-width="2"/>` },
  glocke: { box: '84 142 32 32', hide: ['tag'], front: `<path d="M91 166 Q91 151 100 151 Q109 151 109 166 Z" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="89" y="164.5" width="22" height="4" rx="2" fill="#E0A23A"/><circle cx="100" cy="170.5" r="2.6" fill="#B9851F"/><path d="M95 156 Q97 154 99 154" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/>` },
  krawatte: { box: '86 140 28 52', hide: ['tag'], front: `<path d="M95 146 L105 146 L103 156 L97 156 Z" fill="#E8344E" stroke="#A81F35" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M97 156 L103 156 L108 178 L100 188 L92 178 Z" fill="#FF4F67" stroke="#A81F35" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M94 170 L106 164 M93 178 L107 171" stroke="#FFD0D6" stroke-width="2" opacity=".8"/>` },
  bandana: { box: '60 136 80 44', hide: ['tag'], front: `<path d="M64 140 Q100 158 136 140 L100 176 Z" fill="#3BA0FF" stroke="#1F6FC2" stroke-width="2.2" stroke-linejoin="round"/>
    <g fill="#fff">${[[86, 152], [100, 156], [114, 152], [94, 163], [106, 163], [100, 170]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7"/>`).join('')}</g>` },
  schal: { box: '54 126 94 64', hide: ['tag'], front: `<path d="M64 138 Q100 160 136 138" fill="none" stroke="#FF7A8A" stroke-width="13" stroke-linecap="round"/>
    <path d="M64 138 Q100 160 136 138" fill="none" stroke="#FFD0D6" stroke-width="13" stroke-dasharray="4 8"/>
    <path d="M75 146 L68 176 L81 178.5 L85 150 Z" fill="#FF7A8A" stroke="#D94F5E" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M69 177 l-.6 5.5 M73.4 177.8 l-.4 5.5 M77.6 178.5 l0 5.5" stroke="#FF7A8A" stroke-width="2.2" stroke-linecap="round"/>` },
  perlen: { box: '60 134 80 34', hide: ['tag'], front: pearls },
  schuerze: { box: '68 132 64 64', hide: ['tag'], front: `<path d="M76 146 Q100 154 124 146 L128 186 Q100 194 72 186 Z" fill="#7A4A2A" stroke="#4E2D16" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M76 146 Q78 139 86 137 M124 146 Q122 139 114 137" stroke="#7A4A2A" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <rect x="88" y="167" width="24" height="12" rx="3" fill="#9A6538" stroke="#4E2D16" stroke-width="1.6"/>
    <g fill="#FFD0D6">${heartP(100, 157, 4.4)}</g>` },
  medaille: { box: '82 140 36 46', hide: ['tag'], front: `<path d="M89 146 L97.5 165 M111 146 L102.5 165" stroke="#5AA2FF" stroke-width="5.4" stroke-linecap="round"/>
    <circle cx="100" cy="172" r="10" fill="#FFD36E" stroke="#E0A23A" stroke-width="2.4"/>${star5(100, 172.5, 5.6, '#E8B23A')}` },
  goldstern: { box: '80 138 40 52', hide: ['tag'], front: `<path d="M90 145 L97 162 M110 145 L103 162" stroke="#FF6FB5" stroke-width="5" stroke-linecap="round"/><path d="M90 145 L97 162" stroke="#FFE27A" stroke-width="1.6"/>
    <g class="it-glow">${star5(100, 172, 12, '#FFD36E', '#E0A23A')}</g><text x="100" y="175.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#B9851F" font-family="system-ui,sans-serif">×2</text>` },
  herz: {
    box: '78 140 44 44', hide: ['tag'],
    front: (c) => {
      const chain = '<path d="M76 143 Q100 160 124 143" fill="none" stroke="#FFD36E" stroke-width="2" stroke-dasharray="2.4 2"/><path d="M100 153 V157" stroke="#FFD36E" stroke-width="2"/>';
      if (c.joined) {
        return `${chain}<g class="it-joined"><path d="${halfL}" fill="#FF6FB5" stroke="#E0A23A" stroke-width="2"/><path d="${halfR}" fill="#9B6BFF" stroke="#E0A23A" stroke-width="2"/>
          <g class="it-twinkle">${star4(86, 156, 3.2, '#FFF6B8')}${star4(115, 177, 2.6, '#FFF6B8')}</g></g>`;
      }
      const mine = c.me === 'joh' ? halfR : halfL;
      const other = c.me === 'joh' ? halfL : halfR;
      return `${chain}<path d="${other}" fill="none" stroke="#FFD36E" stroke-width="1.4" stroke-dasharray="2 2" opacity=".6"/>
        <path d="${mine}" fill="${c.me === 'joh' ? '#9B6BFF' : '#FF6FB5'}" stroke="#E0A23A" stroke-width="2"/>`;
    },
  },
  lichterkette: { box: '56 134 88 44', hide: ['tag'], front: `<path d="M62 140 Q100 164 138 140" fill="none" stroke="#2E7D4F" stroke-width="2.2"/>${bulbs}` },

  // =================== Rücken ===================
  rucksack: { box: '60 118 106 74', back: `<rect x="118" y="126" width="44" height="52" rx="12" fill="#FFB547" stroke="#C97F1A" stroke-width="2.4"/>
    <rect x="126" y="150" width="28" height="18" rx="5" fill="#FFCA70" stroke="#C97F1A" stroke-width="2"/><path d="M130 158 h20" stroke="#C97F1A" stroke-width="1.6"/>`,
    front: `<path d="M80 141 Q75 162 80 182 M120 141 Q125 162 120 182" stroke="#C97F1A" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  feenfluegel: { box: '14 92 172 96', back: mirror(`<path d="M66 140 Q22 96 24 128 Q26 150 62 152 Q32 166 42 182 Q54 192 70 160 Z" fill="rgba(159,240,255,.45)" stroke="#9FF0FF" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M62 146 Q42 124 32 124 M62 156 Q50 170 46 178" fill="none" stroke="#fff" stroke-width="1.4" opacity=".7"/>`) },
  panzer: { box: '40 110 120 92', back: `<ellipse cx="100" cy="156" rx="55" ry="41" fill="#5DB36F" stroke="#3D8A4E" stroke-width="3"/>
    <path d="M48 140 L60 128 M152 140 L140 128 M46 166 L58 170 M154 166 L142 170 M64 190 L72 180 M136 190 L128 180 M100 115 V124" stroke="#3D8A4E" stroke-width="2.4" stroke-linecap="round"/>` },
  umhang: { box: '36 128 128 80', back: `<path d="M70 135 Q100 148 130 135 L160 193 Q100 208 40 193 Z" fill="#E8456B" stroke="#B02A4D" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M72 140 L52 188 M128 140 L148 188" stroke="#FF8FA8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>` },
  engelsfluegel: { box: '8 94 184 86', back: mirror(`<path d="M66 138 Q30 96 14 112 Q10 126 26 132 Q14 142 28 150 Q18 160 36 164 Q30 174 50 172 Q62 168 70 158 Z" fill="#fff" stroke="#D9CCFF" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M60 140 Q40 124 26 122 M60 148 Q42 144 30 144 M62 156 Q48 160 40 164" fill="none" stroke="#E6DCF7" stroke-width="1.6"/>`) },
  jetpack: { box: '34 112 132 88', back: mirror(`<rect x="42" y="116" width="24" height="52" rx="11" fill="#C9D3E6" stroke="#7D8BA8" stroke-width="2.4"/><rect x="46" y="124" width="16" height="6" rx="3" fill="#FF5D8F"/>
    <g class="it-flame"><path d="M46 168 Q54 194 62 168 Z" fill="#FF9A3D"/><path d="M50 168 Q54 184 58 168 Z" fill="#FFE27A"/></g>`) },
  sternumhang: { box: '36 128 128 80', back: `<path d="M70 135 Q100 148 130 135 L160 193 Q100 208 40 193 Z" fill="#2B2A7A" stroke="#6E4CF0" stroke-width="2.6" stroke-linejoin="round"/>
    ${star5(56, 182, 5, '#FFE27A')}${star5(146, 184, 4, '#FFE27A')}${star4(62, 160, 3, '#9FF0FF')}${star4(140, 162, 3, '#FF9DCB')}${star4(150, 196, 2.4, '#fff')}${star4(48, 198, 2.4, '#fff')}
    <path d="M136 172 a6 6 0 1 0 5 9 a4.6 4.6 0 1 1 -5 -9 z" fill="#FFE27A"/>` },
  drachenfluegel: { box: '2 80 196 90', back: mirror(`<path d="M68 136 L22 86 L30 110 L8 110 L26 126 L4 134 L30 146 L20 162 L62 156 Z" fill="#7C4DFF" stroke="#3A22A8" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M66 138 L22 86 M64 142 L8 110 M64 146 L4 134 M64 150 L20 162" stroke="#B9A1FF" stroke-width="1.6" opacity=".8"/>`) },
  fledermaus: { box: '18 104 164 54', back: mirror(`<path d="M68 140 Q46 106 22 114 Q30 122 26 132 Q37 129 38 140 Q46 135 50 148 Q58 143 66 152 Z" fill="#4A2A80" stroke="#B9A1FF" stroke-width="2" stroke-linejoin="round"/>`) },
  amor: { box: '18 100 164 70', back: mirror(`<path d="M66 140 Q40 108 26 118 Q22 128 34 132 Q24 140 36 146 Q30 154 44 156 Q58 156 68 152 Z" fill="#FFD0E6" stroke="#FF8CC6" stroke-width="2" stroke-linejoin="round"/>
    <g fill="#FF6FB5">${heartP(28, 116, 4.6)}</g>`) },

  // =================== Pfote ===================
  wolle: { box: '118 164 56 40', front: `<path d="M147 190 Q134 199 124 193" fill="none" stroke="#FF8CC6" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="157" cy="184" r="12" fill="#FF8CC6" stroke="#D94F92" stroke-width="2.2"/>
    <path d="M148 177 Q159 185 152 195 M155 173 Q168 181 163 195 M146 186 Q156 179 168 182" fill="none" stroke="#FFD0E6" stroke-width="1.8" stroke-linecap="round"/>` },
  maus: { box: '24 166 48 34', front: `<path d="M53 190 Q62 197 69 190" fill="none" stroke="#FF8CC6" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="42" cy="187" rx="12.5" ry="8.5" fill="#D2CAE3" stroke="#8B7FA8" stroke-width="2.2"/>
    <circle cx="39" cy="178.5" r="5" fill="#ECE6F6" stroke="#8B7FA8" stroke-width="2"/><circle cx="39" cy="178.5" r="2.2" fill="#FFB3D9"/>
    <circle cx="34" cy="185" r="1.5" fill="#3A2A55"/><circle cx="29.8" cy="188.4" r="2" fill="#FF8CC6"/>` },
  lupe: { box: '24 140 44 58', front: `<path d="M51 172 L61 193" stroke="#8A5A32" stroke-width="6" stroke-linecap="round"/>
    <circle cx="44" cy="159" r="13" fill="rgba(200,240,255,.4)" stroke="#C9A04A" stroke-width="4"/>
    <path class="it-glint" d="M37 153 Q40 149 45 149" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>` },
  tasse: { box: '22 150 48 48', front: `<path d="M28 170 H56 L53 192 Q42 197 31 192 Z" fill="#fff" stroke="#C9B8E8" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M56 175 Q65 176 64 183 Q63 189 54 189" fill="none" stroke="#C9B8E8" stroke-width="2.6"/>
    <ellipse cx="42" cy="171" rx="13" ry="3" fill="#7A4A2A"/><g fill="#FFE0C2">${heartP(42, 171.4, 2.6)}</g>
    <path class="it-steam" d="M37 164 q-3 -5 0 -9 q3 -4 0 -8 M47 164 q-3 -5 0 -9 q3 -4 0 -8" stroke="#D9CCFF" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>` },
  ballon: { box: '8 64 46 50', front: `<path d="M70 187 Q42 150 52 122 Q58 106 32 100" fill="none" stroke="#B8A6E6" stroke-width="1.6"/>
    <g class="it-bob"><g fill="#FF4F7B" stroke="#C22656" stroke-width="2">${heartP(30, 85, 15)}</g><path d="M21 79 Q23 73 29 73" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7" stroke-linecap="round"/></g>` },
  zauberstab: { box: '12 120 56 76', front: `<path d="M62 190 L37 153" stroke="#2A1A3E" stroke-width="5" stroke-linecap="round"/><path d="M62 190 L57 182" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    ${star5(34, 147, 10, '#FFD36E', '#E0A23A')}<g class="it-twinkle">${star4(20, 132, 4, '#9FF0FF')}${star4(47, 128, 3, '#FF9DCB')}</g>` },
  mikrofon: { box: '12 116 56 80', front: `<path d="M58 192 L47 165" stroke="#3A2A55" stroke-width="6" stroke-linecap="round"/>
    <circle cx="43" cy="156" r="10" fill="#C9D3E6" stroke="#5E6B88" stroke-width="2.2"/><path d="M36 153 H50 M35 158 H51 M39 148 V164 M47 148 V164" stroke="#8FA3C7" stroke-width="1.2"/>
    <g class="it-bob">${note(20, 134, '#FF6FB5')}</g>` },
  giesskanne: { box: '18 150 62 50', front: `<path d="M52 180 L66 166" stroke="#5DB36F" stroke-width="5" stroke-linecap="round"/><circle cx="67" cy="165" r="4.2" fill="#5DB36F" stroke="#3D8A4E" stroke-width="1.6"/>
    <path d="M28 173 Q39 158 50 173" fill="none" stroke="#3D8A4E" stroke-width="3"/>
    <path d="M24 173 H54 L52 197 H26 Z" fill="#5DB36F" stroke="#3D8A4E" stroke-width="2.2" stroke-linejoin="round"/>${bloom(39, 186, '#FF9DCB')}
    <g class="it-drops" fill="#7CC8FF"><ellipse cx="72" cy="172" rx="1.6" ry="2.6"/><ellipse cx="75" cy="180" rx="1.6" ry="2.6"/></g>` },
  papagei: { box: '24 98 44 74', front: `<path d="M42 146 L35 167 L43 160 L46 169 L49 146 Z" fill="#FFD36E" stroke="#C9A04A" stroke-width="1.4" stroke-linejoin="round"/>
    <ellipse cx="45" cy="132" rx="11" ry="15" fill="#FF4F4F" stroke="#B81E1E" stroke-width="2"/>
    <path d="M39 127 Q30 140 40 152 Q47 140 45 127Z" fill="#3BA0FF" stroke="#1F6FC2" stroke-width="1.6"/>
    <circle cx="49" cy="116" r="8" fill="#FF4F4F" stroke="#B81E1E" stroke-width="2"/>
    <path d="M56 113 Q63 115 57 122 Z" fill="#FFD36E" stroke="#C9A04A" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="51" cy="114" r="2.2" fill="#fff"/><circle cx="51.6" cy="114" r="1.1" fill="#1A0F2E"/>` },
  federschwert: { box: '10 72 60 126', front: `<path d="M58 176 L30 112" stroke="#FF6FB5" stroke-width="10" stroke-linecap="round" opacity=".35"/>
    <path d="M58 176 L30 112" stroke="#FFE6F3" stroke-width="3.6" stroke-linecap="round"/>
    <rect x="52" y="174" width="10" height="20" rx="3" fill="#8B7FA8" stroke="#3A2A55" stroke-width="1.8" transform="rotate(-24 57 184)"/>
    <path d="M30 112 Q15 96 21 78 Q34 91 30 112 Z" fill="#fff" stroke="#FF8CC6" stroke-width="1.6"/><path d="M30 110 Q24 96 22 82" stroke="#FF8CC6" stroke-width="1" fill="none"/>` },
  goldfisch: { box: '16 144 52 56', front: `<circle cx="40" cy="174" r="20" fill="rgba(159,240,255,.35)" stroke="#CFE9FF" stroke-width="2.4"/>
    <path d="M22 166 Q40 162 58 166" stroke="#7CC8FF" stroke-width="1.6" fill="none" opacity=".7"/>
    <g class="it-swim"><path d="M34 178 Q41 169 49 176 Q41 185 34 178 Z" fill="#FF9A3D"/><path d="M34 178 L27 172 L28 184 Z" fill="#FF9A3D"/><circle cx="45" cy="176" r="1.3" fill="#1A0F2E"/></g>
    <circle cx="50" cy="165" r="2" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="53" cy="157" r="1.4" fill="none" stroke="#fff" stroke-width="1.2"/>` },
  zuckerstange: { box: '30 134 40 66', front: `<path d="M40 196 V156 Q40 142 52 142 Q62 142 62 152" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
    <path d="M40 196 V156 Q40 142 52 142 Q62 142 62 152" fill="none" stroke="#E8344E" stroke-width="8" stroke-dasharray="5 6"/>` },

  // =================== Aura ===================
  seifenblasen: { box: '4 8 192 130', front: `<g class="it-float">${bubble(26, 60, 10)}${bubble(174, 48, 7)}${bubble(16, 122, 6)}${bubble(184, 112, 9)}${bubble(42, 26, 5)}</g>` },
  noten: { box: '8 16 186 120', front: `<g class="it-float">${note(26, 54, '#FF6FB5')}${note(166, 40, '#9B6BFF')}${note(176, 122, '#47B5FF')}${note(14, 130, '#FFB547')}</g>` },
  herzregen: { box: '6 16 188 140', front: `<g class="it-fall" fill="#FF6FB5">${heartP(24, 40, 6)}${heartP(176, 30, 5)}${heartP(186, 96, 6)}${heartP(14, 110, 5)}${heartP(160, 150, 4)}${heartP(36, 150, 4)}</g>` },
  gewitter: { box: '10 10 64 60', front: `<g class="it-bob"><path d="M18 40 Q13 28 26 26 Q30 14 44 18 Q56 14 58 28 Q68 30 64 40 Z" fill="#6B6488" stroke="#4A4466" stroke-width="2"/>
    <path class="it-bolt" d="M41 40 L35 52 L41 52 L36 64 L48 48 L42 48 L46 40 Z" fill="#FFE27A" stroke="#E0A23A" stroke-width="1.2" stroke-linejoin="round"/>
    <g fill="#9FD3FF"><ellipse cx="25" cy="48" rx="1.6" ry="3"/><ellipse cx="56" cy="50" rx="1.6" ry="3"/></g></g>` },
  pixel: { box: '6 10 188 140', front: `<g class="it-twinkle">${[[22, 44, '#FF6FB5'], [32, 36, '#47E5FF'], [170, 30, '#FFE27A'], [180, 40, '#9B6BFF'], [186, 120, '#5DDB8A'], [14, 128, '#FF8A3D'], [176, 132, '#FF6FB5'], [26, 140, '#47E5FF']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="6" height="6" fill="${c}"/>`).join('')}</g>` },
  glitzer: { box: '10 6 180 150', front: `<g class="it-twinkle">${star4(28, 62, 8, '#FFE27A')}${star4(42, 22, 5.5, '#C9B2FF')}${star4(176, 70, 6.5, '#FF9DCB')}${star4(18, 128, 5, '#9FF0FF')}${star4(186, 140, 5, '#FFE27A')}</g>` },
  gluehwuermchen: { box: '4 10 192 150', front: `<g class="it-drift">${ff(22, 50)}${ff(178, 36)}${ff(188, 112)}${ff(12, 126)}${ff(160, 156)}${ff(40, 160)}</g>` },
  sternenstaub: { box: '6 8 188 150', front: `<circle cx="170" cy="38" r="9" fill="#FF9DCB" stroke="#D94F92" stroke-width="1.6"/><ellipse cx="170" cy="38" rx="15" ry="4.4" fill="none" stroke="#FFE27A" stroke-width="2" transform="rotate(-18 170 38)"/>
    <g class="it-twinkle">${star4(26, 46, 5, '#fff')}${star4(40, 22, 3, '#9FF0FF')}${star4(16, 120, 4, '#FFE27A')}${star4(184, 104, 4, '#fff')}${star4(178, 150, 3, '#9FF0FF')}</g>` },
  regenbogen: { box: '0 18 200 120', back: `<g fill="none" stroke-width="7" opacity=".9">${['#FF6F91', '#FFB547', '#FFE27A', '#7DE0A0', '#6FC4FF', '#B08CFF'].map((c, i) => `<path d="M${10 + i * 7} 130 A${90 - i * 7} ${90 - i * 7} 0 0 1 ${190 - i * 7} 130" stroke="${c}"/>`).join('')}</g>` },
  sternschnuppe: { box: '96 4 100 70', front: (c) => `<defs><linearGradient id="${c.uid}-st" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></linearGradient></defs>
    <g class="it-shoot"><path d="M172 20 L124 52" stroke="url(#${c.uid}-st)" stroke-width="4" stroke-linecap="round"/>${star5(174, 18, 7, '#FFE27A', '#E0A23A')}</g>
    <g class="it-shoot b"><path d="M150 60 L118 80" stroke="url(#${c.uid}-st)" stroke-width="3" stroke-linecap="round"/>${star5(152, 58, 5, '#FFF6B8')}</g>` },
  schnee: { box: '4 6 192 160', front: `<g class="it-fall">${flake(24, 34, 5)}${flake(176, 26, 4)}${flake(186, 96, 5)}${flake(14, 110, 4)}${flake(162, 152, 3.4)}${flake(36, 160, 3.4)}${flake(100, 14, 3)}</g>` },

  // =================== Fell ===================
  herzfleck: { box: '0 0 200 200', fur: { body: (c) => `<g ${BC(c.uid)} fill="#FF6FB5" opacity=".85">${heartP(100, 172, 10)}</g>` } },
  tiger: { box: '0 0 200 200', fur: {
    head: (c) => `<g ${HC(c.uid)} fill="#FF9A3D" opacity=".85"><path d="M92 53 L100 70 L108 53 Z"/><path d="M77 58 L86 71 L90 56 Z"/><path d="M123 58 L114 71 L110 56 Z"/><path d="M44 95 L60 100 L44 105 Z"/><path d="M45 110 L58 113 L46 119 Z"/><path d="M156 95 L140 100 L156 105 Z"/><path d="M155 110 L142 113 L154 119 Z"/></g>`,
    body: (c) => `<g ${BC(c.uid)} fill="#FF9A3D" opacity=".85"><path d="M56 150 L75 156 L56 162 Z"/><path d="M57 170 L73 175 L59 181 Z"/><path d="M144 150 L125 156 L144 162 Z"/><path d="M143 170 L127 175 L141 181 Z"/></g>`,
    tail: `<path d="${TAIL}" fill="none" stroke="#FF9A3D" stroke-width="15" stroke-dasharray="5 9" opacity=".9"/>` } },
  kuh: { box: '0 0 200 200', fur: {
    head: (c) => `<g ${HC(c.uid)} fill="#F4EEFF"><path d="M58 70 Q64 56 80 60 Q90 68 81 78 Q70 84 60 80 Z"/><path d="M134 128 Q142 120 152 126 L156 140 Q142 140 134 128 Z"/></g>`,
    body: (c) => `<g ${BC(c.uid)} fill="#F4EEFF"><path d="M62 150 Q75 139 88 151 Q90 166 75 168 Q60 166 62 150 Z"/><path d="M111 172 Q122 161 135 169 Q137 185 122 187 Q109 183 111 172 Z"/></g>`,
    ears: '<path d="M142 35 L143.5 58 L127 47 Z" fill="#F4EEFF" opacity=".95"/>' } },
  neonohren: { box: '0 0 200 200', fur: { ears: `<g class="it-glow"><path d="M62 70 L63 46 L80 59 Z M138 70 L137 46 L120 59 Z" fill="#47E5FF" opacity=".95"/>
    <path d="M55 82 L58 32 L92 58 M145 82 L142 32 L108 58" fill="none" stroke="#47E5FF" stroke-width="2.4" stroke-linejoin="round"/></g>` } },
  zwillingssocken: { box: '0 0 200 200', fur: { feet: [83, 117].map((x) => `<ellipse cx="${x}" cy="189" rx="13" ry="8.5" fill="#FF8CC6" stroke="#7C4DFF" stroke-width="3"/>
    <path d="M${x - 10} 186 h20 M${x - 12} 191 h24" stroke="#fff" stroke-width="2.2"/><g fill="#9B6BFF">${heartP(x, 189, 2.6)}</g>`).join('') } },
  goldpfoten: { box: '0 0 200 200', fur: { feet: [83, 117].map((x) => `<ellipse cx="${x}" cy="189" rx="13" ry="8.5" fill="#FFD36E" stroke="#E0A23A" stroke-width="3"/>
    <circle cx="${x}" cy="191" r="3" fill="#FF9DCB"/><circle cx="${x - 5}" cy="186" r="1.7" fill="#FF9DCB"/><circle cx="${x}" cy="184.5" r="1.7" fill="#FF9DCB"/><circle cx="${x + 5}" cy="186" r="1.7" fill="#FF9DCB"/>`).join('') } },
  regenbogenschwanz: { box: '0 0 200 200', fur: { tail: `<g fill="none" stroke-linecap="round">${[['#FF6FB5', 15], ['#FFE27A', 11], ['#7DE0A0', 7], ['#6FC4FF', 3]].map(([c, w]) => `<path d="${TAIL}" pathLength="100" stroke-dasharray="36 100" stroke-dashoffset="-64" stroke="${c}" stroke-width="${w}"/>`).join('')}</g>` } },
  galaxie: { box: '0 0 200 200', fur: {
    head: (c) => `<g ${HC(c.uid)}><ellipse cx="80" cy="68" rx="28" ry="12" fill="#B06BFF" opacity=".35"/><ellipse cx="128" cy="76" rx="18" ry="9" fill="#FF6FB5" opacity=".25"/>
      <g fill="#fff">${[[70, 64, 1.4], [88, 59, 1], [118, 63, 1.3], [134, 72, 1], [50, 92, 1.2], [150, 96, 1.2], [104, 70, 0.9], [60, 78, 0.9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>${star4(98, 58, 3.4, '#fff')}${star4(142, 84, 2.6, '#9FF0FF')}</g>`,
    body: (c) => `<g ${BC(c.uid)}><ellipse cx="100" cy="168" rx="32" ry="12" fill="#47E5FF" opacity=".18" transform="rotate(-14 100 168)"/>
      <g fill="#fff">${[[72, 150, 1.3], [90, 176, 1], [118, 160, 1.4], [128, 180, 1], [80, 186, 1], [108, 146, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>${star4(84, 164, 3, '#FFE27A')}</g>`,
    tail: `<path d="${TAIL}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round" opacity=".9"/>`,
    ears: `${star4(70, 56, 3, '#fff')}${star4(131, 56, 2.6, '#9FF0FF')}` } },

  // =================== Platz ===================
  karton: { box: '0 0 200 200', back: `<path d="M44 160 L36 134 L82 146 L86 160 Z" fill="#E2B477" stroke="#9A6A34" stroke-width="2.2" stroke-linejoin="round"/><path d="M156 160 L164 134 L118 146 L114 160 Z" fill="#E2B477" stroke="#9A6A34" stroke-width="2.2" stroke-linejoin="round"/>`,
    front: `<path d="M42 160 H158 L153 200 H47 Z" fill="#D9A766" stroke="#9A6A34" stroke-width="2.4" stroke-linejoin="round"/><path d="M42 161 H158" stroke="#B9844A" stroke-width="4"/>
      <text x="100" y="186" text-anchor="middle" font-size="12" font-weight="900" letter-spacing="1" fill="#9A6A34" font-family="system-ui,sans-serif">OSCAR</text>` },
  waeschekorb: { box: '0 0 200 200', back: `<ellipse cx="100" cy="164" rx="60" ry="8" fill="#E2CDAA" stroke="#B9A07A" stroke-width="2"/>`,
    front: `<path d="M40 164 H160 L150 200 H50 Z" fill="#F1E1C6" stroke="#B9A07A" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M44 176 H156 M47 188 H153" stroke="#D8C29E" stroke-width="2"/><path d="M62 166 V198 M82 166 V198 M100 166 V198 M118 166 V198 M138 166 V198" stroke="#D8C29E" stroke-width="2"/>
      <path d="M128 160 Q136 170 132 182 Q140 184 142 176 Q142 166 134 158 Z" fill="#FF8CC6" stroke="#D94F92" stroke-width="1.6"/>` },
  kissen: { box: '0 0 200 200', front: `<path d="M34 183 Q30 172 44 170 H156 Q170 172 166 183 Q170 195 156 197 H44 Q30 195 34 183 Z" fill="#FF8CC6" stroke="#D94F92" stroke-width="2.4"/>
      <path d="M44 176 Q100 172 156 176" stroke="#FFB3D9" stroke-width="2" fill="none"/><circle cx="100" cy="184" r="3.2" fill="#D94F92"/>
      <path d="M34 172 l-5 -4 M166 172 l5 -4 M34 195 l-5 4 M166 195 l5 4" stroke="#FFD36E" stroke-width="3" stroke-linecap="round"/>` },
  pizza: { box: '0 0 200 200', back: `<path d="M42 178 L56 118 H144 L158 178 Z" fill="#E8D2B0" stroke="#B9A07A" stroke-width="2.2" stroke-linejoin="round"/>
      <text x="100" y="134" text-anchor="middle" font-size="11" font-weight="900" fill="#E8344E" font-family="system-ui,sans-serif">PIZZA</text><ellipse cx="128" cy="160" rx="6" ry="4" fill="#D9B98A" opacity=".7"/>`,
    front: `<path d="M36 178 H164 L158 199 H42 Z" fill="#E8D2B0" stroke="#B9A07A" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M44 181 L62 181 L52 194 Z" fill="#FFCF6B" stroke="#D99A2B" stroke-width="1.6" stroke-linejoin="round"/><circle cx="53" cy="185" r="2" fill="#E8344E"/>` },
  wolke: { box: '0 0 200 200', front: `<g fill="#D9E6FF"><circle cx="54" cy="186" r="21"/><circle cx="80" cy="179" r="25"/><circle cx="120" cy="179" r="25"/><circle cx="146" cy="186" r="21"/><rect x="50" y="184" width="100" height="18"/></g>
      <g fill="#fff"><circle cx="54" cy="186" r="18.5"/><circle cx="80" cy="179" r="22.5"/><circle cx="120" cy="179" r="22.5"/><circle cx="146" cy="186" r="18.5"/><rect x="52" y="186" width="96" height="16"/></g>
      <path d="M70 172 Q76 166 84 167" stroke="#EAF1FF" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  thron: { box: '0 0 200 200', back: `<path d="M38 200 V96 Q38 70 62 66 Q100 38 138 66 Q162 70 162 96 V200 Z" fill="#B0263F" stroke="#E0A23A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M52 196 V100 Q52 82 68 80 Q100 60 132 80 Q148 82 148 100 V196 Z" fill="#D9344F"/>
      <circle cx="100" cy="48" r="6" fill="#FFD36E" stroke="#E0A23A" stroke-width="2"/><circle cx="62" cy="66" r="4.4" fill="#FFD36E"/><circle cx="138" cy="66" r="4.4" fill="#FFD36E"/>`,
    front: `<rect x="28" y="158" width="32" height="12" rx="6" fill="#FFD36E" stroke="#E0A23A" stroke-width="2"/><rect x="140" y="158" width="32" height="12" rx="6" fill="#FFD36E" stroke="#E0A23A" stroke-width="2"/>
      <rect x="34" y="170" width="12" height="30" fill="#B0263F" stroke="#E0A23A" stroke-width="2"/><rect x="154" y="170" width="12" height="30" fill="#B0263F" stroke="#E0A23A" stroke-width="2"/>
      <rect x="52" y="188" width="96" height="12" rx="4" fill="#7C4DFF" stroke="#E0A23A" stroke-width="2"/>` },
  ufo: { box: '0 0 200 200', front: `<path d="M84 196 L74 200 H126 L116 196 Z" fill="rgba(159,240,255,.45)"/>
      <ellipse cx="100" cy="182" rx="72" ry="16" fill="#C9D3E6" stroke="#7D8BA8" stroke-width="2.6"/><ellipse cx="100" cy="177" rx="48" ry="7" fill="#E9EEF7"/>
      <g class="it-lights">${[40, 62, 84, 106, 128, 150].map((x, i) => `<circle style="--k:${i}" cx="${x + 5}" cy="${f1(186 + Math.sin((i / 5) * Math.PI) * 4)}" r="3.6" fill="${['#FF6FB5', '#FFE27A', '#47E5FF'][i % 3]}"/>`).join('')}</g>` },
  geschenk: { box: '0 0 200 200', back: `<g transform="rotate(-18 62 140)"><rect x="32" y="128" width="66" height="14" rx="3" fill="#E8344E" stroke="#A81F35" stroke-width="2"/><rect x="60" y="128" width="11" height="14" fill="#FFD36E"/></g>`,
    front: `<rect x="40" y="160" width="120" height="40" rx="4" fill="#E8344E" stroke="#A81F35" stroke-width="2.4"/><rect x="94.5" y="160" width="11" height="40" fill="#FFD36E"/><path d="M40 166 H160" stroke="#FFD36E" stroke-width="5"/>
      <path d="M100 164 Q84 150 82 160 Q82 168 100 164 Q116 150 118 160 Q118 168 100 164 Z" fill="#FFD36E" stroke="#E0A23A" stroke-width="1.8" stroke-linejoin="round"/>` },
  schwimmring: { box: '0 0 200 200', back: `<path d="M42 178 Q42 158 100 158 Q158 158 158 178" fill="none" stroke="#FF6FB5" stroke-width="16"/>`,
    front: `<path d="M42 176 Q42 197 100 197 Q158 197 158 176" fill="none" stroke="#FF6FB5" stroke-width="16" stroke-linecap="round"/>
      <path d="M42 176 Q42 197 100 197 Q158 197 158 176" fill="none" stroke="#fff" stroke-width="16" stroke-dasharray="12 26"/>` },
};

// Set-Boni: was dazukommt, wenn ein Set komplett ist
export const SETFX = {
  pirat: { front: '' },
  astronaut: { front: '' },
  detektiv: { front: `<g class="fx-q" font-family="system-ui,sans-serif" font-weight="900" fill="#FFD36E"><text x="150" y="48" font-size="18">?</text><text x="164" y="30" font-size="12">?</text></g>` },
  barista: { front: `<g class="fx-hearts" fill="#FF9DCB">${heartP(38, 158, 3.6)}${heartP(47, 150, 2.8)}${heartP(41, 142, 2.4)}</g>` },
  zauberer: { front: `<g class="fx-sparks">${star4(22, 140, 4, '#FFE27A')}${star4(46, 136, 3, '#9FF0FF')}${star4(30, 124, 3.4, '#FF9DCB')}${star4(16, 152, 2.6, '#fff')}</g>` },
  koenig: { back: (c) => `<defs><radialGradient id="${c.uid}-gold"><stop offset="0" stop-color="#FFE27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs><circle class="fx-glow" cx="100" cy="120" r="92" fill="url(#${c.uid}-gold)"/>` },
  weihnachten: { front: `<g class="fx-snow">${flake(30, 20, 3.4)}${flake(160, 14, 3)}${flake(90, 6, 2.6)}${flake(186, 60, 3)}${flake(12, 70, 2.6)}</g>` },
};

// Flamme der Glückssträhne an der Schwanzspitze (Stufe 1–3)
export function flame(tier) {
  if (!tier) return '';
  const [a, b] = tier === 3 ? ['#9B6BFF', '#9FF0FF'] : tier === 2 ? ['#FF5D8F', '#FFE27A'] : ['#FF9A3D', '#FFE27A'];
  const s = [0, 1, 1.25, 1.5][tier];
  return `<g transform="translate(160 113) scale(${s})"><g class="m-flame t${tier}"><path d="M0 4 Q-8 -4 -3 -14 Q-2 -8 2 -10 Q0 -18 6 -22 Q6 -12 9 -6 Q11 2 0 4 Z" fill="${a}"/><path d="M0 2 Q-4 -3 -1 -8 Q1 -5 3 -7 Q5 -2 0 2 Z" fill="${b}"/></g></g>`;
}
