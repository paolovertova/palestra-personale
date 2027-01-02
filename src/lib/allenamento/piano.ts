import { ROSA } from '../../app/versione'
import type { TipoCorsa } from '../../db/db'
import { db, leggiMeta, scriviMeta } from '../../db/db'

/** Un esercizio del piano: quante serie, quante ripetizioni (o secondi), quanto recupero. */
export interface VocePiano {
  esercizio: string
  serie: number
  rip: number
  /** Secondi di recupero dopo ogni serie. */
  recupero: number
  /** Stessa lettera = superserie: si fanno di fila, il recupero arriva dopo l'ultimo. */
  superserie?: string
  /** Peso di partenza scelto da te (es. dal piano importato): vale finché non hai uno storico. */
  kg?: number
  /** Le serie sono già quelle giuste: una giornata leggera abbassa solo il peso. */
  fisse?: boolean
}

/** Quante serie fare: una in meno nelle giornate leggere. */
export const serieDi = (v: VocePiano, leggera: unknown) => Math.max(1, v.serie - (leggera && !v.fisse ? 1 : 0))

export type TipoGiorno = 'palestra' | 'corsa' | 'mobilita' | 'riposo'

export interface GiornoPiano {
  tipo: TipoGiorno
  nome: string
  esercizi: VocePiano[]
  /** `testo` = come si fa (es. le ripetute); `dal` = i km ripartono da qui, senza contare le corse di prima. */
  /** `fissa`: i km restano quelli scritti qui, non salgono da soli. */
  corsa?: { tipo: TipoCorsa; km: number; testo?: string; dal?: string; fissa?: boolean }
  /** Routine di mobilità o stretching del giorno (id di routinePronte o personale). */
  routine?: string
  /** Nei giorni di corsa: gli esercizi sono una mini scheda da fare dopo. */
  mini?: boolean
}

export const haMiniScheda = (g: GiornoPiano) => g.tipo === 'corsa' && !!g.mini && g.esercizi.length > 0

export interface Piano {
  giorni: GiornoPiano[]
  /** La fase dopo della scheda: da quel giorno prende il posto del piano (es. «Fase 2» dal 28 dicembre). */
  prossimo?: { dal: string; nome: string; giorni: GiornoPiano[] }
  /**
   * Cambi solo per una data, senza toccare la settimana tipo: data → quale giorno del piano fare
   * (0 = quello del lunedì … 6 = quello della domenica, 7 = riposo).
   */
  cambi?: Record<string, number>
  /** Esercizi in più solo per una data (es. «oggi aggiungo il goblet squat»): data → voci, in fondo al giorno. */
  aggiunte?: Record<string, Aggiunta[]>
  /** Esercizi spostati in fondo solo per una data: data → esercizi. Serie e pesi segnati restano com'erano. */
  inFondo?: Record<string, string[]>
  /** Un esercizio al posto di un altro solo per una data: data → esercizio tolto → voce nuova. */
  alPosto?: Record<string, Record<string, VocePiano>>
  /** Il nome della pausa nei giorni messi a riposo per un motivo (es. «Pausa festività»): data → nome. */
  pause?: Record<string, string>
  /** Una data con un allenamento tutto suo (es. una camminata al posto della corsa): un cambio di giorno lo toglie. */
  speciali?: Record<string, GiornoPiano>
  /** I lunedì delle settimane leggere: palestra e corse come nel rientro. */
  leggere?: string[]
  /** I giorni in cui stavi male: allenamento, cibo e integratori non fatti non pesano. */
  malato?: string[]
  /** La settimana tipo di prima: vale ancora per guardare i giorni prima di «al». */
  prima?: { al: string; giorni: GiornoPiano[] }
  /** Un allenamento di riserva per una data (es. palestra chiusa): vale quando è attivo. */
  alternative?: Record<string, { nome: string; esercizi: VocePiano[]; nota?: string; attiva: boolean }>
}

/** Un esercizio in più per una data: `dopo` = dopo quale esercizio del giorno (indice), se no in fondo. */
export type Aggiunta = VocePiano & { dopo?: number }

export const RIPOSO = 7
const GIORNO_RIPOSO: GiornoPiano = {
  tipo: 'riposo',
  nome: 'Riposo',
  esercizi: [],
}

export const GIORNO_MALATO = 'Giorno di malattia'
/** Quel giorno stavi male? Allora quello che non hai fatto non pesa; cibo e integratori, se li hai rispettati, contano. */
export const eMalato = (piano: Piano, data: string): boolean => piano.malato?.includes(data) ?? false
export const conMalato = (piano: Piano, data: string, si: boolean): Piano => ({ ...piano, malato: [...(piano.malato ?? []).filter((x) => x !== data), ...(si ? [data] : [])] })
export const segnaMalato = async (data: string, si: boolean) => salvaPiano(conMalato(await leggiPiano(), data, si))

/** Quale giorno del piano si fa in una data (7 = riposo), tenendo conto dei cambi. */
export const fonteDelGiorno = (piano: Piano, data: string): number => (eMalato(piano, data) ? RIPOSO : (piano.cambi?.[data] ?? giornoSettimana(daGiorno(data))))

/** Il piano che varrà in una data: dopo il cambio di fase è già quello nuovo (serve a guardare avanti). */
export const pianoDel = (p: Piano, data: string): Piano => (p.prossimo && data >= p.prossimo.dal ? { ...p, giorni: p.prossimo.giorni } : p)

/** La settimana tipo che vale in una data (prima dell'ultimo cambio di fase c'era quella vecchia). */
export const giorniDi = (piano: Piano, data: string): GiornoPiano[] => (piano.prima && data < piano.prima.al ? piano.prima.giorni : piano.giorni)

/** Il nome della pausa di una data (es. «Pausa festività»), solo se quel giorno è ancora a riposo. */
export const pausaDi = (piano: Piano, data: string): string | undefined => (eMalato(piano, data) ? GIORNO_MALATO : fonteDelGiorno(piano, data) === RIPOSO ? piano.pause?.[data] : undefined)

/** L'allenamento di una data: quello del suo giorno della settimana, o quello scelto al suo posto. */
export function giornoDelPiano(piano: Piano, data: string): GiornoPiano {
  const g = giornoConAggiunte(piano, data)
  const fondo = piano.inFondo?.[data] ?? []
  const nuovi = piano.alPosto?.[data] ?? {}
  if (g.tipo !== 'palestra' || (!fondo.length && !Object.keys(nuovi).length)) return g
  const inOrdine = [...g.esercizi.filter((v) => !fondo.includes(v.esercizio)), ...g.esercizi.filter((v) => fondo.includes(v.esercizio))]
  return { ...g, esercizi: inOrdine.map((v) => nuovi[v.esercizio] ?? v) }
}

function giornoConAggiunte(piano: Piano, data: string): GiornoPiano {
  const f = fonteDelGiorno(piano, data)
  const pausa = pausaDi(piano, data)
  const g = f === RIPOSO ? (pausa ? { ...GIORNO_RIPOSO, nome: pausa } : GIORNO_RIPOSO) : ((piano.cambi?.[data] === undefined && piano.speciali?.[data]) || giorniDi(piano, data)[f])
  const riserva = piano.alternative?.[data]
  if (riserva?.attiva && g.tipo === 'palestra') return { ...g, nome: riserva.nome, esercizi: riserva.esercizi }
  const extra = piano.aggiunte?.[data]
  if (!extra?.length || g.tipo !== 'palestra') return g
  const esercizi: VocePiano[] = [...g.esercizi]
  // prima quelle con un posto (dalla più in fondo alla più in alto, così gli indici restano giusti), poi le altre in fondo
  const conPosto = extra.map((v, k) => ({ v, k })).filter((x) => x.v.dopo !== undefined).sort((a, b) => b.v.dopo! - a.v.dopo! || b.k - a.k)
  for (const { v } of conPosto) {
    const { dopo, ...voce } = v
    esercizi.splice(Math.min(dopo! + 1, esercizi.length), 0, voce)
  }
  for (const v of extra) if (v.dopo === undefined) esercizi.push(v)
  return { ...g, esercizi }
}

/** Aggiunge (o toglie, con l'indice) un esercizio solo per una data. Toglie le aggiunte di più di 60 giorni fa. */
export function conAggiunta(piano: Piano, data: string, voce: Aggiunta | null, togli?: number): Piano {
  const limite = giorno(piuGiorni(new Date(), -60))
  const tutte: Record<string, Aggiunta[]> = {}
  for (const [d, v] of Object.entries(piano.aggiunte ?? {})) if (d >= limite) tutte[d] = v
  let qui = [...(tutte[data] ?? [])]
  if (togli !== undefined) qui = qui.filter((_, k) => k !== togli)
  if (voce) qui.push(voce)
  if (qui.length) tutte[data] = qui
  else delete tutte[data]
  return { ...piano, aggiunte: tutte }
}

/** Cambia cosa fare in una data (null = torna al piano). Tiene solo i cambi degli ultimi due mesi. */
export function conCambio(piano: Piano, cambi: Record<string, number | null>): Piano {
  const limite = giorno(piuGiorni(new Date(), -60))
  const tutti: Record<string, number> = {}
  for (const [d, f] of Object.entries({ ...piano.cambi, ...cambi })) {
    if (f === null || f === undefined || d < limite || f === giornoSettimana(daGiorno(d))) continue
    tutti[d] = f
  }
  const speciali = Object.fromEntries(Object.entries(piano.speciali ?? {}).filter(([d]) => !(d in cambi)))
  return { ...piano, cambi: tutti, ...(piano.speciali ? { speciali } : {}) }
}

/** Scambia gli allenamenti di due date (es. palestra di giovedì ↔ corsa di venerdì). */
export const scambia = (piano: Piano, a: string, b: string) =>
  conCambio(piano, {
    [a]: fonteDelGiorno(piano, b),
    [b]: fonteDelGiorno(piano, a),
  })

export const NOMI_GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']
export const NOMI_TIPO_GIORNO: Record<TipoGiorno, string> = {
  palestra: 'Palestra',
  corsa: 'Corsa',
  mobilita: 'Mobilità',
  riposo: 'Riposo',
}

const v = (esercizio: string, serie: number, rip: number, recupero = 90, superserie?: string): VocePiano => ({
  esercizio,
  serie,
  rip,
  recupero,
  ...(superserie ? { superserie } : {}),
})

const PIANO_VUOTO: Piano = { giorni: Array.from({ length: 7 }, () => ({ tipo: 'riposo', nome: 'Riposo', esercizi: [] })) }
/** Nel piano non c'è ancora niente (la versione rosa appena aperta). */
export const pianoVuoto = (p: Piano) => !p.prossimo && p.giorni.every((g) => g.tipo === 'riposo')

/** Il piano di partenza: tre giorni di palestra, due di corsa, uno di mobilità, uno di riposo. */
export const PIANO_INIZIALE: Piano = ROSA ? PIANO_VUOTO : {
  giorni: [
    {
      tipo: 'palestra',
      nome: 'Petto e tricipiti',
      esercizi: [v('chest', 3, 10), v('panca-inclinata', 3, 10), v('croci', 3, 12, 60, 'A'), v('push', 3, 12, 60, 'A'), v('plank', 3, 30, 45)],
    },
    {
      tipo: 'corsa',
      nome: 'Corsa facile',
      esercizi: [],
      corsa: { tipo: 'facile', km: 5 },
    },
    {
      tipo: 'palestra',
      nome: 'Schiena e bicipiti',
      esercizi: [v('lat', 3, 10), v('pulley', 3, 10), v('rem', 3, 10), v('curl', 3, 12, 60, 'A'), v('curl-martello', 3, 12, 60, 'A')],
    },
    { tipo: 'mobilita', nome: 'Mobilità', esercizi: [], routine: 'mobilita-1' },
    {
      tipo: 'palestra',
      nome: 'Gambe e spalle',
      esercizi: [v('leg', 4, 10, 120), v('leg-curl', 3, 12), v('polpacci', 3, 15, 60), v('spalle', 3, 10), v('alzate', 3, 12, 60)],
    },
    {
      tipo: 'corsa',
      nome: 'Corsa lunga',
      esercizi: [],
      corsa: { tipo: 'lunga', km: 7 },
    },
    { tipo: 'riposo', nome: 'Riposo', esercizi: [] },
  ],
}

/** Arrivato il giorno della fase dopo, il piano passa a quella. */
function passaFase(p: Piano): Piano {
  if (!p.prossimo || p.prossimo.dal > giorno()) return p
  const { prossimo, ...resto } = p
  return { ...resto, giorni: prossimo.giorni, prima: { al: prossimo.dal, giorni: p.giorni } }
}

/** Il piano di adesso: se è arrivato il giorno della fase dopo, passa a quella (e la salva). */
export async function leggiPiano(): Promise<Piano> {
  const p = await leggiMeta<Piano>('piano', PIANO_INIZIALE)
  const nuovo = passaFase(p)
  // fuori dalla lettura in corso (le letture «dal vivo» non possono scrivere)
  if (nuovo !== p) setTimeout(() => void salvaFase().catch(() => undefined), 0)
  return nuovo
}
/** Rilegge il piano mentre lo salva: se nel frattempo è cambiato, il cambio non si perde. */
const salvaFase = () =>
  db.transaction('rw', db.meta, async () => {
    const p = (await db.meta.get('piano'))?.valore as Piano | undefined
    const nuovo = p && passaFase(p)
    if (nuovo && nuovo !== p) await salvaPiano(nuovo)
  })
export const salvaPiano = (p: Piano) => scriviMeta('piano', p)

/* ---------- date (sempre l'ora locale, mai UTC) ---------- */
const pad = (n: number) => String(n).padStart(2, '0')
export const giorno = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const daGiorno = (s: string) => {
  const [a, m, g] = s.split('-').map(Number)
  return new Date(a, m - 1, g, 12)
}
/** 0 = lunedì … 6 = domenica. */
export const giornoSettimana = (d: Date) => (d.getDay() + 6) % 7
export const piuGiorni = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const lunediDi = (d: Date) => piuGiorni(d, -giornoSettimana(d))
export const dataBreve = (s: string) => daGiorno(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
export const dataLunga = (s: string) =>
  daGiorno(s).toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

/** Nome di un'unità: «1 serie», «2 serie»; «1 km»… e «1 ripetizione» / «2 ripetizioni». */
export const numero = (n: number) => (Math.round(n * 100) / 100).toLocaleString('it-IT')
