// Schreibt die Liste aller App-Dateien in sw.js und zählt die Cache-Version hoch.
// Außerdem: <link rel="modulepreload"> in index.html für alle Module, die beim Start gebraucht werden
// (main.js, „Wer spielt?“ und Lobby mit allem, was sie importieren). So lädt der Browser sie gleichzeitig
// statt Stufe für Stufe.
// Aufruf: node tests/update-sw.mjs [--bump]
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';
import { createHash } from 'node:crypto';

const roots = ['css', 'js', 'assets', 'vendor'];
const files = ['./', './index.html', './manifest.webmanifest'];
const walk = (d) => {
  for (const f of readdirSync(d).sort()) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (!/\.(map|md)$/.test(f) && !f.includes('maskable')) files.push('./' + p);
  }
};
roots.forEach(walk);
let sw = readFileSync('sw.js', 'utf8');
// Je Datei eine Prüfnummer des Inhalts: Beim Update lädt das Handy nur Dateien neu, deren Nummer sich geändert hat
const hashOf = (f) => createHash('sha1').update(readFileSync(f === './' ? 'index.html' : f.slice(2))).digest('hex').slice(0, 10);

if (process.argv.includes('--bump')) sw = sw.replace(/kicherkiste-v(\d+)/, (_, n) => `kicherkiste-v${+n + 1}`);
writeFileSync('sw.js', sw);
const build = +sw.match(/kicherkiste-v(\d+)/)[1];
const vf = readFileSync('js/version.js', 'utf8');
writeFileSync('js/version.js', vf.replace(/BUILD = \d+/, `BUILD = ${build}`));
console.log(files.length, 'Dateien eingetragen;', sw.match(/kicherkiste-v\d+/)[0]);

// ---------- Modulepreload ----------
const START = ['js/main.js', 'js/screens/wer.js', 'js/screens/lobby.js'];
const seen = new Set();
const visit = (f) => {
  if (seen.has(f)) return;
  seen.add(f);
  const src = readFileSync(f, 'utf8');
  // nur feste Importe (import … from '…' / import '…'), nicht import('…')
  for (const m of src.matchAll(/(?:^|[;\n])\s*(?:import|export)\s+(?:[\w*{}\s,$]+?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/g)) {
    visit(normalize(join(dirname(f), m[1])));
  }
};
START.forEach(visit);
const pre = [...seen].filter((f) => f !== 'js/main.js').sort();
let html = readFileSync('index.html', 'utf8');
const block = `<!-- MODULEPRELOAD (automatisch: node tests/update-sw.mjs) -->\n${pre.map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n')}\n  <!-- /MODULEPRELOAD -->`;
html = /<!-- MODULEPRELOAD[\s\S]*?<!-- \/MODULEPRELOAD -->/.test(html)
  ? html.replace(/<!-- MODULEPRELOAD[\s\S]*?<!-- \/MODULEPRELOAD -->/, block)
  : html.replace('</head>', `  ${block}\n</head>`);
writeFileSync('index.html', html);
console.log(pre.length, 'Module zum Vorladen eingetragen');

// Ganz am Ende (version.js und index.html sind jetzt fertig): Prüfnummern aller Dateien in sw.js
{
  const map = Object.fromEntries(files.map((f) => [f, hashOf(f)]));
  const cur = readFileSync('sw.js', 'utf8');
  writeFileSync('sw.js', cur.replace(/const FILES = .*?; \/\/ AUTO/s, `const FILES = ${JSON.stringify(map, null, 2)}; // AUTO`));
}
