import { cassetto } from '../app/versione'
import Dexie, { type EntityTable } from 'dexie'

/** Una serie: peso, ripetizioni e se è fatta. Il riscaldamento non conta nei record. */
export interface Serie {
  kg: number
  rip: number
  fatta: boolean
  riscaldamento?: boolean
}

/** Un esercizio fatto in un giorno: tutte le sue serie. id = "AAAA-MM-GG|esercizio". */
export interface Seduta {
  aggiornato?: number
  id: string
  data: string
  esercizio: string
  serie: Serie[]
  note?: string
  /** Com'è andata secondo te: la volta dopo il peso sale, resta o scende. */
  sensazione?: Sensazione
  /** Come ti sentivi da 1 (a pezzi) a 10 (al massimo): da qui si ricava la sensazione. */
  voto?: number
  /** Fatto nella mini scheda dopo la corsa: non conta come un giorno di palestra. */
  mini?: boolean
}

export type Sensazione = 'facile' | 'medio' | 'difficile'

export type TipoCorsa = 'facile' | 'lunga' | 'ripetute' | 'tempo' | 'gara'

export interface Corsa {
  aggiornato?: number
  id: string
  data: string
  km: number
  minuti: number
  tipo: TipoCorsa
  fcMedia?: number
  dislivello?: number
  /** Fatica percepita da 1 (facilissima) a 10 (massima). */
  fatica?: number
  /** Com'è andata secondo te: la prossima corsa si allunga, resta uguale o si accorcia. */
  sensazione?: Sensazione
  /** Come ti sentivi da 1 (a pezzi) a 10 (al massimo): da qui si ricavano sensazione e fatica. */
  voto?: number
  fonte: 'manuale' | 'file'
  note?: string
}

/** Peso e misure di un giorno (cm e kg). id = data. */
export interface Misure {
  aggiornato?: number
  id: string
  peso?: number
  vita?: number
  petto?: number
  braccio?: number
  coscia?: number
  fianchi?: number
}

/** Come stai oggi: sonno, fatica, umore (1–5) e dolori. id = data. */
export interface Benessere {
  aggiornato?: number
  id: string
  sonnoOre?: number
  sonno: number
  fatica: number
  umore: number
  /** Il voto da 1 a 10 del cerchio; nei giorni vecchi c'è solo l'umore. */
  voto?: number
  dolori: string[]
  note?: string
}

/** Una foto: della macchina di un esercizio, del fisico (per confrontare i progressi) o di un'uscita (corsa o camminata). */
export interface Foto {
  aggiornato?: number
  id: string
  tipo: 'esercizio' | 'fisico' | 'mobilita' | 'uscita'
  /** L'esercizio, il movimento o l'uscita (vedi lib/diario/ricordi) a cui appartiene. */
  rif?: string
  data: string
  /** Immagine JPEG rimpicciolita, come data URL. */
  immagine: string
  nota?: string
}

/** Esercizio (di palestra o di mobilità) aggiunto da te. */
export interface EsercizioPersonale {
  aggiornato?: number
  id: string
  nome: string
  categoria: 'palestra' | 'mobilita'
  gruppo: string
  principali: string[]
  secondari: string[]
  passi: string[]
  /** Per la mobilità: secondi o ripetizioni, e se si fa per lato. */
  durata?: number
  ripetizioni?: number
  perLato?: boolean
  attrezzo?: string
}

export interface Meta {
  aggiornato?: number
  chiave: string
  valore: unknown
}

/** Record eliminato, ricordato per propagare l'eliminazione agli altri dispositivi. */
export interface Eliminato {
  chiave: string
  tabella: TabellaSincronizzata
  id: string
  aggiornato: number
}

/** Tabelle copiate nel backup e sincronizzate tra dispositivi. */
export const TABELLE = ['sedute', 'corse', 'misure', 'benessere', 'foto', 'esercizi', 'meta'] as const
export type TabellaSincronizzata = (typeof TABELLE)[number]

/** Chiavi di `meta` che restano su questo dispositivo (stato della sincronizzazione). */
export const metaLocale = (chiave: string) => chiave.startsWith('cloud:') || chiave.startsWith('locale:')

/** Durante la sincronizzazione le scritture arrivano da un altro dispositivo: niente nuovi timestamp. */
export const statoSincronizzazione = { inCorso: false }

export class DatabasePalestra extends Dexie {
  sedute!: EntityTable<Seduta, 'id'>
  corse!: EntityTable<Corsa, 'id'>
  misure!: EntityTable<Misure, 'id'>
  benessere!: EntityTable<Benessere, 'id'>
  foto!: EntityTable<Foto, 'id'>
  esercizi!: EntityTable<EsercizioPersonale, 'id'>
  meta!: EntityTable<Meta, 'chiave'>
  eliminati!: EntityTable<Eliminato, 'chiave'>

  constructor(nome = cassetto('palestra-personale')) {
    super(nome)
    this.version(1).stores({
      sedute: '&id, data, esercizio',
      corse: '&id, data',
      misure: '&id',
      benessere: '&id',
      foto: '&id, tipo, rif, data',
      esercizi: '&id, categoria',
      meta: '&chiave',
      eliminati: '&chiave, aggiornato',
    })
    // Una volta sola: rimette la data di modifica ai dati che l'avevano persa (vedi l'hook «updating» qui sotto),
    // così la sincronizzazione li invia invece di sovrascriverli con la copia vecchia del cloud
    this.version(2)
      .stores({})
      .upgrade(async (tx) => {
        const ora = Date.now()
        for (const nome of TABELLE)
          await tx
            .table(nome)
            .toCollection()
            .filter((o: { aggiornato?: number; chiave?: string }) => !o.aggiornato && !(nome === 'meta' && metaLocale(String(o.chiave))))
            .modify((o: { aggiornato?: number }) => {
              o.aggiornato = ora
            })
      })

    // Ogni modifica locale riceve un timestamp "aggiornato": serve a sapere cosa sincronizzare
    for (const nomeTabella of TABELLE) {
      const t = this.table(nomeTabella)
      const locale = (obj: unknown) => nomeTabella === 'meta' && metaLocale((obj as Meta).chiave)
      t.hook('creating', (_pk, obj: { aggiornato?: number }) => {
        if (statoSincronizzazione.inCorso || locale(obj)) return
        obj.aggiornato = Date.now()
      })
      t.hook('updating', (mods, _pk, obj) => {
        // put() di un oggetto senza «aggiornato» lo toglie (mods.aggiornato = undefined): va rimesso,
        // sennò la sincronizzazione crede vecchia la copia locale e la sovrascrive con quella del cloud
        if (statoSincronizzazione.inCorso || locale(obj) || (mods as { aggiornato?: number }).aggiornato !== undefined) return undefined
        return { aggiornato: Date.now() }
      })
      t.hook('deleting', (pk) => {
        if (statoSincronizzazione.inCorso || (nomeTabella === 'meta' && metaLocale(String(pk)))) return
        const id = String(pk)
        const record = { chiave: `${nomeTabella}:${id}`, tabella: nomeTabella, id, aggiornato: Date.now() }
        setTimeout(() => void this.eliminati.put(record).catch(() => undefined), 0)
      })
    }
  }
}

export const db = new DatabasePalestra()

/** Chiave primaria di ogni tabella sincronizzata. */
export const CHIAVE_PK: Record<TabellaSincronizzata, string> = {
  sedute: 'id',
  corse: 'id',
  misure: 'id',
  benessere: 'id',
  foto: 'id',
  esercizi: 'id',
  meta: 'chiave',
}

/** Legge un valore di `meta` (o il predefinito). */
export async function leggiMeta<T>(chiave: string, predefinito: T): Promise<T> {
  return ((await db.meta.get(chiave))?.valore as T | undefined) ?? predefinito
}

export const scriviMeta = (chiave: string, valore: unknown) => db.meta.put({ chiave, valore })
