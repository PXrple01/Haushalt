// Blumen für euren Garten – jedes Spiel lässt eine andere wachsen. Reine SVG-Texte (ohne Browser testbar).
// Bild: viewBox 0 0 40 64, Blüte um (20, 20), Stiel bis unten. both = ihr habt beide gespielt → Blatt als Herz.

const C = (n, f) => Array.from({ length: n }, (_, i) => f(i, (i / n) * 360));

const BLOOM = {
  daisy: ({ c, c2, n = 12, len = 9, wid = 3.2 }) =>
    C(n, (i, a) => `<ellipse cx="20" cy="${20 - len}" rx="${wid}" ry="${len}" fill="${c}" stroke="rgba(0,0,0,.08)" stroke-width=".6" transform="rotate(${a} 20 20)"/>`).join('')
    + `<circle cx="20" cy="20" r="${len * 0.55}" fill="${c2}"/><circle cx="18.6" cy="18.6" r="${len * 0.2}" fill="#fff" opacity=".5"/>`,
  round: ({ c, c2, c3 = '#FFE27A', n = 5, r = 6.4, d = 6.6 }) =>
    C(n, (i, a) => `<circle cx="20" cy="${20 - d}" r="${r}" fill="${i === 0 || i === n - 1 ? c : c2 || c}" transform="rotate(${a} 20 20)"/>`).join('')
    + `<circle cx="20" cy="20" r="3.4" fill="${c3}"/>`,
  star: ({ c, c2 = '#FFE27A', n = 5, R = 13, r = 5.2 }) => {
    const pts = C(n * 2, (i) => { const a = (Math.PI * i) / n - Math.PI / 2, k = i % 2 ? r : R; return `${(20 + Math.cos(a) * k).toFixed(2)},${(20 + Math.sin(a) * k).toFixed(2)}`; }).join(' ');
    return `<polygon points="${pts}" fill="${c}" stroke="rgba(0,0,0,.1)" stroke-width=".6" stroke-linejoin="round"/><circle cx="20" cy="20" r="3" fill="${c2}"/>`;
  },
  tulip: ({ c, c2 }) => `<path d="M10 14 Q10 30 20 31 Q30 30 30 14 L25 19 L20 11 L15 19 Z" fill="${c}"/><path d="M15 19 L20 11 L25 19 Q24 28 20 30 Q16 28 15 19Z" fill="${c2}" opacity=".9"/>`,
  rose: ({ c, c2 }) => `<circle cx="20" cy="20" r="12" fill="${c}"/>`
    + C(5, (i, a) => `<path d="M20 9 Q27 12 26 19" fill="none" stroke="${c2}" stroke-width="1.6" stroke-linecap="round" transform="rotate(${a} 20 20)"/>`).join('')
    + `<path d="M20 15 Q25 16 24 21 Q22 25 18 23 Q15 20 18 17" fill="none" stroke="${c2}" stroke-width="1.8" stroke-linecap="round"/>`,
  sun: ({ c = '#FFC93C', c2 = '#7A4A1E' }) =>
    C(16, (i, a) => `<path d="M20 4 Q23.4 11 20 13 Q16.6 11 20 4Z" fill="${c}" transform="rotate(${a} 20 20)"/>`).join('')
    + `<circle cx="20" cy="20" r="7.4" fill="${c2}"/>` + C(8, (i, a) => `<circle cx="20" cy="15.8" r=".9" fill="#C08A4A" transform="rotate(${a} 20 20)"/>`).join(''),
  bell: ({ c, c2 }) => `<path d="M20 8 Q30 6 32 16" fill="none" stroke="#5DB36F" stroke-width="1.6"/>`
    + `<path d="M8 14 Q8 26 4 28 L20 28 Q16 26 16 14 Q12 9 8 14Z" fill="${c}"/><path d="M4 28 Q6 31 8 28 Q10 31 12 28 Q14 31 16 28 Q18 31 20 28" fill="${c2}"/>`
    + `<path d="M26 18 Q26 27 23 29 L35 29 Q32 27 32 18 Q29 14 26 18Z" fill="${c}"/><path d="M23 29 Q25 31.5 27 29 Q29 31.5 31 29 Q33 31.5 35 29" fill="${c2}"/>`,
  lavender: ({ c, c2 }) => C(7, (i) => {
    const y = 6 + i * 3.6, dx = i % 2 ? 3 : -3;
    return `<ellipse cx="${20 + dx}" cy="${y}" rx="2.6" ry="3.4" fill="${i % 2 ? c : c2}"/><ellipse cx="${20 - dx * 0.4}" cy="${y + 1.4}" rx="2.2" ry="3" fill="${c}"/>`;
  }).join(''),
  clover: ({ c, c2 }) => C(4, (i, a) => `<path d="M20 20 C14 15 13 8 17 7 C19 6.5 20 8.5 20 10 C20 8.5 21 6.5 23 7 C27 8 26 15 20 20Z" fill="${i % 2 ? c : c2}" transform="rotate(${a + 45} 20 20)"/>`).join('')
    + '<circle cx="20" cy="20" r="1.6" fill="#3F8F57"/>',
  lily: ({ c, c2 }) => C(8, (i, a) => `<path d="M20 20 Q15 11 20 5 Q25 11 20 20Z" fill="${c2}" transform="rotate(${a + 22.5} 20 20)"/>`).join('')
    + C(6, (i, a) => `<path d="M20 20 Q16 13 20 8 Q24 13 20 20Z" fill="${c}" transform="rotate(${a} 20 20)"/>`).join('')
    + '<circle cx="20" cy="20" r="2.6" fill="#FFE27A"/>',
  puff: ({ c = '#fff' }) => C(18, (i, a) => `<g transform="rotate(${a} 20 20)"><path d="M20 20 V8.5" stroke="${c}" stroke-width=".7" opacity=".85"/><circle cx="20" cy="8" r="1.5" fill="${c}"/></g>`).join('')
    + '<circle cx="20" cy="20" r="2.8" fill="#E8E2C8"/>',
  cluster: ({ c, c2 }) => C(9, (i) => {
    const a = i * 2.4, rr = i ? 3.2 + (i % 3) * 2.6 : 0, x = 20 + Math.cos(a) * rr, y = 20 + Math.sin(a) * rr;
    return C(4, (j, b) => `<circle cx="${x.toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="2" fill="${i % 2 ? c : c2}" transform="rotate(${b} ${x.toFixed(1)} ${y.toFixed(1)})"/>`).join('') + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".9" fill="#fff"/>`;
  }).join(''),
  poppy: ({ c, c2 = '#2A1A2E' }) => C(4, (i, a) => `<circle cx="20" cy="13" r="8" fill="${c}" stroke="rgba(0,0,0,.12)" stroke-width=".6" transform="rotate(${a + 45} 20 20)"/>`).join('')
    + `<circle cx="20" cy="20" r="3.6" fill="${c2}"/>` + C(6, (i, a) => `<circle cx="20" cy="15" r=".8" fill="${c2}" transform="rotate(${a} 20 20)"/>`).join(''),
};

// Welches Spiel lässt welche Blume wachsen
export const FLOWERS = {
  hangman: { name: 'Gänseblümchen', kind: 'daisy', c: '#fff', c2: '#FFD23F' },
  whoami: { name: 'Lavendel', kind: 'lavender', c: '#A98BFF', c2: '#C7B3FF', tall: true },
  number: { name: 'Glücksklee', kind: 'clover', c: '#6FCF8E', c2: '#8EE0A6' },
  mime: { name: 'Mohnblume', kind: 'poppy', c: '#FF5D6C' },
  draw: { name: 'Kornblume', kind: 'star', c: '#6FA8FF', n: 8, R: 13, r: 6.5, c2: '#3B5FC9' },
  ships: { name: 'Seerose', kind: 'lily', c: '#FFC2DD', c2: '#FF8FC0' },
  escape: { name: 'Vergissmeinnicht', kind: 'round', c: '#8FC9FF', c2: '#A8D6FF' },
  krimi: { name: 'Nachtrose', kind: 'rose', c: '#6B3FA0', c2: '#3E1F66' },
  cutepresso: { name: 'Jasmin', kind: 'star', c: '#FFF8EC', c2: '#F2C14E' },
  blind: { name: 'Hortensie', kind: 'cluster', c: '#9FB4FF', c2: '#C9A0FF' },
  meld: { name: 'Stiefmütterchen', kind: 'round', c: '#7E57E8', c2: '#B39BFF', c3: '#FFD66E' },
  wave: { name: 'Kosmee', kind: 'daisy', c: '#FF9DCB', c2: '#FFD23F', n: 8, wid: 4 },
  ttt: { name: 'Pusteblume', kind: 'puff' },
  jump: { name: 'Tulpe', kind: 'tulip', c: '#FF6FAE', c2: '#FF9DCB' },
  block: { name: 'Rose', kind: 'rose', c: '#FF5F8F', c2: '#D93A6E' },
  bells: { name: 'Glockenblume', kind: 'bell', c: '#9C8BFF', c2: '#7A66F0' },
  flap: { name: 'Sonnenblume', kind: 'sun' },
  foto: { name: 'Gerbera', kind: 'daisy', c: '#FF8A5B', c2: '#FFD23F', n: 16, len: 9, wid: 2.4 },
  stars: { name: 'Mondblume', kind: 'star', c: '#FFF4B8', c2: '#FFD36E', n: 6, R: 13.5, r: 6 },
};
const FALLBACK = FLOWERS.hangman;
export const flowerOf = (game) => FLOWERS[game] || FALLBACK;

const HEART_LEAF = 'M0 0 C-2 -3 -7 -2 -6 2 C-5.4 4.6 -2 6.4 0 8 C2 6.4 5.4 4.6 6 2 C7 -2 2 -3 0 0Z';

// Eine Blume als SVG. sway: leichter Wind (Verzögerung in Sekunden), both: Herzblatt
export function flowerSVG(game, { both = false, cls = '', title = '' } = {}) {
  const f = flowerOf(game);
  const stem = f.kind === 'lavender' ? 'M20 64 Q19 44 20 30' : 'M20 64 Q18 46 20 28';
  const leaf = both
    ? `<path class="fl-heart" d="${HEART_LEAF}" transform="translate(27 44) rotate(28) scale(.9)" fill="#FF6FA8"/>`
    : '<path d="M20 48 Q28 40 33 44 Q28 50 20 48Z" fill="#6DC48A"/>';
  return `<svg class="flower ${f.kind} ${cls}" viewBox="0 0 40 64" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>
    <path d="${stem}" fill="none" stroke="#5DB36F" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M20 54 Q12 48 8 51 Q12 57 20 54Z" fill="#7BD197"/>${leaf}
    <g class="fl-bloom">${BLOOM[f.kind](f)}</g></svg>`;
}
