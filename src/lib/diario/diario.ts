import { ROSA, testo } from '../../app/versione'
import { db, leggiMeta, scriviMeta } from '../../db/db'

/**
 * Diario di cibo e integratori. Sta nella tabella `meta` (così si sincronizza col cloud senza cambiare il database):
 * - "pasti:AAAA-MM-GG" = { colazione: [...], pranzo: [...], ... }
 * - "integratori-lista" = gli integratori che prendi
 * - "integratori:AAAA-MM-GG" = gli id di quelli presi quel giorno
 */

/** L'umore del «Come stai oggi?», da 1 a 5. */
export const UMORI = ['Triste', 'Giù', 'Normale', testo('Contento'), 'Felice']
/** Dal voto (1-10) all'umore (1-5): due voti per faccia. */
export const umoreDaVoto = (voto: number) => Math.ceil(voto / 2)
export const nomeUmore = (voto: number) => UMORI[umoreDaVoto(voto) - 1]

export const PASTI = [
  { id: 'colazione', nome: 'Colazione' },
  { id: 'spuntino', nome: 'Spuntino' },
  { id: 'pranzo', nome: 'Pranzo' },
  { id: 'merenda', nome: 'Merenda' },
  { id: 'cena', nome: 'Cena' },
] as const
export type IdPasto = (typeof PASTI)[number]['id']
export type Pasti = Partial<Record<IdPasto, string[]>>

export const leggiPasti = (data: string) => leggiMeta<Pasti>(`pasti:${data}`, {})
export const salvaPasti = (data: string, p: Pasti) => {
  const pieni = Object.fromEntries(Object.entries(p).filter(([, v]) => v?.length))
  return Object.keys(pieni).length ? scriviMeta(`pasti:${data}`, pieni) : db.meta.delete(`pasti:${data}`)
}

/** Tutti i giorni con dei pasti segnati: [data, pasti], dal più vecchio. */
export async function tuttiIPasti(): Promise<[string, Pasti][]> {
  const righe = await db.meta.where('chiave').startsWith('pasti:').toArray()
  return righe.map((r) => [r.chiave.slice(6), r.valore as Pasti] as [string, Pasti]).sort((a, b) => a[0].localeCompare(b[0]))
}

/** Aggiunge un cibo a un pasto (le righe vuote non contano). */
export function aggiungiCibo(p: Pasti, pasto: IdPasto, cibo: string): Pasti {
  const t = cibo.trim()
  return t ? { ...p, [pasto]: [...(p[pasto] ?? []), t] } : p
}
export const togliCibo = (p: Pasti, pasto: IdPasto, i: number): Pasti => ({ ...p, [pasto]: (p[pasto] ?? []).filter((_, k) => k !== i) })

export interface Integratore {
  id: string
  nome: string
  /** Quando prenderlo, es. «La mattina». */
  quando: string
  /** Si prende solo quando serve: si può segnare, ma non pesa su «tutti gli integratori». */
  extra?: boolean
}

/** Le proteine per quando manca lo yogurt a colazione. */
export const PROTEINE: Integratore = { id: 'proteine-whey', nome: 'Proteine whey', quando: '1 dose nel latte se salti lo yogurt, o a merenda mercoledì e venerdì', extra: true }
/** La lista con le proteine in fondo (se ci sono già non cambia). */
export const conProteine = (l: Integratore[]): Integratore[] => (l.some((x) => x.id === PROTEINE.id) ? l : [...l, PROTEINE])

/** Quelli che prendi adesso: si possono cambiare dalla pagina Integratori. */
export const INTEGRATORI_INIZIALI: Integratore[] = ROSA ? [] : [
  { id: 'b12', nome: 'Vitamina B12', quando: 'La mattina' },
  { id: 'creatina-mattina', nome: 'Creatina', quando: 'Dopo mangiato, la mattina' },
  { id: 'creatina-sera', nome: 'Creatina', quando: 'Dopo mangiato, la sera' },
  { id: 'zinco-c', nome: 'Zinco con vitamina C', quando: 'Dopo un pasto' },
  PROTEINE,
]

export const leggiIntegratori = () => leggiMeta<Integratore[]>('integratori-lista', INTEGRATORI_INIZIALI)
export const salvaIntegratori = (l: Integratore[]) => scriviMeta('integratori-lista', l)

export const leggiPresi = (data: string) => leggiMeta<string[]>(`integratori:${data}`, [])
/** Segna o toglie un integratore preso quel giorno. */
export async function segnaPreso(data: string, id: string, preso: boolean) {
  const prima = await leggiPresi(data)
  const dopo = preso ? [...new Set([...prima, id])] : prima.filter((x) => x !== id)
  await (dopo.length ? scriviMeta(`integratori:${data}`, dopo) : db.meta.delete(`integratori:${data}`))
}

/** Tutti i giorni con integratori presi: data → id presi. */
export async function tuttiIPresi(): Promise<Record<string, string[]>> {
  const righe = await db.meta.where('chiave').startsWith('integratori:').toArray()
  return Object.fromEntries(righe.map((r) => [r.chiave.slice(12), r.valore as string[]]))
}

/** Un id nuovo e leggibile dal nome (es. «Omega 3» → "omega-3"), diverso da quelli che ci sono. */
export function nuovoId(nome: string, esistenti: string[]): string {
  const base =
    nome
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'integratore'
  let id = base
  for (let n = 2; esistenti.includes(id); n++) id = `${base}-${n}`
  return id
}
