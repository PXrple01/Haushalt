// Blind-Rangliste – aus einem Soulwatch-Speicherstand die gesehenen Titel lesen (ohne Browser, daher testbar).
// Gesehen = in „Zusammen“ oder in der eigenen Liste abgeschlossen. tog: zusammen geguckt (oder beide einzeln)
export function watched(state) {
  const seen = new Map();
  const mark = (id, who) => { if (!id) return; const o = seen.get(id) || { both: false, jos: false, joh: false }; o[who] = true; seen.set(id, o); };
  if (state?.lists) {
    for (const who of ['both', 'jos', 'joh']) {
      for (const d of state.lists[who]?.done || []) if (!(who !== 'both' && d.via === 'both')) mark(d.id, who);
    }
  } else {
    for (const d of state?.done || []) mark(d.id || d, 'both');
  }
  const out = [];
  for (const [id, o] of seen) out.push({ id, tog: o.both || (o.jos && o.joh), jos: o.both || o.jos, joh: o.both || o.joh });
  return out;
}

