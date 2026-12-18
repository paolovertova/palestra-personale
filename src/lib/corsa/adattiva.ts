import type { Corsa, Sensazione, TipoCorsa } from '../../db/db'

/** La fatica (1-10) che corrisponde a com'è andata, per chi guarda ancora la fatica. */
export const FATICA_DI: Record<Sensazione, number> = { facile: 3, medio: 6, difficile: 9 }

/** Com'è andata una corsa: detto da te, oppure ricavato dalla fatica segnata. */
export function sensazioneDi(c: Pick<Corsa, 'sensazione' | 'fatica'>): Sensazione | undefined {
  if (c.sensazione) return c.sensazione
  if (!c.fatica) return undefined
  return c.fatica <= 4 ? 'facile' : c.fatica >= 8 ? 'difficile' : 'medio'
}

const MINIMO = 2
const MASSIMO = 21
const mezzo = (km: number) => Math.round(km * 2) / 2

/**
 * Quanti km fare oggi, partendo dall'ultima corsa dello stesso tipo:
 * facile → mezzo km in più, medio → uguale, difficile → mezzo km in meno.
 * Senza corse precedenti vale il piano.
 */
export function kmDiOggi(tipo: TipoCorsa, data: string, corse: Corsa[], dalPiano: number): { km: number; perche: string } {
  const stesse = corse.filter((c) => c.data < data && (c.tipo === tipo || (tipo !== 'lunga' && c.tipo !== 'lunga'))).sort((a, b) => b.data.localeCompare(a.data))
  const ultima = stesse[0]
  if (!ultima) {
    // la prima lunga: mezzo km più dell'ultima corsa fatta
    const qualsiasi = corse.filter((c) => c.data < data).sort((a, b) => b.data.localeCompare(a.data))[0]
    if (tipo === 'lunga' && qualsiasi) return { km: Math.min(MASSIMO, mezzo(qualsiasi.km) + 0.5), perche: 'La lunga: mezzo km più della tua ultima corsa.' }
    return { km: dalPiano, perche: 'Dal piano: la prima volta si parte da qui.' }
  }
  const s = sensazioneDi(ultima)
  const fatti = mezzo(ultima.km)
  const n = (km: number) => km.toLocaleString('it-IT')
  if (s === 'facile') {
    const km = Math.min(MASSIMO, fatti + 0.5)
    return { km, perche: `L’ultima volta ${n(fatti)} km ti sono sembrati facili: oggi mezzo km in più.` }
  }
  if (s === 'difficile') {
    const km = Math.max(MINIMO, fatti - 0.5)
    return { km, perche: `L’ultima volta ${n(fatti)} km sono stati duri: oggi mezzo km in meno.` }
  }
  if (s === 'medio') return { km: Math.max(MINIMO, fatti), perche: `L’ultima volta ${n(fatti)} km sono andati bene: oggi uguale.` }
  return { km: Math.max(MINIMO, fatti), perche: `Come l’ultima volta. Dopo la corsa dimmi com’è andata e la prossima si adatta.` }
}
