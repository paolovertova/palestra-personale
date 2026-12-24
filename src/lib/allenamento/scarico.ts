import { leggiMeta, scriviMeta } from '../../db/db'
import { daGiorno, giorno, lunediDi } from './piano'
import { leggiLeggera } from './oggi'

/**
 * Lo scarico automatico: quattro settimane si cresce, la quinta si alleggerisce
 * (pesi all'85%, una serie in meno, corse più corte), così il corpo recupera e poi riparte.
 */
export const CICLO = 5
export const INIZIO_CICLO = '2026-12-28'

/** In che settimana del ciclo cade una data (1…5, la 5 è lo scarico), null prima che il ciclo parta. */
export function settimanaCiclo(data: string): number | null {
  const giorni = Math.round((lunediDi(daGiorno(data)).getTime() - daGiorno(INIZIO_CICLO).getTime()) / 86_400_000)
  return giorni < 0 ? null : (Math.round(giorni / 7) % CICLO) + 1
}
export const lunediDellaData = (data: string) => giorno(lunediDi(daGiorno(data)))
/** Scarico in quella data? (non se quella settimana l'hai saltato tu) */
export const inScarico = (data: string, saltati: string[] = []) => settimanaCiclo(data) === CICLO && !saltati.includes(lunediDellaData(data))

export const leggiScarichiSaltati = () => leggiMeta<string[]>('scarico-saltati', [])
export async function saltaScarico(data: string, salta: boolean) {
  const lun = lunediDellaData(data)
  const altri = (await leggiScarichiSaltati()).filter((x) => x !== lun)
  await scriviMeta('scarico-saltati', salta ? [...altri, lun] : altri)
}

/** Allenamento alleggerito quel giorno: per lo scarico, perché sei stanco (true) o no. */
export async function leggiAlleggerito(data: string): Promise<boolean | 'scarico'> {
  if (inScarico(data, await leggiScarichiSaltati())) return 'scarico'
  return leggiLeggera(data)
}

/** Lo storico senza le settimane di scarico: i carichi leggeri non devono fermare i progressi. */
export const senzaScarico = <T extends { data: string }>(storico: T[], saltati: string[]): T[] => storico.filter((s) => !inScarico(s.data, saltati))
