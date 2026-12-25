import { db, leggiMeta, scriviMeta } from '../../db/db'

/**
 * Le attività stella: cose belle in più (scrivere, leggere…), mai obbligatorie.
 * Apposta non c'è nessun conto di giorni saltati, nessuna serie e nessun promemoria: se non le fai, non compare niente.
 * - meta "stelle:AAAA-MM-GG" = gli id di quelle fatte quel giorno
 * - meta "stelle-lista" = le tue attività (quelle tolte restano segnate `tolta`, così i giorni passati tengono il nome)
 */
export interface AttivitaStella {
  id: string
  nome: string
  /** Solo per quelle aggiunte da te: le prime tre hanno il loro disegno. */
  emoji?: string
  tolta?: boolean
}

export const STELLE_INIZIALI: AttivitaStella[] = [
  { id: 'scrivere', nome: 'Scrivere' },
  { id: 'leggere', nome: 'Leggere' },
  { id: 'skincare', nome: 'Skincare' },
]
export const EMOJI_STELLA = ['🎨', '🎸', '🎧', '📷', '🍳', '🚶', '🧘', '🎮', '🌱', '💛']

export const leggiAttivita = () => leggiMeta<AttivitaStella[]>('stelle-lista', STELLE_INIZIALI)
export const salvaAttivita = (l: AttivitaStella[]) => scriviMeta('stelle-lista', l)

/** Aggiunge un'attività; se ce n'era una tolta con lo stesso nome, torna quella. */
export function conAttivita(l: AttivitaStella[], nome: string, emoji: string, id: string): AttivitaStella[] {
  const n = nome.trim()
  if (!n) return l
  const uguale = l.find((a) => a.nome.toLowerCase() === n.toLowerCase())
  if (uguale) return l.map((a) => (a === uguale ? { id: a.id, nome: a.nome, ...(a.emoji && { emoji }) } : a))
  return [...l, { id, nome: n, emoji }]
}
export const senzaAttivita = (l: AttivitaStella[], id: string) => l.map((a) => (a.id === id ? { ...a, tolta: true } : a))

/** Quelle da mostrare in un giorno: le attuali, più quelle tolte se quel giorno le avevi fatte. */
export const attivitaDelGiorno = (l: AttivitaStella[], fatte: string[]) => l.filter((a) => !a.tolta || fatte.includes(a.id))

/** Tutte le stelle: { data: [id, …] }. */
export async function tutteLeStelle(): Promise<Record<string, string[]>> {
  const righe = await db.meta.where('chiave').startsWith('stelle:').toArray()
  return Object.fromEntries(righe.map((r) => [r.chiave.slice(7), r.valore as string[]]))
}

export const leggiStelle = (data: string) => leggiMeta<string[]>(`stelle:${data}`, [])

/** Mette o toglie una stella. Restituisce quante ne ha adesso quel giorno. */
export const cambiaStella = (data: string, id: string) =>
  db.transaction('rw', db.meta, async () => {
    const ora = await leggiMeta<string[]>(`stelle:${data}`, [])
    const dopo = ora.includes(id) ? ora.filter((x) => x !== id) : [...ora, id]
    await (dopo.length ? scriviMeta(`stelle:${data}`, dopo) : db.meta.delete(`stelle:${data}`))
    return dopo.length
  })

/**
 * Anche un appuntamento del calendario, una volta fatto, diventa una stella: sta nel giorno in cui cade con l'id
 * "app:<id>|<titolo>". Il titolo resta scritto lì, così la stella si legge anche se poi elimini l'appuntamento.
 */
export const stellaDiAppuntamento = (fatte: string[], a: { id: string }) => fatte.find((x) => x.startsWith(`app:${a.id}|`))
export const idStellaAppuntamento = (a: { id: string; titolo: string }) => `app:${a.id}|${a.titolo}`
/** Gli appuntamenti completati tra le stelle di un giorno, come attività da mostrare. */
export const appuntamentiStella = (fatte: string[]): AttivitaStella[] => fatte.filter((x) => x.startsWith('app:')).map((id) => ({ id, nome: id.slice(id.indexOf('|') + 1), emoji: '📌' }))
