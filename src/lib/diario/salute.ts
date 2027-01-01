import { db, leggiMeta, scriviMeta } from '../../db/db'
import { daGiorno, giorno, piuGiorni } from '../allenamento/piano'

/**
 * Passi e sonno presi dall'app Salute dell'iPhone (dove li scrive il Garmin). Un'app web non può leggere Salute:
 * un Comando Rapido copia «passi: 549» e poi le fasi del sonno, prima tutti i nomi (In Bed, Core, Deep…) e poi tutte le durate,
 * e qui si legge dagli appunti. Va bene anche «sonno: 8:32».
 * Meta "salute:AAAA-MM-GG". I passi hanno la loro barra, ma non pesano sulla giornata perfetta (arrivano solo quando si prendono dal Garmin).
 */
export interface Salute {
  passi?: number
  sonnoOre?: number
  /** Le ore le hai scritte tu: il Garmin non le cambia più, ma le sue restano qui. */
  sonnoMio?: boolean
  sonnoGarmin?: number
  /** Punteggio del sonno (0-100) e HRV (ms): Garmin non li manda a Salute, si scrivono a mano. */
  punteggio?: number
  hrv?: number
}

/** I passi da fare ogni giorno. */
export const PASSI_AL_GIORNO = 7000
export const scriviPassi = (n: number) => n.toLocaleString('it-IT', { useGrouping: 'always' })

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

const FASI = /\b(?:in bed|a letto|awake|veglia|core|principale|deep|profondo|rem|asleep|unspecified)(?![a-zà-ù])/gi
const LETTO = /in bed|a letto/i
const SVEGLIO = /awake|veglia/i

/**
 * Il sonno dell'ultima notte dalle fasi: il comando ne porta spesso due, e ogni notte comincia con «In Bed» (tutta la notte, da non sommare).
 * Se la prima fase è finita prima di «In Bed» (cominciano insieme) si riprende, finché ci sta nel tempo passato a letto.
 */
function sonnoDalleFasi(t: string): number | undefined {
  const nomi = t.match(FASI) ?? []
  const durate = (t.match(/\d+:\d{2}(?::\d{2})?/g) ?? []).map((x) => x.split(':').reduce((s, n) => s * 60 + Number(n), 0))
  if (nomi.length < 2 || nomi.length !== durate.length || !nomi.some((n) => LETTO.test(n))) return undefined
  const letto = nomi.findLastIndex((n) => LETTO.test(n))
  let da = letto + 1
  let tot = durate.slice(da).reduce((a, b) => a + b, 0)
  while (letto > 0) {
    const i = da > letto ? letto - 1 : da - 1
    if (i < 0 || LETTO.test(nomi[i]) || tot + durate[i] > durate[letto] + 60) break
    tot += durate[i]
    da = i
  }
  const ore = Math.round(nomi.reduce((s, n, i) => (i < da || LETTO.test(n) || SVEGLIO.test(n) ? s : s + durate[i]), 0) / 36) / 100
  return ore > 0 && ore <= 18 ? ore : undefined
}

/** Un numero scritto a mano: vuoto o fuori misura non si salva. */
export function leggiCampo(t: string, max: number): number | undefined {
  const n = Math.round(numero(t.trim()))
  return t.trim() && n >= 1 && n <= max ? n : undefined
}
/** Ore e minuti di sonno scritti a mano, in ore. Vuoti o impossibili = niente. */
export function leggiOre(ore: string, minuti: string): number | undefined {
  const tot = Math.round(numero(ore.trim() || '0') * 60 + numero(minuti.trim() || '0'))
  return tot > 0 && tot <= 18 * 60 ? Math.round((tot / 60) * 100) / 100 : undefined
}
/** Quello che scrivi tu vince sul Garmin. Le ore vuote rimettono quelle del Garmin; punteggio e HRV vuoti si tolgono. */
export async function salvaAMano(data: string, { sonnoOre, ...x }: { sonnoOre?: number; punteggio?: number; hrv?: number }) {
  const s = (await leggiSalute(data)) ?? {}
  const garmin = s.sonnoMio ? s.sonnoGarmin : s.sonnoOre
  const uguale = (o?: number) => o !== undefined && sonnoOre !== undefined && Math.round(o * 60) === Math.round(sonnoOre * 60)
  const mio = sonnoOre !== undefined && !uguale(garmin)
  const ore = mio ? sonnoOre : garmin
  await scriviMeta(`salute:${data}`, { ...s, ...x, sonnoOre: ore, sonnoGarmin: garmin, sonnoMio: mio })
  const b = await db.benessere.get(data)
  if (b && ore !== undefined) await db.benessere.put({ ...b, sonnoOre: oreTonde(ore) })
}

/** Legge il testo del Comando Rapido. Null se non è il suo, o se non c'è né un numero di passi né il sonno. */
export function leggiAppunti(tutto: string, oggi: string): (Pick<Salute, 'passi' | 'sonnoOre'> & { data: string }) | null {
  // le fasi stanno in fondo, senza titolo: prima si staccano, se no le durate sembrerebbero passi
  const inizio = tutto.search(FASI)
  const dalleFasi = inizio < 0 ? undefined : sonnoDalleFasi(tutto.slice(inizio))
  const testo = inizio < 0 ? tutto : tutto.slice(0, inizio)
  const pezzo = (nome: string) => new RegExp(`${nome}\\s*:([\\s\\S]*?)(?=(?:data|passi|sonno)\\s*:|$)`, 'i').exec(testo)?.[1]
  const passi = leggiPassi(pezzo('passi') ?? '')
  const sonnoOre = dalleFasi ?? leggiSonno(pezzo('sonno') ?? '')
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

/**
 * Salva i dati del giorno (quello che manca resta com'era). Se «Come stai» è già segnato, ne aggiorna solo le ore.
 * Un sonno identico a quello di ieri è ancora la notte vecchia (il Garmin non ha sincronizzato): non si prende e si torna false.
 */
export async function salvaSalute({ data, sonnoOre, ...s }: Salute & { data: string }): Promise<boolean> {
  const ieri = await leggiSalute(giorno(piuGiorni(daGiorno(data), -1)))
  const vecchio = sonnoOre !== undefined && (ieri?.sonnoGarmin ?? ieri?.sonnoOre) === sonnoOre
  const nuovo = vecchio ? undefined : sonnoOre
  const prima = await leggiSalute(data)
  await scriviMeta(`salute:${data}`, { ...prima, ...s, ...(nuovo === undefined ? {} : { sonnoGarmin: nuovo, ...(prima?.sonnoMio ? {} : { sonnoOre: nuovo }) }) })
  const b = await db.benessere.get(data)
  if (b && nuovo && !prima?.sonnoMio) await db.benessere.put({ ...b, sonnoOre: oreTonde(nuovo) })
  return !vecchio
}
