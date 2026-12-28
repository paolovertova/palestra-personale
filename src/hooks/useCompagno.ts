import { useLiveQuery } from 'dexie-react-hooks'
import { eMalato, giorno } from '../lib/allenamento/piano'
import { caricaDati } from '../lib/coach/dati'
import { crescita, leggiNome } from '../lib/diario/compagno'
import { tutteLeStelle } from '../lib/diario/stelle'

/** Come sta il drago adesso: nome, livello, e se dorme (di notte, o quando stai male). */
export const useCompagno = () =>
  useLiveQuery(async () => {
    const [d, stelle, nome] = await Promise.all([caricaDati(), tutteLeStelle(), leggiNome()])
    const ora = new Date().getHours()
    return { ...crescita(d, stelle), nome, dorme: ora >= 23 || ora < 6 || eMalato(d.piano, giorno(new Date())) }
  }, [])
