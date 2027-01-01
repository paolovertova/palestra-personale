import { daGiorno, giorno, piuGiorni } from '../allenamento/piano'
import { leggiMeta, scriviMeta, type Corsa, type Sensazione, type TipoCorsa } from '../../db/db'

/** Il voto da 1 a 10 tradotto per i consigli: da 8 in su si sale, da 4 in giù si resta o si scende. */
export const sensazioneDelVoto = (v: number): Sensazione => (v >= 8 ? 'facile' : v >= 5 ? 'medio' : 'difficile')
/** Cosa salvare quando dai un voto a una corsa: più alto il voto, minore la fatica. */
export const conVoto = (v?: number) => ({ voto: v, sensazione: v ? sensazioneDelVoto(v) : undefined, fatica: v ? 11 - v : undefined })

/** Com'è andata una corsa: detto da te, oppure ricavato dalla fatica segnata. */
export function sensazioneDi(c: Pick<Corsa, 'sensazione' | 'fatica'>): Sensazione | undefined {
  if (c.sensazione) return c.sensazione
  if (!c.fatica) return undefined
  return c.fatica <= 4 ? 'facile' : c.fatica >= 8 ? 'difficile' : 'medio'
}

/** I km della prossima corsa decisi a mano (con − e +): valgono dalla data indicata fino alla prima corsa fatta. */
export interface KmScelti {
  data: string
  km: number
}
export const leggiKmScelti = () => leggiMeta<KmScelti | null>('corsa-km-scelti', null)
export const salvaKmScelti = (s: KmScelti) => scriviMeta('corsa-km-scelti', s)

export const MINIMO = 2
const MASSIMO = 21
/** Si sale di 250 m alla volta (ogni corsa dello stesso tipo, cioè una volta a settimana). */
export const PASSO = 0.25
const quarto = (km: number) => Math.round(km * 4) / 4
/** Giorni senza correre dopo i quali si riparte più corti. */
const FERMO = 21

/** La corsa più lunga degli ultimi 30 giorni: superarla di oltre il 10% in un colpo è quello che più spesso porta agli infortuni. */
export const piuLunga30 = (corse: Corsa[], data: string) => Math.max(0, ...corse.filter((c) => c.data < data && c.data >= giorno(piuGiorni(daGiorno(data), -30))).map((c) => c.km))
/** Il massimo prudente: +10%, ma almeno un passo di 250 m (sui km piccoli il 10% è niente). */
export const massimoPrudente = (corse: Corsa[], data: string) => {
  const lunga = piuLunga30(corse, data)
  return lunga ? Math.max(lunga * 1.1, lunga + PASSO) : Infinity
}

/**
 * Quanti km fare oggi, partendo dall'ultima corsa dello stesso tipo: si sale piano, 250 m in più ogni settimana.
 * Se l'ultima volta è stata dura si resta uguali. Senza corse precedenti vale il piano.
 * Con «dal» si riparte dai km del piano: le corse (e le scelte) di prima non contano.
 * Con «scarico» (e nei rientri dalla malattia): quei giorni le corse sono più corte, e non contano per i km delle settimane dopo.
 * Con «fissa»: i km sono sempre quelli del piano (se li cambi con − e + vale solo per quel giorno).
 */
export function kmDiOggi(tipo: TipoCorsa, data: string, corse: Corsa[], dalPiano: number, scelta?: KmScelti | null, dal = '', scarico: (data: string) => boolean | 'scarico' | 'rientro' = () => false, fissa = false): { km: number; perche: string } {
  // i km decisi da te valgono fino alla prima corsa fatta da quel giorno in poi
  if (scelta && (!fissa || scelta.data === data) && scelta.data >= dal && scelta.data <= data && !corse.some((c) => c.data >= scelta.data && c.data < data)) return { km: scelta.km, perche: 'Decisi da te.' }
  const leggera = scarico(data)
  if (leggera && tipo !== 'gara') {
    const pieni = kmDiOggi(tipo, data, corse.filter((c) => !scarico(c.data)), dalPiano, null, dal, undefined, fissa).km
    return { km: Math.max(MINIMO, quarto(pieni * 0.7)), perche: leggera === 'rientro' ? 'Rientro leggero: più corta e tranquilla.' : 'Settimana di scarico: più corta, per recuperare.' }
  }
  if (fissa) return { km: dalPiano, perche: 'Sempre questi km, tranquilli: a crescere è la lunga del sabato.' }
  const stesse = corse.filter((c) => !scarico(c.data) && c.data >= dal && c.data < data && (c.tipo === tipo || (![tipo, c.tipo].includes('lunga') && ![tipo, c.tipo].includes('ripetute')))).sort((a, b) => b.data.localeCompare(a.data))
  const ultima = stesse[0]
  if (!ultima && dal) return { km: dalPiano, perche: 'Si riparte da qui, poi si sale piano.' }
  if (!ultima) {
    // la prima lunga: 250 m più dell'ultima corsa fatta
    const qualsiasi = corse.filter((c) => c.data < data).sort((a, b) => b.data.localeCompare(a.data))[0]
    if (tipo === 'lunga' && qualsiasi) return { km: Math.min(MASSIMO, quarto(qualsiasi.km) + PASSO), perche: 'La lunga: 250 m più della tua ultima corsa.' }
    return { km: dalPiano, perche: 'Dal piano: la prima volta si parte da qui.' }
  }
  const s = sensazioneDi(ultima)
  const fatti = quarto(ultima.km)
  const recente = corse.reduce((m, c) => (c.data < data && c.data > m ? c.data : m), '')
  if (recente < giorno(piuGiorni(daGiorno(data), -FERMO))) return { km: Math.max(MINIMO, quarto(fatti * 0.7)), perche: 'Non corri da più di tre settimane: si riparte più corti e si risale piano.' }
  const n = (km: number) => km.toLocaleString('it-IT')
  if (s === 'difficile') return { km: Math.max(MINIMO, fatti), perche: `L’ultima volta ${n(fatti)} km sono stati duri: oggi resti uguale.` }
  const tetto = Math.max(MINIMO, Math.floor(massimoPrudente(corse, data) * 4 + 0.001) / 4)
  if (tetto < fatti + PASSO) return { km: tetto, perche: 'Nell’ultimo mese hai corso più corto: si sale al massimo del 10% alla volta.' }
  const km = Math.min(MASSIMO, fatti + PASSO)
  return { km, perche: `L’ultima volta ${n(fatti)} km: oggi 250 m in più, si sale piano.` }
}
