import { db, leggiMeta, scriviMeta } from '../../db/db'

/** I passi della giornata, scritti a mano (meta `passi:<data>`), e quanti farne (meta `passi-obiettivo`). */
export const PASSI_INIZIALI = 8000

export async function tuttiIPassi(): Promise<Record<string, number>> {
  const righe = await db.meta.where('chiave').startsWith('passi:').toArray()
  return Object.fromEntries(righe.map((r) => [r.chiave.slice(6), Number(r.valore) || 0]))
}
export const leggiObiettivoPassi = () => leggiMeta<number>('passi-obiettivo', PASSI_INIZIALI)
export const salvaPassi = (data: string, n: number) => (n > 0 ? scriviMeta(`passi:${data}`, n) : db.meta.delete(`passi:${data}`))
export const salvaObiettivoPassi = (n: number) => scriviMeta('passi-obiettivo', n)

/** «8.450», «8450» o «8 450» → 8450 (null se non è un numero sensato). */
export function leggiNumeroPassi(testo: string): number | null {
  const t = testo.replace(/[.\s,']/g, '')
  return /^\d{1,6}$/.test(t) ? Number(t) : null
}
export const passiTesto = (n: number) => n.toLocaleString('it-IT', { useGrouping: 'always' })
