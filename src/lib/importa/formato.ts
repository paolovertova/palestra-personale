import type { TipoCorsa } from '../../db/db'
import type { SedutaProgramma } from '../corsa/corsa'
import type { TipoGiorno } from '../allenamento/piano'

/* ---------- Il piano letto da un file o da un testo, prima di entrare nell'app ---------- */

export interface VoceImportata {
  /** Il nome come è scritto nel file. */
  nome: string
  serie: number
  rip: number
  recupero?: number
  kg?: number
  superserie?: string
}

export interface GiornoImportato {
  nome: string
  /** 0 = lunedì … 6 = domenica, se il file lo dice. */
  giorno?: number
  tipo: TipoGiorno
  esercizi: VoceImportata[]
  corsa?: { tipo: TipoCorsa; km: number }
  /** Se la scheda è divisa in fasi (1, 2…): si parte dalla prima. */
  fase?: number
}

export interface SedutaImportata {
  data: string
  nome: string
  serie: { kg: number; rip: number }[]
}

export interface CorsaImportata {
  data: string
  km: number
  minuti: number
  tipo?: TipoCorsa
}

export interface MisuraImportata {
  data: string
  peso?: number
  vita?: number
  petto?: number
  braccio?: number
  coscia?: number
  fianchi?: number
}

/** Una settimana del piano delle corse: da che lunedì e le corse in ordine. */
export interface SettimanaCorsa {
  dal: string
  corse: SedutaProgramma[]
}

export interface Importazione {
  giorni: GiornoImportato[]
  /** Se la scheda è divisa in fasi: da che giorno parte ognuna («Fase 2: dal 28 dicembre»). */
  fasi?: Record<number, string>
  /** Giorni spostati solo per una data: data → giorno del piano da fare (0 = lunedì … 6, 7 = riposo). */
  cambi?: Record<string, number>
  /** Il piano delle corse settimana per settimana (km diversi ogni settimana). */
  settimaneCorsa: SettimanaCorsa[]
  sedute: SedutaImportata[]
  corse: CorsaImportata[]
  misure: MisuraImportata[]
}

export const vuota = (): Importazione => ({ giorni: [], settimaneCorsa: [], sedute: [], corse: [], misure: [] })
export const eVuota = (i: Importazione) => !i.giorni.length && !i.settimaneCorsa.length && !i.sedute.length && !i.corse.length && !i.misure.length

/* ---------- Il formato JSON: lo usano sia Gemini sia la richiesta da incollare in Claude ---------- */

export const SCHEMA_JSON = `{
  "piano": [
    {
      "giorno": "lunedì",
      "nome": "Petto e tricipiti",
      "tipo": "palestra",
      "esercizi": [
        { "nome": "Panca piana", "serie": 4, "ripetizioni": 8, "recupero_secondi": 90, "kg": 60, "superserie": null }
      ],
      "corsa_km": null,
      "corsa_tipo": null
    }
  ],
  "allenamenti": [
    {
      "data": "2026-11-03",
      "esercizi": [
        { "nome": "Panca piana", "serie": [ { "kg": 60, "ripetizioni": 8 }, { "kg": 60, "ripetizioni": 7 } ] }
      ]
    }
  ],
  "programma_corsa": [
    { "settimana_dal": "2026-12-07", "corse": [ { "tipo": "facile", "km": 3, "testo": "3 km facili" }, { "tipo": "lunga", "km": 4.5, "testo": "Corsa lunga 4,5 km" } ] }
  ],
  "corse": [ { "data": "2026-11-04", "km": 5.2, "minuti": 31.5, "tipo": "facile" } ],
  "misure": [ { "data": "2026-11-01", "peso": 78.5, "vita": 85 } ]
}`

export const REGOLE_JSON = `Regole:
- "piano": la settimana tipo, un elemento per ogni giorno di allenamento (anche corsa, mobilità o riposo se ci sono).
  "giorno" è il giorno della settimana in italiano (lunedì … domenica) oppure null se il piano dice solo "Giorno A", "Giorno 1" e simili.
  "tipo" è uno tra: palestra, corsa, mobilita, riposo.
  "ripetizioni": un numero solo; se è un intervallo come 8-10 metti il numero più alto; per gli esercizi a tempo (plank) metti i secondi.
  "kg": il peso di lavoro da usare adesso (l'ultimo usato o quello indicato); null se non c'è.
  "superserie": la stessa lettera (A, B, C) per gli esercizi da fare di fila; altrimenti null.
  "corsa_tipo": uno tra facile, lunga, ripetute, tempo, gara.
- "allenamenti": tutto quello che è stato segnato come fatto, giorno per giorno, con date AAAA-MM-GG e ogni serie con kg e ripetizioni.
  Se è scritto "3x10 a 40 kg" metti tre serie uguali. Se l'anno manca, usa l'anno più recente che non sia nel futuro.
- Se il piano è diviso in fasi: in ogni giorno di "piano" metti "fase" (1, 2…) e aggiungi "fasi": { "2": "AAAA-MM-GG" } con il giorno in cui parte ogni fase. Altrimenti ometti entrambi.
- Se solo in certe date si fa un altro giorno del piano (es. scambi per una gara), aggiungi "cambi": { "AAAA-MM-GG": "venerdì" oppure "riposo" }.
- "programma_corsa": se le corse cambiano di settimana in settimana, una voce per settimana con il lunedì ("settimana_dal") e le corse di quella settimana in ordine di giorno (tipo, km totali compresi riscaldamento e defaticamento, testo breve con cosa fare). Lista vuota se non c'è.
- "corse": le corse fatte, con km e minuti totali. "misure": peso (kg) e misure (cm) di vita, petto, braccio, coscia, fianchi.
- Usa liste vuote per le parti che non ci sono. Non inventare dati che non ci sono. Nomi degli esercizi in italiano, come li scriveresti tu.`

/** La richiesta da incollare nella chat (Claude, ChatGPT…) dove è nato il piano. */
export const RICHIESTA_CHAT = `Mi servono il mio piano di allenamento e tutto quello che ho segnato finora (carichi, serie, ripetizioni, corse, peso) in un formato che la mia app sa leggere.
Rispondi SOLO con un blocco JSON come questo esempio, senza altro testo:

${SCHEMA_JSON}

${REGOLE_JSON}`

const GIORNI = ['lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica']
const GIORNI_EN = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

/** «Lunedì», «lun», «Monday» → 0 … 6 (solo se la prima parola è proprio un giorno). */
export function numeroGiorno(t: unknown): number | undefined {
  if (typeof t !== 'string') return undefined
  const p = senzaAccenti(t).toLowerCase().trim().match(/^[a-z]+/)?.[0] ?? ''
  if (p.length < 3) return undefined
  const i = GIORNI.findIndex((g) => g === p || g.slice(0, 3) === p)
  if (i >= 0) return i
  const j = GIORNI_EN.findIndex((g) => g === p || g.slice(0, 3) === p)
  return j >= 0 ? j : undefined
}

export const senzaAccenti = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Un numero da qualsiasi cosa: 60, "60", "60,5 kg", "8-10" (prende il più alto). */
export function numeroDa(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  if (typeof v !== 'string') return undefined
  const n = [...v.replace(/(\d),(\d)/g, '$1.$2').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))
  return n.length ? Math.max(...n) : undefined
}

const TIPI_GIORNO: TipoGiorno[] = ['palestra', 'corsa', 'mobilita', 'riposo']
const TIPI_CORSA: TipoCorsa[] = ['facile', 'lunga', 'ripetute', 'tempo', 'gara']

function tipoGiorno(v: unknown, nome: string, haEsercizi: boolean): TipoGiorno {
  const t = senzaAccenti(String(v ?? '')).toLowerCase()
  const trovato = TIPI_GIORNO.find((x) => t.startsWith(x.slice(0, 4)))
  if (trovato) return trovato
  const n = senzaAccenti(nome).toLowerCase()
  if (haEsercizi) return 'palestra'
  if (/cors|run|km/.test(n)) return 'corsa'
  if (/mobil|stretch|yoga/.test(n)) return 'mobilita'
  if (/ripos|rest|off/.test(n)) return 'riposo'
  return 'palestra'
}

export const tipoCorsa = (v: unknown): TipoCorsa | undefined => {
  const t = senzaAccenti(String(v ?? '')).toLowerCase()
  return TIPI_CORSA.find((x) => t.includes(x)) ?? (/lent|easy|recuper/.test(t) ? 'facile' : /long/.test(t) ? 'lunga' : /interval|ripet/.test(t) ? 'ripetute' : undefined)
}

/** Una data in AAAA-MM-GG, se è valida. */
export function dataValida(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined
  const m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (!m) return undefined
  const [a, me, g] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (a < 1990 || me < 1 || me > 12 || g < 1 || g > 31) return undefined
  return `${a}-${String(me).padStart(2, '0')}-${String(g).padStart(2, '0')}`
}

const lista = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : [])
const testo = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Trova il JSON dentro una risposta (anche se è in un blocco ```json … ```). */
export function trovaJson(t: string): unknown {
  const inizio = t.indexOf('{')
  const fine = t.lastIndexOf('}')
  if (inizio < 0 || fine <= inizio) return undefined
  try {
    return JSON.parse(t.slice(inizio, fine + 1))
  } catch {
    return undefined
  }
}

/** Dal JSON (di Gemini o di una chat) all'importazione, scartando quello che non torna. */
export function daJson(dati: unknown): Importazione {
  const o = (dati && typeof dati === 'object' ? dati : {}) as Record<string, unknown>
  const giorni: GiornoImportato[] = lista(o.piano).map((g, i) => {
    const esercizi = lista(g.esercizi)
      .map((e): VoceImportata | null => {
        const nome = testo(e.nome)
        if (!nome) return null
        const kg = numeroDa(e.kg)
        const recupero = numeroDa(e.recupero_secondi ?? e.recupero)
        const ss = testo(e.superserie).toUpperCase().slice(0, 1)
        return {
          nome,
          serie: Math.min(10, Math.max(1, Math.round(numeroDa(e.serie) ?? 3))),
          rip: Math.min(300, Math.max(1, Math.round(numeroDa(e.ripetizioni ?? e.rip) ?? 10))),
          ...(recupero ? { recupero: Math.min(600, Math.round(recupero)) } : {}),
          ...(kg && kg > 0 ? { kg } : {}),
          ...(/[A-Z]/.test(ss) ? { superserie: ss } : {}),
        }
      })
      .filter((e): e is VoceImportata => !!e)
    const nome = testo(g.nome) || `Giorno ${i + 1}`
    const tipo = tipoGiorno(g.tipo, nome, esercizi.length > 0)
    const km = numeroDa(g.corsa_km)
    const fase = numeroDa(g.fase)
    return {
      nome,
      giorno: numeroGiorno(g.giorno),
      tipo,
      ...(fase && fase > 0 ? { fase: Math.round(fase) } : {}),
      esercizi: tipo === 'palestra' ? esercizi : [],
      ...(tipo === 'corsa' ? { corsa: { tipo: tipoCorsa(g.corsa_tipo) ?? 'facile', km: km && km > 0 ? km : 5 } } : {}),
    }
  })

  const sedute: SedutaImportata[] = []
  for (const a of lista(o.allenamenti)) {
    const data = dataValida(a.data)
    if (!data) continue
    for (const e of lista(a.esercizi)) {
      const nome = testo(e.nome)
      const serie = lista(e.serie)
        .map((s) => ({ kg: numeroDa(s.kg) ?? 0, rip: Math.round(numeroDa(s.ripetizioni ?? s.rip) ?? 0) }))
        .filter((s) => s.rip > 0)
      if (nome && serie.length) sedute.push({ data, nome, serie })
    }
  }

  const corse: CorsaImportata[] = lista(o.corse).flatMap((c) => {
    const data = dataValida(c.data)
    const km = numeroDa(c.km)
    const minuti = numeroDa(c.minuti)
    return data && km && km > 0 && minuti && minuti > 0 ? [{ data, km, minuti, tipo: tipoCorsa(c.tipo) }] : []
  })

  const CAMPI = ['peso', 'vita', 'petto', 'braccio', 'coscia', 'fianchi'] as const
  const misure: MisuraImportata[] = lista(o.misure).flatMap((m) => {
    const data = dataValida(m.data)
    if (!data) return []
    const r: MisuraImportata = { data }
    for (const c of CAMPI) {
      const n = numeroDa(m[c])
      if (n && n > 0) r[c] = n
    }
    return Object.keys(r).length > 1 ? [r] : []
  })

  const settimaneCorsa = lista(o.programma_corsa).flatMap((w) => {
    const dal = dataValida(w.settimana_dal)
    if (!dal) return []
    const corse = lista(w.corse).map((c) => {
      const km = numeroDa(c.km) ?? 0
      const tipo = tipoCorsa(c.tipo) ?? 'facile'
      return { tipo, km, testo: testo(c.testo) || `${String(km).replace('.', ',')} km` }
    })
    return [{ dal, corse }]
  })

  // «fasi»: { "2": "2026-12-28" } = da che giorno parte ogni fase
  const fasi: Record<number, string> = {}
  if (o.fasi && typeof o.fasi === 'object')
    for (const [k, v] of Object.entries(o.fasi as Record<string, unknown>)) {
      const n = numeroDa(k)
      const dal = dataValida(v)
      if (n && dal) fasi[Math.round(n)] = dal
    }

  // «cambi»: { "2026-12-12": "riposo", "2026-12-13": "venerdì" } = solo in quella data si fa un altro giorno del piano
  const cambi: Record<string, number> = {}
  if (o.cambi && typeof o.cambi === 'object')
    for (const [k, v] of Object.entries(o.cambi as Record<string, unknown>)) {
      const data = dataValida(k)
      const d = /^ripos/i.test(String(v ?? '').trim()) ? 7 : numeroGiorno(v)
      if (data && d !== undefined) cambi[data] = d
    }

  return { giorni, ...(Object.keys(fasi).length ? { fasi } : {}), ...(Object.keys(cambi).length ? { cambi } : {}), settimaneCorsa, sedute, corse, misure }
}
