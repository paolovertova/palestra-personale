import { trovaEsercizio } from '../esercizi/catalogo'
import type { GiornoPiano } from './piano'

/**
 * Dove mettere un esercizio aggiunto per un giorno: subito dopo l'ultimo esercizio dello stesso gruppo
 * (es. uno squat dopo il leg curl, prima degli addominali). Se è in una superserie, dopo tutta la superserie.
 * Undefined se nel giorno non c'è niente dello stesso gruppo (allora va in fondo).
 */
export function dopoStessoGruppo(g: GiornoPiano, esercizio: string): number | undefined {
  const gruppo = trovaEsercizio(esercizio)?.gruppo
  if (!gruppo) return undefined
  let i = -1
  g.esercizi.forEach((v, k) => {
    if (trovaEsercizio(v.esercizio)?.gruppo === gruppo) i = k
  })
  if (i < 0) return undefined
  const ss = g.esercizi[i].superserie
  while (ss && g.esercizi[i + 1]?.superserie === ss) i++
  return i
}
