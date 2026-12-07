// Kleine Grundformen für Zeichnungen (Herz, Sterne, Blüte) – gemeinsam für Maskottchen und Oscars Sachen.
export const f1 = (v) => +v.toFixed(1);
export const heartP = (x, y, s) => `<path d="M${x} ${f1(y + s * 0.9)} C${f1(x - s * 1.25)} ${f1(y + s * 0.05)} ${f1(x - s * 0.6)} ${f1(y - s * 0.85)} ${x} ${f1(y - s * 0.2)} C${f1(x + s * 0.6)} ${f1(y - s * 0.85)} ${f1(x + s * 1.25)} ${f1(y + s * 0.05)} ${x} ${f1(y + s * 0.9)}Z"/>`;
export const star4 = (x, y, r, c) => `<path d="M${x} ${y - r} L${f1(x + r * 0.28)} ${f1(y - r * 0.28)} L${x + r} ${y} L${f1(x + r * 0.28)} ${f1(y + r * 0.28)} L${x} ${y + r} L${f1(x - r * 0.28)} ${f1(y + r * 0.28)} L${x - r} ${y} L${f1(x - r * 0.28)} ${f1(y - r * 0.28)}Z" fill="${c}"/>`;
export const star5 = (x, y, R, c, stroke = '') => {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI * i) / 5 - Math.PI / 2, k = i % 2 ? R * 0.45 : R; return `${f1(x + Math.cos(a) * k)},${f1(y + Math.sin(a) * k)}`; }).join(' ');
  return `<polygon points="${pts}" fill="${c}"${stroke ? ` stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"` : ''}/>`;
};
export const bloom = (x, y, c) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y - 3.4}" r="3.3" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.3" fill="#FFE27A"/>`;
// Punkt auf einer quadratischen Kurve (für Ketten, Perlen, Lichter)
export const qpt = (x0, y0, cx, cy, x1, y1, t) => [f1((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1), f1((1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1)];
// Linke Hälfte gespiegelt nach rechts (Flügel u. ä.)
export const mirror = (svg) => `${svg}<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;
