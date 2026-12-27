import { db, type Corsa, type Foto } from '../../db/db'

/** Le foto delle uscite: ognuna è legata alla sua corsa o alla camminata di quel giorno. */
export const rifCorsa = (id: string) => `corsa:${id}`
export const rifCamminata = (data: string) => `camminata:${data}`

export interface Ricordo {
  foto: Foto
  che: 'corsa' | 'camminata'
  /** Manca se l'uscita non c'è più. */
  km?: number
}

/** Le foto dalla più recente, ognuna con i km della sua uscita. */
export function ricordi(foto: Foto[], corse: Pick<Corsa, 'id' | 'km'>[], camminate: Record<string, number>): Ricordo[] {
  return foto
    .filter((f) => f.tipo === 'uscita')
    .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))
    .map((f) =>
      f.rif?.startsWith('camminata:')
        ? { foto: f, che: 'camminata' as const, km: camminate[f.data] }
        : { foto: f, che: 'corsa' as const, km: corse.find((c) => rifCorsa(c.id) === f.rif)?.km },
    )
}

export const fotoDi = (rif: string) => db.foto.where('rif').equals(rif).toArray()
/** Toglie anche le foto quando togli l'uscita. */
export const togliFotoDi = (rif: string) => db.foto.where('rif').equals(rif).delete()
