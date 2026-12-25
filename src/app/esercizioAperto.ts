import { giorno } from '../lib/allenamento/piano'

/**
 * L'esercizio che stavi facendo: se passi a un'altra scheda (anche per sbaglio), «Oggi» ti riporta lì.
 * Si dimentica quando torni tu a Oggi (dall'esercizio, o ritoccando la scheda) e il giorno dopo.
 */
let aperto: { percorso: string; giorno: string } | null = null

export const nellEsercizio = (percorso: string) => percorso.startsWith('/allenamento/')

export function ricordaEsercizio(percorso: string, oggi = giorno()) {
  if (nellEsercizio(percorso)) aperto = { percorso, giorno: oggi }
  else if (percorso === '/') aperto = null
}

/** Dove porta la scheda «Oggi» da questa pagina. */
export function percorsoOggi(qui: string, oggi = giorno()): string {
  return qui !== '/' && !nellEsercizio(qui) && aperto?.giorno === oggi ? aperto.percorso : '/'
}
