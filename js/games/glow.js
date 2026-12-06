// Leuchten ohne Dauer-Rechnen (für die Canvas-Spiele im Lila-Look).
// `shadowBlur` rechnet bei JEDEM Bild eine Unschärfe aus – auf Handys einer der teuersten
// Canvas-Befehle. Hier wird der Schein einmal vorgemalt und danach nur noch „gestempelt“.
// Das Bild enthält nur den Schein (wie ihn shadowBlur malen würde), die Form selbst wird
// danach wie bisher scharf darüber gezeichnet – deshalb sieht alles genauso aus wie vorher.

const cache = new Map();
const MAX = 240; // so viele vorgemalte Scheine merken (Bildgrößen ändern sich z. B. beim Drehen des Handys)

// Vorgemaltes Bild holen oder einmal malen.
// wd/hd: Größe der Form in echten Bildschirm-Pixeln, blur: wie shadowBlur, shape(g): zeichnet die Form ab (0, 0)
function sprite(key, wd, hd, blur, color, shape) {
  let c = cache.get(key);
  if (c) return c;
  if (cache.size >= MAX) cache.clear();
  const pad = Math.ceil(blur * 1.5) + 2; // so weit reicht der Schein
  c = document.createElement('canvas');
  c.width = Math.ceil(wd) + pad * 2;
  c.height = Math.ceil(hd) + pad * 2;
  c.pad = pad;
  const g = c.getContext('2d');
  // Kniff: Die Form liegt weit links außerhalb, nur ihr Schatten landet im Bild.
  const off = c.width + 64;
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.shadowOffsetX = off;
  g.translate(pad - off, pad);
  shape(g);
  cache.set(key, c);
  return c;
}

// Stempelt den Schein in die aktuelle Zeichenfläche.
// unit: echte Pixel pro Zeichen-Einheit (bei ctx.scale(k) also k), x/y/w/h: Kasten der Form in Zeichen-Einheiten
function stamp(g, c, unit, x, y) {
  const k = 1 / unit;
  g.drawImage(c, x - c.pad * k, y - c.pad * k, c.width * k, c.height * k);
}

// Runder Schein (Glöckchen, Wollknäuel) um den Mittelpunkt (0, 0) der aktuellen Zeichenfläche
export function glowDisc(g, unit, r, color, blur) {
  const rd = Math.max(0.5, Math.round(r * unit * 2) / 2); // auf halbe Pixel genau – das sieht niemand
  const c = sprite(`d|${color}|${blur}|${rd}`, rd * 2, rd * 2, blur, color, (x) => {
    x.fillStyle = '#000';
    x.beginPath(); x.arc(rd, rd, rd, 0, Math.PI * 2); x.fill();
  });
  stamp(g, c, unit, -rd / unit, -rd / unit);
}

// Schein für eine beliebige Form. name+size machen den Schlüssel eindeutig.
// draw(x, k) zeichnet die Form ab (0, 0) in k-facher Größe (k = echte Pixel pro Einheit)
export function glowShape(g, unit, name, x, y, w, h, color, blur, draw) {
  const wd = w * unit, hd = h * unit;
  const c = sprite(`s|${name}|${color}|${blur}|${Math.round(wd * 2)}|${Math.round(hd * 2)}`, wd, hd, blur, color, (cx) => draw(cx, unit));
  stamp(g, c, unit, x, y);
}

// Farbverläufe merken statt sie in jedem Bild neu zu bauen (gleiches Ergebnis, weniger Arbeit)
export function gradCache(max = 64) {
  const m = new Map();
  return (key, make) => {
    let v = m.get(key);
    if (!v) { if (m.size >= max) m.clear(); v = make(); m.set(key, v); }
    return v;
  };
}
