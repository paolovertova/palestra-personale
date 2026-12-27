import { db, scriviMeta } from '../../db/db'

/** Le camminate, segnate a mano: meta "camminata:AAAA-MM-GG" = i km di quel giorno. Un di più: non sono mai previste dal piano. */
export async function tutteLeCamminate(): Promise<Record<string, number>> {
  const righe = await db.meta.where('chiave').startsWith('camminata:').toArray()
  return Object.fromEntries(righe.map((r) => [r.chiave.slice(10), r.valore as number]))
}
export const salvaCamminata = (data: string, km: number) => (km > 0 ? scriviMeta(`camminata:${data}`, km) : db.meta.delete(`camminata:${data}`))

/** «6,5», «6.5 km» → 6.5. Fuori da 0,1-100 km non vale. */
export function leggiKm(testo: string): number | null {
  const m = /^\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:km)?\s*$/i.exec(testo)
  const n = m ? Number(m[1].replace(',', '.')) : 0
  return n >= 0.1 && n <= 100 ? n : null
}
export const kmTra = (c: Record<string, number> | undefined, da: string, a: string) =>
  Math.round(Object.entries(c ?? {}).reduce((t, [d, km]) => (d >= da && d <= a ? t + km : t), 0) * 100) / 100
