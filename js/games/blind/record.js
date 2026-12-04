// Blind-Rangliste – Bestwerte im Einzelmodus (nur auf diesem Handy)
import { get, set } from '../../core/store.js';

// Bestwert pro Einstellung. Bei derselben Partie bleibt das Ergebnis gleich (auch beim erneuten Öffnen).
export function soloRecord(key, value, sid, aborted) {
  const r = get(key, null) || {};
  const old = Number.isFinite(r.v) ? r.v : null;
  if (r.sid === sid) return { best: r.v, isNew: r.prev != null, prev: r.prev, value };
  if (aborted) return { best: old, isNew: false, value };
  if (old == null || value > old) { set(key, { v: value, sid, prev: old }); return { best: value, isNew: old != null, prev: old, value }; }
  return { best: old, isNew: false, value };
}
// Zeile unter dem Ergebnis: alter Rekord (bei neuem) oder der Rekord, an den du noch nicht rankommst
export const recLine = (rec, fmt) => (rec.isNew ? `<span class="soft">Vorher: ${fmt(rec.prev)}</span>` : rec.best != null && rec.best > rec.value ? `<span class="soft">Dein Rekord: ${fmt(rec.best)}</span>` : '');
