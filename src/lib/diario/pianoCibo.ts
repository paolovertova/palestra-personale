import { leggiMeta, scriviMeta, db } from '../../db/db'
import { daGiorno, giorno, giornoSettimana, piuGiorni } from '../allenamento/piano'
import { PASTI, type IdPasto, type Pasti } from './diario'

/**
 * Il piano alimentare: cosa mangiare in ogni pasto di una settimana tipo (lunedì = 0 … domenica = 6),
 * da una certa data in poi. Sta in `meta` alla chiave "piano-cibo" (si sincronizza col cloud).
 * `cambi` sono i giorni cambiati solo per quella data (scambi o modifiche «solo questa volta»).
 */
export interface PianoCibo {
  inizio: string
  giorni: Pasti[]
  cambi?: Record<string, Pasti>
  /** Cosa si fa quel giorno, dal piano (es. «corsa», «palestra», «riposo»), lunedì = 0. */
  etichette?: string[]
  /** La settimana tipo di prima: vale per i giorni prima di «al». */
  prima?: { al: string; giorni: Pasti[]; etichette?: string[] }
  /** Altre idee per pasto, da usare quando vuoi cambiare. */
  idee?: Partial<Record<IdPasto, string[]>>
  /** Regole fisse e consigli del piano. */
  note?: string[]
}

export const leggiPianoCibo = () => leggiMeta<PianoCibo | null>('piano-cibo', null)
export const salvaPianoCibo = (p: PianoCibo) => scriviMeta('piano-cibo', pulisci(p))
export const togliPianoCibo = () => db.meta.delete('piano-cibo')

/** Il lunedì da cui parte (oggi se è lunedì, altrimenti il prossimo). */
export function prossimoLunedi(oggi = new Date()): string {
  const n = giornoSettimana(oggi)
  return giorno(piuGiorni(oggi, n === 0 ? 0 : 7 - n))
}

/** Il lunedì della settimana di una data. */
export const lunediDi = (data: string) => giorno(piuGiorni(daGiorno(data), -giornoSettimana(daGiorno(data))))

/** La settimana tipo che vale in una data (prima dell'ultimo cambio c'era quella vecchia). */
const settimanaTipo = (p: PianoCibo, data: string) => (p.prima && data < p.prima.al ? p.prima : p)
/** Cosa si fa quel giorno secondo il piano alimentare (es. «corsa»). */
export const etichettaDi = (p: PianoCibo, data: string): string | undefined => settimanaTipo(p, data).etichette?.[giornoSettimana(daGiorno(data))]

/** Cosa prevede il piano per una data (null prima che il piano parta). */
export function pastiDelPiano(p: PianoCibo | null | undefined, data: string): Pasti | null {
  if (!p || data < p.inizio) return null
  return p.cambi?.[data] ?? settimanaTipo(p, data).giorni[giornoSettimana(daGiorno(data))] ?? {}
}

/** Toglie i pasti vuoti e i cambi vecchi (più di 60 giorni fa). */
function pulisci(p: PianoCibo): PianoCibo {
  const limite = giorno(piuGiorni(new Date(), -60))
  const pieni = (x: Pasti): Pasti => Object.fromEntries(Object.entries(x).filter(([, v]) => v?.length))
  const cambi = Object.fromEntries(Object.entries(p.cambi ?? {}).filter(([d]) => d >= limite).map(([d, x]) => [d, pieni(x)]))
  return { ...p, giorni: p.giorni.map(pieni), cambi, ...(p.prima ? { prima: { ...p.prima, giorni: p.prima.giorni.map(pieni) } } : {}) }
}

const conCambi = (p: PianoCibo, nuovi: Record<string, Pasti | null>): PianoCibo => {
  const cambi = { ...p.cambi }
  for (const [d, x] of Object.entries(nuovi)) {
    if (x === null) delete cambi[d]
    else cambi[d] = x
  }
  return { ...p, cambi }
}

/** Scambia tutti i pasti di due date (es. il menù di lunedì ↔ quello di giovedì). */
export const scambiaGiorni = (p: PianoCibo, a: string, b: string) => conCambi(p, { [a]: pastiDelPiano(p, b) ?? {}, [b]: pastiDelPiano(p, a) ?? {} })

/** Scambia un solo pasto tra due date (es. il pranzo di lunedì con quello di mercoledì). */
export function scambiaPasto(p: PianoCibo, a: string, b: string, pasto: IdPasto): PianoCibo {
  const pa = pastiDelPiano(p, a) ?? {}
  const pb = pastiDelPiano(p, b) ?? {}
  return conCambi(p, { [a]: { ...pa, [pasto]: pb[pasto] ?? [] }, [b]: { ...pb, [pasto]: pa[pasto] ?? [] } })
}

/** Cambia un pasto: solo in quella data, o in tutte le settimane (nel giorno tipo). */
export function cambiaPasto(p: PianoCibo, data: string, pasto: IdPasto, voci: string[], sempre: boolean): PianoCibo {
  const pulite = voci.map((v) => v.trim()).filter(Boolean)
  if (!sempre) return conCambi(p, { [data]: { ...pastiDelPiano(p, data), [pasto]: pulite } })
  const i = giornoSettimana(daGiorno(data))
  const cambia = (gg: Pasti[]) => gg.map((g, k) => (k === i ? { ...g, [pasto]: pulite } : g))
  // se quella data era già cambiata, la modifica vale anche lì
  const dopo = { ...p, giorni: cambia(p.giorni), ...(p.prima && data < p.prima.al ? { prima: { ...p.prima, giorni: cambia(p.prima.giorni) } } : {}) }
  return p.cambi?.[data] ? conCambi(dopo, { [data]: { ...p.cambi[data], [pasto]: pulite } }) : dopo
}

/** Rimette una data come nella settimana tipo. */
export const rimettiGiorno = (p: PianoCibo, data: string) => conCambi(p, { [data]: null })

// ——— leggere un piano incollato ———

const GIORNI_RE: [RegExp, number][] = [
  [/(?<![a-zà-ù])lun(?:ed[iì]|\.)?(?![a-zà-ù])/i, 0],
  [/(?<![a-zà-ù])mar(?:ted[iì]|\.)?(?![a-zà-ù])/i, 1],
  [/(?<![a-zà-ù])mer(?:coled[iì]|\.)?(?![a-zà-ù])/i, 2],
  [/(?<![a-zà-ù])gio(?:ved[iì]|\.)?(?![a-zà-ù])/i, 3],
  [/(?<![a-zà-ù])ven(?:erd[iì]|\.)?(?![a-zà-ù])/i, 4],
  [/(?<![a-zà-ù])sab(?:ato|\.)?(?![a-zà-ù])/i, 5],
  [/(?<![a-zà-ù])dom(?:enica|\.)?(?![a-zà-ù])/i, 6],
]
const TUTTI = [0, 1, 2, 3, 4, 5, 6]

/** I giorni nominati in un titolo («Lunedì e giovedì», «Weekend», «Tutti i giorni», «Giorno 3»). */
export function giorniDelTitolo(riga: string): number[] | null {
  const t = riga.toLowerCase()
  if (/tutti i giorni|ogni giorno|giornata tipo|giorno tipo/.test(t)) return TUTTI
  if (/week-?end|fine settimana/.test(t)) return [5, 6]
  const m = /^(?:giorno|day)\s*(\d)\b/.exec(t)
  if (m && +m[1] >= 1 && +m[1] <= 7) return [+m[1] - 1]
  // «lunedì - venerdì»: un intervallo
  const intervallo = /(?<![a-zà-ù])(lun|mar|mer|gio|ven|sab|dom)[a-zà-ù]*\.?\s*(?:-|–|a|al)\s*(lun|mar|mer|gio|ven|sab|dom)/.exec(t)
  if (intervallo) {
    const n = (s: string) => ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].indexOf(s)
    const [a, b] = [n(intervallo[1]), n(intervallo[2])]
    if (a >= 0 && b >= a) return TUTTI.slice(a, b + 1)
  }
  // un titolo è corto e non parla di cibo: «Lunedì», «Martedì e venerdì», «MER/SAB»
  if (t.length > 40) return null
  const trovati = GIORNI_RE.filter(([re]) => re.test(t)).map(([, i]) => i)
  return trovati.length ? trovati : null
}

const PASTI_RE: [RegExp, IdPasto][] = [
  [/^colazione/i, 'colazione'],
  [/^(?:spuntino|snack)\s*(?:di\s*)?(?:met[aà]\s*)?(?:mattin\w*|mattutino)|^met[aà] mattina/i, 'spuntino'],
  [/^pranzo/i, 'pranzo'],
  [/^merenda|^(?:spuntino|snack)\s*(?:del\s*|di\s*)?pomer\w*|^pomeriggio/i, 'merenda'],
  [/^cena/i, 'cena'],
  [/^(?:spuntino|snack)\b/i, 'spuntino'],
]

const pulisciRiga = (r: string) =>
  r
    .replace(/^[\s>*#•·\-–—+]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\*\*/g, '')
    .replace(/[*_]+$/g, '')
    .trim()

/**
 * Legge un piano scritto a mano o copiato da una chat: titoli dei giorni («Lunedì»), dei pasti
 * («Colazione:») e le voci sotto. Senza giorni vale per tutta la settimana. Null se non trova pasti.
 */
export function leggiPianoTesto(testo: string): Pasti[] | null {
  const giorni: Pasti[] = TUTTI.map(() => ({}))
  let correnti = TUTTI
  let pasto: IdPasto | null = null
  let trovato = false
  const ultimoPasto: Record<number, IdPasto | undefined> = {}
  const metti = (voce: string) => {
    if (!pasto || !voce) return
    for (const g of correnti) giorni[g][pasto] = [...(giorni[g][pasto] ?? []), voce]
    trovato = true
  }
  for (const grezza of testo.split(/\r?\n/)) {
    const riga = pulisciRiga(grezza)
    if (!riga) continue
    const pastoQui = PASTI_RE.find(([re]) => re.test(riga))
    if (pastoQui) {
      let id = pastoQui[1]
      // un secondo «spuntino» dopo il pranzo è la merenda
      if (id === 'spuntino' && correnti.some((g) => ultimoPasto[g] === 'pranzo')) id = 'merenda'
      pasto = id
      for (const g of correnti) ultimoPasto[g] = id
      // «Colazione (7:30): yogurt, avena» → le voci dopo i due punti
      const dopo = /:(?!\d)\s*(.*)$/.exec(riga)?.[1]?.trim()
      if (dopo) metti(dopo.replace(/[;.]$/, ''))
      continue
    }
    const titolo = giorniDelTitolo(riga.replace(/[:]$/, ''))
    if (titolo && !/\d+\s*g\b|\d+\s*ml\b/i.test(riga)) {
      correnti = titolo
      pasto = null
      continue
    }
    if (pasto) metti(riga.replace(/[;.]$/, ''))
  }
  return trovato ? giorni : null
}

/** Le istruzioni per farlo leggere a Gemini (testo, foto o PDF). */
export const ISTRUZIONI_PIANO_CIBO = `Ricevi un piano alimentare (testo, foto o PDF). Restituisci SOLO JSON:
{"giorni":[{"colazione":["..."],"spuntino":["..."],"pranzo":["..."],"merenda":["..."],"cena":["..."]}, ... 7 oggetti, lunedì per primo]}
Regole: una voce per alimento con la sua quantità come scritta (es. "Yogurt greco 150 g"). Lo spuntino del mattino è "spuntino", quello del pomeriggio è "merenda".
Se il piano non distingue i giorni, ripeti lo stesso giorno 7 volte. Se ci sono alternative scrivile in una voce sola con " oppure ". Non inventare niente, non aggiungere consigli.`

/** Controlla la risposta di Gemini e la porta nel formato dell'app. */
export function daJsonGemini(testo: string): Pasti[] | null {
  try {
    const dati = JSON.parse(testo.replace(/^```(?:json)?\s*|\s*```$/g, '')) as { giorni?: unknown }
    if (!Array.isArray(dati.giorni) || !dati.giorni.length) return null
    const giorni = TUTTI.map((i) => {
      const g = (dati.giorni as Record<string, unknown>[])[i] ?? (dati.giorni as Record<string, unknown>[])[0]
      const p: Pasti = {}
      for (const { id } of PASTI) {
        const v = g?.[id]
        if (Array.isArray(v)) p[id] = v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim())
      }
      return p
    })
    return giorni.some((g) => Object.values(g).some((v) => v?.length)) ? giorni : null
  } catch {
    return null
  }
}

/** Il piano in testo, per il Coach: la settimana dalla data indicata. */
export function pianoCiboTesto(p: PianoCibo | null, da: string): string[] {
  if (!p) return []
  const r = [`Piano alimentare (parte dal ${p.inizio}); i prossimi 7 giorni:`]
  for (const n of p.note ?? []) r.push(`- Regola del piano: ${n}`)
  for (let i = 0; i < 7; i++) {
    const d = giorno(piuGiorni(daGiorno(da), i))
    const x = pastiDelPiano(p, d)
    if (!x) continue
    if (!PASTI.some((m) => x[m.id]?.length)) {
      r.push(`- ${d}: giorno libero, nessun piano da seguire.`)
      continue
    }
    r.push(`- ${d}: ${PASTI.filter((m) => x[m.id]?.length).map((m) => `${m.nome.toLowerCase()}: ${x[m.id]!.join(', ')}`).join('; ')}.`)
  }
  return r.length > 1 ? r : [`Piano alimentare: parte dal ${p.inizio}.`]
}

// ——— le spunte: «ho mangiato come da piano» ———
// meta "cibo-fatti:AAAA-MM-GG" = i pasti del piano rispettati quel giorno

/** I pasti da spuntare in una data: quelli che il piano prevede (vuoto prima che il piano parta). */
export function pastiDaSpuntare(p: PianoCibo | null | undefined, data: string): IdPasto[] {
  const x = pastiDelPiano(p, data)
  return x ? PASTI.filter((m) => x[m.id]?.length).map((m) => m.id) : []
}

export const leggiFatti = (data: string) => leggiMeta<IdPasto[]>(`cibo-fatti:${data}`, [])
export async function segnaPasto(data: string, id: IdPasto, fatto: boolean) {
  const prima = await leggiFatti(data)
  const dopo = fatto ? [...new Set([...prima, id])] : prima.filter((x) => x !== id)
  await (dopo.length ? scriviMeta(`cibo-fatti:${data}`, dopo) : db.meta.delete(`cibo-fatti:${data}`))
}

/** Tutti i giorni con dei pasti spuntati: data → pasti rispettati. */
export async function tuttiIFatti(): Promise<Record<string, IdPasto[]>> {
  const righe = await db.meta.where('chiave').startsWith('cibo-fatti:').toArray()
  return Object.fromEntries(righe.map((r) => [r.chiave.slice(11), r.valore as IdPasto[]]))
}

/** Quanti pasti del piano rispettati quel giorno (null se quel giorno il piano non c'è). */
export function pianoRispettato(p: PianoCibo | null | undefined, fatti: Record<string, IdPasto[]> | undefined, data: string): { fatti: number; totale: number } | null {
  const da = pastiDaSpuntare(p, data)
  if (!da.length) return null
  return { fatti: da.filter((m) => fatti?.[data]?.includes(m)).length, totale: da.length }
}
