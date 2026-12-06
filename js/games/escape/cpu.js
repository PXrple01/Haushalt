// Escape-Abenteuer allein: Oscar kommt mit. Er hält dir das Buch auf (Pfoten haben leider keine Daumen) –
// also bedienst du alles selbst und siehst unter dem Rätsel sein aufgeschlagenes Buch.
// Er meldet sich bereit, sobald du bereit bist, freut sich über jeden gelösten Raum und erschrickt bei Fehlern.
export function act(st, me, { human }) {
  if (st.phase === 'intro' && !st.ready[me]) return { ty: 'ready', d: { p: me }, wait: st.ready[human] ? 900 : 3200, think: false };
  return null;
}

export function feel(prev, st, ev) {
  const l = st.last;
  if (!l || l.id !== ev.id) return null;
  if (l.kind === 'mistake') return 'hmm';
  if (l.kind === 'solved') return 'nice';
  if (l.kind === 'start' || l.kind === 'next') return 'paws';
  return null;
}
