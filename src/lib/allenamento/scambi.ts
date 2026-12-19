import type { Corsa } from '../../db/db'
import { daGiorno, giorno, giornoDelPiano, lunediDi, piuGiorni, scambia, type Piano } from './piano'

/** Le date della settimana (lunedì → domenica) che contiene la data. */
export const settimanaDi = (data: string) => Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(lunediDi(daGiorno(data)), i)))

/**
 * Hai corso in un giorno che nel piano non era di corsa? Lo scambio lo fa l'app:
 * prende la corsa non ancora fatta della stessa settimana (prima quella più vicina dopo, poi prima)
 * e la mette in quel giorno, spostando là quello che c'era. Torna null se non serve.
 */
export function scambioPerCorsa(piano: Piano, data: string, corse: Corsa[]): Piano | null {
  if (giornoDelPiano(piano, data).tipo === 'corsa') return null
  const corsaIl = (d: string) => corse.some((c) => c.data === d)
  const libere = settimanaDi(data).filter((d) => d !== data && giornoDelPiano(piano, d).tipo === 'corsa' && !corsaIl(d))
  if (!libere.length) return null
  const dopo = libere.filter((d) => d > data)
  const scelta = dopo[0] ?? libere[libere.length - 1]
  return scambia(piano, data, scelta)
}
