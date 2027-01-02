import { CURA_DAL } from '../mobilita/cura'
import type { Dati } from '../coach/analisi'
import { fattoIl } from '../coach/analisi'
import { eMalato, giorno, giornoDelPiano, giornoSettimana, pausaDi, pianoDel, type GiornoPiano, type TipoGiorno } from '../allenamento/piano'
import { serieLavoro } from '../allenamento/calcoli'

export interface GiornoMese {
  data: string
  g: GiornoPiano
  /** Cosa mostrare: quello che hai fatto davvero, se no quello in programma. */
  tipo: TipoGiorno
  fatto: boolean
  pausa?: string
  /** Stavi male: il giorno non conta. */
  malato: boolean
  gara: boolean
}

/** I giorni di un mese (0-11), ognuno col suo allenamento, e quante caselle vuote prima del primo. */
export function giorniDelMese(d: Dati, anno: number, mese: number): { vuoti: number; giorni: GiornoMese[] } {
  const quanti = new Date(anno, mese + 1, 0).getDate()
  const giorni = Array.from({ length: quanti }, (_, i) => giornoMese(d, giorno(new Date(anno, mese, i + 1))))
  return { vuoti: giornoSettimana(new Date(anno, mese, 1)), giorni }
}

export function giornoMese(d: Dati, data: string): GiornoMese {
  const piano = pianoDel(d.piano, data)
  const g = giornoDelPiano(piano, data)
  const palestra = d.sedute.some((s) => s.data === data && !s.mini && serieLavoro(s).length > 0)
  const corsa = d.corse.some((c) => c.data === data)
  const mobilita = d.mobilita.some((m) => m.data === data)
  // nei riposi la mobilità di ogni giorno non è un allenamento: il giorno resta di riposo
  const fatto = fattoIl({ ...d, piano }, data).fatto && !(g.tipo === 'riposo' && !palestra && !corsa && data >= CURA_DAL)
  const veri = { palestra, corsa, mobilita, riposo: false }
  const altro: TipoGiorno | undefined = palestra ? 'palestra' : corsa ? 'corsa' : mobilita ? 'mobilita' : undefined
  return { data, g, tipo: veri[g.tipo] ? g.tipo : fatto && altro ? altro : g.tipo, fatto, pausa: pausaDi(piano, data), malato: eMalato(piano, data), gara: g.tipo === 'corsa' && g.corsa?.tipo === 'gara' }
}

/** Il giorno del primo allenamento segnato (o oggi, se non ce ne sono ancora). */
export const primoGiorno = (d: Dati) => [...d.sedute, ...d.corse, ...d.mobilita].reduce((p, x) => (x.data < p ? x.data : p), giorno(d.oggi))

/** Quanti allenamenti fatti nel mese, per tipo, e quanti in programma da quando usi l'app (prima di `dal` non conta). */
export function contaMese(giorni: GiornoMese[], dal = '') {
  const fatti = giorni.filter((x) => x.fatto)
  const di = (t: TipoGiorno) => fatti.filter((x) => x.tipo === t).length
  return { fatti: fatti.length, previsti: giorni.filter((x) => x.fatto || (x.data >= dal && x.g.tipo !== 'riposo')).length, palestra: di('palestra'), corsa: di('corsa'), mobilita: di('mobilita') }
}
