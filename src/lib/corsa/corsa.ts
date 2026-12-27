import type { Corsa, TipoCorsa } from '../../db/db'

export const NOMI_CORSA: Record<TipoCorsa, string> = { facile: 'Facile', lunga: 'Lunga', ripetute: 'Ripetute', tempo: 'Ritmo medio', gara: 'Gara' }

/** Minuti al km → "5:42". */
export function formatoRitmo(minPerKm: number): string {
  if (!isFinite(minPerKm) || minPerKm <= 0) return '–'
  let m = Math.floor(minPerKm)
  let s = Math.round((minPerKm - m) * 60)
  if (s === 60) {
    m++
    s = 0
  }
  return `${m}:${String(s).padStart(2, '0')}`
}
export const ritmo = (c: Pick<Corsa, 'km' | 'minuti'>) => (c.km > 0 ? c.minuti / c.km : 0)

/** "1:05:30" o "42:10" da minuti. */
export function formatoDurata(minuti: number): string {
  const tot = Math.round(minuti * 60)
  const h = Math.floor(tot / 3600)
  const m = Math.floor((tot % 3600) / 60)
  const s = tot % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}

/** Legge "42:10", "1:05:30" o "42" (minuti) e restituisce i minuti. */
export function leggiDurata(testo: string): number | null {
  const t = testo.trim().replace(',', '.')
  if (!t) return null
  const parti = t.split(':').map(Number)
  if (parti.some((x) => !isFinite(x) || x < 0)) return null
  if (parti.length === 1) return parti[0]
  if (parti.length === 2) return parti[0] + parti[1] / 60
  if (parti.length === 3) return parti[0] * 60 + parti[1] + parti[2] / 60
  return null
}

/** Zone di frequenza cardiaca col metodo di Karvonen (usa la frequenza a riposo). */
export function zoneCardiache(eta: number, riposo = 60, massima?: number) {
  const max = massima || Math.round(208 - 0.7 * eta) // formula di Tanaka, più precisa di 220 − età
  const riserva = max - riposo
  const z = (p: number) => Math.round(riposo + riserva * p)
  return {
    massima: max,
    zone: [
      { n: 1, nome: 'Recupero', da: z(0.5), a: z(0.6), uso: 'Riscaldamento, defaticamento' },
      { n: 2, nome: 'Facile', da: z(0.6), a: z(0.7), uso: 'Corse facili e lunghe: la base' },
      { n: 3, nome: 'Medio', da: z(0.7), a: z(0.8), uso: 'Ritmo medio, da usare poco' },
      { n: 4, nome: 'Soglia', da: z(0.8), a: z(0.9), uso: 'Ritmo medio sostenuto e ripetute lunghe' },
      { n: 5, nome: 'Massimo', da: z(0.9), a: max, uso: 'Ripetute brevi' },
    ],
  }
}

/** I ritmi di allenamento a partire dal tuo tempo sui 5 km (minuti). */
export function ritmiDa5k(minuti5k: number) {
  const p = minuti5k / 5
  return [
    { nome: 'Facile', ritmo: [p * 1.22, p * 1.32], uso: 'La maggior parte delle corse' },
    { nome: 'Lunga', ritmo: [p * 1.2, p * 1.3], uso: 'La corsa lunga del fine settimana' },
    { nome: 'Ritmo medio', ritmo: [p * 1.06, p * 1.1], uso: '20 minuti «comodamente faticosi»' },
    { nome: 'Ripetute', ritmo: [p * 0.95, p * 0.99], uso: 'Tratti da 400 m a 1 km' },
  ]
}

/**
 * Il ritmo delle corse tranquille: quello scritto nel piano («8:15-8:45 al km»), se c'è;
 * altrimenti quello che tieni davvero nelle ultime corse facili e lunghe, 15 secondi in più o in meno.
 */
export function ritmoTranquillo(testi: (string | undefined)[], corse: Corsa[]): [number, number] | null {
  for (const t of testi) {
    const m = /(\d{1,2}):(\d\d)\s*[-–]\s*(\d{1,2}):(\d\d) al km/.exec(t ?? '')
    if (m) return [Number(m[1]) + Number(m[2]) / 60, Number(m[3]) + Number(m[4]) / 60]
  }
  const r = corse
    .filter((c) => (c.tipo === 'facile' || c.tipo === 'lunga') && c.km > 0 && c.minuti > 0)
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, 6)
    .map(ritmo)
    .sort((a, b) => a - b)
  if (!r.length) return null
  const meta = r[Math.floor(r.length / 2)]
  return [meta - 0.25, meta + 0.25]
}

/** Il miglior tempo stimato sui 5 km dalle corse fatte (formula di Riegel). */
export function stima5k(corse: Corsa[]): number | null {
  let migliore: number | null = null
  for (const c of corse) {
    if (c.km < 3 || c.minuti <= 0) continue
    const t = c.minuti * (5 / c.km) ** 1.06
    if (migliore === null || t < migliore) migliore = t
  }
  return migliore
}

/* ---------- programmi pronti ---------- */
export interface SedutaProgramma {
  tipo: TipoCorsa
  /** km (0 se la seduta è a tempo, come corsa e cammino). */
  km: number
  testo: string
}

export interface Programma {
  id: string
  nome: string
  livello: string
  obiettivo: string
  settimane: SedutaProgramma[][]
}

const f = (km: number, testo?: string): SedutaProgramma => ({ tipo: 'facile', km, testo: testo ?? `${km} km facili` })
const l = (km: number): SedutaProgramma => ({ tipo: 'lunga', km, testo: `${km} km lenti, il ritmo in cui riesci a parlare` })
const r = (testo: string, km: number): SedutaProgramma => ({ tipo: 'ripetute', km, testo })
const t = (testo: string, km: number): SedutaProgramma => ({ tipo: 'tempo', km, testo })
const cc = (corri: number, cammina: number, volte: number): SedutaProgramma => ({
  tipo: 'facile',
  km: 0,
  testo: `${volte} volte: ${corri} min di corsa + ${cammina} min di cammino (5 min di cammino prima e dopo)`,
})

export const PROGRAMMI: Programma[] = [
  {
    id: 'primi-5k',
    nome: 'I primi 5 km',
    livello: 'Principiante',
    obiettivo: 'Correre 5 km senza fermarti, partendo da corsa e cammino.',
    settimane: [
      [cc(1, 2, 8), cc(1, 2, 8), cc(1, 1.5, 9)],
      [cc(2, 2, 6), cc(2, 2, 6), cc(2, 1.5, 7)],
      [cc(3, 2, 5), cc(3, 2, 5), cc(4, 2, 4)],
      [cc(5, 2, 4), cc(5, 2, 4), cc(6, 2, 3)],
      [cc(8, 2, 3), cc(8, 2, 3), cc(10, 2, 2)],
      [cc(12, 2, 2), cc(15, 2, 2), f(3, '20 minuti di corsa continua')],
      [f(3, '25 minuti di corsa continua'), f(3.5), f(4)],
      [f(3.5), f(4), { tipo: 'gara', km: 5, testo: 'Il tuo primo 5 km: parti piano!' }],
    ],
  },
  {
    id: '10k',
    nome: '10 km',
    livello: 'Intermedio',
    obiettivo: 'Arrivare a correre 10 km (serve già correre 5 km).',
    settimane: [
      [f(5), r('6 × 400 m veloci, 2 min di recupero camminando', 5), l(6)],
      [f(5), t('15 min a ritmo medio in mezzo a 10 min facili', 6), l(7)],
      [f(6), r('5 × 600 m veloci, 2 min di recupero', 6), l(8)],
      [f(5), t('20 min a ritmo medio', 6), l(7)],
      [f(6), r('4 × 1 km, 2 min di recupero', 7), l(9)],
      [f(6), t('25 min a ritmo medio', 7), l(10)],
      [f(6), r('6 × 600 m veloci, 2 min di recupero', 6), l(8)],
      [f(5), f(4, '4 km facili con 4 allunghi da 20 secondi'), { tipo: 'gara', km: 10, testo: '10 km: primi 3 km tranquilli' }],
    ],
  },
  {
    id: 'mezza',
    nome: 'Mezza maratona',
    livello: 'Avanzato',
    obiettivo: 'Correre 21 km (serve già correre 10 km).',
    settimane: [
      [f(6), t('20 min a ritmo medio', 7), l(10)],
      [f(6), r('6 × 800 m, 2 min di recupero', 8), l(12)],
      [f(7), t('25 min a ritmo medio', 8), l(13)],
      [f(6), r('5 × 1 km, 2 min di recupero', 8), l(11)],
      [f(7), t('30 min a ritmo medio', 9), l(15)],
      [f(7), r('4 × 1,5 km, 3 min di recupero', 9), l(16)],
      [f(6), t('2 × 15 min a ritmo medio', 9), l(14)],
      [f(7), r('6 × 1 km, 2 min di recupero', 9), l(18)],
      [f(6), t('20 min a ritmo medio', 8), l(12)],
      [f(5), f(4, '4 km facili con 4 allunghi'), { tipo: 'gara', km: 21.1, testo: 'Mezza maratona: parti più piano di quanto vorresti' }],
    ],
  },
]

/** Il programma attivo: quale e da che lunedì è partito. Se è tuo (importato), è salvato qui dentro. */
export interface ProgrammaAttivo {
  id: string
  inizio: string
  programma?: Programma
}

/** Il programma vero e proprio: quello tuo o uno di quelli pronti. */
export const programmaDi = (a: ProgrammaAttivo | null | undefined): Programma | undefined => (a ? (a.programma ?? PROGRAMMI.find((x) => x.id === a.id)) : undefined)

/** La settimana del programma per una data (0 = prima), o null se non è ancora iniziato o è finito. */
export function settimanaProgramma(p: Programma, inizio: Date, oggi: Date): number | null {
  const n = Math.floor((oggi.getTime() - inizio.getTime()) / (7 * 86_400_000))
  return n >= 0 && n < p.settimane.length ? n : null
}

/* ---------- importare un file GPX o TCX (da Strava, Garmin, Apple Watch con app di esportazione) ---------- */
const raggio = 6371.0088
function distanzaKm(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLon = (b[1] - a[1]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2
  return 2 * raggio * Math.asin(Math.sqrt(h))
}

export interface CorsaImportata {
  data: string
  km: number
  minuti: number
  fcMedia?: number
  dislivello?: number
}

export class ErroreImport extends Error {}

/** Legge un file GPX o TCX e ne ricava distanza, tempo, battito medio e dislivello. */
export function leggiFileCorsa(testo: string): CorsaImportata {
  const doc = new DOMParser().parseFromString(testo, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new ErroreImport('Il file non si legge: deve essere un GPX o un TCX.')
  const tag = (el: Element | Document, nome: string) => [...el.getElementsByTagName('*')].filter((x) => x.localName === nome)
  const punti = [...tag(doc, 'trkpt'), ...tag(doc, 'Trackpoint')]
  if (!punti.length) throw new ErroreImport('Nel file non ci sono punti del percorso.')

  const tempi: number[] = []
  const battiti: number[] = []
  const quote: number[] = []
  let km = 0
  let prec: [number, number] | null = null
  let distanzaTcx = 0
  for (const p of punti) {
    const t = tag(p, 'time')[0]?.textContent ?? tag(p, 'Time')[0]?.textContent
    if (t) tempi.push(Date.parse(t))
    const hr = tag(p, 'hr')[0]?.textContent ?? tag(tag(p, 'HeartRateBpm')[0] ?? p, 'Value')[0]?.textContent
    if (hr && Number(hr) > 0) battiti.push(Number(hr))
    const ele = tag(p, 'ele')[0]?.textContent ?? tag(p, 'AltitudeMeters')[0]?.textContent
    if (ele) quote.push(Number(ele))
    const dist = tag(p, 'DistanceMeters')[0]?.textContent
    if (dist) distanzaTcx = Math.max(distanzaTcx, Number(dist) / 1000)
    const lat = p.getAttribute('lat') ?? tag(p, 'LatitudeDegrees')[0]?.textContent
    const lon = p.getAttribute('lon') ?? tag(p, 'LongitudeDegrees')[0]?.textContent
    if (lat && lon) {
      const q: [number, number] = [Number(lat), Number(lon)]
      if (prec) km += distanzaKm(prec, q)
      prec = q
    }
  }
  if (distanzaTcx > 0) km = distanzaTcx
  const validi = tempi.filter((x) => isFinite(x))
  if (validi.length < 2 || km <= 0) throw new ErroreImport('Nel file mancano i tempi o la distanza.')
  const inizio = new Date(validi[0])
  let salita = 0
  for (let i = 1; i < quote.length; i++) if (quote[i] > quote[i - 1]) salita += quote[i] - quote[i - 1]
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    data: `${inizio.getFullYear()}-${pad(inizio.getMonth() + 1)}-${pad(inizio.getDate())}`,
    km: Math.round(km * 100) / 100,
    minuti: Math.round(((validi[validi.length - 1] - validi[0]) / 60000) * 10) / 10,
    fcMedia: battiti.length ? Math.round(battiti.reduce((a, b) => a + b, 0) / battiti.length) : undefined,
    dislivello: quote.length ? Math.round(salita) : undefined,
  }
}
