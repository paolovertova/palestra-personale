import { leggiMeta, scriviMeta, type Corsa, type Misure, type Seduta } from '../../db/db'
import { kgMassimo, serieLavoro } from '../allenamento/calcoli'
import { daGiorno, giorno, piuGiorni } from '../allenamento/piano'
import { ritmo } from '../corsa/corsa'

/** Gli obiettivi del 2027: si riempiono da soli con corse, sedute e peso segnati nell'app. */

/** Per la corsa si parte dalla corsa di riferimento del 23 dicembre 2026. */
export const PARTENZA_CORSA = '2026-12-23'
export const PRIMO_LUNEDI = '2027-01-04'
export const TAPPE = [
  { km: 5, nome: '5 km', entro: 'fine febbraio', quando: '2027-02-28' },
  { km: 10, nome: '10 km', entro: 'maggio', quando: '2027-05-31' },
  { km: 21.1, nome: '21 km', entro: 'autunno', quando: '2027-10-31' },
]
export const RITMO_ORA = 6
export const PESO = { da: 78, a: 80 }
export const COSTANZA = { giorni: 4, settimane: 40 }

/** Quelli con un numero che puoi correggere tu (record fatti fuori dall'app, traguardo diverso). */
export type IdForza = 'muscle-up' | 'trazioni' | 'dip' | 'trazioni-kg' | 'dip-kg'
export const FORZA: Record<IdForza, { nome: string; traguardo: number; unita: string; entro: string }> = {
  'muscle-up': { nome: 'Muscle up di fila', traguardo: 3, unita: '', entro: 'dicembre' },
  trazioni: { nome: 'Trazioni di fila', traguardo: 10, unita: '', entro: 'primavera' },
  dip: { nome: 'Dip di fila', traguardo: 15, unita: '', entro: 'primavera' },
  'trazioni-kg': { nome: 'Trazioni zavorrate', traguardo: 15, unita: 'kg', entro: 'estate' },
  'dip-kg': { nome: 'Dip zavorrati', traguardo: 15, unita: 'kg', entro: 'estate' },
}

export interface Correzioni {
  valori?: Partial<Record<IdForza, number>>
  traguardi?: Partial<Record<IdForza, number>>
}
export const leggiCorrezioni = () => leggiMeta<Correzioni>('obiettivi-2027', {})
export const salvaCorrezioni = (c: Correzioni) => scriviMeta('obiettivi-2027', c)

export interface StatoForza {
  valore: number
  /** Il migliore trovato negli allenamenti segnati. */
  daApp: number
  traguardo: number
  quota: number
}
export interface Stato {
  km: number
  /** Il ritmo migliore (min/km) da cui sei partito e quello di adesso. */
  ritmo: { partenza: number | null; ora: number | null; fatto: boolean; quota: number }
  forza: Record<IdForza, StatoForza>
  peso: { ora: number | null; partenza: number | null; quota: number; dentro: boolean }
  /** Una casella per settimana del 2027: giorni di allenamento (null = deve ancora arrivare). */
  settimane: { da: string; giorni: number | null }[]
  buone: number
  /** Tutti gli obiettivi, da 0 a 1. */
  quote: Record<string, number>
  totale: number
}

const tra01 = (n: number) => Math.min(1, Math.max(0, n))

export function statoObiettivi(d: { corse: Corsa[]; sedute: Seduta[]; misure: Misure[]; oggi: Date }, c: Correzioni = {}): Stato {
  const oggi = giorno(d.oggi)
  const corse = d.corse.filter((x) => x.data >= PARTENZA_CORSA && x.km > 0 && x.minuti > 0).sort((a, b) => a.data.localeCompare(b.data))
  const km = Math.max(0, ...corse.map((x) => x.km))

  // 10 km in un'ora: conta il ritmo migliore su almeno 3 km, ma è fatto solo con 10 km veri
  const ritmi = corse.filter((x) => x.km >= 3 && x.tipo !== 'ripetute').map(ritmo)
  const partenza = ritmi[0] ?? null
  const ora = ritmi.length ? Math.min(...ritmi) : null
  const inOra = corse.some((x) => x.km >= 10 && ritmo(x) <= RITMO_ORA)
  const quotaRitmo = inOra ? 1 : partenza && ora ? Math.min(0.95, tra01((partenza - ora) / Math.max(0.01, partenza - RITMO_ORA))) : 0

  const migliori = (id: string, f: (s: Seduta) => number) => Math.max(0, ...d.sedute.filter((s) => s.esercizio === id && serieLavoro(s).length).map(f))
  const rip = (s: Seduta) => Math.max(...serieLavoro(s).map((x) => x.rip))
  const daApp: Record<IdForza, number> = {
    'muscle-up': 0,
    trazioni: migliori('trazioni', rip),
    dip: migliori('dip', rip),
    'trazioni-kg': migliori('trazioni-zavorrate', kgMassimo),
    'dip-kg': migliori('dip-zavorrati', kgMassimo),
  }
  const forza = Object.fromEntries(
    (Object.keys(FORZA) as IdForza[]).map((id) => {
      const traguardo = c.traguardi?.[id] || FORZA[id].traguardo
      const valore = Math.max(daApp[id], c.valori?.[id] ?? 0)
      return [id, { valore, daApp: daApp[id], traguardo, quota: tra01(valore / traguardo) }]
    }),
  ) as Record<IdForza, StatoForza>

  const pesi = d.misure.filter((m) => m.peso).sort((a, b) => a.id.localeCompare(b.id))
  const pesoOra = pesi.at(-1)?.peso ?? null
  const pesoPrima = (pesi.find((m) => m.id >= '2026-12-01') ?? pesi.at(-1))?.peso ?? null
  const dentro = pesoOra !== null && pesoOra >= PESO.da && pesoOra <= PESO.a
  const quotaPeso = dentro ? 1 : pesoOra === null || pesoPrima === null || pesoOra > PESO.a ? 0 : tra01((pesoOra - pesoPrima) / Math.max(0.1, PESO.da - pesoPrima))

  const allenati = new Set([...d.sedute.filter((s) => serieLavoro(s).length).map((s) => s.data), ...d.corse.map((x) => x.data)])
  const settimane = Array.from({ length: 52 }, (_, i) => {
    const lun = piuGiorni(daGiorno(PRIMO_LUNEDI), i * 7)
    const da = giorno(lun)
    return { da, giorni: da > oggi ? null : Array.from({ length: 7 }, (_, k) => giorno(piuGiorni(lun, k))).filter((x) => allenati.has(x)).length }
  })
  const buone = settimane.filter((s) => (s.giorni ?? 0) >= COSTANZA.giorni).length

  const quote: Record<string, number> = {
    ...Object.fromEntries(TAPPE.map((t) => [`corsa-${t.km}`, tra01(km / t.km)])),
    ora: quotaRitmo,
    ...Object.fromEntries((Object.keys(forza) as IdForza[]).map((id) => [id, forza[id].quota])),
    peso: quotaPeso,
    costanza: tra01(buone / COSTANZA.settimane),
  }
  const tutte = Object.values(quote)
  return { km, ritmo: { partenza, ora, fatto: inOra, quota: quotaRitmo }, forza, peso: { ora: pesoOra, partenza: pesoPrima, quota: quotaPeso, dentro }, settimane, buone, quote, totale: tutte.reduce((a, b) => a + b, 0) / tutte.length }
}

/** Dove sei sul sentiero della montagna (0 = partenza, 1 = cima): le bandiere stanno a 0,3 · 0,62 · 1. */
export const BANDIERE = [0.3, 0.62, 1]
export function quotaSentiero(km: number): number {
  let kmPrima = 0
  let qPrima = 0
  for (const [i, t] of TAPPE.entries()) {
    if (km < t.km) return qPrima + ((km - kmPrima) / (t.km - kmPrima)) * (BANDIERE[i] - qPrima)
    kmPrima = t.km
    qPrima = BANDIERE[i]
  }
  return 1
}
