// Oscars Tagebuch – reine Logik (ohne Browser testbar).
// factsOf(): Was ist an einem Tag passiert? (Bilanz, Garten, Schrank, Chat, Partien)
// writeEntry(): Oscar schreibt darüber – jeden Tag in einer anderen Form (Brief, Gedicht, Gerichtsprotokoll, Liveticker …).
// writePaper(): Sonntags erscheint stattdessen der „Kater-Kurier“, Oscars Zeitung über die Woche.
// Alles ist mit Startwert aus dem Datum gewürfelt: Derselbe Tag mit denselben Daten ergibt denselben Text.
import { makeRng } from '../games/escape/rng.js';
import { GAMES } from '../games/info.js';
import { isBonus } from '../games/hurdle.js';
import { FLOWERS } from '../art/flowers.js';
import { ITEM, ITEMS } from './wardrobe-logic.js';
import * as T from '../data/diary.js';

const PIDS = ['jos', 'joh'];
const other = (p) => (p === 'jos' ? 'joh' : 'jos');
export const dayKeyOf = (d) => d.toLocaleDateString('sv');
const noon = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (day, n) => { const d = noon(day); d.setDate(d.getDate() + n); return dayKeyOf(d); };
export const dayNum = (day) => Math.round(noon(day).getTime() / 864e5);
const hhmm = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const HURDLE_RE = /^(jump|block|bells|flap):(jos|joh):(\d{4}-\d{2}-\d{2}):(\d{1,4})$/;
const HEART_RE = /[❤♥💗💕💖💘💞💓💝😍🥰😘😻]/gu;
const title = (g) => GAMES[g]?.title || 'ein Spiel';
const NUMS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const num = (n) => (n >= 0 && n <= 12 ? NUMS[n] : String(n));
const partien = (n) => (n === 1 ? 'eine Partie' : `${num(n)} Partien`);
const fotos = (n) => (n === 1 ? 'ein Foto' : `${num(n)} Fotos`);
export const dateLine = (day) => { const d = noon(day); return `${T.WEEKDAYS[d.getDay()]}, ${d.getDate()}. ${T.MONTHS[d.getMonth()]}`; };

// ======================================================================
// Was war los?  src = { records, days, own, chat, sessions }
export function factsOf(day, src = {}) {
  const on = (ts) => Number.isFinite(ts) && dayKeyOf(new Date(ts)) === day;
  const d = noon(day);
  const f = {
    day, wd: d.getDay(), md: day.slice(5), n: 0, games: [], wins: { jos: 0, joh: 0, draw: 0 }, hurdles: [], cpu: [],
    flower: null, both: false, chat: { jos: 0, joh: 0, n: 0, hearts: 0, late: 0, first: 0 }, items: [], fotos: 0, pids: [], stars: 0,
    late: 0, early: 0, streak: 0, top: null, topN: 0, lead: null, special: T.SPECIAL[day.slice(5)] ? day.slice(5) : null,
    unowned: [],
  };
  const times = [];
  for (const r of src.records || []) {
    if (!r || !on(r.ts) || isBonus(r)) continue; // Zusatzpunkt einer doppelten Hürde: keine eigene Partie
    const h = typeof r.id === 'string' && r.id.match(HURDLE_RE);
    if (h) { f.hurdles.push({ g: h[1], p: h[2], n: +h[4], ts: r.ts }); times.push(r.ts); continue; }
    if (!GAMES[r.game] || !['jos', 'joh', 'draw'].includes(r.winner)) continue;
    f.games.push({ g: r.game, w: r.winner, ts: r.ts });
    f.wins[r.winner]++;
    times.push(r.ts);
  }
  f.games.sort((a, b) => a.ts - b.ts);
  f.n = f.games.length;
  const cnt = {};
  for (const x of f.games) cnt[x.g] = (cnt[x.g] || 0) + 1;
  for (const [g, c] of Object.entries(cnt)) if (c > f.topN) { f.top = g; f.topN = c; }
  f.lead = f.wins.jos > f.wins.joh ? 'jos' : f.wins.joh > f.wins.jos ? 'joh' : null;
  for (const s of src.sessions || []) {
    const m = s?.meta;
    if (!m || !GAMES[m.game]) continue;
    const t = Number.isFinite(m.created) ? m.created : s.evs?.[0]?.t;
    if (m.cpu && PIDS.includes(m.cpu) && on(t) && (s.evs?.length || 0) > 1) { f.cpu.push({ g: m.game, p: other(m.cpu), ts: t }); times.push(t); }
    if (m.game === 'stars' && on(t)) f.stars++;
    if (m.game === 'foto') {
      for (const e of s.evs || []) if (e.ty === 'snap' && e.d?.pid && on(e.t)) { f.fotos++; f.pids.push(String(e.d.pid)); times.push(e.t); }
    }
  }
  const G = (src.days || {})[day];
  if (G && G.g) { f.flower = G.g; f.both = G.w === 3; }
  for (const m of src.chat || []) {
    if (!m || !on(m.t) || !PIDS.includes(m.by)) continue;
    f.chat[m.by]++; f.chat.n++;
    if (!f.chat.first || m.t < f.chat.first) f.chat.first = m.t;
    f.chat.hearts += (String(m.x || '').match(HEART_RE) || []).length;
    const h = new Date(m.t).getHours();
    if (h >= 23 || h < 4) f.chat.late = Math.max(f.chat.late, m.t);
    times.push(m.t);
  }
  for (const [id, o] of Object.entries(src.own || {})) {
    if (!ITEM[id] || !o || !on(o.t)) continue;
    f.items.push({ id, name: ITEM[id].name, r: ITEM[id].r, s: !!o.s, src: o.src || 'drop', t: o.t });
    times.push(o.t);
  }
  f.items.sort((a, b) => a.t - b.t);
  for (const t of times) {
    const h = new Date(t).getHours();
    if ((h >= 22 || h < 4) && t > f.late) f.late = t;
    if (h >= 5 && h < 8 && (!f.early || t < f.early)) f.early = t;
  }
  // Tage hintereinander mit Blume im Garten (bis heute)
  for (let k = day; (src.days || {})[k]?.g; k = addDays(k, -1)) f.streak++;
  f.unowned = ITEMS.filter((x) => !(src.own || {})[x.id] && x.src !== 'secret').map((x) => x.name);
  f.quiet = !f.n && !f.hurdles.length && !f.cpu.length && !f.chat.n && !f.items.length && !f.fotos && !f.flower && !f.stars;
  f.mood = f.both ? 'purr' : f.quiet ? 'sulk' : 'happy';
  return f;
}
// Hat der Tag etwas, worüber Oscar schreiben kann?
export const hasNews = (f) => !f.quiet;

// ======================================================================
// Text-Helfer
const MP = { jos: 'Mama', joh: 'Papa' };
function fill(s, v = {}) {
  return String(s)
    .replace(/\{M\}/g, 'Mama').replace(/\{P\}/g, 'Papa')
    .replace(/\{W\}/g, v.W ?? 'Mama').replace(/\{L\}/g, v.L ?? 'Papa')
    .replace(/\{G\}/g, v.G ?? 'ein Spiel').replace(/\{N\}/g, v.N ?? '')
    .replace(/\{D\}/g, v.D ?? '').replace(/\{I\}/g, v.I ?? '').replace(/\{eBa\}/g, v.eBa ?? 'eine Blume').replace(/\{eB\}/g, v.eB ?? 'eine Blume').replace(/\{pBa\}/g, v.pBa ?? 'sie').replace(/\{pBd\}/g, v.pBd ?? 'ihr').replace(/\{B\}/g, v.B ?? 'Blume')
    .replace(/\{T\}/g, v.T ?? '').replace(/\{K\}/g, 'Kiki').replace(/\{LOVER\}/g, v.LOVER ?? 'jemand Besonderem');
}
const vars = (f, x = {}) => {
  const w = f.lead || f.games.at(-1)?.w;
  const W = PIDS.includes(w) ? w : 'jos';
  return { W: MP[W], L: MP[other(W)], G: `„${title(f.top || f.games[0]?.g)}“`, ...bloom(f.flower), D: T.WEEKDAYS[f.wd], I: f.items[0] ? `„${f.items[0].name}“` : '', ...x };
};
const score = (f) => `${Math.max(f.wins.jos, f.wins.joh)} : ${Math.min(f.wins.jos, f.wins.joh)}`;
const P = (s) => ({ t: 'p', s });
// Blumen haben verschiedene Geschlechter: der Lavendel, das Gänseblümchen, die Rose
const MASC = ['Lavendel', 'Glücksklee', 'Jasmin'], NEUT = ['Gänseblümchen', 'Vergissmeinnicht', 'Stiefmütterchen'];
function bloom(g) {
  const n = FLOWERS[g]?.name || 'Blume';
  const k = MASC.includes(n) ? 'm' : NEUT.includes(n) ? 'n' : 'f';
  return { B: n, eB: `${k === 'f' ? 'eine' : 'ein'} ${n}`, eBa: `${k === 'f' ? 'eine' : k === 'm' ? 'einen' : 'ein'} ${n}`, pBa: k === 'f' ? 'sie' : k === 'm' ? 'ihn' : 'es', pBd: k === 'f' ? 'ihr' : 'ihm' };
}
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

function opening(f, R) {
  if (f.special && R.chance(0.85)) return R.pick(T.SPECIAL[f.special].open);
  return R.chance(0.55) ? R.pick(T.OPEN_DAY[f.wd]) : R.pick(T.OPEN_ANY);
}
// Was passiert ist – als Sätze in Oscars Stimme
function story(f, R, max = 6) {
  const v = vars(f);
  const out = [];
  if (f.n === 1) out.push(fill(R.pick(f.games[0].w === 'draw' ? T.S.oneDraw : T.S.oneGame), { ...v, G: `„${title(f.games[0].g)}“`, W: MP[f.games[0].w] || 'Mama' }));
  else if (f.n > 1) {
    out.push(fill(R.pick(T.S.played), { ...v, N: partien(f.n) }));
    out.push(fill(R.pick(f.lead ? T.S.wonMore : T.S.even), v));
  } else if (!f.hurdles.length && !f.cpu.length) out.push(fill(R.pick(T.S.quiet), v));
  if (f.quiet && R.chance(0.6)) out.push(R.pick(T.S.sulk));
  if (f.top && R.chance(0.6)) out.push(fill(R.pick(T.GAME_QUIPS[f.top] || ['']), v));
  if (f.hurdles.length) { const h = R.pick(f.hurdles); out.push(fill(R.pick(T.S.hurdle), { ...v, W: MP[h.p], G: title(h.g) })); }
  if (f.cpu.length) { const c = R.pick(f.cpu); out.push(fill(R.pick(T.S.cpu), { ...v, W: MP[c.p], G: `„${title(c.g)}“` })); }
  if (f.both && R.chance(0.7)) out.push(R.pick(T.S.both));
  if (f.flower) out.push(fill(R.pick(T.S.flower), v));
  if (f.chat.n >= 10) out.push(fill(R.pick(T.S.chatMany), { N: String(f.chat.n) }));
  else if (f.chat.n) out.push(R.pick(T.S.chatFew));
  if (f.chat.hearts >= 3) out.push(fill(R.pick(T.S.hearts), { N: num(f.chat.hearts) }));
  if (f.chat.late && R.chance(0.5)) out.push(fill(R.pick(T.S.lateChat), { T: hhmm(f.chat.late) }));
  if (f.items.length) {
    out.push(fill(R.pick(T.S.item), v));
    if (f.items[0].s) out.push(R.pick(T.S.shiny));
    else if (f.items[0].src === 'drop' && R.chance(0.5)) out.push(R.pick(T.S.pigeon));
  }
  if (f.fotos) out.push(fill(R.pick(T.S.fotos), { N: fotos(f.fotos) }));
  if (f.stars) out.push(R.pick(T.S.stars));
  if (f.late && R.chance(0.6)) out.push(fill(R.pick(T.S.late), { T: hhmm(f.late) }));
  else if (f.early && R.chance(0.5)) out.push(fill(R.pick(T.S.early), { T: hhmm(f.early) }));
  if (f.streak >= 3 && R.chance(0.5)) out.push(fill(R.pick(T.S.streak), { N: String(f.streak) }));
  // Montag bis Freitag geht Oscar in den Katzengarten – manchmal erzählt er davon (an ruhigen Tagen öfter)
  if (f.wd >= 1 && f.wd <= 5 && R.chance(f.quiet ? 0.7 : 0.3)) out.push(R.pick(T.KITA));
  return out.slice(0, max);
}
const ps = (R, p = 0.75) => (R.chance(p) ? [{ t: 'ps', s: 'P.S. ' + R.pick(T.PS) }] : []);
const sign = (R) => ({ t: 'sig', s: R.pick(T.SIGN) });

// ======================================================================
// Die Formen. need(f): passt die Form zu diesem Tag?
const FORMATS = {
  brief: {
    need: () => true,
    write(f, R) {
      const st = story(f, R, 7);
      const half = Math.ceil(st.length / 2);
      const thought = R.chance(0.45) ? [P(`Gedanke des Tages: ${R.pick(T.THOUGHTS)}`)] : [];
      return { title: 'Liebes Tagebuch', blocks: [P(opening(f, R)), P(st.slice(0, half).join(' ')), ...(st.length > 1 ? [P(st.slice(half).join(' '))] : []), ...thought, P(R.pick(T.CLOSE)), sign(R), ...ps(R)] };
    },
  },

  liste: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const items = [];
      if (f.n) items.push(f.lead ? `${v.W} gewinnt ${score(f)} (ich habe mitgezählt)` : `${partien(f.n)}, am Ende Gleichstand (gerecht!)`);
      if (f.flower) items.push(`${cap(v.eB)} im Garten (riecht nach euch)`);
      if (f.items.length) items.push(`${f.items[0].name} – mein neues Lieblingsteil`);
      if (f.chat.n) items.push(`${f.chat.n} Nachrichten (keine an mich)`);
      if (f.fotos) items.push(`${cap(fotos(f.fotos))} (keins von mir)`);
      if (f.both) items.push('Ihr wart beide da');
      for (const x of R.sample(T.LIST_FILLER, 5)) if (items.length < 5) items.push(x);
      const me = R.chance(0.5);
      return {
        title: R.pick(['Die fünf wichtigsten Dinge heute', 'Top 5 des Tages', 'Hitliste von heute']),
        blocks: [P(R.pick(['Ich habe eine Liste gemacht. Listen sind wichtig. Wichtige Kater machen Listen.', 'Sortiert nach Wichtigkeit. Von mir.', 'Heute als Liste, weil ich zu müde für Sätze bin.'])),
          { t: 'list', ord: true, s: (me ? ['Ich. Wie immer.', ...items.slice(0, 4)] : items.slice(0, 5)) }, sign(R), ...ps(R, 0.5)],
      };
    },
  },

  gedicht: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const C = [];
      if (f.n && f.lead) C.push(R.pick([['Die Runden flogen hin und her,', '{W} gewann – {L} seufzte schwer.'], ['Ich lag dabei und hab gelauscht,', 'wie {W} sich am Sieg berauscht.'], ['{L} hat tapfer mitgekämpft,', 'doch {W}s Jubel war nicht gedämpft.']]));
      else if (f.n) C.push(['Mal lag Mama vorn, mal Papa,', 'am Ende stand es gleich – hurra!']);
      else C.push(R.pick([['Heut war es still in unsrem Haus,', 'kein Spiel, kein Lärm – nur eine Maus.'], ['Ich lag den ganzen Tag im Licht,', 'gespielt habt ihr heut leider nicht.']]));
      if (f.both) C.push(['Ihr wart heut beide hier, juchhe,', 'ich schnurrte laut von Kopf bis Zeh.']);
      if (f.flower) C.push(['Im Garten blüht, man glaubt es kaum,', 'ein neues Pflänzchen wie im Traum.']);
      if (f.chat.n) C.push(['Das Handy summte ohne Ruh,', 'ihr schriebt euch – und ich schaute zu.']);
      if (f.items.length) C.push(['Ich hab jetzt etwas Neues an,', 'ein Kater, der sich sehen lassen kann.']);
      if (f.fotos) C.push(['Es klickte die Kamera viel,', 'doch ich war nicht im Bild – kein Stil!']);
      if (C.length < 3) C.push(R.pick([['Der Staubsauger stand stumm im Flur,', 'ich hielt den Atem an – nur stur.'], ['Mein Napf war leer, mein Herz war voll,', 'denn ihr zwei seid einfach toll.']]));
      C.push(R.pick([['Nun gute Nacht, die Brille ab,', 'ich träum von Fisch und mach jetzt schlapp.'], ['Und wenn ihr schlaft, dann wach ich noch,', 'um 23 Uhr – da renn ich doch.'], ['Das war mein Tag, das war mein Reim,', 'der Größte bin ich – und daheim.']]));
      return { title: R.pick(['Ein Gedicht', 'Gedicht für heute', 'Reime eines Katers']), blocks: [{ t: 'poem', s: C.slice(0, 5).flat().map((x) => fill(x, v)) }, { t: 'sig', s: 'Oscar Jesse, Dichter 🖋️' }] };
    },
  },

  gericht: {
    need: (f) => f.n > 0 && !!f.lead,
    write(f, R) {
      const v = vars(f);
      return {
        title: `Gerichtsprotokoll Nr. ${dayNum(f.day) % 1000}`,
        blocks: [
          { t: 'kv', s: [['Fall', `${v.L} gegen ${v.W}`], ['Streitsache', v.G], ['Richter', R.pick(['Oscar Jesse (in Robe aus Kuscheldecke)', 'Ehrenwerter Kater O. J., mit Brille'])], ['Zeugen', R.pick(['das Sofa, ein Kissen, Kiki (per Glitzerpost)', 'der Futternapf (leer, aber anwesend)', 'eine Socke (befangen)'])]] },
          P(fill(R.pick(['{L} behauptet, {W} habe nur Glück gehabt. {W} sagt, das sei Können. Ich sage: Es ist spät.', '{L} beantragt Revanche. {W} beantragt Ruhe. Ich beantrage Fisch.', 'Die Anklage lautet: {W} hat zu oft gewonnen. Das ist nicht verboten. Aber auffällig.']), v)),
          P(R.pick(['Das Gericht hat sich zur Beratung unter das Sofa zurückgezogen. Dort war es gemütlich. Die Beratung dauerte zwei Stunden.', 'Das Gericht hat kurz nachgedacht und dabei geschnurrt. Das Schnurren ist nicht Teil des Urteils.'])),
          { t: 'big', s: fill(`Urteil: {W} gewinnt ${score(f)}.`, v) },
          P(fill(R.pick(['{L} wird zu einmal Kuscheln verurteilt. Mit {W}. Sofort. Die Kosten des Verfahrens trägt der Futternapf: Er wird gefüllt.', 'Strafe für {L}: keine. Trost für {L}: ich. Ich lege mich gleich auf {L}.', 'Das Urteil ist rechtskräftig. Einspruch ist möglich, aber nur mit Leckerli.']), v)),
          sign(R),
        ],
      };
    },
  },

  ticker: {
    need: (f) => f.n + f.chat.n + f.items.length + f.hurdles.length + f.cpu.length >= 2,
    write(f, R) {
      const rows = [];
      const re = R.shuffle(['Jubel im Wohnzimmer.', 'Ich erschrecke mich.', 'Das Sofa wackelt.', 'Ich klatsche. Innerlich.', 'Mein Glöckchen bimmelt vor Aufregung.', 'Ich muss mich kurz hinlegen.', 'Ich rufe „Zugabe!“. Es klingt wie „Miau“.']);
      f.games.forEach((x, i) => rows.push([x.ts, x.w === 'draw' ? `Unentschieden bei „${title(x.g)}“! Ich bin verwirrt.` : `${MP[x.w]} gewinnt „${title(x.g)}“! ${i % 3 === 2 ? `${MP[other(x.w)]} will Revanche.` : re[i % re.length]}`]));
      for (const h of f.hurdles) rows.push([h.ts, `${MP[h.p]} schafft allein die Hürde bei „${title(h.g)}“. Respekt.`]);
      for (const c of f.cpu) rows.push([c.ts, `${MP[c.p]} fordert mich bei „${title(c.g)}“ heraus. Ich putze die Brille.`]);
      for (const i of f.items.slice(0, 2)) rows.push([i.t, `Neu im Schrank: ${i.name}${i.s ? ' – und es SCHILLERT' : ''}!`]);
      if (f.chat.n) { rows.push([f.chat.first, `Das Handy summt. ${f.chat.n} ${f.chat.n === 1 ? 'Nachricht' : 'Nachrichten'} heute. Ich fauche das Handy an.`]); }
      rows.sort((a, b) => a[0] - b[0]);
      const t0 = rows[0]?.[0] || noon(f.day).getTime();
      rows.unshift([t0 - 3600e3 * R.int(1, 3), R.pick(['Ich schlafe. Update folgt.', 'Ich wache auf. Ich frühstücke. Ich schlafe wieder.', 'Ruhe vor dem Sturm. Ich liege in Position.'])]);
      rows.push([Math.max(rows.at(-1)[0] + 1800e3, t0), R.pick(['Abpfiff. Ich lege mich auf die Fernbedienung.', 'Ende der Übertragung. Der Kater geht schlafen.', 'Schluss für heute. Ich gebe zurück ins Körbchen.'])]);
      return { title: R.pick(['Liveticker aus dem Wohnzimmer', '+++ Eilmeldungen +++', 'Der Tag im Ticker']), blocks: [{ t: 'tick', s: rows.slice(0, 8).map(([ts, s]) => [hhmm(ts), s]) }, ...ps(R, 0.4)] };
    },
  },

  beschwerde: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const bad = [];
      if (f.quiet) bad.push('Es wurde den ganzen Tag nicht gespielt. Ich habe gewartet. Ich habe sogar die Tür angestarrt.');
      if (f.n >= 3) bad.push(`Lärmbelästigung durch Jubel (${partien(f.n)}). Ich war gerade am Einschlafen. Dreimal.`);
      if (f.chat.n >= 5) bad.push('Das Handy hat ständig gesummt. Ich bin davon nervös geworden. Und dann eingeschlafen.');
      if (f.fotos) bad.push(`Es ${f.fotos === 1 ? 'wurde' : 'wurden'} ${fotos(f.fotos)} gemacht. Ich war auf keinem. Das ist Diskriminierung von Katern.`);
      if (f.late) bad.push(`Um ${hhmm(f.late)} war noch Betrieb. Um diese Zeit renne ICH durch die Wohnung. Das ist mein Termin.`);
      bad.push(R.pick(['Der Napf war zu einem Zeitpunkt leer. Den genauen Zeitpunkt habe ich notiert.', 'Der Staubsauger wohnt immer noch hier. Warum?', 'Die Badezimmertür war zu. Ich habe geweint. Das soll nicht wieder vorkommen.', 'Jemand hat meinen Karton zusammengefaltet.']));
      const want = R.sample(['einen Fisch (groß)', 'zwei Kuscheleinheiten', 'einen neuen Karton', 'die Abschaffung des Staubsaugers', 'mehr Spiele, bei denen ich zugucken darf', 'einen Platz auf dem warmen Laptop'], 3);
      return {
        title: 'Beschwerde',
        blocks: [{ t: 'kv', s: [['An', 'Mama und Papa (Geschäftsleitung)'], ['Von', 'Oscar Jesse, Kater'], ['Betreff', f.quiet ? 'Unzumutbare Langeweile' : f.n >= 3 ? 'Ruhestörung im Wohnzimmer' : 'Allgemeine Zustände']] },
          P('Sehr geehrte Geschäftsleitung,'), P('hiermit beschwere ich mich in folgenden Punkten:'), { t: 'list', s: bad.slice(0, 4) },
          P(`Ich fordere: ${want.join(', ')}. Bis morgen früh. Sonst setze ich mich auf eure Tastaturen.`),
          P(fill(f.both ? 'Positiv möchte ich erwähnen: Ihr wart beide da. Das gleicht vieles aus. Aber nicht alles.' : R.pick(['Ansonsten seid ihr okay. Mehr als okay. Sagt das aber keinem.', 'Ich liebe euch trotzdem. Das ist keine Entschuldigung für den Napf.']), v)),
          { t: 'sig', s: 'Hochachtungsvoll, O. J.' }],
      };
    },
  },

  rezept: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const z = [];
      if (f.n) z.push([partien(f.n), f.top ? `„${title(f.top)}“` : 'Spiele']);
      if (f.both) z.push(['2', 'Menschen (Mama und Papa, gut gemischt)']); else z.push(['1', 'Mensch, notfalls auch ohne Gebrauchsanweisung']);
      if (f.flower) z.push(['1', `${v.B} aus dem Garten`]);
      if (f.chat.n) z.push([String(f.chat.n), 'Nachrichten, fein gehackt']);
      if (f.items.length) z.push(['1', f.items[0].name]);
      z.push([R.pick(['1 Prise', '2 Löffel', 'eine Handvoll']), R.pick(['Angst vor dem Staubsauger', 'Schnurren', 'Katzenhaare (auf allem)', 'Glitzer von Kiki'])]);
      z.push(['1', 'großer Kater (ich)']);
      const steps = [
        'Alles auf dem Sofa verteilen.', f.n ? `Bei mittlerer Hitze ${f.lead ? `so lange spielen, bis ${v.W} gewinnt` : 'spielen, bis Gleichstand ist'}.` : 'Gut ruhen lassen. Den ganzen Tag.',
        R.pick(['Zwischendurch den Kater streicheln. Das ist wichtig für den Geschmack.', 'Mit Schnurren abschmecken.', 'Den Kater nicht vergessen! Der Kater ist die Hauptzutat.']),
        R.pick(['Abends mit einer Decke servieren.', 'Warm genießen. Am besten mit mir obendrauf.', 'Ergibt: einen schönen Tag. Haltbarkeit: für immer im Herzen.']),
      ];
      return { title: R.pick(['Rezept: ein Tag wie heute', 'Oscars Küche: der heutige Tag', 'Kochen mit Oscar']), blocks: [{ t: 'h', s: 'Zutaten' }, { t: 'kv', s: z }, { t: 'h', s: 'Zubereitung' }, { t: 'list', ord: true, s: steps }, ...ps(R, 0.5)] };
    },
  },

  horoskop: {
    need: () => true,
    write(f, R) {
      const sg = R.shuffle(T.SIGNS);
      const line = (p) => {
        let x = fill(R.pick(T.HOROSCOPE), { LOVER: MP[other(p)] });
        if (f.lead === p && R.chance(0.6)) x = `Die Siegessträhne geht weiter. Oder auch nicht. ${x}`;
        else if (f.lead === other(p) && R.chance(0.6)) x = `Morgen ist Revanche-Wetter. ${x}`;
        return x;
      };
      return {
        title: 'Horoskop für morgen',
        blocks: [P(R.pick(['Ich habe heute Nacht die Sterne gelesen. Vom Fensterbrett aus. Mit Brille.', 'Die Sterne haben mir alles verraten. Gegen einen Fisch.'])),
          { t: 'kv', s: [[`Mama · Sternzeichen ${sg[0]}`, line('jos')], [`Papa · Sternzeichen ${sg[1]}`, line('joh')], [`Ich · Sternzeichen Großer Kater`, R.pick(['Du bist großartig. Das wusstest du schon.', 'Ein Fisch ist in deiner Zukunft. Ich sehe ihn ganz deutlich.', 'Heute Nacht: Zoomies. Morgen: Nickerchen. Die Sterne lügen nie.'])]] },
          P('Ohne Gewähr. Sterne sind weit weg und ich bin kurzsichtig.')],
      };
    },
  },

  traum: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const g = f.top || f.cpu[0]?.g;
      const dream = g ? R.pick([
        `Ich habe geträumt, ich wäre in „${title(g)}“. Ich war die wichtigste Figur. Alle haben gerufen: Oscar! Oscar! Dann bin ich aufgewacht und Papa hat „Pscht“ gesagt.`,
        `Im Traum habe ich ${v.W} bei „${title(g)}“ geschlagen. Mit verbundenen Augen. Ohne Brille. Im Traum sehe ich nämlich auch ohne.`,
        `Ich träumte von „${title(g)}“, aber alles war aus Fisch. Die Felder, die Punkte, sogar ${v.L}. Es war ein schöner Traum.`,
      ]) : R.pick([
        'Ich habe geträumt, ich schwimme in einem Meer aus Thunfisch. Ich kann nicht schwimmen. Im Traum schon.',
        'Ich habe geträumt, der Staubsauger und ich sind Freunde. Es war ein Albtraum.',
        'Im Traum war ich so groß wie das Haus. Mama und Papa haben auf meinem Rücken gewohnt. Es war sehr gemütlich für alle.',
      ]);
      return {
        title: 'Traumprotokoll',
        blocks: [P(R.pick(['Ich schreibe das schnell auf, bevor ich es vergesse.', 'Notiert um 3 Uhr nachts, mit verschlafener Pfote.'])), P(dream),
          P(R.pick(['Deutung: Ich brauche mehr Fisch.', 'Was das bedeutet? Keine Ahnung. Ich habe es Kiki erzählt, sie hat gekichert.', 'Ich glaube, das war eine Vorhersage. Morgen wird gespielt.'])),
          ...(story(f, R, 2).length ? [P(`Was wirklich passiert ist: ${story(f, R, 2).join(' ')}`)] : []), sign(R)],
      };
    },
  },

  interview: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const qa = [['Herr Jesse, wie war Ihr Tag?', R.pick(['Groß. Wie ich.', 'Anstrengend. Ich habe viel geschlafen.', 'Ereignisreich. Für einen Kater.'])]];
      if (f.n) qa.push(['Was sagen Sie zu den Spielen heute?', f.lead ? fill(R.pick(['{W} war stark. {L} war tapfer. Ich war flauschig.', 'Ich habe {W} die Daumen gedrückt. Ich habe keine Daumen. Es hat trotzdem geklappt.']), v) : 'Unentschieden. Sehr diplomatisch, die beiden. Das haben sie von mir.']);
      else qa.push(['Heute wurde nicht gespielt. Sind Sie enttäuscht?', R.pick(['Ich bin nicht enttäuscht. Ich bin nur … *schaut traurig aus dem Fenster*', 'Ich habe die Zeit genutzt. Zum Schlafen.'])]);
      if (f.items.length) qa.push(['Sie tragen etwas Neues!', `Ja: „${f.items[0].name}“. Danke, dass es Ihnen auffällt. Es fällt allen auf.`]);
      if (f.chat.n) qa.push(['Mama und Papa haben sich geschrieben. Lesen Sie mit?', 'Kein Kommentar. (Ja.) (Nein, ich kann nicht lesen.)']);
      qa.push(['Was ist Ihr größter Wunsch?', R.pick(['Fisch. Und dass Mama und Papa immer zusammen auf dem Sofa sitzen. Mit mir in der Mitte.', 'Einmal den roten Punkt fangen.', 'Dass der Staubsauger in Rente geht.'])]);
      qa.push(['Letzte Frage: Haben Sie Angst vor irgendwas?', R.pick(['Nein. (Staubsauger, Gurken, Türen, Geräusche.)', 'Ich? Angst? *versteckt sich hinter dem Mikrofon*'])]);
      return { title: 'Interview mit mir selbst', blocks: [{ t: 'qa', s: qa.slice(0, 5) }, P('Das Interview führte: Oscar Jesse. Es antwortete: Oscar Jesse.')] };
    },
  },

  wetter: {
    need: () => true,
    write(f, R) {
      const rooms = R.sample(T.WEATHER_ROOMS, 3);
      const sky = R.pick(T.MOODS_SKY[f.mood]);
      return {
        title: 'Wetterbericht für die Wohnung',
        blocks: [P(`Das Wetter heute: ${sky}.`), { t: 'kv', s: [
          [rooms[0], f.n ? `${R.int(21, 26)} Grad, ${f.n >= 3 ? 'stürmischer Jubel' : 'leichte Spielbrise'}` : 'windstill, Nickerchen-Wetter'],
          [rooms[1], R.pick(['Fischgeruch-Front von Westen', 'Hochdruckgebiet „Napf leer“', 'vereinzelt Haarbüschel'])],
          [rooms[2], f.both ? 'Kuschelwärme, 37 Grad gefühlt' : R.pick(['ein Sonnenfleck, wandert langsam', 'Staubsauger-Warnung (Stufe Gelb)'])],
        ] }, P(`Aussichten für morgen: ${R.pick(['schnurrig mit Aufheiterungen', 'Spielwetter! Ich spüre es im Schnurrhaar.', 'Fisch möglich. Wahrscheinlichkeit: Ich hoffe.', 'Wolkig, gegen 23 Uhr Zoomie-Sturm'])}.`), { t: 'sig', s: 'Ihr Wetterkater Oscar 🌦️' }],
      };
    },
  },

  studie: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const obs = [];
      if (f.n) obs.push(f.lead ? `Exemplar ${v.W} hat ${f.wins[f.lead]}-mal gewonnen. Danach: auffälliges Grinsen.` : 'Beide Exemplare gleich stark. Möglicherweise Seelenverwandtschaft.');
      if (f.chat.n) obs.push(`Die Exemplare verständigen sich über leuchtende Rechtecke (${f.chat.n} Signale). Warum sie nicht einfach miauen, ist unklar.`);
      if (f.both) obs.push('Beide Exemplare waren im selben Bau. Wärmeentwicklung: hoch. Forscher (ich) hat sich dazugelegt.');
      if (f.flower) obs.push(`Im Garten ist ${v.eB} gewachsen. Zusammenhang mit gemeinsamem Spielen: sehr wahrscheinlich.`);
      if (f.fotos) obs.push('Die Exemplare haben Gegenstände mit einem kleinen Kasten angeblitzt. Den Forscher nicht. Der Forscher ist beleidigt.');
      if (!obs.length) obs.push('Kaum Aktivität. Die Exemplare waren vermutlich auf Futtersuche. Sie haben nichts mitgebracht.');
      obs.push(R.pick(['Die Exemplare reagieren auf das Wort „Leckerli“ nicht so stark wie ich. Seltsam.', 'Exemplar Papa hat heute gegähnt. Ansteckend. Der Forscher hat 40 Minuten geschlafen.', 'Exemplar Mama hat den Forscher gekrault. Die Studie wurde für 20 Minuten unterbrochen.']));
      return { title: `Verhaltensstudie: Menschen · Tag ${dayNum(f.day) % 1000}`, blocks: [P('Forschungsleiter: Dr. Oscar Jesse (Brille, Kittel aus Kuscheldecke).'), { t: 'list', ord: true, s: obs.slice(0, 5) }, P(R.pick(['Schlussfolgerung: Menschen sind seltsam. Aber meine sind die besten.', 'Ergebnis: weitere Forschung nötig. Morgen. Nach dem Schlafen.']))] };
    },
  },

  todo: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const L = [];
      L.push([true, 'Aufwachen (um 5 Uhr, Mama wecken)']);
      if (f.n) L.push([true, `Beim Spielen zugucken (${partien(f.n)})`]);
      if (f.lead) L.push([true, `${v.W} gratulieren (durch Draufliegen)`]);
      if (f.items.length) L.push([true, `${f.items[0].name} anprobieren`]);
      if (f.flower) L.push([true, `${v.B} im Garten bewachen`]);
      L.push([false, R.pick(['Den roten Punkt fangen', 'Fischschrank öffnen', 'Staubsauger besiegen', 'Kiki im Wettrennen schlagen'])]);
      L.push([R.chance(0.5), R.pick(['Nicht weinen, wenn die Tür zu ist', 'Brille sauber halten', 'Um 23 Uhr rennen'])]);
      L.push([false, 'Fisch bekommen (Wiedervorlage: morgen)']);
      return { title: R.pick(['Meine Liste für heute', 'To-do (erledigt: fast alles)', 'Wichtige Termine']), blocks: [{ t: 'check', s: L.slice(0, 7) }, ...ps(R, 0.4)] };
    },
  },

  telegramm: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const parts = [];
      if (f.n) parts.push(f.lead ? `${v.W} GEWINNT ${score(f).replace(' : ', ' ZU ')}` : 'UNENTSCHIEDEN');
      else parts.push('KEIN SPIEL HEUTE');
      if (f.flower) parts.push(`${v.B.toUpperCase()} IM GARTEN`);
      if (f.items.length) parts.push(`NEUES TEIL ${f.items[0].name.toUpperCase()}`);
      if (f.chat.n) parts.push(`${f.chat.n} NACHRICHTEN`);
      parts.push(R.pick(['KATER HUNGRIG', 'NAPF LEER', 'STAUBSAUGER IM FLUR GESICHTET', 'BRILLE GEPUTZT', 'KATER SEHR GROSS']));
      parts.push(R.pick(['ERBITTE FISCH', 'ALLES GUT', 'HABE EUCH LIEB', 'MELDE MICH MORGEN']));
      return { title: 'Telegramm', blocks: [{ t: 'big', s: parts.map((x) => x + ' STOP').join(' ') }, P('(Telegramme kosten pro Wort. Bezahlt mit einem Haarball.)')] };
    },
  },

  haiku: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const H = [];
      if (f.lead) H.push(['{W} gewinnt heut', 'ich lieg daneben, schnurre', 'Sieg riecht nach Fischen'], ['{L} verliert, ach', 'ich lege mich auf den Schoß', 'Trost wiegt sechs Kilo']);
      if (!f.n) H.push(['Kein Spiel heut, nur Ruh', 'Sonnenfleck auf dem Sofa', 'ich wandre mit ihm']);
      if (f.chat.n) H.push(['Handy summt und summt', 'ihr schickt euch kleine Herzen', 'ich bin das größte']);
      if (f.both) H.push(['Ihr zwei, ganz nah hier', 'dazwischen mein Lieblingsplatz', 'warm wie Sonnenschein']);
      if (f.flower) H.push(['Im Garten blüht was', 'ich rieche dran und niese', 'Nase voller Glück']);
      if (f.fotos) H.push(['Kamera klickt laut', 'alles wird fotografiert', 'nur ich nicht. Warum?']);
      if (f.items.length) H.push(['Neues am Kater', 'ich geh am Spiegel vorbei', 'dreimal. Zufällig.']);
      H.push(['Leer ist mein Napf, leer', 'ich starre ihn an, er mich', 'wer zuerst blinzelt'], ['Brille beschlagen', 'der Staubsauger brummt im Flur', 'ich bin nicht hier. Tschüss.'], ['Um dreiundzwanzig', 'renn ich durch alle Räume', 'keiner weiß, warum'], ['Nacht über dem Haus', 'zwei Menschen und ein Kater', 'alle träumen gleich']);
      const pickN = [...H.slice(0, Math.max(0, H.length - 4)).slice(0, 2), ...R.shuffle(H.slice(-4))].slice(0, 3);
      return { title: 'Drei Haiku', blocks: [...pickN.map((x) => ({ t: 'poem', s: x.map((l) => fill(l, v)) })), P('Fünf, sieben, fünf Silben. Ich habe mit den Krallen gezählt.')] };
    },
  },

  agent: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const kv = [['Zielperson M', f.lead === 'jos' ? 'siegreich, gefährlich gut gelaunt' : f.chat.jos ? `aktiv, ${f.chat.jos} Funksprüche` : R.pick(['unauffällig', 'vermutlich auf dem Sofa'])],
        ['Zielperson P', f.lead === 'joh' ? 'siegreich, grinst verdächtig' : f.chat.joh ? `aktiv, ${f.chat.joh} Funksprüche` : R.pick(['ruhig', 'trägt Socken, eine davon fehlt (ich habe sie)'])],
        ['Lage', f.both ? 'Beide Zielpersonen am selben Ort. Kuschelalarm.' : f.quiet ? 'Keine Bewegung. Verdächtig ruhig.' : 'Normaler Betrieb. Ich bleibe dran.'],
        ['Gefahr', R.pick(['Staubsauger im Flur (Stufe Rot)', 'Gurke im Kühlschrank (nicht bestätigt)', 'keine. Außer Langeweile.'])]];
      if (f.n) kv.splice(2, 0, ['Einsätze', `${partien(f.n)}, Endstand ${f.lead ? `${v.W} vorn` : 'gleich'}`]);
      return { title: 'Geheimbericht von Agent 00Miau', blocks: [P('STRENG GEHEIM. Nur für Katzenaugen.'), { t: 'kv', s: kv }, P('Diese Nachricht zerstört sich in fünf Sekunden selbst. (Ich fresse sie.)')] };
    },
  },

  kritik: {
    need: () => true,
    write(f, R) {
      const stars = Math.max(1, Math.min(5, 1 + (f.n > 0) + f.both + !!f.flower + (f.chat.n > 0) + (f.items.length > 0)));
      const st = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
      return {
        title: 'Kritik: Der heutige Tag',
        blocks: [{ t: 'big', s: st(stars) },
          { t: 'kv', s: [['Unterhaltung', st(Math.min(5, 1 + f.n))], ['Kuschelfaktor', st(f.both ? 5 : f.mood === 'happy' ? 3 : 1)], ['Garten', st(f.flower ? 4 : 2)], ['Fischangebot', st(1)]] },
          P(stars >= 4 ? R.pick(['Ein Tag, den ich weiterempfehlen kann. Gern wieder.', 'Hervorragend. Abzüge nur beim Fisch.']) : stars >= 2 ? R.pick(['Solide. Ausbaufähig. Wie mein Bauch.', 'Ganz okay. Ich hätte mehr Spiele bestellt.']) : 'Enttäuschend. Ich bin trotzdem geblieben, weil ich hier wohne.'),
          { t: 'sig', s: 'Oscar Jesse, Tageskritiker' }],
      };
    },
  },

  kiki: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const c = [['k', R.pick(['hiii Oscar 🌈 wie war dein Tag??', 'Oscaaar! Erzähl! 🦄', 'na, Großer? 😄✨'])]];
      if (f.n) c.push(['o', f.lead ? fill('{W} hat gewonnen. Ich war dabei. Ich war sehr wichtig dabei.', v) : 'Unentschieden. Ich war der Schiedsrichter. Inoffiziell.'], ['k', R.pick(['uiii 🎉', 'hättest du mitgespielt, hättest du verloren 😝', 'ich hätte Glitzer geworfen!! ✨'])]);
      else c.push(['o', 'Nichts. Ich habe geschlafen.'], ['k', 'wie gestern? 😂'], ['o', 'Wie gestern. Nur besser.']);
      if (f.items.length) c.push(['o', `Ich habe übrigens was Neues: „${f.items[0].name}“.`], ['k', f.items[0].s ? 'ES SCHILLERT?!? 😱✨' : 'süüüß 🥺']);
      if (f.both) c.push(['o', 'Und Mama und Papa waren beide da.'], ['k', 'awww 💗 und du in der Mitte?'], ['o', 'Natürlich in der Mitte.']);
      c.push(['k', R.pick(['gute Nacht Oscar 🌙🦄', 'ich muss los, Regenbogen putzen 🌈', 'träum was Schönes!! ✨'])], ['o', R.pick(['Nacht.', 'Tschüss. Nimm deinen Glitzer mit.', '*schnurrt leise*'])]);
      return { title: 'Chat mit Kiki', blocks: [{ t: 'chat', s: c.slice(0, 9) }] };
    },
  },

  doku: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const s = [R.pick(['Hier sehen wir die seltene Mama in ihrem natürlichen Lebensraum: dem Sofa.', 'Wir befinden uns im Wohnzimmer. Hier lebt ein Paar der Gattung Mensch – und ein prächtiger Kater.'])];
      if (f.n) s.push(f.lead ? fill('Beim Revierkampf um „das Spiel“ setzt sich {W} durch. {L} zieht sich zurück, nur um später wiederzukommen. Faszinierend.', v) : 'Die Revierkämpfe enden unentschieden. Die Natur ist manchmal gerecht.');
      if (f.both) s.push('Am Abend rücken die beiden zusammen. Das Wärmen gehört zum Paarverhalten. Der Kater nutzt die Gelegenheit.');
      if (f.flower) s.push(`Im Garten zeigt sich ${v.eB}. Ein Zeichen für ein gesundes Revier.`);
      s.push(R.pick(['Und der Kater? Er wacht. Er schläft dabei, aber er wacht.', 'Doch dann: ein Geräusch. Der Kater flieht unters Sofa. Es war ein Löffel.']));
      return { title: 'Naturdoku: Unsere Wohnung', blocks: [P('(Bitte mit tiefer, ruhiger Stimme lesen.)'), ...s.slice(0, 5).map(P)] };
    },
  },

  steckbrief: {
    need: (f) => !!f.lead && f.wins[f.lead] >= 2,
    write(f, R) {
      const v = vars(f);
      return {
        title: 'Gesucht!',
        blocks: [{ t: 'big', s: `GESUCHT: ${v.W.toUpperCase()}` },
          { t: 'kv', s: [['Vergehen', `${num(f.wins[f.lead])} Siege an einem Tag (${v.G})`], ['Besondere Kennzeichen', f.lead === 'jos' ? 'Lächeln, gefährlich charmant' : 'Grinsen, verdächtig zufrieden'], ['Zuletzt gesehen', R.pick(['auf dem Sofa', 'neben einem verwirrten Kater', 'beim Jubeln'])], ['Belohnung', 'ein Fisch (von mir, ungern)']] },
          P(fill('Hinweise bitte an Oscar Jesse. {L} wurde bereits befragt und sagt: „Revanche.“', v))],
      };
    },
  },

  zeugnis: {
    need: (f) => !f.quiet,
    write(f, R) {
      const n = (x) => ['sehr gut', 'gut', 'befriedigend', 'ausreichend'][Math.max(0, Math.min(3, x))];
      const row = (p) => [MP[p], `Spielen: ${n(f.n ? (f.lead === p ? 0 : 1) : 2)} · Schreiben: ${n(f.chat[p] >= 5 ? 0 : f.chat[p] ? 1 : 3)} · Kater-Kraulen: ${n(R.int(0, 1))} · Fisch-Geben: mangelhaft`];
      return {
        title: 'Zeugnis vom Katzengarten (für Mama und Papa)',
        blocks: [P('Die Kittengärtnerin hat gesagt, ich darf heute auch mal Zeugnisse schreiben.'), { t: 'kv', s: [row('jos'), row('joh')] },
          P(R.pick(['Bemerkung: Beide sind versetzt. In die Klasse „Beste Eltern“.', 'Bemerkung: Mehr Fisch, dann klappt es auch mit der Eins.', 'Bemerkung: Sehr bemüht. Besonders im Kuscheln.'])), { t: 'sig', s: 'Lehrer Oscar Jesse (Gruppe Fischstäbchen)' }],
      };
    },
  },

  napf: {
    need: (f) => !f.n,
    write(f, R) {
      return {
        title: 'Liebesbrief an meinen Napf',
        blocks: [P('Lieber Napf,'), P(R.pick(['heute war es ruhig. Nur du und ich. Du warst leer. Ich war voller Gefühle.', 'du bist rund, du bist schön, du riechst nach gestern. Ich denke an dich, auch wenn du leer bist.'])),
          P(R.pick(['Mama und Papa waren beschäftigt. Aber du warst immer da. Du kannst ja nicht weg.', 'Ich weiß, du kannst nichts für die Leere. Ich mache Mama dafür verantwortlich. Und Papa.'])),
          P('Bis morgen früh, 5 Uhr. Ich werde da sein. Wie immer.'), { t: 'sig', s: 'In Liebe, dein Oscar 💙' }, ...ps(R, 0.5)],
      };
    },
  },

  polizei: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const when = f.late || f.games.at(-1)?.ts || f.items[0]?.t || noon(f.day).getTime() + 3600e3 * R.int(2, 6);
      const was = f.n ? (f.lead ? fill(`Laute Freudenschreie nach einem Sieg von {W} bei ${v.G}. Verletzt wurde niemand. Nur {L}s Stolz.`, v) : 'Spiel endete unentschieden. Keine Ausschreitungen.')
        : f.items.length ? `Ein Paket mit „${f.items[0].name}“ ist eingetroffen. Der Empfänger (ich) hat es sofort angezogen. Kein Tatverdacht.`
          : R.pick(['Ein Glas ist vom Tisch gefallen. Täter unbekannt. (Ich war am Tisch. Zufall.)', 'Verdächtiges Rascheln im Flur. Es war eine Tüte. Der Kater hat überreagiert.']);
      return { title: 'Polizeibericht', blocks: [{ t: 'kv', s: [['Einsatzort', R.pick(['Wohnzimmer', 'Sofa, linke Seite', 'Küche, vor dem Kühlschrank'])], ['Uhrzeit', `${hhmm(when)} Uhr`], ['Vorfall', was], ['Beamter', 'Kommissar O. Jesse']] }, P(R.pick(['Die Ermittlungen sind abgeschlossen. Der Beamte geht jetzt schlafen.', 'Es wird kein Verfahren eingeleitet. Es wird ein Nickerchen eingeleitet.']))] };
    },
  },

  sport: {
    need: (f) => f.n >= 2,
    write(f, R) {
      const v = vars(f);
      const s = [R.pick(['Meine Damen und Herren, herzlich willkommen im Wohnzimmer-Stadion!', 'Guten Abend aus der Sofa-Arena, hier ist Oscar Jesse mit der Zusammenfassung!'])];
      const g1 = f.games[0], gl = f.games.at(-1);
      s.push(`Los ging es mit „${title(g1.g)}“ – ${g1.w === 'draw' ? 'und gleich ein Unentschieden, was für ein Auftakt!' : `${MP[g1.w]} legt vor!`}`);
      if (f.n >= 3) s.push(R.pick(['Dann ein offener Schlagabtausch, das Publikum (ich) hält es kaum auf dem Sitzkissen!', 'Die Spannung steigt, mein Schwanz zuckt, das ist Spitzensport!']));
      s.push(`Zum Schluss „${title(gl.g)}“: ${gl.w === 'draw' ? 'Unentschieden!' : `${MP[gl.w]} macht den Deckel drauf!`}`);
      s.push(f.lead ? fill(`Endstand ${score(f)} für {W}! {L} schüttelt {W} die Hand. Sportlich. Ich bin gerührt. Ein Tränchen. 💧`, v) : `Endstand ${f.wins.jos} : ${f.wins.joh}! Gerechter geht es nicht.`);
      return { title: 'Sportschau mit Oscar', blocks: s.map(P).concat([{ t: 'sig', s: 'Zurück ins Studio. Also ins Körbchen.' }]) };
    },
  },

  wunsch: {
    need: (f) => f.unowned.length >= 3,
    write(f, R) {
      const w = R.sample(f.unowned, 3);
      return {
        title: 'Mein Wunschzettel',
        blocks: [P(f.md.startsWith('12') ? 'Bald ist Weihnachten. Ich lege diesen Zettel unter den Baum. Also unter mich.' : 'Ich habe nachgedacht. Über Dinge, die ich noch nicht habe. Es sind viele.'),
          { t: 'list', s: [...w, 'Fisch (groß)', R.pick(['dass ihr immer zusammen spielt', 'eine Stunde Ruhe vor dem Staubsauger', 'einen Karton in meiner Größe'])] },
          P('Ich weiß, ich kann nicht alles haben. Aber ich bin sehr groß. Da passt viel rein.'), sign(R)],
      };
    },
  },

  ansage: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      return {
        title: 'Durchsage vom Kapitän',
        blocks: [P('*knack* Hier spricht Ihr Kapitän, Oscar Jesse. Wir befinden uns auf Reiseflughöhe Sofa.'),
          P(f.n ? fill(`Hinter uns liegen ${partien(f.n)}. ${f.lead ? 'Gewinnerin des Tages ist {W}.'.replace('Gewinnerin', f.lead === 'jos' ? 'Gewinnerin' : 'Gewinner') : 'Wir landen mit einem Unentschieden.'}`, v) : 'Heute gab es keine Turbulenzen. Auch keine Spiele. Ich habe den Autopiloten an.'),
          P(R.pick(['Bitte schnallen Sie sich an, gegen 23 Uhr erwarten wir Zoomies.', 'Die Bordverpflegung besteht heute leider nur aus Luft. Beschwerden an Mama und Papa.', 'Zu Ihrer Linken sehen Sie den Staubsauger. Bitte nicht hinschauen.'])),
          P('Ich wünsche Ihnen eine gute Nacht. Ihr Kapitän. *knack*')],
      };
    },
  },
  maerchen: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const s = ['Es war einmal ein riesengroßer, schwarzer Kater mit einer blauen Brille. Er wohnte bei einer Königin namens Mama und einem König namens Papa.'];
      if (f.n) s.push(f.lead ? fill(`Eines Tages forderte {L} {W} zu ${f.n === 1 ? 'einem Duell' : `${num(f.n)} Duellen`} heraus: ${v.G}. Und {W} gewann. Das Volk (der Kater) jubelte.`, v) : `Eines Tages spielten König und Königin ${partien(f.n)}, und keiner war stärker. Da beschlossen sie, dass beide gewonnen hatten.`);
      else s.push('Eines Tages war es im Schloss ganz still. Der Kater wartete am Fenster auf ein Abenteuer. Es kam keins. Also schlief er.');
      if (f.flower) s.push(`Im Schlossgarten wuchs über Nacht wie von Zauberhand ${v.eB}. Wer daran roch, musste lächeln. Der Kater roch zehnmal.`);
      if (f.items.length) s.push(`Eine weiße Taube brachte dem Kater ein Geschenk: ${v.I}. Seitdem nennt man ihn „den Prächtigen“.`);
      s.push(R.pick(['Ein böser Drache namens Staubsauger kam vorbei. Der Kater versteckte sich heldenhaft. Der Drache ging wieder.', 'Eine gute Fee namens Kiki streute Glitzer über alles. Man findet ihn heute noch.']));
      s.push(R.pick(['Und wenn sie nicht gestorben sind, dann kuscheln sie noch heute. Auf dem Sofa. Mit dem Kater in der Mitte.', 'Und der Kater bekam zur Belohnung einen Fisch. (Das ist der ausgedachte Teil.)']));
      return { title: R.pick(['Ein Märchen von heute', 'Es war einmal …']), blocks: s.map(P) };
    },
  },

  boerse: {
    need: (f) => !f.quiet,
    write(f, R) {
      const pct = (x) => `${x >= 0 ? '▲ +' : '▼ '}${x} %`;
      const fish = -R.int(2, 15);
      const rows = [['Fisch-Index', `${pct(fish)} (Napf seit Stunden leer)`], ['Kuschel-Aktie', `${pct(f.both ? R.int(12, 40) : R.int(-5, 8))}`]];
      if (f.n) rows.push([`Aktie ${f.lead ? MP[f.lead] : 'Mama & Papa'}`, `${pct(f.lead ? R.int(5, 25) : 0)}${f.lead ? ' nach Siegesserie' : ', stabil wie ein Sofa'}`]);
      if (f.lead) rows.push([`Aktie ${MP[other(f.lead)]}`, `${pct(-R.int(1, 9))}, Analysten erwarten Revanche`]);
      if (f.chat.n) rows.push(['Herzchen-Anleihe', `${pct(Math.min(99, f.chat.hearts * 3 + f.chat.n))}`]);
      if (f.items.length) rows.push(['Oscar Mode AG', `${pct(R.int(10, 50))} (neues Produkt: ${f.items[0].name})`]);
      rows.push(['Staubsauger Holding', `${pct(-R.int(20, 60))} (Kater-Boykott)`]);
      return { title: 'Börsenbericht vom Sofa', blocks: [P('Guten Abend, hier die Kurse des Tages aus dem Wohnzimmer.'), { t: 'kv', s: rows }, P(R.pick(['Anlagetipp: Kaufen Sie Leckerli. Die steigen immer. In mir.', 'Prognose: Morgen steigt alles, wenn ihr spielt.', 'Keine Anlageberatung. Ich bin ein Kater.']))] };
    },
  },

  anleitung: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const steps = [R.pick(['Morgens Kater füttern. Sofort. Nicht erst Kaffee.', 'Den Kater begrüßen. Mit Namen. Mit vollem Namen: Oscar Jesse.'])];
      if (f.n) steps.push(fill(`Zusammen spielen. Heute ${v.G}. Ergebnis egal, Hauptsache zusammen. (Heute gewann ${f.lead ? '{W}' : 'keiner'}.)`, v));
      else steps.push('Zusammen spielen. Heute leider vergessen. Bitte morgen nachholen.');
      if (f.chat.n) steps.push('Wenn ihr nicht zusammen seid: Nachrichten schreiben. Das habt ihr gut gemacht.');
      steps.push(R.pick(['Abends auf dem Sofa zusammenrücken. Platz für den Kater lassen. Viel Platz.', 'Nie, NIE den Staubsauger benutzen, wenn der Kater wach ist. Oder schläft.']));
      steps.push('Bei Problemen: Kater kraulen. Hilft immer.');
      return { title: 'Gebrauchsanweisung: Mama & Papa', blocks: [P('Für den Fall, dass ich verreise (ich verreise nie): So funktioniert unser Haushalt.'), { t: 'list', ord: true, s: steps }, P('Garantie: lebenslang. Ausgestellt von Oscar Jesse.')] };
    },
  },

  presse: {
    need: (f) => !f.quiet,
    write(f, R) {
      const v = vars(f);
      const head = f.lead ? fill('{W} gewinnt den Spieltag – Kater äußert sich erst nach Fisch', v) : f.n ? 'Unentschieden im Wohnzimmer – Kater spricht von „historischem Tag“' : f.items.length ? `Kater präsentiert neues Outfit: ${f.items[0].name}` : f.flower ? `Neu im Garten: ${v.B} – Kater übernimmt Patenschaft` : 'Ruhiger Tag – Kater bestätigt: „Alles im Griff“';
      return {
        title: 'Pressemitteilung',
        blocks: [{ t: 'big', s: head }, P(`Wohnzimmer, ${dateLine(f.day)}. ${story(f, R, 3).join(' ')}`),
          P(`„${R.pick(['Ich bin sehr stolz auf alle Beteiligten, besonders auf mich.', 'Ich habe das von Anfang an so geplant.', 'Kein Kommentar. Doch: Ich habe Hunger.'])}“, sagte Oscar Jesse, Sprecher des Haushalts.`),
          P('Für Rückfragen steht der Kater nicht zur Verfügung. Er schläft.')],
      };
    },
  },

  speisekarte: {
    need: () => true,
    write(f, R) {
      const v = vars(f);
      const menu = [['Vorspeise', f.chat.n ? `${f.chat.n} Nachrichten an Herzchen-Soße` : 'Ein Hauch von Langeweile, lauwarm']];
      menu.push(['Hauptgang', f.n ? `${f.top ? title(f.top) : 'Spiel'}-Auflauf, ${f.lead ? fill('nach Art von {W}', v) : 'unentschieden gegart'}` : 'Mittagsschlaf auf Sofabett']);
      if (f.flower) menu.push(['Beilage', `Frisch gepflückt aus eigenem Garten: ${v.B}`]);
      menu.push(['Dessert', f.both ? 'Kuschelmousse für zwei (plus Kater)' : R.pick(['Ein Leckerli. Nur eins. Leider.', 'Sahne. Theoretisch.'])]);
      menu.push(['Getränk', R.pick(['Wasser aus dem Wasserhahn (nur aus dem!)', 'Milch? Nein. Kater vertragen keine. Ich trinke trotzdem dran vorbei.'])]);
      return { title: 'Speisekarte des Tages', blocks: [P('Restaurant „Zum Großen Kater“ – heute im Angebot:'), { t: 'kv', s: menu }, P(R.pick(['Fisch ist leider aus. Fisch ist immer aus.', 'Trinkgeld bitte in Form von Streicheleinheiten.']))] };
    },
  },

  quiz: {
    need: (f) => f.n > 0 || f.items.length > 0 || f.chat.n > 0,
    write(f, R) {
      const v = vars(f);
      const qs = [];
      if (f.n) qs.push([`Wer hat heute bei ${v.G} am meisten gewonnen?`, f.lead ? fill('{W}! Richtig. Applaus. Applaus vom Kater.', v) : 'Keiner! Es war Gleichstand. Fangfrage!']);
      if (f.chat.n) qs.push(['Wie viele Nachrichten habt ihr euch geschrieben?', `${f.chat.n}. Ich habe mitgezählt, während ich so tat, als ob ich schlafe.`]);
      if (f.items.length) qs.push(['Was hat Oscar heute Neues?', `${f.items[0].name}! Bitte bewundern.`]);
      if (f.flower) qs.push(['Welche Blume ist im Garten gewachsen?', `${cap(v.eB)}.`]);
      qs.push(['Bonusfrage: Wer ist der Größte?', 'Oscar Jesse. Diese Frage kommt jeden Tag.']);
      return { title: 'Das große Oscar-Quiz', blocks: [P('Willkommen zur Quizshow „Wer kennt den Tag?“. Ihr Moderator: ich.'), { t: 'qa', s: qs.slice(0, 4) }, P('Gewinn: eine Umarmung vom Kater. Wird sofort ausgezahlt.')] };
    },
  },
};
export const FORMAT_IDS = Object.keys(FORMATS);

// Kurzer Fingerabdruck der Fakten – ändern sich die Fakten, darf sich auch der Text ändern
const sigOf = (f) => [f.n, f.wins.jos, f.wins.joh, f.top, f.chat.n, f.items.length, f.flower, f.fotos, f.hurdles.length, f.cpu.length].join('.');

// Welche Form an welchem Tag: in Blöcken gemischt, damit sich nichts schnell wiederholt.
// Passt die eigentliche Form nicht (z. B. „Gerichtsprotokoll“ ohne Sieger), springt eine Ersatzform ein –
// nie die von gestern (avoid) und nie die, die gestern oder morgen eigentlich dran ist.
const orderAt = (k) => { const L = FORMAT_IDS.length; return makeRng(`diary-order:${Math.floor(k / L)}`).shuffle(FORMAT_IDS)[((k % L) + L) % L]; };
export function formatFor(f, avoid = []) {
  const n = dayNum(f.day);
  const own = orderAt(n);
  if (FORMATS[own].need(f) && !avoid.includes(own)) return own;
  const skip = new Set([...avoid, own, orderAt(n - 1), orderAt(n + 1)]);
  for (const id of makeRng(`diary-fb:${n}`).shuffle(FORMAT_IDS)) if (!skip.has(id) && FORMATS[id].need(f)) return id;
  return 'brief';
}

export function writeEntry(f, avoid = []) {
  const fmt = formatFor(f, avoid);
  const R = makeRng(`diary:${f.day}:${fmt}:${sigOf(f)}`);
  const e = FORMATS[fmt].write(f, R);
  return { day: f.day, kind: 'entry', fmt, mood: f.mood, title: e.title, blocks: e.blocks.filter((b) => b && (b.s?.length ?? 1)) };
}

// ======================================================================
// Sonntag: der Kater-Kurier (week = Fakten Montag … Sonntag)
export function isoWeek(day) {
  const d = noon(day);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}
export function writePaper(day, week) {
  const R = makeRng(`kurier:${day}:${week.map(sigOf).join('|')}`);
  const sum = { n: 0, jos: 0, joh: 0, draw: 0, flowers: 0, chat: 0, hearts: 0, fotos: 0, items: [], both: 0, games: {}, pids: [] };
  let best = null;
  for (const f of week) {
    sum.n += f.n; sum.jos += f.wins.jos; sum.joh += f.wins.joh; sum.draw += f.wins.draw;
    sum.flowers += f.flower ? 1 : 0; sum.chat += f.chat.n; sum.hearts += f.chat.hearts; sum.fotos += f.fotos; sum.both += f.both ? 1 : 0;
    sum.items.push(...f.items); sum.pids.push(...f.pids);
    for (const x of f.games) sum.games[x.g] = (sum.games[x.g] || 0) + 1;
    if (f.n && (!best || f.n > best.n)) best = f;
  }
  const top = Object.entries(sum.games).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const lead = sum.jos > sum.joh ? 'jos' : sum.joh > sum.jos ? 'joh' : null;
  const quiet = week.every((f) => f.quiet);
  const W = lead ? MP[lead] : '', L = lead ? MP[other(lead)] : '';
  const head = quiet ? R.pick(['STILLE WOCHE – KATER SCHLÄFT DURCH', 'KEINE NACHRICHTEN! KATER BESORGT', 'RUHE IM HAUS: STAUBSAUGER VERDÄCHTIGT'])
    : lead ? R.pick([`${W.toUpperCase()} HOLT DIE WOCHE ${sum[lead]}:${sum[other(lead)]}!`, `${W.toUpperCase()} SIEGT – ${L.toUpperCase()} FORDERT REVANCHE`, `SENSATION IM WOHNZIMMER: ${W.toUpperCase()} VORN`])
      : sum.n ? R.pick([`GLEICHSTAND ${sum.jos}:${sum.joh}! KATER RATLOS`, 'UNENTSCHIEDEN! DAS SOFA BLEIBT NEUTRAL']) : R.pick(['WOCHE OHNE SPIELE – ABER MIT LIEBE', 'KATER MELDET: ALLES RUHIG, NAPF LEER']);
  const lead1 = [];
  if (sum.n) lead1.push(`Diese Woche wurden ${partien(sum.n)} gespielt${top ? `, am liebsten „${title(top)}“` : ''}.`);
  if (best && best.n >= 2) lead1.push(`Der wildeste Tag war der ${T.WEEKDAYS[best.wd]} mit ${num(best.n)} Partien.`);
  if (sum.both) lead1.push(`${sum.both === 1 ? 'An einem Tag' : `An ${num(sum.both)} Tagen`} wart ihr beide da. Der Kater bestätigt: Das ist gut so.`);
  if (sum.flowers) lead1.push(sum.flowers === 1 ? 'Im Garten ist eine neue Blume gewachsen.' : `Im Garten sind ${num(sum.flowers)} neue Blumen gewachsen.`);
  if (!lead1.length) lead1.push('Es war eine ruhige Woche. Unser Reporter hat sie größtenteils verschlafen und bittet um Verständnis.');
  lead1.push(R.pick(['Unser Reporter Oscar Jesse war vor Ort. Also auf dem Sofa.', 'Exklusiv recherchiert von einem Kater mit Brille.', 'Wie immer gilt: Alle Angaben ohne Fisch.']));
  const d = noon(day);
  const blocks = [
    { t: 'mast', s: 'Kater-Kurier', sub: `Nr. ${isoWeek(day)} · ${T.WEEKDAYS[d.getDay()]}, ${d.getDate()}. ${T.MONTHS[d.getMonth()]} ${d.getFullYear()} · Preis: ein Fisch` },
    { t: 'head', s: head },
    P(lead1.join(' ')),
    { t: 'sec', s: 'Zahlen der Woche' },
    { t: 'kv', s: [['Partien', String(sum.n)], ['Siege Mama', String(sum.jos)], ['Siege Papa', String(sum.joh)], ['Neue Blumen', String(sum.flowers)], ['Nachrichten', String(sum.chat)], ['Herzchen', String(sum.hearts)], ['Fotos', String(sum.fotos)], ['Neue Teile für Oscar', String(sum.items.length)]].filter(([, x], i) => i < 3 || x !== '0') },
  ];
  if (top) blocks.push({ t: 'sec', s: 'Spiel der Woche' }, P(`„${title(top)}“ (${sum.games[top]}-mal). ${fill(R.pick(T.GAME_QUIPS[top] || ['']), { W: W || 'Mama', L: L || 'Papa' })}`));
  if (sum.pids.length) blocks.push({ t: 'sec', s: 'Foto der Woche' }, { t: 'photo', pid: sum.pids.at(-1), s: R.pick(['Eingesendet von der Fotojagd. Der Kater ist nicht drauf. Die Redaktion protestiert.', 'Unser Fotograf war leider ein Mensch.', 'Bild: Fotojagd. Bildunterschrift: Oscar, beleidigt.']) });
  if (sum.items.length) blocks.push({ t: 'sec', s: 'Mode' }, P(`Oscar trägt neuerdings ${sum.items.slice(0, 2).map((x) => `„${x.name}“`).join(' und ')}. Kritiker sind begeistert. Der Kritiker ist Oscar.`));
  const mood = quiet ? 'sulk' : sum.both >= 2 ? 'purr' : 'happy';
  blocks.push({ t: 'sec', s: 'Wetter' }, P(`Nächste Woche: ${R.pick(T.MOODS_SKY[mood])}. Am Samstag Ausschlafwetter.`));
  blocks.push({ t: 'sec', s: 'Horoskop' }, { t: 'kv', s: [['Mama', fill(R.pick(T.HOROSCOPE), { LOVER: 'Papa' })], ['Papa', fill(R.pick(T.HOROSCOPE), { LOVER: 'Mama' })]] });
  blocks.push({ t: 'sec', s: 'Kleinanzeigen' }, { t: 'ads', s: R.sample(T.ADS, 3) });
  blocks.push({ t: 'sec', s: 'Aus dem Katzengarten' }, P(R.pick(T.KITA)));
  blocks.push({ t: 'sec', s: 'Leserbriefe' }, P(R.pick(R.chance(0.5) ? T.KIKI_LETTER : T.VACUUM_LETTER)));
  blocks.push({ t: 'sec', s: 'Kater-Weisheit der Woche' }, { t: 'big', s: R.pick(T.THOUGHTS) });
  const rd = R.pick(T.RIDDLES);
  blocks.push({ t: 'sec', s: 'Rätsel' }, { t: 'riddle', s: rd[0], a: rd[1] });
  return { day, kind: 'paper', fmt: 'kurier', mood, title: 'Kater-Kurier', blocks };
}
