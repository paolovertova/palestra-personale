import type { SedutaProgramma } from '../corsa/corsa'
import { daGiorno, giorno, lunediDi } from '../allenamento/piano'
import { numeroGiorno, senzaAccenti, tipoCorsa, vuota, type GiornoImportato, type Importazione, type SedutaImportata, type VoceImportata } from './formato'

/**
 * Lettura «a regole», senza intelligenza artificiale: capisce i modi più comuni di scrivere
 * un piano e un diario di allenamento (righe di testo o tabelle).
 *
 *   Lunedì – Petto                        → un giorno del piano
 *   Panca piana 4x8 60 kg rec 90"         → un esercizio del piano
 *   3/11/2026                             → da qui in giù è il diario di quel giorno
 *   Panca piana 60x8, 60x8, 62,5x6        → le serie fatte
 *   Corsa 5,2 km 31:20                    → una corsa
 *
 * Nelle tabelle riconosce le intestazioni (Data, Esercizio, Serie, Ripetizioni, Kg, Km, Tempo…)
 * e anche le colonne con una data in testa (una colonna per ogni allenamento).
 */

/** Una riga del documento, già divisa in celle. */
export type Riga = string[]

const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
const MESI_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const norm = (t: string) => senzaAccenti(t).toLowerCase()
const num = (t: string) => Number(t.replace(',', '.'))
const pad = (n: number) => String(n).padStart(2, '0')

/** Una data scritta in qualsiasi modo comune («3/11», «03-11-2026», «2026-11-03», «3 novembre»). */
export function trovaData(t: string, oggi = new Date(), vicino = false): string | undefined {
  const s = norm(t)
  let a: number | undefined, m: number | undefined, g: number | undefined
  let r = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/)
  if (r) [a, m, g] = [Number(r[1]), Number(r[2]), Number(r[3])]
  else if ((r = s.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/))) {
    ;[g, m] = [Number(r[1]), Number(r[2])]
    if (r[3]) a = Number(r[3]) < 100 ? 2000 + Number(r[3]) : Number(r[3])
    // «8-10» o «5.2» non sono date: senza anno vale solo la barra («3/11»)
    if (!r[3] && !r[0].includes('/')) return undefined
  } else if ((r = s.match(/\b(\d{1,2})\s+([a-z]{3})[a-z]*\.?(?:\s+(\d{4}))?\b/))) {
    const i = MESI.indexOf(r[2]) >= 0 ? MESI.indexOf(r[2]) : MESI_EN.indexOf(r[2])
    if (i < 0) return undefined
    ;[g, m, a] = [Number(r[1]), i + 1, r[3] ? Number(r[3]) : undefined]
  } else return undefined
  if (!m || !g || m > 12 || g > 31 || m < 1 || g < 1) return undefined
  if (a === undefined) {
    // senza anno: l'anno più recente che non sia nel futuro
    a = oggi.getFullYear()
    if (vicino) {
      // per un piano (date future): l'anno che porta più vicino a oggi
      const dist = (y: number) => Math.abs(new Date(y, m! - 1, g).getTime() - oggi.getTime())
      a = [a - 1, a, a + 1].sort((x, y) => dist(x) - dist(y))[0]
    } else if (`${a}-${pad(m)}-${pad(g)}` > giorno(oggi)) a--
  }
  if (a < 1990 || a > 2100) return undefined
  return `${a}-${pad(m)}-${pad(g)}`
}

/* ---------- pezzi di una riga ---------- */

const RE_SCHEMA = /(\d+)\s*(?:x|×|\*|serie\s*(?:da|di|x)?)\s*(\d+)(?:\s*[-–/]\s*(\d+))?(?!\s*[.,]\d)/i
const RE_KG = /(\d+(?:[.,]\d+)?)\s*kg\b/i
const RE_COPPIA = /(\d+(?:[.,]\d+)?)\s*(kg)?\s*[x×*]\s*(\d+)(?:\s*[x×*]\s*(\d+))?/gi

/** Il recupero in secondi: «rec 90», «90''», «1'30», «2 min». */
export function trovaRecupero(t: string): number | undefined {
  let r = t.match(/(\d+)\s*['’]\s*(\d{1,2})\b/)
  if (r) return Number(r[1]) * 60 + Number(r[2])
  r = t.match(/(\d+)\s*(?:''|"|”|″)/)
  if (r) return Number(r[1])
  r = t.match(/(?:rec(?:upero)?|pausa|riposo)\.?\s*:?\s*(\d+(?:[.,]\d+)?)\s*(min|m\b|['’]|s\b|sec|secondi)?/i)
  if (r) {
    if (r[2] && /^[m'’]/i.test(r[2])) return Math.round(num(r[1]) * 60)
    if (r[2]) return num(r[1])
    return num(r[1]) <= 5 ? Math.round(num(r[1]) * 60) : num(r[1])
  }
  r = t.match(/(\d+(?:[.,]\d+)?)\s*(?:min|minuti|['’])(?!\s*\d)/i)
  if (r && /rec|pausa|riposo/i.test(t)) return Math.round(num(r[1]) * 60)
  return undefined
}

/** Serie × ripetizioni del piano («4x8», «3 serie da 10», «4x8-10» → 10). */
function trovaSchema(t: string): { serie: number; rip: number } | undefined {
  const r = t.match(RE_SCHEMA)
  if (!r) return undefined
  const serie = Number(r[1])
  const rip = Math.max(Number(r[2]), r[3] ? Number(r[3]) : 0)
  // «60x8» è un peso per ripetizioni, non uno schema
  if (serie > 10 || serie < 1 || rip < 1 || rip > 300) return undefined
  return { serie, rip }
}

/** Le serie fatte: «60x8, 60x8, 62,5x6», «60kg x 8 x 3», «3x8 60 kg», «60 kg 8/8/7». */
export function trovaSerieFatte(t: string): { kg: number; rip: number }[] {
  const fatte: { kg: number; rip: number }[] = []
  for (const r of t.matchAll(RE_COPPIA)) {
    const primo = num(r[1])
    const conKg = !!r[2] || /[.,]/.test(r[1]) || primo > 10
    if (!conKg) continue
    const volte = r[4] ? Math.min(10, Number(r[4])) : 1
    for (let i = 0; i < volte; i++) fatte.push({ kg: primo, rip: Number(r[3]) })
  }
  if (fatte.length) return fatte
  const kg = t.match(RE_KG)
  const schema = trovaSchema(t)
  if (schema) return Array.from({ length: schema.serie }, () => ({ kg: kg ? num(kg[1]) : 0, rip: schema.rip }))
  // «60 kg 8/8/7» o «60 kg: 8, 8, 7»
  const elenco = kg && t.slice((kg.index ?? 0) + kg[0].length).match(/^\s*[:-]?\s*((?:\d+\s*[/,;]\s*)+\d+)/)
  if (kg && elenco) return elenco[1].split(/[/,;]/).map((x) => ({ kg: num(kg[1]), rip: Number(x.trim()) }))
  return []
}

/** Il nome dell'esercizio: il testo prima dei numeri, senza puntini, trattini e numerazione. */
function nomeEsercizio(t: string): string {
  const senzaElenco = t.replace(/^\s*(?:[-•*·▪●◦–]|\d+[.)]|[a-z][.)])\s*/i, '')
  const primo = senzaElenco.search(/\d/)
  const nome = (primo >= 0 ? senzaElenco.slice(0, primo) : senzaElenco).replace(/[:\-–—|,(@]+\s*$/, '').trim()
  return nome.replace(/\s+/g, ' ')
}

const RE_GIORNO = /^\s*(?:luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica|lun|mar|mer|gio|ven|sab|dom|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun)(?![a-zà-ù])\.?/i
const RE_SCHEDA = /^\s*(?:giorno|day|scheda|allenamento|workout|seduta|sessione|session)\s*(?!di\b|de\b|del)([a-z0-9]{1,2})\b/i

function corsaDa(t: string): { km: number; minuti?: number } | undefined {
  const km = t.match(/(\d+(?:[.,]\d+)?)\s*km\b(?!\s*\/)/i) ?? t.match(/(\d+(?:[.,]\d+)?)\s*km\b/i)
  if (!km) return undefined
  return { km: num(km[1]), minuti: minutiCorsa(t, num(km[1])) }
}

/** La durata di una corsa: «31:20», «1:02:30», «30'», «30 min», oppure dal ritmo («8:10/km»). */
export function minutiCorsa(t: string, km: number): number | undefined {
  const min = t.match(/(\d+(?:[.,]\d+)?)\s*(?:min\b|minuti\b|['’](?!\s*\d))/i)
  if (min) return num(min[1])
  const ritmo = /(\d{1,2}):(\d{2})\s*(?:min)?\s*\/\s*km/i
  const senzaRitmo = t.replace(new RegExp(ritmo.source, 'gi'), ' ')
  const orario = senzaRitmo.match(/\b(?:(\d+):)?(\d{1,2}):(\d{2})\b/)
  if (orario) return (orario[1] ? Number(orario[1]) * 60 : 0) + Number(orario[2]) + Number(orario[3]) / 60
  const r = t.match(ritmo)
  if (r && km > 0) return Math.round((Number(r[1]) + Number(r[2]) / 60) * km * 10) / 10
  return undefined
}

/** Il peso di una cella «Carico»: «55 kg», «30 kg per lato», «+5 kg», «60»; niente per «Corpo libero». */
function kgCella(t: string): number {
  const r = t.match(/\+?\s*(\d+(?:[.,]\d+)?)\s*kg/i) ?? t.trim().match(/^(\d+(?:[.,]\d+)?)$/)
  return r ? num(r[1]) : 0
}

/** Le serie fatte scritte in una cella: «4 x 8», «9, 8, 7», «2 serie: 8 + 8». */
function serieCella(t: string, kg: number): { kg: number; rip: number }[] {
  const s = trovaSchema(t)
  if (s) return Array.from({ length: s.serie }, () => ({ kg, rip: s.rip }))
  const elenco = t.replace(/^\s*\d+\s*serie\s*:?/i, '').match(/^\s*(\d+(?:\s*[,+/;]\s*\d+)+)/)
  if (elenco) return elenco[1].split(/[,+/;]/).map((x) => ({ kg, rip: Number(x.trim()) }))
  return []
}

/** Toglie le parentesi dal nome: «Calf raise lenti (2" su, 3" giù)» → «Calf raise lenti». */
const pulisciNome = (t: string) => t.replace(/\([^)]*\)?/g, '').replace(/\s+/g, ' ').replace(/[,;:–—-]\s*$/, '').trim()

/** Una riga di testo che sembra una frase di spiegazione, non un esercizio. */
const sembraFrase = (tutta: string, nome: string, riga = tutta.replace(/^\s*\d+[.)]\s*/, '')) => riga.length > 90 || nome.length > 45 || /[:.]/.test(nome) || /\.\s+[A-ZÀ-Ù]/.test(riga)

/* ---------- piano delle corse settimana per settimana ---------- */

/** Il lunedì della settimana scritta come «7-13 dicembre», «28 dic - 3 gen», «dal 4 gennaio». */
export function inizioSettimana(t: string, oggi = new Date()): string | undefined {
  const d = inizioIntervallo(t, oggi)
  return d ? giorno(lunediDi(daGiorno(d))) : undefined
}

/** Il primo giorno di un intervallo: «7-13 dicembre», «28 dic - 3 gen», «8 al 27 dicembre», «28 dicembre». */
export function inizioIntervallo(t: string, oggi = new Date()): string | undefined {
  const s = norm(t).replace(/\s+al\s+/, ' - ')
  const r = s.match(/(\d{1,2})(?:\s+([a-z]{3})[a-z]*)?\s*[-–]\s*(\d{1,2})\s+([a-z]{3})[a-z]*(?:\s+(\d{4}))?/)
  let d: string | undefined
  if (r) {
    const fine = trovaData(`${r[3]} ${r[4]}${r[5] ? ` ${r[5]}` : ''}`, oggi, true)
    if (!fine) return undefined
    const [a, mf] = fine.split('-').map(Number)
    const mi = r[2] ? MESI.indexOf(r[2]) + 1 || MESI_EN.indexOf(r[2]) + 1 : mf
    if (!mi) return undefined
    d = `${mi > mf ? a - 1 : a}-${pad(mi)}-${pad(Number(r[1]))}`
  } else d = trovaData(t, oggi, true)
  return d
}

/** Una corsa scritta in una cella: «3 km facili», «Ripetute 5 x 400 m», «Venerdì 4,5 km», «Domenica 31: gara 10 km». */
export function sedutaCorsa(t: string, lunga = false): SedutaProgramma | null {
  const s = t
    .replace(/\([^)]*\)?/g, ' ')
    .replace(RE_GIORNO, '')
    .replace(/^\s*\d{1,2}\s*:/, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!s || /^[-–—]+$/.test(s)) return null
  const n = norm(s)
  const fmt = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',')
  const rip = n.match(/(\d+)\s*[x×]\s*(\d+)\s*m\b/)
  if (/ripetut|interval/.test(n) || rip) {
    const [volte, metri] = rip ? [Number(rip[1]), Number(rip[2])] : [0, 0]
    const km = rip ? Math.round((2 + (volte * metri) / 1000) * 10) / 10 : (corsaDa(s)?.km ?? 0)
    return { tipo: 'ripetute', km, testo: rip ? `Ripetute ${volte} × ${metri} m, con 1 km lento prima e dopo` : s }
  }
  const km = corsaDa(s)?.km ?? 0
  if (/\bgara\b|race/.test(n)) return { tipo: 'gara', km, testo: `Gara: ${fmt(km)} km` }
  if (!km) return { tipo: lunga ? 'lunga' : 'facile', km: 0, testo: s }
  if (lunga || /lung/.test(n)) return { tipo: 'lunga', km, testo: `Corsa lunga: ${fmt(km)} km lenti` }
  if (/tempo|medio/.test(n)) return { tipo: 'tempo', km, testo: s }
  return { tipo: 'facile', km, testo: `${fmt(km)} km facili` }
}

/* ---------- intestazioni delle tabelle ---------- */

type Colonna = 'data' | 'esercizio' | 'schema' | 'blocco' | 'serie' | 'rip' | 'kg' | 'km' | 'tempo' | 'recupero' | 'giorno' | 'peso' | 'vita'

const PAROLE: [Colonna, RegExp][] = [
  ['data', /^(data|date|quando)/],
  ['esercizio', /^(esercizi|exercise|movimento|nome)/],
  ['schema', /^(serie ?x ?rip|serie e rip|serie per rip|sets ?x ?reps|schema|serie rip)/],
  ['blocco', /^(blocco|block|ordine)$/],
  ['serie', /^(serie|set|sets|n serie)$/],
  ['rip', /^(rip|ripetizioni|reps|ripet)/],
  ['kg', /^(kg|carico|peso usato|carichi|weight|load)/],
  ['km', /^(km|distanza|distance)/],
  ['tempo', /^(tempo|durata|minuti|time|min)\b/],
  ['recupero', /^(rec|recupero|pausa|rest)/],
  ['giorno', /^(giorno|day|seduta|scheda)$/],
  ['peso', /^(peso corporeo|peso|body ?weight)$/],
  ['vita', /^(vita|girovita|waist)$/],
]

interface Intestazione {
  /** dati = esercizi, diario, corse; panoramica = «Giorno | cosa si fa»; ignora = tabella che non serve. */
  tipo: 'dati' | 'panoramica' | 'corse' | 'ignora'
  /** Per il piano delle corse: le colonne con una corsa (e se è la lunga). */
  corse?: { indice: number; lunga: boolean }[]
  col: Partial<Record<Colonna, number>>
  /** Colonne che hanno una data come titolo: un allenamento ciascuna. */
  date: { indice: number; data: string }[]
}

function leggiIntestazione(celle: Riga): Intestazione | undefined {
  // «Settimana | Lunedì | Giovedì | Corsa lunga»: il piano delle corse
  if (/^(settiman|week)/.test(norm(celle[0] ?? '').trim())) {
    const corse = celle
      .map((c, indice) => ({ indice, n: norm(c) }))
      .filter((x) => x.indice > 0 && (numeroGiorno(x.n) !== undefined || /cors|lung|run|long/.test(x.n)))
      .map((x) => ({ indice: x.indice, lunga: /lung|long/.test(x.n) }))
    if (corse.length) return { tipo: 'corse', col: {}, date: [], corse }
  }
  const col: Intestazione['col'] = {}
  const date: Intestazione['date'] = []
  celle.forEach((c, i) => {
    const t = norm(c).replace(/[^a-z ]/g, '').trim()
    const p = PAROLE.find(([, re]) => re.test(t))
    if (p && col[p[0]] === undefined) col[p[0]] = i
    else {
      const d = c.length <= 20 ? trovaData(c) : undefined
      if (d) date.push({ indice: i, data: d })
    }
  })
  // «peso» da solo con «esercizio» è il carico, non il peso corporeo
  if (col.peso !== undefined && col.esercizio !== undefined && col.kg === undefined) [col.kg, col.peso] = [col.peso, undefined]
  const n = Object.keys(col).length
  const utile = (col.esercizio !== undefined && (n >= 2 || date.length > 0)) || (col.data !== undefined && (col.km !== undefined || col.peso !== undefined))
  if (utile) return { tipo: 'dati', col, date }
  const piene = celle.filter((c) => c.trim())
  if (col.giorno !== undefined && piene.length >= 2) return { tipo: 'panoramica', col, date }
  // tre o più titoli senza numeri: è una tabella che non so usare (la salto tutta)
  if (piene.length >= 3 && piene.every((c) => !/\d/.test(c.replace(/\([^)]*\)/g, '')) && c.length <= 40)) return { tipo: 'ignora', col, date }
  return undefined
}

/* ---------- lettura ---------- */

/** Legge le righe (di testo o di tabella) e prova a ricostruire piano, diario, corse e misure. */
export function leggiRighe(righe: Riga[], oggi = new Date()): Importazione {
  const ris = vuota()
  let giornoAttuale = null as GiornoImportato | null
  let dataAttuale: string | null = null
  /** Cosa è stato visto per ultimo: un giorno del piano o una data del diario. */
  let modo: 'piano' | 'diario' = 'piano'
  let tab: Intestazione | undefined
  let ultimoNome = ''
  let ultimaCellaGiorno = ''
  let ultimaData = ''
  let ultimaSerie: Record<string, number> = {}
  /** Il piano diviso in fasi («Fase 1», «Fase 2»): ogni giorno ricorda la sua. */
  let fase: number | undefined
  /** La tabella «Giorno | cosa si fa» (solo la prima): serve per i giorni di corsa e di riposo. */
  const panoramica: Record<number, Record<number, string>> = {}
  /** Nella panoramica, quale colonna è di quale fase («Fase 1 (fino al 27 dicembre)»). */
  let fasiColonne: Record<number, number> = {}
  let panoramiche = 0
  const sedute = new Map<string, SedutaImportata>()

  const nuovoGiorno = (nome: string, g?: number) => {
    giornoAttuale = { nome, giorno: g, tipo: 'palestra', esercizi: [], ...(fase ? { fase } : {}) }
    ris.giorni.push(giornoAttuale)
    modo = 'piano'
    return giornoAttuale
  }
  const voce = (v: VoceImportata) => (giornoAttuale ?? nuovoGiorno(`Giorno ${ris.giorni.length + 1}`)).esercizi.push(v)
  const fatte = (data: string, nome: string, serie: { kg: number; rip: number }[]) => {
    const k = `${data}|${nome.toLowerCase()}`
    const s = sedute.get(k)
    if (s) s.serie.push(...serie)
    else sedute.set(k, { data, nome, serie: [...serie] })
  }

  for (const grezza of righe) {
    const celle = grezza.map((c) => c.trim())
    const piene = celle.filter(Boolean)
    if (!piene.length) continue
    const testo = piene.join(' ')

    // 1) intestazione di una tabella
    if (piene.length >= 2) {
      const i = leggiIntestazione(celle)
      // dentro una tabella, «Lunedì | Corsa | Riposo» è una riga, non un nuovo titolo
      const riga = tab && i?.tipo === 'ignora' && (numeroGiorno(piene[0]) !== undefined || !!trovaData(piene[0], oggi))
      if (i && !riga) {
        tab = i
        if (i.tipo === 'panoramica') {
          panoramiche++
          if (panoramiche === 1) fasiColonne = Object.fromEntries(celle.flatMap((c, k) => (/fase\s*(\d+)/i.test(c) ? [[k, Number(c.match(/fase\s*(\d+)/i)![1])]] : [])))
        }
        ultimoNome = ''
        ultimaData = ''
        ultimaSerie = {}
        continue
      }
    }

    // 2) riga di una tabella
    if (tab && piene.length >= 2 && tab.tipo === 'corse') {
      const dal = inizioSettimana(celle[0] ?? '', oggi)
      if (dal) {
        const corse = tab.corse!.map((c) => sedutaCorsa(celle[c.indice] ?? '', c.lunga)).filter((x): x is SedutaProgramma => !!x)
        const prima = ris.settimaneCorsa[ris.settimaneCorsa.length - 1]
        // le settimane vanno avanti: se la data torna indietro è l'anno dopo
        const data = prima && dal <= prima.dal ? giorno(lunediDi(daGiorno(`${Number(dal.slice(0, 4)) + 1}${dal.slice(4)}`))) : dal
        ris.settimaneCorsa.push({ dal: data, corse })
      }
      continue
    }
    if (tab && piene.length >= 2 && tab.tipo !== 'dati') {
      if (tab.tipo === 'panoramica' && panoramiche === 1) {
        const gi = tab.col.giorno!
        const d = numeroGiorno(celle[gi] ?? '')
        if (d !== undefined)
          celle.forEach((cosa, k) => {
            if (k <= gi || !cosa) return
            // senza fasi conta solo la prima colonna
            const f = fasiColonne[k] ?? (Object.keys(fasiColonne).length ? undefined : k === gi + 1 ? 0 : undefined)
            if (f === undefined) return
            panoramica[f] ??= {}
            panoramica[f][d] ??= cosa
          })
      }
      continue
    }
    if (tab && piene.length >= 2) {
      const c = (k: Colonna) => (tab!.col[k] !== undefined ? (celle[tab!.col[k]!] ?? '') : '')
      const dataCella = c('data') ? trovaData(c('data'), oggi) : undefined
      if (dataCella) ultimaData = dataCella
      const data = c('data') !== '' ? dataCella : ultimaData || undefined
      const nomeCella = c('esercizio')
      if (nomeCella && !/^\d/.test(nomeCella)) ultimoNome = pulisciNome(nomeCella) || nomeCella
      const nome = nomeCella ? ultimoNome : tab.col.esercizio !== undefined ? ultimoNome : ''
      const giornoCella = c('giorno')
      if (giornoCella && norm(giornoCella) !== ultimaCellaGiorno) {
        ultimaCellaGiorno = norm(giornoCella)
        const g = numeroGiorno(giornoCella)
        nuovoGiorno(giornoCella.replace(RE_GIORNO, '').replace(/^[\s:–—-]+/, '').trim() || giornoCella, g)
      }

      // corsa o misure
      const km = Number(c('km').replace(',', '.').match(/\d+(?:\.\d+)?/)?.[0] ?? NaN)
      if (data && km > 0) {
        const t = c('tempo')
        const minuti = minutiCorsa(/^\s*\d+(?:[.,]\d+)?\s*$/.test(t) ? `${t} min` : t, km)
        if (minuti) ris.corse.push({ data, km, minuti, tipo: tipoCorsa(testo) })
        continue
      }
      const peso = c('peso') ? num(c('peso')) : NaN
      if (data && (peso > 0 || num(c('vita')) > 0)) {
        ris.misure.push({ data, ...(peso > 0 ? { peso } : {}), ...(num(c('vita')) > 0 ? { vita: num(c('vita')) } : {}) })
        if (!nome) continue
      }

      if (nome && tab.col.schema !== undefined) {
        // colonne «Serie x rip.» e «Carico» (come nelle schede fatte con Claude)
        const sc = c('schema')
        const kg = kgCella(c('kg'))
        if (data) {
          const s = serieCella(sc, kg)
          if (s.length) fatte(data, nome, s)
          continue
        }
        const schema = trovaSchema(sc)
        const serie = schema?.serie ?? (Number(sc.match(/^\s*(\d+)/)?.[1]) || 3)
        const rip = schema?.rip ?? (Number(nomeCella.match(/(\d+)\s*rip/i)?.[1]) || 8)
        const rec = c('recupero') ? trovaRecupero(`rec ${c('recupero')}`) : undefined
        const ss = c('blocco').trim().match(/^([A-Z])\d+$/i)
        voce({ nome, serie: Math.min(10, serie), rip, ...(kg ? { kg } : {}), ...(rec ? { recupero: rec } : {}), ...(ss ? { superserie: ss[1].toUpperCase() } : {}) })
        continue
      }

      if (nome) {
        const serieN = Math.round(num(c('serie'))) || 0
        const ripN = Math.round(Math.max(...(c('rip').match(/\d+/g) ?? ['0']).map(Number)))
        const kgN = num(c('kg').replace(/[^\d.,]/g, '')) || 0
        // colonne-data: ogni cella è un allenamento («60x8», «60», «60 8/8/7»)
        let colonneData = false
        for (const d of tab.date) {
          const v = celle[d.indice]
          if (!v) continue
          colonneData = true
          const s = trovaSerieFatte(v)
          const kg = num(v.replace(/[^\d.,]/g, ''))
          if (s.length) fatte(d.data, nome, s)
          else if (kg > 0 && ripN) fatte(d.data, nome, Array.from({ length: serieN || 1 }, () => ({ kg, rip: ripN })))
        }
        if (data && !colonneData && ripN) {
          // «Serie» 1, 2, 3 su righe diverse è il numero della serie, non quante sono
          const k = `${data}|${nome}`
          const numerata = serieN > 1 && ultimaSerie[k] === serieN - 1
          ultimaSerie[k] = serieN
          const quante = numerata || serieN === 0 ? 1 : Math.min(10, serieN)
          fatte(data, nome, Array.from({ length: quante }, () => ({ kg: kgN, rip: ripN })))
          continue
        }
        if (!data && ripN) {
          const ultimoKg = [...tab.date].reverse().map((d) => num((celle[d.indice] ?? '').replace(/[^\d.,]/g, ' ').trim().split(/\s+/)[0] ?? ''))
          const kg = kgN || ultimoKg.find((x) => x > 0)
          const rec = c('recupero') ? trovaRecupero(`rec ${c('recupero')}`) : undefined
          voce({ nome, serie: Math.min(10, serieN || 3), rip: ripN, ...(kg ? { kg } : {}), ...(rec ? { recupero: rec } : {}) })
          continue
        }
        if (colonneData) continue
      }
      // la riga non è della tabella: si prova come testo (es. «LUNEDÌ – PETTO» in mezzo al foglio)
      if (piene.length > 1) continue
    }

    // 3) righe di testo
    const nuovaFase = testo.match(/^\s*(?:fase|phase|mesociclo)\s*(\d+)\b/i)
    if (nuovaFase) {
      fase = Number(nuovaFase[1])
      // «Fase 2: dal 28 dicembre al 24 gennaio»: il giorno in cui parte
      const dal = testo.match(/\bdal(?:l['’])?\s*(.+)/i)
      const quando = dal ? inizioIntervallo(dal[1], oggi) : undefined
      if (quando) ris.fasi = { ...ris.fasi, [fase]: quando }
      giornoAttuale = null
      continue
    }
    const data = trovaData(testo, oggi)
    const schema = trovaSchema(testo)
    const corsa = corsaDa(testo)
    const titolo = (RE_GIORNO.test(testo) || RE_SCHEDA.test(testo)) && testo.length <= 80 && !/^\s*\S+\s+(?:e|ed)\s/i.test(testo)

    if (data && (titolo || testo.replace(/[^a-zà-ù]/gi, '').length < 25) && !schema && !trovaSerieFatte(testo).length && !corsa) {
      dataAttuale = data
      modo = 'diario'
      continue
    }
    if (data && corsa?.minuti && /cors|run|km/i.test(testo)) {
      ris.corse.push({ data, km: corsa.km, minuti: corsa.minuti, tipo: tipoCorsa(testo) })
      continue
    }
    if (titolo && !schema) {
      const g = numeroGiorno(testo.trim())
      const resto = testo.replace(RE_GIORNO, '').replace(/^[\s:–—\-|]+/, '').trim()
      const nome = resto && !RE_SCHEDA.test(testo) ? resto : testo.replace(/[:\s–—-]+$/, '').trim()
      const gi = nuovoGiorno(nome.slice(0, 60), g)
      const n = norm(testo)
      if (/\b(riposo|rest|off)\b/.test(n)) gi.tipo = 'riposo'
      else if (/cors|run/.test(n)) {
        gi.tipo = 'corsa'
        gi.corsa = { tipo: tipoCorsa(testo) ?? 'facile', km: corsa?.km ?? 5 }
      } else if (/mobil|stretch|yoga/.test(n)) gi.tipo = 'mobilita'
      continue
    }
    if (modo === 'diario' && dataAttuale) {
      if (corsa?.minuti && /cors|run|km/i.test(testo)) {
        ris.corse.push({ data: dataAttuale, km: corsa.km, minuti: corsa.minuti, tipo: tipoCorsa(testo) })
        continue
      }
      const peso = norm(testo).match(/^peso\D*(\d+(?:[.,]\d+)?)/)
      if (peso) {
        ris.misure.push({ data: dataAttuale, peso: num(peso[1]) })
        continue
      }
      const s = trovaSerieFatte(testo)
      const nome = nomeEsercizio(testo)
      if (s.length && nome.length >= 2 && !sembraFrase(testo, nome)) fatte(dataAttuale, nome, s)
      continue
    }
    if (schema) {
      const nome = pulisciNome(nomeEsercizio(testo))
      if (nome.length < 2 || sembraFrase(testo, nome)) continue
      const kg = testo.match(RE_KG) ?? testo.match(/[@]\s*(\d+(?:[.,]\d+)?)/)
      const rec = trovaRecupero(testo)
      const ss = testo.match(/\b(?:superserie|ss|super)\s*([a-c])\b/i)
      voce({ nome, ...schema, ...(kg ? { kg: num(kg[1]) } : {}), ...(rec ? { recupero: rec } : {}), ...(ss ? { superserie: ss[1].toUpperCase() } : {}) })
    }
  }

  ris.sedute = [...sedute.values()].filter((s) => s.serie.length)
  ris.giorni = ris.giorni.filter((g) => g.esercizi.length || g.tipo !== 'palestra')

  // dalla tabella «Giorno | cosa si fa»: corsa e riposo nei giorni che la scheda non spiega a parte
  const fasi = ris.giorni.map((g) => g.fase).filter((f): f is number => f !== undefined)
  const prima = fasi.length ? Math.min(...fasi) : undefined
  for (const [kf, giorni] of Object.entries(panoramica)) {
    const f = Number(kf) || prima
    const coperti = new Set(ris.giorni.filter((g) => g.fase === f || (g.fase === undefined && f === prima)).map((g) => g.giorno))
    for (const [k, cosa] of Object.entries(giorni)) {
      const d = Number(k)
      if (coperti.has(d)) continue
      const n = norm(cosa)
      const base = { nome: cosa.slice(0, 60), giorno: d, esercizi: [], ...(f ? { fase: f } : {}) }
      if (/\b(riposo|rest|off)\b/.test(n)) ris.giorni.push({ ...base, nome: 'Riposo', tipo: 'riposo' })
      else if (/cors|run|ripetut|interval/.test(n)) ris.giorni.push({ ...base, tipo: 'corsa', corsa: { tipo: tipoCorsa(cosa) ?? 'facile', km: corsaDa(cosa)?.km ?? 5 } })
      else if (/mobil|stretch|yoga/.test(n)) ris.giorni.push({ ...base, tipo: 'mobilita' })
    }
  }
  ris.giorni.sort((a, b) => (a.fase ?? 0) - (b.fase ?? 0) || (a.giorno ?? 9) - (b.giorno ?? 9))
  return ris
}

/** Divide un testo incollato in righe e celle (tabulazioni, «|» o «;»). */
export function righeDaTesto(t: string): Riga[] {
  return t
    .replace(/\r/g, '')
    .split('\n')
    .map((r) => {
      if (r.includes('\t')) return r.split('\t')
      if (/\|.*\|/.test(r) || /^\s*\|/.test(r)) return r.replace(/^\s*\||\|\s*$/g, '').split('|')
      if ((r.match(/;/g) ?? []).length >= 2) return r.split(';')
      return [r]
    })
    // le righe di separazione delle tabelle markdown (|---|---|)
    .filter((c) => !c.every((x) => /^\s*:?-{2,}:?\s*$/.test(x) || !x.trim()) || c.length === 1)
}
