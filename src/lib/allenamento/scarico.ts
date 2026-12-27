import { db, leggiMeta, scriviMeta, type Seduta } from '../../db/db'
import { serieLavoro } from './calcoli'
import { daGiorno, eMalato, giorno, leggiPiano, lunediDi, piuGiorni, type Piano } from './piano'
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
export async function leggiAlleggerito(data: string): Promise<boolean | 'scarico' | 'rientro'> {
  return (await leggiLeggeri())(data) || leggiLeggera(data)
}

/** Oltre questi giorni dalla malattia non serve più ripartire piano. */
const GIORNI_RIENTRO = 10
/**
 * Il rientro: dopo un giorno di malattia il primo allenamento è leggero, dopo tre o più di fila i primi due.
 * Nelle settimane leggere (`piano.leggere`) lo sono tutti.
 * `allenati`: i giorni con un allenamento fatto. `saltati`: i giorni in cui hai scelto i carichi di sempre.
 */
export function inRientro(data: string, piano: Pick<Piano, 'malato' | 'leggere'>, allenati: string[], saltati: string[] = []): boolean {
  if (piano.leggere?.includes(lunediDellaData(data)) && !saltati.includes(data)) return true
  const ultimo = (piano.malato ?? []).filter((x) => x < data).sort().pop()
  if (!ultimo || saltati.includes(data) || data > giorno(piuGiorni(daGiorno(ultimo), GIORNI_RIENTRO))) return false
  const primaAncora = (n: number) => eMalato(piano as Piano, giorno(piuGiorni(daGiorno(ultimo), -n)))
  const leggeri = primaAncora(1) && primaAncora(2) ? 2 : 1
  return new Set(allenati.filter((x) => x > ultimo && x < data)).size < leggeri
}
export const leggiRientriSaltati = () => leggiMeta<string[]>('rientro-saltati', [])
export const saltaRientro = async (data: string) => scriviMeta('rientro-saltati', [...(await leggiRientriSaltati()), data])

/** Perché un giorno è più leggero del solito: lo scarico, il rientro dalla malattia, o niente. */
export type Leggero = (data: string) => false | 'scarico' | 'rientro'
export const leggeroIl =
  (piano: Pick<Piano, 'malato' | 'leggere'>, allenati: string[], scarichiSaltati: string[] = [], rientriSaltati: string[] = []): Leggero =>
  (data) => (inScarico(data, scarichiSaltati) ? 'scarico' : inRientro(data, piano, allenati, rientriSaltati) && 'rientro')
export async function leggiLeggeri(): Promise<Leggero> {
  const [piano, sedute, corse, scarichi, rientri] = await Promise.all([leggiPiano(), db.sedute.toArray(), db.corse.toArray(), leggiScarichiSaltati(), leggiRientriSaltati()])
  return leggeroIl(piano, giorniAllenati(sedute, corse), scarichi, rientri)
}
export const giorniAllenati = (sedute: Seduta[], corse: { data: string }[]) => [...sedute.filter((s) => serieLavoro(s).length), ...corse].map((x) => x.data)

/** Lo storico senza scarico e rientri: i carichi leggeri non devono fermare i progressi. */
export const senzaLeggeri = <T extends { data: string }>(storico: T[], leggero: Leggero): T[] => storico.filter((s) => !leggero(s.data))
