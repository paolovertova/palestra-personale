import { db, leggiMeta, scriviMeta } from '../../db/db'
import type { GiornoPiano } from '../allenamento/piano'
import type { Momento } from './movimenti'

/** Da quando la cura del corpo è ogni giorno: da qui in poi, nei riposi, non conta come allenamento. */
export const CURA_DAL = '2027-01-02'

export type Quando = 'mattina' | 'prima' | 'dopo' | 'sera'
export interface VoceCura {
  momento: Momento
  quando: Quando
  /** In più, se c'è voglia: non conta tra quelle previste. */
  extra?: boolean
}
/** Le voci che contano: le previste, e quelle in più solo se fatte. */
export const vociContate = (voci: VoceCura[], fatte: string[]) => voci.filter((v) => !v.extra || fattaNelGiorno(fatte, v.momento))

/**
 * Cosa fare oggi per il corpo, oltre all'allenamento. La mattina sempre; attorno a corse e pesi si prepara e si scioglie;
 * la forza per le ginocchia sta nei riposi, quella per spalle e postura nelle sere delle corse brevi (mai dopo la lunga).
 */
export function curaDelGiorno(g: GiornoPiano): VoceCura[] {
  const mattina: VoceCura = { momento: 'mobilita', quando: 'mattina' }
  if (g.tipo === 'corsa') {
    const breve = (g.corsa?.tipo ?? 'facile') === 'facile'
    return [mattina, { momento: 'dinamico', quando: 'prima' }, { momento: 'statico', quando: 'dopo' }, ...(breve ? [{ momento: 'postura', quando: 'sera', extra: true } as VoceCura] : [])]
  }
  if (g.tipo === 'palestra') return [mattina, { momento: 'primapesi', quando: 'prima' }, { momento: 'palestra', quando: 'dopo' }]
  if (g.tipo === 'mobilita') return [mattina, { momento: 'sera', quando: 'sera' }]
  return [mattina, { momento: 'ginocchia', quando: 'dopo' }, { momento: 'sera', quando: 'sera' }]
}

/** Una routine vale per il suo momento a qualunque livello («mobilita-1» e «mobilita-3» sono la stessa cosa). */
export const momentoDi = (routine: string) => routine.replace(/-[123]$/, '')
export const fattaNelGiorno = (fatte: string[], momento: Momento) => fatte.some((r) => momentoDi(r) === momento)

/** Il tocco sul cerchio: segna la routine, o la toglie se era un errore. Restituisce se adesso è fatta. */
export const spuntaCura = (data: string, momento: Momento, livello: number) =>
  db.transaction('rw', db.meta, async () => {
    const chiave = `mobilita:${data}`
    const prima = await leggiMeta<string[]>(chiave, [])
    const fatta = fattaNelGiorno(prima, momento)
    await scriviMeta(chiave, fatta ? prima.filter((r) => momentoDi(r) !== momento) : [...prima, `${momento}-${livello}`])
    return !fatta
  })
