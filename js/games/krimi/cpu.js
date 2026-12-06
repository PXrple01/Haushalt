// Krimi allein: Oscar ermittelt mit – aber seine Pfoten können nicht tippen. Du steuerst beide Ermittler
// (Knopf „Zu Oscar wechseln“). Damit du nicht ständig hin und her musst, zieht er bei allem, was ihr gemeinsam
// entscheidet, von selbst mit: bereit, weiter, abstimmen, Urteil, festhalten, unterschreiben.
// Das gilt in beide Richtungen: Hast du gerade seine Akte offen und stimmst für ihn ab, zieht er für dich mit.
const PIDS = ['jos', 'joh'];

// Wer hat schon, wer fehlt noch? → Plan für den, der fehlt
function mirror(map, val, ty, d, me, human, wait = 900) {
  for (const a of PIDS) {
    const b = a === 'jos' ? 'joh' : 'jos';
    if (val(map[a]) && !val(map[b])) return { ty, d: d(map[a]), wait, think: false, by: b === me ? undefined : human };
  }
  return null;
}

export function act(st, me, { human }) {
  if (st.game !== 'krimi' || st.phase === 'end') return null;
  if (st.caseId === 'puppe' || st.specs) return puppe(st, me, human);
  // Fall 1 „Blutnacht im Hotel Edelweiß“
  // Er wartet, bis du (für dich oder für ihn) „bereit“ drückst – dann zieht er mit
  if (st.phase === 'intro') return mirror(st.ready, Boolean, 'ready', () => ({}), me, human, 1100);
  if (st.phase === 'play' || st.phase === 'accuse') {
    const v = st.formV;
    return mirror(st.sign, (x) => x === v && v > 0, 'sign', () => ({ v }), me, human, 1200);
  }
  return null;
}

// Fall 2 „Seid ihr alle da?“
function puppe(st, me, human) {
  if (st.phase === 'hello') return mirror(st.ready, Boolean, 'ready', () => ({}), me, human, 1100);
  if (st.phase !== 'play') return null;
  const s = st.scene;
  return mirror(st.nextReady || {}, Boolean, 'next', () => ({ s }), me, human, 800)
    || mirror(st.votes || {}, Boolean, 'vote', (v) => ({ s, v }), me, human, 1300)
    || (st.trib ? mirror(st.trib.picks || {}, Boolean, 'pick', (v) => ({ q: st.trib.q, v }), me, human, 1300) : null)
    || holds(st, me, human);
}

// Finale: Wenn einer festhält, hält der andere auch fest – und lässt mit los
function holds(st, me, human) {
  const H = st.fin?.step === 'pull' ? st.fin.holds : null;
  if (!H || H.jos === H.joh) return null;
  const f = [...st.feed].reverse().find((x) => x.k === 'hold');
  if (!f) return null;
  const follower = f.by === 'jos' ? 'joh' : 'jos';
  if (H[follower] === f.on) return null;
  return { ty: 'hold', d: { on: f.on }, wait: 250, think: false, by: follower === me ? undefined : human };
}

export function feel(prev, st, ev, cpu) {
  const f = st.feed?.[st.feed.length - 1];
  if (!f) return null;
  if (f.k === 'start') return 'paws';
  if (['vote', 'pick', 'sign', 'next'].includes(f.k) && f.by === cpu) return 'agree';
  if (f.k === 'hurt' && f.who === cpu) return 'scared';
  if (f.k === 'solved') return 'nice';
  if (f.k === 'erk') return 'sleuth';
  return null;
}
