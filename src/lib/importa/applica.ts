import { db, type Corsa, type EsercizioPersonale, type Misure, type Seduta } from '../../db/db'
import { leggiProgramma, salvaProgramma } from '../allenamento/oggi'
import { conCambio, daGiorno, giorno, leggiPiano, lunediDi, salvaPiano, type GiornoPiano, type Piano, type VocePiano } from '../allenamento/piano'
import { settimanaProgramma, type Programma, type SedutaProgramma } from '../corsa/corsa'
import { chiediGemini } from '../assistente/gemini'
import { trovaEsercizio } from '../esercizi/catalogo'
import type { Documento } from './file'
import { daJson, eVuota, REGOLE_JSON, SCHEMA_JSON, trovaJson, type GiornoImportato, type Importazione } from './formato'
import { leggiRighe } from './leggiTesto'
import { chiaveNome, riconosci } from './riconosci'

/* ---------- capire il documento ---------- */

export interface Lettura {
  imp: Importazione
  /** Chi l'ha capito: il JSON già pronto, Gemini o le regole dell'app. */
  come: 'json' | 'gemini' | 'regole'
  /** Se Gemini non ha funzionato, il perché (e si è usato il metodo a regole). */
  avviso?: string
}

const ISTRUZIONI_IMPORTA = `Leggi il documento di allenamento che ti do (un piano e/o un diario di allenamento, magari esportato da Excel o PDF) e trasformalo in JSON.
Rispondi solo con JSON in questa forma:
${SCHEMA_JSON}

${REGOLE_JSON}`

/** Massimo di testo da mandare a Gemini (un diario di un anno ci sta tutto). */
const MAX_TESTO = 150_000

export async function interpreta(doc: Documento, gemini?: { chiave: string; modello?: string }): Promise<Lettura> {
  // 1) è già il JSON (per esempio la risposta di Claude alla richiesta dell'app)
  const json = trovaJson(doc.testo)
  if (json && typeof json === 'object' && ['piano', 'allenamenti', 'corse', 'misure'].some((k) => k in json)) {
    const imp = daJson(json)
    if (!eVuota(imp)) return { imp, come: 'json' }
  }
  // 2) Gemini, se c'è la chiave
  let avviso: string | undefined
  if (gemini?.chiave) {
    try {
      const risposta = await chiediGemini({
        chiave: gemini.chiave,
        modello: gemini.modello,
        domanda: `Ecco il documento:\n\n${doc.testo.slice(0, MAX_TESTO)}`,
        storia: [],
        istruzioni: ISTRUZIONI_IMPORTA,
        json: true,
        maxToken: 32_000,
      })
      const imp = daJson(trovaJson(risposta))
      if (!eVuota(imp)) return { imp, come: 'gemini' }
      avviso = 'Gemini non ha trovato niente da importare: ho provato con le mie regole.'
    } catch (e) {
      avviso = `${e instanceof Error ? e.message : 'Gemini non ha risposto.'} Ho provato con le mie regole.`
    }
  }
  // 3) le regole dell'app
  return { imp: leggiRighe(doc.righe), come: 'regole', avviso }
}

/* ---------- abbinare i nomi agli esercizi dell'app ---------- */

/** Per ogni nome trovato (ridotto con chiaveNome): l'esercizio dell'app, o '' = crealo nuovo. */
export type Abbinamenti = Record<string, string>

export interface NomeTrovato {
  chiave: string
  nome: string
  /** Quante volte compare (nel piano e nel diario). */
  volte: number
}

export function nomiTrovati(imp: Importazione): NomeTrovato[] {
  const m = new Map<string, NomeTrovato>()
  const aggiungi = (nome: string) => {
    const chiave = chiaveNome(nome)
    if (!chiave) return
    const x = m.get(chiave)
    if (x) x.volte++
    else m.set(chiave, { chiave, nome, volte: 1 })
  }
  imp.giorni.forEach((g) => g.esercizi.forEach((e) => aggiungi(e.nome)))
  imp.sedute.forEach((s) => aggiungi(s.nome))
  return [...m.values()]
}

export const abbinamentiIniziali = (imp: Importazione): Abbinamenti => Object.fromEntries(nomiTrovati(imp).map((n) => [n.chiave, riconosci(n.nome) ?? '']))

/* ---------- in quale giorno della settimana va ogni giorno del piano ---------- */

/** Come distribuire n allenamenti senza giorno nella settimana (0 = lunedì). */
const DISTRIBUZIONE: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
}

/** La fase da cui partire: l'ultima già cominciata (secondo le date della scheda), altrimenti la prima. */
export function faseAttuale(imp: Pick<Importazione, 'giorni' | 'fasi'>, oggi = giorno()): number | undefined {
  const fasi = [...new Set(imp.giorni.map((g) => g.fase).filter((f): f is number => f !== undefined))].sort((x, y) => x - y)
  if (!fasi.length) return undefined
  const iniziate = fasi.filter((f) => imp.fasi?.[f] && imp.fasi[f] <= oggi)
  return iniziate.length ? iniziate[iniziate.length - 1] : fasi[0]
}

/** La fase dopo quella attuale, se la scheda dice quando comincia. */
export function faseProssima(imp: Pick<Importazione, 'giorni' | 'fasi'>, oggi = giorno()): { fase: number; dal: string } | undefined {
  const attuale = faseAttuale(imp, oggi)
  if (attuale === undefined) return undefined
  const dopo = [...new Set(imp.giorni.map((g) => g.fase).filter((f): f is number => f !== undefined && f > attuale))].sort((x, y) => x - y)[0]
  const dal = dopo !== undefined ? imp.fasi?.[dopo] : undefined
  return dopo !== undefined && dal && dal > oggi ? { fase: dopo, dal } : undefined
}

/** Il giorno della settimana per ogni giorno importato (null = non usarlo). Con più fasi, solo quella attuale. */
export function giorniIniziali(giorni: GiornoImportato[], fase?: number): (number | null)[] {
  const prima = fase ?? faseAttuale({ giorni })
  const presi = new Set<number>()
  const fuori = (g: GiornoImportato) => prima !== undefined && g.fase !== undefined && g.fase !== prima
  const ris: (number | null)[] = giorni.map((g) => {
    if (fuori(g)) return null
    if (g.giorno === undefined || presi.has(g.giorno)) return null
    presi.add(g.giorno)
    return g.giorno
  })
  const senza = ris.map((x, i) => (x === null && !fuori(giorni[i]) && giorni[i].giorno === undefined ? i : -1)).filter((i) => i >= 0)
  const liberi = [0, 1, 2, 3, 4, 5, 6].filter((d) => !presi.has(d))
  const schema = (DISTRIBUZIONE[senza.length] ?? []).filter((d) => liberi.includes(d))
  senza.forEach((i, k) => (ris[i] = schema[k] ?? liberi.filter((d) => !ris.includes(d))[0] ?? null))
  return ris
}

/* ---------- scrivere nell'app ---------- */

export interface Scelte {
  abbinamenti: Abbinamenti
  /** Per ogni giorno importato, il giorno della settimana (null = non usarlo). */
  settimana: (number | null)[]
  piano: boolean
  storico: boolean
  /** I giorni della settimana non usati dal piano importato diventano di riposo. */
  altriRiposo: boolean
  /** Usa il piano delle corse settimana per settimana. */
  corse: boolean
}

/** Il piano delle corse importato come programma (una settimana dopo l'altra, dal primo lunedì). */
export function programmaDaSettimane(imp: Importazione): { inizio: string; programma: Programma } | null {
  const sett = [...imp.settimaneCorsa].sort((a, b) => a.dal.localeCompare(b.dal))
  if (!sett.length) return null
  const inizio = giorno(lunediDi(daGiorno(sett[0].dal)))
  const settimane: SedutaProgramma[][] = []
  for (const w of sett) {
    const n = Math.round((daGiorno(w.dal).getTime() - daGiorno(inizio).getTime()) / (7 * 86_400_000))
    if (n < 0 || n > 104) continue
    while (settimane.length <= n) settimane.push([])
    settimane[n] = w.corse
  }
  const gara = settimane.flat().find((x) => x.tipo === 'gara')
  return {
    inizio,
    programma: {
      id: 'personale',
      nome: 'Il tuo piano delle corse',
      livello: 'Dalla tua scheda',
      obiettivo: gara ? `${settimane.length} settimane, fino alla gara di ${String(gara.km).replace('.', ',')} km.` : `${settimane.length} settimane, ogni corsa con i suoi km.`,
      settimane,
    },
  }
}

export interface Risultato {
  giorni: number
  settimaneCorsa: number
  sedute: number
  corse: number
  misure: number
  nuovi: number
}

const recuperoPredefinito = (rip: number) => (rip <= 6 ? 150 : rip <= 12 ? 90 : 60)

/** I km dei giorni di corsa: quelli della settimana del piano delle corse che contiene «quando». */
function kmDellaSettimana(giorni: GiornoPiano[], prog: { inizio: string; programma: Programma } | null, quando: Date) {
  if (!prog) return
  const n = settimanaProgramma(prog.programma, daGiorno(prog.inizio), quando) ?? 0
  const questa = prog.programma.settimane[n] ?? []
  giorni
    .filter((g) => g.tipo === 'corsa')
    .forEach((g, k) => {
      const x = questa[k]
      if (x && x.km > 0) g.corsa = { tipo: x.tipo, km: x.km }
    })
}

/** Scrive piano, diario, corse e misure. Gli esercizi che non esistono diventano esercizi tuoi. */
export async function importa(imp: Importazione, s: Scelte): Promise<Risultato> {
  // esercizi nuovi
  const ids: Record<string, string> = {}
  const nuovi: EsercizioPersonale[] = []
  const base = Date.now().toString(36)
  for (const n of nomiTrovati(imp)) {
    const scelto = s.abbinamenti[n.chiave]
    if (scelto && trovaEsercizio(scelto)) ids[n.chiave] = scelto
    else {
      const id = `mio-${base}-${nuovi.length}`
      nuovi.push({ id, nome: n.nome.charAt(0).toUpperCase() + n.nome.slice(1), categoria: 'palestra', gruppo: 'Altro', principali: [], secondari: [], passi: [] })
      ids[n.chiave] = id
    }
  }
  const idDi = (nome: string) => ids[chiaveNome(nome)]

  // solo gli esercizi che servono davvero
  const usati = new Set<string>()
  if (s.piano) imp.giorni.forEach((g, i) => s.settimana[i] !== null && g.esercizi.forEach((e) => usati.add(idDi(e.nome))))
  if (s.storico) imp.sedute.forEach((x) => usati.add(idDi(x.nome)))
  const daCreare = nuovi.filter((n) => usati.has(n.id))

  let giorni = 0
  const prog = s.corse ? programmaDaSettimane(imp) : null
  await db.transaction('rw', [db.esercizi, db.sedute, db.corse, db.misure, db.meta], async () => {
    if (prog) await salvaProgramma({ id: 'personale', inizio: prog.inizio, programma: prog.programma })
    if (daCreare.length) await db.esercizi.bulkPut(daCreare)

    if (s.piano && imp.giorni.length) {
      const attuale = await leggiPiano()
      const nuovo: GiornoPiano[] = attuale.giorni.map((g, d) => (s.altriRiposo && !s.settimana.includes(d) ? { tipo: 'riposo', nome: 'Riposo', esercizi: [] } : g))
      const converti = (g: GiornoImportato, d: number): GiornoPiano => ({
          tipo: g.tipo,
          nome: g.nome,
          esercizi: g.esercizi.map(
            (e): VocePiano => ({
              esercizio: idDi(e.nome),
              serie: e.serie,
              rip: e.rip,
              recupero: e.recupero ?? recuperoPredefinito(e.rip),
              ...(e.kg ? { kg: e.kg } : {}),
              ...(e.superserie ? { superserie: e.superserie } : {}),
            }),
          ),
          ...(g.corsa ? { corsa: g.corsa } : {}),
          ...(g.tipo === 'mobilita' ? { routine: attuale.giorni[d].routine ?? 'mobilita-1' } : {}),
      })
      imp.giorni.forEach((g, i) => {
        const d = s.settimana[i]
        if (d === null || d === undefined) return
        giorni++
        nuovo[d] = converti(g, d)
      })
      const attivo = prog ?? (await leggiProgramma().then((a) => (a?.programma ? { inizio: a.inizio, programma: a.programma } : null)))
      kmDellaSettimana(nuovo, attivo, new Date())

      // la fase dopo parte da sola nel suo giorno
      const pross = faseProssima(imp)
      let prossimo: Piano['prossimo']
      if (pross) {
        const dopo: GiornoPiano[] = Array.from({ length: 7 }, () => ({ tipo: 'riposo', nome: 'Riposo', esercizi: [] }))
        for (const g of imp.giorni) if (g.fase === pross.fase && g.giorno !== undefined) dopo[g.giorno] = converti(g, g.giorno)
        kmDellaSettimana(dopo, attivo, daGiorno(pross.dal))
        prossimo = { dal: pross.dal, nome: `Fase ${pross.fase}`, giorni: dopo }
      }
      // i giorni già spostati restano, più quelli scritti nella scheda
      await salvaPiano(conCambio({ giorni: nuovo, ...(prossimo ? { prossimo } : {}), ...(attuale.cambi ? { cambi: attuale.cambi } : {}), ...(attuale.pause ? { pause: attuale.pause } : {}), ...(attuale.malato ? { malato: attuale.malato } : {}) }, imp.cambi ?? {}))
    }

    if (s.storico) {
      // stesso giorno e stesso esercizio (anche scritto in due modi) = una seduta sola
      const sedute = new Map<string, Seduta>()
      for (const x of imp.sedute) {
        const esercizio = idDi(x.nome)
        const id = `${x.data}|${esercizio}`
        const serie = x.serie.map((y) => ({ kg: y.kg, rip: y.rip, fatta: true }))
        const prima = sedute.get(id)
        if (prima) prima.serie.push(...serie)
        else sedute.set(id, { id, data: x.data, esercizio, serie, note: 'Importato' })
      }
      await db.sedute.bulkPut([...sedute.values()])

      const corse: Corsa[] = imp.corse.map((c) => ({
        id: `${c.data}-imp-${String(c.km).replace('.', '_')}`,
        data: c.data,
        km: c.km,
        minuti: c.minuti,
        tipo: c.tipo ?? (c.km >= 12 ? 'lunga' : 'facile'),
        fonte: 'manuale',
        note: 'Importata',
      }))
      await db.corse.bulkPut(corse)

      for (const m of imp.misure) {
        const { data, ...valori } = m
        const prima = await db.misure.get(data)
        await db.misure.put({ ...prima, ...valori, id: data } satisfies Misure)
      }
    }
  })

  return {
    giorni,
    settimaneCorsa: prog ? prog.programma.settimane.length : 0,
    sedute: s.storico ? new Set(imp.sedute.map((x) => `${x.data}|${idDi(x.nome)}`)).size : 0,
    corse: s.storico ? imp.corse.length : 0,
    misure: s.storico ? imp.misure.length : 0,
    nuovi: daCreare.length,
  }
}
