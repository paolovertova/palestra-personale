import type { IdPasto } from '../diario/diario'
import type { PianoCibo } from '../diario/pianoCibo'
import type { Benessere, Corsa, Misure, Seduta } from '../../db/db'
import { kgMassimo, record, serieLavoro, volumeSeduta } from '../allenamento/calcoli'
import { daGiorno, eMalato, giorno, giornoDelPiano, giornoSettimana, lunediDi, NOMI_GIORNI, numero, piuGiorni, type Piano, type VocePiano } from '../allenamento/piano'
import { formatoRitmo, ritmo } from '../corsa/corsa'
import { trovaEsercizio } from '../esercizi/catalogo'
import type { Integratore, Pasti } from '../diario/diario'

/** Tutti i dati che servono al coach. */
export interface Dati {
  sedute: Seduta[]
  corse: Corsa[]
  misure: Misure[]
  benessere: Benessere[]
  piano: Piano
  /** Date in cui hai fatto una routine di mobilità o stretching. */
  mobilita: { data: string; routine: string }[]
  oggi: Date
  /** Diario: pasti segnati, integratori e quelli presi (data → id). */
  pasti?: [string, Pasti][]
  integratori?: Integratore[]
  presi?: Record<string, string[]>
  /** I km camminati, per data. */
  camminate?: Record<string, number>
  /** I lunedì delle settimane di scarico che hai saltato. */
  scarichiSaltati?: string[]
  /** I giorni di rientro dalla malattia fatti coi carichi di sempre. */
  rientriSaltati?: string[]
  /** Il piano alimentare (se c'è). */
  pianoCibo?: PianoCibo | null
  /** I pasti del piano spuntati, per data. */
  ciboFatti?: Record<string, IdPasto[]>
}

/** Cosa c'era in programma in un giorno e se l'hai fatto. */
export function fattoIl(d: Dati, data: string): { previsto: boolean; fatto: boolean } {
  const g = giornoDelPiano(d.piano, data)
  const palestra = d.sedute.some((s) => s.data === data && serieLavoro(s).length > 0)
  const corsa = d.corse.some((c) => c.data === data)
  const mob = d.mobilita.some((m) => m.data === data)
  if (g.tipo === 'riposo') return { previsto: false, fatto: palestra || corsa || mob }
  const fatto = g.tipo === 'palestra' ? palestra : g.tipo === 'corsa' ? corsa : mob || palestra || corsa
  return { previsto: true, fatto }
}

/** Giorni di fila in cui hai rispettato il piano (i riposi contano come rispettati). Oggi conta solo se è già fatto. */
export function serieDiGiorni(d: Dati): number {
  let n = 0
  let x = new Date(d.oggi)
  if (!fattoIl(d, giorno(x)).fatto) x = piuGiorni(x, -1)
  const primo = [...d.sedute.map((s) => s.data), ...d.corse.map((c) => c.data), ...d.mobilita.map((m) => m.data)].sort()[0]
  if (!primo) return 0
  while (giorno(x) >= primo) {
    // i giorni di malattia non contano: né in più né in meno
    if (eMalato(d.piano, giorno(x))) {
      x = piuGiorni(x, -1)
      continue
    }
    const f = fattoIl(d, giorno(x))
    if (f.previsto && !f.fatto) break
    n++
    x = piuGiorni(x, -1)
  }
  return n
}

const tra = <T extends { data: string }>(lista: T[], da: string, a: string) => lista.filter((x) => x.data >= da && x.data < a)
const giorniPalestra = (sedute: Seduta[]) => new Set(sedute.filter((s) => serieLavoro(s).length).map((s) => s.data)).size

export interface Settimana {
  da: string
  palestra: number
  previsti: number
  fatti: number
  volume: number
  km: number
  corse: number
  mobilita: number
  record: string[]
  sonno?: number
  fatica?: number
}

/** Il riassunto di una settimana (lunedì → domenica) che contiene la data. */
export function settimana(d: Dati, quando: Date): Settimana {
  const lun = lunediDi(quando)
  const da = giorno(lun)
  const a = giorno(piuGiorni(lun, 7))
  const sedute = tra(d.sedute, da, a)
  const corse = tra(d.corse, da, a)
  const ben = d.benessere.filter((b) => b.id >= da && b.id < a)
  let previsti = 0
  let fatti = 0
  for (let i = 0; i < 7; i++) {
    const data = giorno(piuGiorni(lun, i))
    if (data > giorno(d.oggi)) break
    const f = fattoIl(d, data)
    if (f.previsto) previsti++
    if (f.previsto && f.fatto) fatti++
  }
  // record della settimana: miglior peso di sempre raggiunto in questi giorni
  const nuoviRecord: string[] = []
  for (const id of new Set(sedute.map((s) => s.esercizio))) {
    const prima = d.sedute.filter((s) => s.esercizio === id && s.data < da)
    const ora = sedute.filter((s) => s.esercizio === id)
    const r0 = record(prima).kg
    const r1 = record(ora).kg
    if (prima.length && r1 > r0) nuoviRecord.push(`${trovaEsercizio(id)?.nome ?? id} ${numero(r1)} kg`)
  }
  const media = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : undefined)
  return {
    da,
    palestra: giorniPalestra(sedute),
    previsti,
    fatti,
    volume: Math.round(sedute.reduce((t, s) => t + volumeSeduta(s), 0)),
    km: Math.round(corse.reduce((t, c) => t + c.km, 0) * 10) / 10,
    corse: corse.length,
    mobilita: d.mobilita.filter((m) => m.data >= da && m.data < a).length,
    record: nuoviRecord,
    sonno: media(ben.map((b) => b.sonnoOre).filter((x): x is number => !!x)),
    fatica: media(ben.map((b) => b.fatica)),
  }
}

export interface Punto {
  testo: string
  /** Dove andare nell'app per lavorarci. */
  link?: { percorso: string; nome: string }
  /** Un cambio del piano che il coach può fare da solo. */
  azione?: { tipo: 'schema'; esercizio: string; giorno: number }
}

/** Esercizi fermi: stesso peso nelle ultime 3 sedute senza completare le ripetizioni. */
export function eserciziFermi(d: Dati): { id: string; kg: number; giorno: number; voce: VocePiano }[] {
  const out: { id: string; kg: number; giorno: number; voce: VocePiano }[] = []
  d.piano.giorni.forEach((g, gi) =>
    g.esercizi.forEach((voce) => {
      const st = d.sedute.filter((s) => s.esercizio === voce.esercizio && serieLavoro(s).length).sort((a, b) => a.data.localeCompare(b.data))
      const ultime = st.slice(-3)
      if (ultime.length < 3) return
      const kg = ultime.map(kgMassimo)
      const completa = serieLavoro(ultime[2]).every((x) => x.rip >= voce.rip)
      if (kg[0] > 0 && kg.every((k) => k === kg[0]) && !completa) out.push({ id: voce.esercizio, kg: kg[0], giorno: gi, voce })
    }),
  )
  return out
}

/** Cosa migliorare, in ordine di importanza (al massimo 4 punti). */
export function cosaMigliorare(d: Dati): Punto[] {
  const punti: Punto[] = []
  const oggi = giorno(d.oggi)
  const da28 = giorno(piuGiorni(d.oggi, -28))

  for (const f of eserciziFermi(d).slice(0, 2))
    punti.push({
      testo: `${trovaEsercizio(f.id)?.nome ?? f.id}: fermo a ${numero(f.kg)} kg da 3 sedute. Per due settimane fai ${f.voce.serie + 1} serie da ${Math.max(5, f.voce.rip - 2)}, poi torna a ${f.voce.serie}×${f.voce.rip} con ${numero(trovaEsercizio(f.id)?.salto ?? 2.5)} kg in più.`,
      azione: { tipo: 'schema', esercizio: f.id, giorno: f.giorno },
    })

  // giorni del piano saltati più spesso
  const saltati = new Map<number, number>()
  for (let i = 1; i <= 28; i++) {
    const data = giorno(piuGiorni(d.oggi, -i))
    const f = fattoIl(d, data)
    if (f.previsto && !f.fatto) saltati.set(giornoSettimana(daGiorno(data)), (saltati.get(giornoSettimana(daGiorno(data))) ?? 0) + 1)
  }
  const peggiore = [...saltati.entries()].sort((a, b) => b[1] - a[1])[0]
  if (peggiore && peggiore[1] >= 2)
    punti.push({
      testo: `Il ${NOMI_GIORNI[peggiore[0]].toLowerCase()} (${d.piano.giorni[peggiore[0]].nome.toLowerCase()}) l’hai saltato ${peggiore[1]} volte nelle ultime 4 settimane: spostalo in un giorno più comodo.`,
      link: { percorso: '/piano', nome: 'Cambia il piano' },
    })

  // equilibrio spinta / tirata
  const vol = (gruppi: string[]) =>
    d.sedute.filter((s) => s.data >= da28 && gruppi.includes(trovaEsercizio(s.esercizio)?.gruppo ?? '')).reduce((t, s) => t + volumeSeduta(s), 0)
  const spinta = vol(['Petto', 'Spalle'])
  const tirata = vol(['Schiena'])
  if (spinta > 0 && tirata > 0 && spinta > tirata * 1.4)
    punti.push({ testo: 'Alleni molto più petto e spalle che schiena: aggiungi una serie di pulley o rematore, la postura ringrazia.', link: { percorso: '/esercizi', nome: 'Esercizi per la schiena' } })

  // corsa: aumento troppo rapido dei km
  const km = (sett: number) => {
    const lun = lunediDi(piuGiorni(d.oggi, -7 * sett))
    return tra(d.corse, giorno(lun), giorno(piuGiorni(lun, 7))).reduce((t, c) => t + c.km, 0)
  }
  const ora = km(0)
  const prima = km(1)
  if (prima > 0 && ora > prima * 1.1 + 1)
    punti.push({ testo: `Questa settimana corri ${numero(ora)} km contro ${numero(prima)} della scorsa: aumenta al massimo del 10% a settimana per evitare infortuni.` })
  const ultime = d.corse.filter((c) => c.data >= da28 && c.km > 0)
  if (ultime.length >= 4) {
    const ritmi = ultime.map(ritmo)
    const min = Math.min(...ritmi)
    const max = Math.max(...ritmi)
    if (max - min < 0.25)
      punti.push({
        testo: `Corri sempre allo stesso ritmo (circa ${formatoRitmo(min)}/km). Le corse facili vanno fatte più piano, e una volta a settimana prova le ripetute: così migliori davvero.`,
        link: { percorso: '/corsa', nome: 'Ritmi e programmi' },
      })
  }

  // mobilità
  const mob = d.mobilita.filter((m) => m.data >= da28).length
  if (mob < 4 && (d.corse.length || d.sedute.length))
    punti.push({ testo: `${mob === 0 ? 'Nelle ultime 4 settimane nessuna routine' : `Nelle ultime 4 settimane solo ${mob} ${mob === 1 ? 'routine' : 'routine'}`} di stretching o mobilità: 10 minuti dopo ogni corsa bastano.`, link: { percorso: '/mobilita', nome: 'Stretching e mobilità' } })

  // sonno
  const sonno = d.benessere.filter((b) => b.id >= giorno(piuGiorni(d.oggi, -14)) && b.sonnoOre).map((b) => b.sonnoOre!)
  if (sonno.length >= 3) {
    const m = sonno.reduce((a, b) => a + b, 0) / sonno.length
    if (m < 6.5) punti.push({ testo: `Dormi in media ${numero(Math.round(m * 10) / 10)} ore: sotto le 7 i muscoli recuperano peggio e i carichi salgono più piano.` })
  }
  if (!punti.length && oggi) punti.push({ testo: 'Nessun punto debole evidente: continua così e segna sempre carichi e corse, così posso aiutarti meglio.' })
  return punti.slice(0, 4)
}

/** I punti forti: progressi dei carichi, costanza, corsa. */
export function puntiForti(d: Dati): string[] {
  const out: string[] = []
  const progressi = new Map<string, number>()
  for (const id of new Set(d.sedute.map((s) => s.esercizio))) {
    const st = d.sedute.filter((s) => s.esercizio === id && kgMassimo(s) > 0).sort((a, b) => a.data.localeCompare(b.data))
    if (st.length < 3) continue
    const primo = kgMassimo(st[0])
    const ultimo = Math.max(...st.map(kgMassimo))
    if (primo > 0 && ultimo > primo) progressi.set(id, (ultimo - primo) / primo)
  }
  const migliori = [...progressi.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)
  for (const [id, p] of migliori) out.push(`${trovaEsercizio(id)?.nome ?? id}: +${Math.round(p * 100)}% di carico dall’inizio.`)
  const s = serieDiGiorni(d)
  if (s >= 5) out.push(`${s} giorni di fila rispettando il piano.`)
  const lunga = d.corse.reduce((m, c) => Math.max(m, c.km), 0)
  if (lunga >= 5) out.push(`La tua corsa più lunga: ${numero(lunga)} km.`)
  const sett = settimana(d, d.oggi)
  if (sett.previsti && sett.fatti === sett.previsti) out.push('Questa settimana finora hai fatto tutto quello che era in programma.')
  return out
}

/** Il resoconto della settimana in testo (per il coach e la voce). */
export function resoconto(d: Dati, quando = d.oggi): string {
  const ora = settimana(d, quando)
  const prima = settimana(d, piuGiorni(quando, -7))
  const righe = [
    `Allenamenti fatti: ${ora.fatti} su ${ora.previsti} previsti finora (la settimana scorsa ${prima.fatti} su ${prima.previsti}).`,
    ora.volume ? `In palestra hai sollevato ${numero(Math.round(ora.volume / 100) / 10)} tonnellate (scorsa: ${numero(Math.round(prima.volume / 100) / 10)}).` : 'Nessuna seduta di palestra segnata.',
    ora.km ? `Corsa: ${numero(ora.km)} km in ${ora.corse} ${ora.corse === 1 ? 'uscita' : 'uscite'} (scorsa: ${numero(prima.km)} km).` : 'Nessuna corsa segnata.',
    `Stretching e mobilità: ${ora.mobilita} ${ora.mobilita === 1 ? 'volta' : 'volte'}.`,
  ]
  if (ora.record.length) righe.push(`Nuovi record: ${ora.record.join(', ')}.`)
  if (ora.sonno) righe.push(`Hai dormito in media ${numero(ora.sonno)} ore.`)
  const pesi = [...d.misure].filter((m) => m.peso).sort((a, b) => a.id.localeCompare(b.id))
  if (pesi.length >= 2) {
    const diff = pesi[pesi.length - 1].peso! - pesi[pesi.length - 2].peso!
    if (Math.abs(diff) >= 0.1) righe.push(`Peso: ${numero(pesi[pesi.length - 1].peso!)} kg (${diff > 0 ? '+' : ''}${numero(Math.round(diff * 10) / 10)}).`)
  }
  const migl = cosaMigliorare(d)[0]
  if (migl) righe.push(`Prossimo passo: ${migl.testo}`)
  return righe.join('\n')
}

/* ---------- medaglie ---------- */
export interface Medaglia {
  id: string
  nome: string
  descrizione: string
  presa: boolean
  /** Quanto manca, se non presa (es. "7/10"). */
  avanzamento?: string
}

export function medaglie(d: Dati): Medaglia[] {
  const palestra = giorniPalestra(d.sedute)
  const kmTot = d.corse.reduce((t, c) => t + c.km, 0)
  const lunga = d.corse.reduce((m, c) => Math.max(m, c.km), 0)
  const serie = serieDiGiorni(d)
  let record = 0
  for (const id of new Set(d.sedute.map((s) => s.esercizio))) {
    const st = d.sedute.filter((s) => s.esercizio === id).sort((a, b) => a.data.localeCompare(b.data))
    let max = 0
    st.forEach((s, i) => {
      const k = kgMassimo(s)
      if (i > 0 && k > max) record++
      max = Math.max(max, k)
    })
  }
  let perfette = 0
  for (let i = 1; i <= 52; i++) {
    const s = settimana(d, piuGiorni(d.oggi, -7 * i))
    if (s.previsti >= 3 && s.fatti === s.previsti) perfette++
  }
  const m = (id: string, nome: string, descrizione: string, valore: number, soglia: number): Medaglia => ({
    id,
    nome,
    descrizione,
    presa: valore >= soglia,
    avanzamento: valore >= soglia ? undefined : `${numero(Math.floor(valore * 10) / 10)}/${numero(soglia)}`,
  })
  return [
    m('primo', 'Si comincia', 'Il primo allenamento in palestra', palestra, 1),
    m('dieci', 'Abitudine', '10 allenamenti in palestra', palestra, 10),
    m('cinquanta', 'Veterano', '50 allenamenti in palestra', palestra, 50),
    m('record5', 'In crescita', '5 record personali', record, 5),
    m('record25', 'Più forte', '25 record personali', record, 25),
    m('corsa1', 'Scarpe ai piedi', 'La prima corsa', d.corse.length, 1),
    m('5k', '5 km', 'Una corsa di almeno 5 km', lunga, 5),
    m('10k', '10 km', 'Una corsa di almeno 10 km', lunga, 10),
    m('mezza', 'Mezza maratona', 'Una corsa di almeno 21,1 km', lunga, 21.1),
    m('100km', '100 km', '100 km di corsa in tutto', kmTot, 100),
    m('mob10', 'Snodato', '10 routine di stretching o mobilità', d.mobilita.length, 10),
    m('serie7', 'Una settimana', '7 giorni di fila rispettando il piano', serie, 7),
    m('serie30', 'Un mese', '30 giorni di fila rispettando il piano', serie, 30),
    m('perfetta', 'Settimana perfetta', 'Tutto il piano di una settimana', perfette, 1),
  ]
}
