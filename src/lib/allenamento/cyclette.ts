import { db, scriviMeta } from '../../db/db'

/** Cyclette tranquilla dopo la palestra, per il fiato: si parte da 10 minuti e si sale di 1 minuto ogni volta, fino a 20. */
export const CYCLETTE_INIZIO = 10
export const CYCLETTE_MASSIMO = 20

/** I minuti di cyclette fatti, giorno per giorno (meta `cyclette:<data>`). */
export async function leggiCyclette(): Promise<Record<string, number>> {
  const righe = await db.meta.where('chiave').startsWith('cyclette:').toArray()
  const fatte: Record<string, number> = {}
  for (const r of righe) if (typeof r.valore === 'number' && r.valore > 0) fatte[r.chiave.slice(9)] = r.valore
  return fatte
}

export const segnaCyclette = (data: string, minuti: number) => scriviMeta(`cyclette:${data}`, minuti)

/** Quanti minuti fare oggi: 1 in più dell'ultima volta (prima di oggi), da 10 fino a 20. */
export function minutiCyclette(fatte: Record<string, number>, data: string): number {
  const prima = Object.keys(fatte)
    .filter((d) => d < data)
    .sort()
  const ultima = prima.length ? fatte[prima[prima.length - 1]] : 0
  if (!ultima) return CYCLETTE_INIZIO
  return Math.min(CYCLETTE_MASSIMO, Math.max(CYCLETTE_INIZIO, ultima + 1))
}
