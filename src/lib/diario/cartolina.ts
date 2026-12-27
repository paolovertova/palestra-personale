import type { Scena } from '../../components/scene/Scene'
import { daGiorno, giorno, lunediDi, piuGiorni, type TipoGiorno } from '../allenamento/piano'
import { settimana, type Dati } from '../coach/analisi'
import { kmTra } from './camminate'
import { giornoMese } from './mese'

/** La settimana disegnata: i numeri, i sette giorni e il paesaggio che cambia con com'è andata. */
export interface CartolinaDati {
  da: string
  a: string
  /** La settimana non è ancora finita. */
  inCorso: boolean
  titolo: string
  scena: Scena
  allenamenti: number
  /** Quanti ne prevedeva il piano; 0 se ne hai fatti anche fuori piano (il «su» non avrebbe senso). */
  previsti: number
  km: number
  kg: number
  record: string[]
  stelle: number
  /** Km camminati, in più rispetto alle corse. */
  aPiedi: number
  giorni: { data: string; tipo: TipoGiorno; fatto: boolean; malato: boolean; stelle: number }[]
}

export function cartolina(d: Dati, stelle: Record<string, string[]>, quando: Date): CartolinaDati {
  const lun = lunediDi(quando)
  const s = settimana(d, lun)
  const giorni = Array.from({ length: 7 }, (_, i) => {
    const x = giornoMese(d, giorno(piuGiorni(lun, i)))
    return { data: x.data, tipo: x.tipo, fatto: x.fatto, malato: x.malato, stelle: stelle[x.data]?.length ?? 0 }
  })
  const a = giorni[6].data
  const inCorso = a > giorno(d.oggi)
  const allenamenti = giorni.filter((x) => x.fatto).length
  const malato = giorni.some((x) => x.malato)
  const perfetta = !inCorso && s.previsti >= 2 && s.fatti === s.previsti
  const titolo = perfetta
    ? 'Settimana perfetta'
    : !allenamenti
      ? malato ? 'Settimana di recupero' : inCorso ? 'Si comincia' : 'Settimana di riposo'
      : s.previsti && s.fatti / s.previsti >= 0.6
        ? 'Gran bella settimana'
        : malato ? 'Una pausa ci voleva' : 'Un pezzo di strada in più'
  const scena: Scena = perfetta ? 'progressi' : !allenamenti ? 'riposo' : s.km && s.palestra ? 'cielo' : s.km ? 'corsa' : s.palestra ? 'palestra' : 'mobilita'
  return { da: s.da, a, inCorso, titolo, scena, allenamenti, previsti: s.fatti === allenamenti ? s.previsti : 0, km: s.km, kg: s.volume, record: s.record, stelle: giorni.reduce((t, x) => t + x.stelle, 0), aPiedi: kmTra(d.camminate, s.da, a), giorni }
}

/** La settimana da mostrare in Oggi: la domenica dalle 18 quella che finisce, il lunedì quella appena finita. */
export function cartolinaPronta(ora: Date): Date | null {
  if (ora.getDay() === 0 && ora.getHours() >= 18) return ora
  if (ora.getDay() === 1) return piuGiorni(ora, -1)
  return null
}

export const settimanaPrima = (da: string, n: number) => piuGiorni(daGiorno(da), 7 * n)
