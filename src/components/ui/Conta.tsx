import { usaConteggio } from './movimento'

/** Fa contare il primo numero di un testo («35,5 km», «3/14»); orari e migliaia restano fermi. */
export function Conta({ testo }: { testo: string }) {
  const m = /[.:]/.test(testo) ? null : /\d+(?:,(\d+))?/.exec(testo)
  const n = usaConteggio(m ? Number(m[0].replace(',', '.')) : 0)
  if (!m) return testo
  return testo.slice(0, m.index) + n.toFixed(m[1]?.length ?? 0).replace('.', ',') + testo.slice(m.index + m[0].length)
}
