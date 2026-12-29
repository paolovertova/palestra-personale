import { db, leggiMeta, scriviMeta } from '../../db/db'

/**
 * Passi e sonno presi dall'app Salute dell'iPhone (dove li scrive il Garmin). Un'app web non può leggere Salute:
 * un Comando Rapido copia un testo come «data: 2026-12-29 passi: 549 sonno: 8:32» e qui si legge dagli appunti.
 * Meta "salute:AAAA-MM-GG". I passi si vedono e basta: non pesano su nessun obiettivo.
 */
export interface Salute {
  passi?: number
  sonnoOre?: number
  /** Punteggio del sonno (0-100) e HRV (ms): Garmin non li manda a Salute, si scrivono a mano. */
  punteggio?: number
  hrv?: number
}

export const leggiSalute = (data: string) => leggiMeta<Salute | null>(`salute:${data}`, null)

const numero = (t: string) => Number(t.replace(',', '.'))
const righe = (t: string) => t.split(/\n|;/).map((x) => x.trim()).filter(Boolean)

/** «549», «549 passi», «9.750», oppure un campione per riga: si sommano. */
function leggiPassi(t: string): number | undefined {
  const n = righe(t).map((r) => {
    const x = /\d[\d.,]*/.exec(r)?.[0].replace(/[.,]+$/, '') ?? ''
    // «9.750» sono le migliaia, «549.0» un decimale
    return x ? (/^\d{1,3}([.,]\d{3})+$/.test(x) ? Number(x.replace(/[.,]/g, '')) : numero(x)) : NaN
  }).filter((x) => !Number.isNaN(x))
  const tot = Math.round(n.reduce((a, b) => a + b, 0))
  return n.length && tot <= 150_000 ? tot : undefined
}

/** «8:32», «8 h 32 min», «8,5», i minuti o i secondi in tutto, oppure la durata di ogni fase, una per riga: si sommano. */
function leggiSonno(t: string): number | undefined {
  const r = righe(t)
  let ore = 0
  let nudi = 0
  for (const x of r) {
    const orologio = /(\d+):(\d{2})(?::(\d{2}))?/.exec(x)
    const h = /(\d+(?:[.,]\d+)?)\s*(?:h|or[ae])/i.exec(x)
    const m = /(\d+(?:[.,]\d+)?)\s*m/i.exec(x)
    const s = /(\d+(?:[.,]\d+)?)\s*s/i.exec(x)
    if (orologio) {
      const [a, b, c] = [Number(orologio[1]), Number(orologio[2]), Number(orologio[3] ?? 0)]
      // una fase corta è scritta «12:30» (minuti e secondi); da solo «8:32» sono ore e minuti
      ore += orologio[3] || r.length === 1 ? a + b / 60 + c / 3600 : a / 60 + b / 3600
    } else if (h || m || s) ore += (h ? numero(h[1]) : 0) + (m ? numero(m[1]) / 60 : 0) + (s ? numero(s[1]) / 3600 : 0)
    else nudi += numero(/\d+(?:[.,]\d+)?/.exec(x)?.[0] ?? '0')
  }
  ore += nudi <= 24 ? nudi : nudi <= 1440 ? nudi / 60 : nudi / 3600
  return ore > 0 && ore <= 18 ? Math.round(ore * 100) / 100 : undefined
}

/** Un numero scritto a mano: vuoto o fuori misura non si salva. */
export function leggiCampo(t: string, max: number): number | undefined {
  const n = Math.round(numero(t.trim()))
  return t.trim() && n >= 1 && n <= max ? n : undefined
}
/** Punteggio del sonno e HRV; undefined toglie quello che c'era. */
export const salvaAMano = async (data: string, x: { punteggio?: number; hrv?: number }) => scriviMeta(`salute:${data}`, { ...(await leggiSalute(data)), ...x })

/** Legge il testo del Comando Rapido. Null se non è il suo, o se non c'è né un numero di passi né il sonno. */
export function leggiAppunti(testo: string, oggi: string): (Pick<Salute, 'passi' | 'sonnoOre'> & { data: string }) | null {
  const pezzo = (nome: string) => new RegExp(`${nome}\\s*:([\\s\\S]*?)(?=(?:data|passi|sonno)\\s*:|$)`, 'i').exec(testo)?.[1]
  const passi = leggiPassi(pezzo('passi') ?? '')
  const sonnoOre = leggiSonno(pezzo('sonno') ?? '')
  if (passi === undefined && sonnoOre === undefined) return null
  const d = pezzo('data') ?? ''
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(d)
  const ita = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(d)
  const letta = iso ? iso[0] : ita ? `${ita[3]}-${ita[2].padStart(2, '0')}-${ita[1].padStart(2, '0')}` : oggi
  return { data: letta > oggi ? oggi : letta, ...(passi === undefined ? {} : { passi }), ...(sonnoOre === undefined ? {} : { sonnoOre }) }
}

/** Mezze ore, come in «Come stai». */
export const oreTonde = (ore: number) => Math.round(ore * 2) / 2
export const scriviOre = (ore: number) => {
  const m = Math.round(ore * 60)
  return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`
}

/** Salva i dati del giorno (quello che manca resta com'era). Se «Come stai» è già segnato, ne aggiorna solo le ore. */
export async function salvaSalute({ data, ...s }: Salute & { data: string }) {
  await scriviMeta(`salute:${data}`, { ...(await leggiSalute(data)), ...s })
  const b = await db.benessere.get(data)
  if (b && s.sonnoOre) await db.benessere.put({ ...b, sonnoOre: oreTonde(s.sonnoOre) })
}
