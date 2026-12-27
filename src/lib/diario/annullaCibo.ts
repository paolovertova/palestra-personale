import { daGiorno, giornoSettimana, NOMI_GIORNI } from '../allenamento/piano'
import { salvaPianoCibo, type PianoCibo } from './pianoCibo'

export const nomeData = (d: string) => `${NOMI_GIORNI[giornoSettimana(daGiorno(d))]} ${daGiorno(d).getDate()}`

/** Prima di ogni cambio si tiene da parte il piano com'era: un tocco sbagliato si annulla. */
let prima: PianoCibo | null = null
export async function salvaConAnnulla(vecchio: PianoCibo, nuovo: PianoCibo) {
  prima = vecchio
  await salvaPianoCibo(nuovo)
}
export const siPuoAnnullare = () => !!prima
export async function annullaCibo() {
  const p = prima
  prima = null
  if (p) await salvaPianoCibo(p)
}
