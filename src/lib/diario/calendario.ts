import { db } from '../../db/db'
import { daGiorno, giorno, piuGiorni } from '../allenamento/piano'

/**
 * Calendario: appuntamenti e promemoria. Ognuno sta in `meta` con la chiave "app:<id>",
 * così si sincronizza col cloud uno per uno.
 */
export type Ripeti = 'no' | 'settimana' | 'mese' | 'anno'

export interface Appuntamento {
  id: string
  /** Il giorno (AAAA-MM-GG); se si ripete, il primo. */
  data: string
  /** «HH:MM», oppure niente per tutto il giorno. */
  ora?: string
  titolo: string
  nota?: string
  /** Minuti prima per il promemoria (0 = all'ora giusta), null = nessuno. */
  promemoria: number | null
  ripeti: Ripeti
  /** Il disegno scelto a mano (vedi tipiImpegno); se manca si capisce dal titolo. */
  tipo?: string
}

export const NOMI_RIPETI: Record<Ripeti, string> = { no: 'Una volta', settimana: 'Ogni settimana', mese: 'Ogni mese', anno: 'Ogni anno' }
export const PROMEMORIA: { minuti: number | null; nome: string }[] = [
  { minuti: null, nome: 'Nessuno' },
  { minuti: 0, nome: 'All’ora giusta' },
  { minuti: 15, nome: '15 minuti prima' },
  { minuti: 60, nome: '1 ora prima' },
  { minuti: 24 * 60, nome: 'Il giorno prima' },
]

export async function leggiAppuntamenti(): Promise<Appuntamento[]> {
  const righe = await db.meta.where('chiave').startsWith('app:').toArray()
  return righe.map((r) => r.valore as Appuntamento)
}
export const salvaAppuntamento = (a: Appuntamento) => db.meta.put({ chiave: `app:${a.id}`, valore: a })
export const eliminaAppuntamento = (id: string) => db.meta.delete(`app:${id}`)
export const nuovoIdAppuntamento = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** L'appuntamento cade in quel giorno? (contando le ripetizioni) */
export function cadeIl(a: Appuntamento, data: string): boolean {
  if (data < a.data) return false
  if (data === a.data) return true
  const [d, p] = [daGiorno(data), daGiorno(a.data)]
  switch (a.ripeti) {
    case 'settimana':
      return Math.round((d.getTime() - p.getTime()) / 86_400_000) % 7 === 0
    case 'mese':
      return d.getDate() === p.getDate()
    case 'anno':
      return d.getDate() === p.getDate() && d.getMonth() === p.getMonth()
    default:
      return false
  }
}

const perOra = (a: Appuntamento, b: Appuntamento) => (a.ora ?? '').localeCompare(b.ora ?? '') || a.titolo.localeCompare(b.titolo)

/** Gli appuntamenti di un giorno, in ordine d'ora (prima quelli di tutto il giorno). */
export const delGiorno = (tutti: Appuntamento[], data: string) => tutti.filter((a) => cadeIl(a, data)).sort(perOra)

/** I prossimi appuntamenti da oggi per n giorni: [data, appuntamento]. */
export function prossimi(tutti: Appuntamento[], da: string, giorni: number): [string, Appuntamento][] {
  const r: [string, Appuntamento][] = []
  for (let i = 0; i < giorni; i++) {
    const d = giorno(piuGiorni(daGiorno(da), i))
    for (const a of delGiorno(tutti, d)) r.push([d, a])
  }
  return r
}

/** Quando suona il promemoria di un appuntamento in quel giorno (senza ora vale le 9 del mattino). */
export function momentoPromemoria(a: Appuntamento, data: string): Date | null {
  if (a.promemoria === null) return null
  const [h, m] = (a.ora ?? '09:00').split(':').map(Number)
  const d = daGiorno(data)
  d.setHours(h, m, 0, 0)
  return new Date(d.getTime() - a.promemoria * 60_000)
}

/** I promemoria che devono suonare tra `da` e `a` (in millisecondi). */
export function promemoriaTra(tutti: Appuntamento[], da: number, a: number): { chiave: string; app: Appuntamento; data: string }[] {
  const r: { chiave: string; app: Appuntamento; data: string }[] = []
  // basta guardare da ieri a dopodomani (il promemoria più anticipato è il giorno prima)
  for (let i = -1; i <= 2; i++) {
    const data = giorno(piuGiorni(new Date(da), i))
    for (const app of delGiorno(tutti, data)) {
      const t = momentoPromemoria(app, data)?.getTime()
      if (t !== undefined && t > da && t <= a) r.push({ chiave: `${app.id}@${data}`, app, data })
    }
  }
  return r
}

const ics = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const senzaTrattini = (data: string) => data.replace(/-/g, '')

/** L'appuntamento come file .ics: aprendolo, il telefono lo mette nel suo calendario con l'avviso. */
export function fileIcs(a: Appuntamento): string {
  const inizio = a.ora ? `DTSTART:${senzaTrattini(a.data)}T${a.ora.replace(':', '')}00` : `DTSTART;VALUE=DATE:${senzaTrattini(a.data)}`
  const fine = a.ora
    ? (() => {
        const [h, m] = a.ora.split(':').map(Number)
        const t = h * 60 + m + 60
        return `DTEND:${senzaTrattini(a.data)}T${String(Math.min(23, Math.floor(t / 60))).padStart(2, '0')}${String(t >= 24 * 60 ? 59 : t % 60).padStart(2, '0')}00`
      })()
    : `DTEND;VALUE=DATE:${senzaTrattini(giorno(piuGiorni(daGiorno(a.data), 1)))}`
  const regola = { no: '', settimana: 'RRULE:FREQ=WEEKLY', mese: 'RRULE:FREQ=MONTHLY', anno: 'RRULE:FREQ=YEARLY' }[a.ripeti]
  const avviso = a.promemoria === null ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics(a.titolo)}`, `TRIGGER:-PT${a.promemoria}M`, 'END:VALARM']
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Palestra Personale//IT',
    'BEGIN:VEVENT',
    `UID:${a.id}@palestra-personale`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    inizio,
    fine,
    `SUMMARY:${ics(a.titolo)}`,
    ...(a.nota ? [`DESCRIPTION:${ics(a.nota)}`] : []),
    ...(regola ? [regola] : []),
    ...avviso,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}
