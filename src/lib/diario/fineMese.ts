import type { Foto, Misure } from '../../db/db'
import { daGiorno, giorno, piuGiorni } from '../allenamento/piano'

const ULTIMI = 3
const IN_RITARDO = 5

export interface Controllo {
  tipo: 'partenza' | 'mese'
  /** «AAAA-MM» del mese da chiudere (o quello in cui si parte). */
  mese: string
  peso: boolean
  foto: boolean
}

const ultimoDi = (mese: string) => giorno(new Date(Number(mese.slice(0, 4)), Number(mese.slice(5, 7)), 0))
/** I giorni validi per il controllo di un mese: dagli ultimi 3 del mese ai primi 5 di quello dopo. */
export const finestraDi = (mese: string) => {
  const fine = daGiorno(ultimoDi(mese))
  return { da: giorno(piuGiorni(fine, 1 - ULTIMI)), a: giorno(piuGiorni(fine, IN_RITARDO)) }
}

/**
 * Peso e foto una volta al mese, a fine mese. Prima di tutto serve il punto di partenza:
 * finché manca lo si chiede, poi più niente fino agli ultimi giorni del mese.
 */
export function controlloDelMese(oggi: string, misure: Misure[], foto: Pick<Foto, 'data' | 'tipo'>[]): Controllo | null {
  const pesi = misure.filter((m) => m.peso).map((m) => m.id)
  const scatti = foto.filter((f) => f.tipo === 'fisico').map((f) => f.data)
  if (!pesi.length || !scatti.length) return { tipo: 'partenza', mese: oggi.slice(0, 7), peso: !!pesi.length, foto: !!scatti.length }
  const prima = giorno(piuGiorni(daGiorno(`${oggi.slice(0, 7)}-01`), -1)).slice(0, 7)
  for (const mese of [prima, oggi.slice(0, 7)]) {
    const { da, a } = finestraDi(mese)
    if (oggi < da || oggi > a) continue
    const dentro = (x: string) => x >= da && x <= a
    const c = { peso: pesi.some(dentro), foto: scatti.some(dentro) }
    // chi è partito proprio adesso ha già i suoi numeri
    return c.peso && c.foto ? null : { tipo: 'mese', mese, ...c }
  }
  return null
}
