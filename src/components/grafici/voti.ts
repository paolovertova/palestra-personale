import type { Corsa, Seduta } from '../../db/db'
import { trovaEsercizio } from '../../lib/esercizi/catalogo'
import { numero } from '../../lib/allenamento/piano'

/** Un allenamento votato: le corse una per una, la palestra come media degli esercizi del giorno. */
export interface VotoGiorno {
  chiave: string
  data: string
  voto: number
  tipo: 'corsa' | 'palestra'
  testo: string
}

export function votiNelTempo(corse: Corsa[], sedute: Seduta[]): VotoGiorno[] {
  const r: VotoGiorno[] = corse.filter((c) => c.voto).map((c) => ({ chiave: `c${c.id}`, data: c.data, voto: c.voto!, tipo: 'corsa', testo: `corsa di ${numero(c.km)} km` }))
  const giorni = new Map<string, Seduta[]>()
  for (const s of sedute) if (s.voto) giorni.set(s.data, [...(giorni.get(s.data) ?? []), s])
  for (const [data, l] of giorni) {
    const voto = Math.round(l.reduce((t, s) => t + s.voto!, 0) / l.length)
    r.push({ chiave: `p${data}`, data, voto, tipo: 'palestra', testo: l.length === 1 ? (trovaEsercizio(l[0].esercizio)?.nome ?? 'palestra') : `palestra, media di ${l.length} esercizi` })
  }
  return r.sort((a, b) => a.data.localeCompare(b.data) || a.chiave.localeCompare(b.chiave))
}
