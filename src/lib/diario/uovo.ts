import { cassetto } from '../../app/versione'

/* L'uovo del mattino: dentro ci sono la frase, la domanda e la pillola del giorno. */
const ROTTO = cassetto('uovo-rotto-il')
const DOPO = cassetto('uovo-piu-tardi')

/** L'ultimo giorno in cui l'uovo è stato rotto. */
export const uovoRotto = (oggi: string) => localStorage.getItem(ROTTO) === oggi
export const segnaRotto = (oggi: string) => localStorage.setItem(ROTTO, oggi)
export const segnaDopo = (oggi: string) => localStorage.setItem(DOPO, oggi)

/** Si presenta da solo la prima volta che apri Oggi di mattina; dopo resta ad aspettare sotto il saluto. */
export const siPresenta = (oggi: string, ora: number) => ora >= 4 && ora < 12 && !uovoRotto(oggi) && localStorage.getItem(DOPO) !== oggi
