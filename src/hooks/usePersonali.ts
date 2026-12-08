import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { impostaPersonali } from '../lib/esercizi/catalogo'
import { impostaMovimentiPersonali } from '../lib/mobilita/movimenti'

/**
 * Tiene aggiornati gli esercizi e i movimenti aggiunti da te, così il catalogo li trova.
 * Restituisce quanti sono (cambia quando ne aggiungi uno: utile per ridisegnare).
 */
export function usePersonali(): number {
  return (
    useLiveQuery(async () => {
      const lista = await db.esercizi.toArray()
      impostaPersonali(lista)
      impostaMovimentiPersonali(lista)
      return lista.length
    }, []) ?? 0
  )
}
