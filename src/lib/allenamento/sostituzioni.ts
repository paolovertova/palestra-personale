import { ROSA } from '../../app/versione'
import { conProteine, type Integratore } from '../diario/diario'
import { cambiaPasto, pastiDelPiano, scambiaPasto, type PianoCibo } from '../diario/pianoCibo'
import { CIBO_DAL, conCibo28, conPastiRiletti, piadina26 } from '../diario/cibo28'
import { dopoStessoGruppo } from './aggiunte'
import { NOTA_PESO, PIANO_CIBO_PAOLO } from '../diario/pianoCiboPaolo'
import { db, leggiMeta, scriviMeta } from '../../db/db'
import type { Programma } from '../corsa/corsa'
import { conDueGiorni, conGambeDopoCorsa, conInizioLeggero, conSettimana28, conSabatoLeggero, conSettimana29, conSettimanaNormale, conTreCorseLente, domenicaZavorrati, GIORNI_NORMALI } from './settimana28'
import { cediAlBackup, CORSA_RIFERIMENTO, pianoDiEsempio, pianoDiPartenza } from './pianoPaolo'
import { conAggiunta, conCambio, fonteDelGiorno, giorno, giornoDelPiano, RIPOSO, scambia, type GiornoPiano, type Piano, type VocePiano } from './piano'

/**
 * Cambi di esercizio chiesti da te, fatti una volta sola sul piano salvato (anche nella fase dopo).
 * Il peso del vecchio esercizio non vale per il nuovo: si toglie, e il nuovo riparte dal suo storico.
 */
const SOSTITUZIONI: { id: string; da: string; a: string; zavorra?: boolean }[] = [
  { id: '2026-12-alzate-cavo', da: 'alzate', a: 'alzate-cavo' },
  // trazioni e dip con i kg nel piano sono quelli zavorrati: diventano esercizi a sé (i kg restano)
  { id: '2026-12-trazioni-zavorrate', da: 'trazioni', a: 'trazioni-zavorrate', zavorra: true },
  { id: '2026-12-dip-zavorrati', da: 'dip', a: 'dip-zavorrati', zavorra: true },
]

/**
 * Cambi di un giorno solo, chiesti da te: nel giorno che ha tutti gli esercizi di «giorno»,
 * l'esercizio «togli» lascia il posto alle voci in «metti» (una volta sola, anche nella fase dopo).
 */
const CAMBI_GIORNO: { id: string; giorno: string[]; togli: string; metti: VocePiano[] }[] = [
  {
    // giovedì (trazioni e dip zavorrati): via l'hip thrust, dentro una superserie di braccia
    id: '2026-12-giovedi-braccia',
    giorno: ['hip-thrust', 'step-up'],
    togli: 'hip-thrust',
    metti: [
      { esercizio: 'curl-martello', serie: 3, rip: 10, recupero: 90, kg: 20, superserie: 'B' },
      { esercizio: 'push', serie: 3, rip: 10, recupero: 90, kg: 15, superserie: 'B' },
    ],
  },
  // un solo giorno vero di gambe (lunedì): via lo stacco rumeno, lo step-up passa dal giovedì al lunedì
  {
    id: '2026-12-lunedi-senza-stacco',
    giorno: ['chest', 'stacco'],
    togli: 'stacco',
    metti: [{ esercizio: 'step-up', serie: 3, rip: 8, recupero: 90, kg: 10 }],
  },
  // il giovedì (prima della corsa lunga) resta solo un richiamo leggero di gambe
  { id: '2026-12-giovedi-goblet-leggero', giorno: ['goblet-squat', 'step-up'], togli: 'goblet-squat', metti: [{ esercizio: 'goblet-squat', serie: 2, rip: 10, recupero: 90 }] },
  { id: '2026-12-giovedi-senza-step-up', giorno: ['goblet-squat', 'step-up'], togli: 'step-up', metti: [] },
  // lunedì: gambe solo con leg press e leg curl (lo step-up via, chiesto da Paolo il 20/12)
  { id: '2026-12-lunedi-senza-step-up', giorno: ['chest', 'step-up'], togli: 'step-up', metti: [] },
  // martedì dal 28: insieme al goblet squat anche gli affondi
  {
    id: '2026-12-martedi-affondi',
    giorno: ['trazioni', 'leg', 'goblet-squat'],
    togli: 'goblet-squat',
    metti: [
      { esercizio: 'goblet-squat', serie: 3, rip: 10, recupero: 90, kg: 14 },
      { esercizio: 'affondi', serie: 2, rip: 8, recupero: 90 },
    ],
  },
]

/** La corsa che cresce piano: 2 corse a settimana, mezzo km in più ogni tanto e una settimana di scarico ogni 4. */
const ff = (km: number, testo = `${km} km facili: se serve, 1 minuto di cammino va benissimo`) => ({ tipo: 'facile' as const, km, testo })
const ll = (km: number) => ({ tipo: 'lunga' as const, km, testo: `${km} km lenti, al ritmo in cui riesci a parlare` })
const al = (km: number) => ff(km, `${km} km facili, con 4 allunghi da 15 secondi verso la fine`)
export const CORSA_GRADUALE: Programma = {
  id: 'graduale',
  nome: 'Corsa graduale',
  livello: 'Su misura',
  obiettivo: 'Correre 5 km tranquillo, alzando i km piano piano.',
  settimane: [
    [ff(3), ll(3.5)],
    [ff(3), ll(3.5)],
    [ff(3), ll(4)],
    [ff(2.5), ll(3)],
    [al(3), ll(4)],
    [al(3.5), ll(4.5)],
    [al(3.5), ll(4.5)],
    [ff(3), ll(3.5)],
    [al(3.5), ll(5)],
    [al(4), ll(5)],
  ],
}
const PROGRAMMA_NUOVO = { id: '2026-12-corsa-graduale', inizio: '2026-12-21' }
/** Poi niente programma fisso: i km si adattano a com'è andata l'ultima corsa (vedi corsa/adattiva). */
const CORSA_ADATTIVA = '2026-12-corsa-adattiva'

/** Fuori dal programma: la corsa del mercoledì facile e quella del venerdì lunga. */
function corseDelPiano(g: GiornoPiano[], facile: number, lunga: number): GiornoPiano[] {
  let k = 0
  return g.map((x) => {
    if (x.tipo !== 'corsa') return x
    const lungo = k++ > 0
    return { ...x, nome: lungo ? 'Corsa lunga' : 'Corsa facile', corsa: { tipo: lungo ? 'lunga' : 'facile', km: lungo ? lunga : facile } }
  })
}

export function cambiaGiorno(p: Piano, giorno: string[], togli: string, metti: VocePiano[]): Piano {
  const giorni = (g: GiornoPiano[]) =>
    g.map((x) => (giorno.every((id) => x.esercizi.some((v) => v.esercizio === id)) ? { ...x, esercizi: x.esercizi.flatMap((v) => (v.esercizio === togli ? metti : [v])) } : x))
  return { ...p, giorni: giorni(p.giorni), ...(p.prossimo ? { prossimo: { ...p.prossimo, giorni: giorni(p.prossimo.giorni) } } : {}) }
}

/** Con «zavorra» cambia solo le voci che hanno dei kg nel piano, e i kg restano. */
export function sostituisci(p: Piano, da: string, a: string, zavorra = false): Piano {
  const giorni = (g: GiornoPiano[]) =>
    g.map((x) => ({
      ...x,
      esercizi: x.esercizi.map((v) => {
        if (v.esercizio !== da) return v
        if (zavorra) return v.kg ? { ...v, esercizio: a } : v
        const { kg: _kg, ...resto } = v
        return { ...resto, esercizio: a }
      }),
    }))
  return { ...p, giorni: giorni(p.giorni), ...(p.prossimo ? { prossimo: { ...p.prossimo, giorni: giorni(p.prossimo.giorni) } } : {}) }
}

/**
 * La seduta con i dip zavorrati aveva tre spinte e niente per la parte dietro delle spalle:
 * al posto delle croci il face pull, 3×15 leggero. Se le croci non ci sono più (cambio tuo) non tocca nulla.
 */
export function conFacePull(p: Piano): Piano {
  const giorni = (g: GiornoPiano[]) =>
    g.map((x) => (x.esercizi.some((v) => v.esercizio === 'dip-zavorrati') && !x.esercizi.some((v) => v.esercizio === 'face-pull') ? { ...x, esercizi: x.esercizi.map((v) => (v.esercizio === 'croci' ? { esercizio: 'face-pull', serie: 3, rip: 15, recupero: 60 } : v)) } : x))
  return { ...p, giorni: giorni(p.giorni), ...(p.prossimo ? { prossimo: { ...p.prossimo, giorni: giorni(p.prossimo.giorni) } } : {}) }
}

const CORSA_3_5 = '2026-12-corsa-3-5'
const SETTIMANA_14_DIC = '2026-12-settimana-14'
const RIPRISTINA_19_DIC = '2026-12-ripristina-19'
const PIANO_CIBO = '2026-12-piano-cibo'
const PIANO_CIBO_GIORNI = '2026-12-piano-cibo-giorni'
const GOBLET_21 = '2026-12-21-goblet'
const MERENDA_21 = '2026-12-21-merenda-leggera'
const PRANZO_22 = '2026-12-22-pranzo-scuola'
const GOBLET_DOPO_GAMBE = '2026-12-21-goblet-dopo-gambe'
const PASTI_21_22 = '2026-12-21-pasti-veri'
const CORSA_23 = '2026-12-23-corsa-riferimento'
const PAUSA_NATALE = '2026-12-24-pausa-festivita'
const CIBO_NATALE = '2026-12-25-cibo-libero'
const SETTIMANA_28 = '2026-12-28-tre-corse'
const INIZIO_LEGGERO = '2026-12-28-inizio-leggero'
const SETTIMANA_NORMALE = '2026-12-28-settimana-normale'
const TRE_LENTE = '2026-12-28-corse-lente'
const PROTEINE_WHEY = '2026-12-29-proteine-whey'
const SETTIMANA_29 = '2026-12-29-giorni-in-ordine'
const PIADINA_26 = '2026-12-26-piadina-pollo'
const CIBO_28 = '2026-12-28-cibo-nuovi-giorni'
const SABATO_LEGGERO = '2027-01-02-palestra-leggera'
const PASTI_RILETTI = '2027-01-01-pasti-riletti'
const FACE_PULL = '2027-01-02-face-pull'
const LEG_CURL_IN_FONDO = '2027-01-02-leg-curl-in-fondo'
const STACCO_2 = '2027-01-02-stacco-rumeno'
const GAMBE_CORSA = '2027-01-02-gambe-dopo-corsa'
const PESO_MESE = '2027-01-02-peso-fine-mese'
const DUE_GIORNI = '2026-12-28-due-palestra'
const DOMENICA_27 = '2026-12-27-zavorrati'
const PIANO_RITROVATO = '2026-12-25-piano-ritrovato'
const NOTA_23 = 'Punto di partenza da ricordare: 3,26 km in 27:16, passo 8:22/km. Ero stanco dai carichi alzati lunedì; primo km lento, secondo più veloce, terzo normale, poi 250 m in più per uscire dalla zona di comfort.'

/**
 * La settimana dal 14 dicembre come l'hai fatta davvero: le ripetute di mercoledì 16 saltate (riposo)
 * e l'allenamento di domenica 20 fatto sabato 19 (domenica riposo). Solo se non l'hai già cambiata tu.
 */
export async function settimanaDel14(p: Piano): Promise<Piano> {
  let dopo = p
  const libero = (d: string) => p.cambi?.[d] === undefined
  if (libero('2026-12-19') && libero('2026-12-20') && giornoDelPiano(p, '2026-12-19').tipo === 'riposo' && giornoDelPiano(p, '2026-12-20').tipo === 'palestra')
    dopo = scambia(dopo, '2026-12-19', '2026-12-20')
  if (libero('2026-12-16') && giornoDelPiano(p, '2026-12-16').tipo === 'corsa' && !(await db.corse.where('data').equals('2026-12-16').count()))
    dopo = conCambio(dopo, { '2026-12-16': RIPOSO })
  return dopo
}

/**
 * Sabato 19 dicembre rimesso com'era: un tocco per sbaglio l'aveva fatto diventare riposo.
 * Sabato torna l'allenamento di domenica (quello che hai fatto), domenica 20 riposo, mercoledì 16 riposo;
 * un altro giorno della settimana che avesse preso l'allenamento della domenica torna come da piano.
 */
export function ripristina19(p: Piano): Piano {
  const DOMENICA = 6
  const cambi: Record<string, number | null> = {}
  for (const d of ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'])
    if (fonteDelGiorno(p, d) === DOMENICA) cambi[d] = d === '2026-12-16' ? RIPOSO : null
  if (fonteDelGiorno(p, '2026-12-19') !== DOMENICA) Object.assign(cambi, { '2026-12-19': DOMENICA, '2026-12-20': RIPOSO })
  return Object.keys(cambi).length ? conCambio(p, cambi) : p
}

/** Sabato 2 gennaio, solo quel giorno: stacco rumeno al posto del leg curl (le serie di leg curl già segnate restano). */
export function conStaccoSabato(p: Piano): Piano {
  const data = '2027-01-02'
  if (giornoDelPiano(p, data).esercizi.some((v) => v.esercizio === 'stacco')) return p
  return { ...p, alPosto: { ...p.alPosto, [data]: { 'leg-curl': { esercizio: 'stacco', serie: 3, rip: 10, recupero: 120, fisse: true } } } }
}

/** Sabato 2 gennaio, solo quel giorno: 3 serie di squat con la kettlebell in più e il leg curl per ultimo. */
export function conLegCurlInFondo(p: Piano): Piano {
  const data = '2027-01-02'
  const gia = giornoDelPiano(p, data).esercizi.some((v) => v.esercizio === 'goblet-squat')
  const dopo = gia ? p : conAggiunta(p, data, { esercizio: 'goblet-squat', serie: 3, rip: 10, recupero: 90, kg: 14, fisse: true })
  return { ...dopo, inFondo: { ...dopo.inFondo, [data]: ['leg-curl'] } }
}

/**
 * Vigilia e Natale 2026: palestre chiuse, pausa festività. Si riprende sabato 26 con la corsa
 * (se è ancora di venerdì 25 si sposta lì) e domenica 27 con la palestra, come da piano.
 */
export function pausaNatale(p: Piano): Piano {
  const cambi: Record<string, number | null> = { '2026-12-24': RIPOSO, '2026-12-25': RIPOSO }
  if (giornoDelPiano(p, '2026-12-26').tipo !== 'corsa') {
    const corsa = giornoDelPiano(p, '2026-12-25').tipo === 'corsa' ? fonteDelGiorno(p, '2026-12-25') : p.giorni.map((g) => g.tipo).lastIndexOf('corsa')
    if (corsa >= 0) cambi['2026-12-26'] = corsa
  }
  if (giornoDelPiano(p, '2026-12-27').tipo !== 'palestra' && p.giorni[6].tipo === 'palestra') cambi['2026-12-27'] = null
  return { ...conCambio(p, cambi), pause: { ...p.pause, '2026-12-24': 'Pausa festività', '2026-12-25': 'Pausa festività' } }
}

export async function applicaSostituzioni(): Promise<void> {
  if (ROSA) return // sono i cambi del piano di Paolo
  try {
    // tutto insieme o niente: se l'app si chiude a metà non resta un piano cambiato solo in parte
    const ricostruito = await db.transaction('rw', db.meta, db.corse, cambiaTutto)
    if (ricostruito) await cediAlBackup()
  } catch {
    /* se non riesce ci riprova alla prossima apertura */
  }
}

/** I cambi ancora da fare; dice se il piano è stato rimesso da capo. */
async function cambiaTutto(): Promise<boolean> {
  let fatte = await leggiMeta<string[]>('sostituzioni', [])
  // app vuota (rimessa nella Home, dati persi) o ancora col piano d'esempio: si parte dal piano di Paolo
  const salvato = (await db.meta.get('piano'))?.valore as Piano | undefined
  const ricostruito = !salvato || (!fatte.includes(PIANO_RITROVATO) && pianoDiEsempio(salvato))
  if (ricostruito) {
    await scriviMeta('piano', pianoDiPartenza())
    fatte = fatte.filter((id) => id !== PAUSA_NATALE && id !== SETTIMANA_28 && id !== DOMENICA_27)
  }
  const daFare = SOSTITUZIONI.filter((s) => !fatte.includes(s.id))
  const giorniDaFare = CAMBI_GIORNO.filter((c) => !fatte.includes(c.id))
  const corsa = !fatte.includes(PROGRAMMA_NUOVO.id)
  const adattiva = !fatte.includes(CORSA_ADATTIVA)
  const treEMezzo = !fatte.includes(CORSA_3_5)
  const settimana = !fatte.includes(SETTIMANA_14_DIC)
  const sabato = !fatte.includes(RIPRISTINA_19_DIC)
  const cibo = !fatte.includes(PIANO_CIBO)
  const ciboGiorni = !fatte.includes(PIANO_CIBO_GIORNI)
  const goblet = !fatte.includes(GOBLET_21)
  const merenda = !fatte.includes(MERENDA_21)
  const pranzo22 = !fatte.includes(PRANZO_22)
  const gobletSu = !fatte.includes(GOBLET_DOPO_GAMBE)
  const pasti2122 = !fatte.includes(PASTI_21_22)
  const corsa23 = !fatte.includes(CORSA_23)
  const natale = !fatte.includes(PAUSA_NATALE)
  const ciboNatale = !fatte.includes(CIBO_NATALE)
  const tre = !fatte.includes(SETTIMANA_28)
  const dueGiorni = ricostruito || !fatte.includes(DUE_GIORNI)
  const domenica = ricostruito || !fatte.includes(DOMENICA_27)
  const normale = ricostruito || !fatte.includes(SETTIMANA_NORMALE)
  const ordine = ricostruito || !fatte.includes(SETTIMANA_29)
  const sabato2 = ricostruito || !fatte.includes(SABATO_LEGGERO)
  const facePull = ricostruito || !fatte.includes(FACE_PULL)
  const legCurl = ricostruito || !fatte.includes(LEG_CURL_IN_FONDO)
  const stacco = ricostruito || !fatte.includes(STACCO_2)
  const gambe = ricostruito || !fatte.includes(GAMBE_CORSA)
  const pesoMese = !fatte.includes(PESO_MESE)
  const lente = ricostruito || !fatte.includes(TRE_LENTE)
  const leggero = ricostruito || !fatte.includes(INIZIO_LEGGERO)
  const piadina = !fatte.includes(PIADINA_26)
  const proteine = !fatte.includes(PROTEINE_WHEY)
  const cibo28 = !fatte.includes(CIBO_28)
  const riletti = !fatte.includes(PASTI_RILETTI)
  if (!daFare.length && !giorniDaFare.length && !corsa && !adattiva && !treEMezzo && !settimana && !sabato && !cibo && !ciboGiorni && !goblet && !merenda && !pranzo22 && !gobletSu && !pasti2122 && !corsa23 && !natale && !ciboNatale && !tre && !cibo28 && !riletti && !piadina && !leggero && !normale && !lente && !ordine && !sabato2 && !facePull && !legCurl && !stacco && !gambe && !pesoMese && !proteine && !dueGiorni && !domenica && fatte.includes(PIANO_RITROVATO)) return false
  // dicembre 2026: la prossima corsa da 3,5 km (non 4)
  if (treEMezzo) await scriviMeta('corsa-km-scelti', { data: '2026-12-18', km: 3.5 })
  // il piano alimentare di Paolo, da lunedì 21 dicembre (solo se non ne ha già messo uno)
  if (cibo && !(await db.meta.get('piano-cibo'))) await scriviMeta('piano-cibo', PIANO_CIBO_PAOLO)
  // il piano alimentare rimesso sui giorni giusti della settimana di allenamento (tiene gli eventuali cambi)
  if (ciboGiorni) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (!c || c.inizio === PIANO_CIBO_PAOLO.inizio) await scriviMeta('piano-cibo', { ...PIANO_CIBO_PAOLO, ...(c?.cambi ? { cambi: c.cambi } : {}) })
  }
  // lunedì 21 dicembre lavora alle 18: merenda leggera, solo quel giorno
  if (merenda) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (c) await scriviMeta('piano-cibo', cambiaPasto(c, '2026-12-21', 'merenda', ['3 gallette di riso con 20 g di burro d’arachidi'], false))
  }
  // martedì 22 a scuola: a pranzo il riso giallo con gamberetti e zucchine (scambiato col pranzo di venerdì 25)
  if (pranzo22) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (c && !pastiDelPiano(c, '2026-12-22')?.pranzo?.some((x) => /zafferano/i.test(x))) await scriviMeta('piano-cibo', scambiaPasto(c, '2026-12-22', '2026-12-25', 'pranzo'))
  }
  // la corsa di mercoledì 23: 3,26 km in 27:16 (8:22/km), da ricordare per vedere i progressi
  if (corsa23) {
    const minuti = 27 + 16 / 60
    const gia = (await db.corse.where('data').equals('2026-12-23').toArray()).sort((a, b) => b.km - a.km)[0]
    if (gia) await db.corse.put({ ...gia, km: 3.26, minuti, note: gia.note ? `${gia.note} ${NOTA_23}` : NOTA_23 })
    else await db.corse.put({ id: CORSA_RIFERIMENTO, data: '2026-12-23', km: 3.26, minuti, tipo: 'facile', sensazione: 'medio', fatica: 6, fonte: 'manuale', note: NOTA_23 })
  }
  // lunedì 21 com'è andato davvero (pranzo riso giallo col pollo, cena hamburger) e martedì 22 sera la piadina col pollo
  if (pasti2122) {
    let c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (c) {
      c = cambiaPasto(c, '2026-12-21', 'pranzo', ['Riso allo zafferano 90 g, zucchine, petto di pollo 150 g'], false)
      c = cambiaPasto(c, '2026-12-21', 'cena', ['Hamburger di scottona 150 g, pane da hamburger, insalata, pomodori, 1 cucchiaino di maionese'], false)
      c = cambiaPasto(c, '2026-12-22', 'pranzo', ['Riso allo zafferano 90 g, zucchine, gamberetti 150 g'], false)
      c = cambiaPasto(c, '2026-12-22', 'cena', ['Piadina con pollo a straccetti 120 g, insalata e pomodori'], false)
      await scriviMeta('piano-cibo', c)
    }
  }
  // il giorno di Natale niente piano alimentare (la vigilia sì): giorno vuoto, non conta come non rispettato
  if (ciboNatale) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (c) await scriviMeta('piano-cibo', { ...c, cambi: { ...c.cambi, '2026-12-25': {} } })
  }
  // dal 28 dicembre i pasti seguono i nuovi giorni; piadina sempre col pollo e niente poké fisso
  let ciboSpostato = false
  if (cibo28) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    // un piano alimentare diverso, messo da te, non si tocca
    if (c?.etichette && c.prima?.al !== CIBO_DAL) await scriviMeta('piano-cibo', conCibo28(c, giorno()))
    ciboSpostato = !!c
  }
  // sabato 26: a pranzo la piadina col pollo invece della pasta
  if (piadina) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (c) await scriviMeta('piano-cibo', piadina26(c))
  }
  // i pasti della settimana riletti giorno per giorno: valgono anche per le settimane dopo
  let pastiRiletti = false
  if (riletti) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    // solo sul piano dal 28: uno diverso, messo da te, non si tocca
    if (c?.prima?.al === CIBO_DAL) await scriviMeta('piano-cibo', conPastiRiletti(c))
    pastiRiletti = !!c
  }
  // ci si pesa una volta al mese, non più ogni settimana: cambia solo quella regola
  if (pesoMese) {
    const c = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    if (c?.note) await scriviMeta('piano-cibo', { ...c, note: c.note.map((n) => (n.startsWith('Peso: una volta a settimana') ? NOTA_PESO : n)) })
  }
  // le proteine tra gli integratori, «quando serve»: se la lista non è mai stata cambiata ci sono già
  if (proteine) {
    const l = await leggiMeta<Integratore[] | null>('integratori-lista', null)
    if (l) await scriviMeta('integratori-lista', conProteine(l))
  }
  const piano = (await db.meta.get('piano'))?.valore as Piano | undefined
  if (piano) {
    let dopo = daFare.reduce((p, s) => sostituisci(p, s.da, s.a, s.zavorra), piano)
    dopo = giorniDaFare.reduce((p, c) => cambiaGiorno(p, c.giorno, c.togli, c.metti), dopo)
    if (corsa) {
      dopo = { ...dopo, giorni: corseDelPiano(dopo.giorni, 3, 3.5), ...(dopo.prossimo ? { prossimo: { ...dopo.prossimo, giorni: corseDelPiano(dopo.prossimo.giorni, 4, 5) } } : {}) }
      await scriviMeta('programma-corsa', { id: CORSA_GRADUALE.id, inizio: PROGRAMMA_NUOVO.inizio, programma: CORSA_GRADUALE })
    }
    if (adattiva) {
      // via il programma graduale (se c'è); il piano tiene solo i km da cui partire la prima volta
      const attivo = await leggiMeta<{ id: string } | null>('programma-corsa', null)
      if (attivo?.id === CORSA_GRADUALE.id) await scriviMeta('programma-corsa', null)
      dopo = { ...dopo, ...(dopo.prossimo ? { prossimo: { ...dopo.prossimo, giorni: corseDelPiano(dopo.prossimo.giorni, 3, 3.5) } } : {}) }
    }
    if (settimana) dopo = await settimanaDel14(dopo)
    if (sabato) dopo = ripristina19(dopo)
    // lunedì 21 dicembre, solo per oggi: goblet squat con la kettlebell da 14 kg, 3×10
    if (goblet && !dopo.aggiunte?.['2026-12-21']?.some((v) => v.esercizio === 'goblet-squat'))
      dopo = conAggiunta(dopo, '2026-12-21', { esercizio: 'goblet-squat', serie: 3, rip: 10, recupero: 90, kg: 14 })
    // il goblet squat di lunedì 21 subito dopo gli esercizi di gambe, non in fondo dopo gli addominali
    if (gobletSu) {
      const base = giornoDelPiano({ ...dopo, aggiunte: {} }, '2026-12-21')
      const qui = (dopo.aggiunte?.['2026-12-21'] ?? []).map((v) => (v.dopo === undefined ? { ...v, dopo: dopoStessoGruppo(base, v.esercizio) } : v))
      if (qui.length) dopo = { ...dopo, aggiunte: { ...dopo.aggiunte, '2026-12-21': qui } }
    }
    if (natale) dopo = pausaNatale(dopo)
    // dal 28 dicembre 3 corse e 2 palestra; un programma di corsa attivo coprirebbe i km nuovi: si mette da parte
    if (tre) {
      dopo = conSettimana28(dopo)
      const attivo = await leggiMeta<unknown>('programma-corsa', null)
      if (attivo) {
        await scriviMeta('programma-corsa-prima', attivo)
        await scriviMeta('programma-corsa', null)
      }
    }
    // i due giorni di palestra per crescere: gambe col corpo libero, solo un richiamo con gli zavorrati
    if (dueGiorni) dopo = conDueGiorni(dopo)
    if (domenica) dopo = domenicaZavorrati(dopo)
    if (leggero) dopo = conInizioLeggero(dopo)
    if (lente) dopo = conTreCorseLente(dopo)
    if (normale) {
      dopo = conSettimanaNormale(dopo)
      // nemmeno il rientro automatico alleggerisce questi giorni
      const saltati = await leggiMeta<string[]>('rientro-saltati', [])
      await scriviMeta('rientro-saltati', [...new Set([...saltati, ...GIORNI_NORMALI])])
    }
    if (ordine) dopo = conSettimana29(dopo)
    if (sabato2) {
      dopo = conSabatoLeggero(dopo)
      // sabato 2 i pesi si abbassano; gli altri giorni di quella settimana restano normali
      const saltati = await leggiMeta<string[]>('rientro-saltati', [])
      await scriviMeta('rientro-saltati', [...new Set([...saltati, ...GIORNI_NORMALI])].filter((x) => x !== '2027-01-02'))
    }
    // più lavoro dietro le spalle: le croci diventano face pull (sabato 2 resta com'è)
    if (facePull) dopo = conFacePull(dopo)
    if (legCurl) dopo = conLegCurlInFondo(dopo)
    if (stacco) dopo = conStaccoSabato(dopo)
    if (gambe) dopo = conGambeDopoCorsa(dopo)
    await scriviMeta('piano', dopo)
  }
  await scriviMeta('sostituzioni', [...fatte, ...daFare.map((s) => s.id), ...giorniDaFare.map((c) => c.id), ...(corsa ? [PROGRAMMA_NUOVO.id] : []), ...(adattiva ? [CORSA_ADATTIVA] : []), ...(treEMezzo ? [CORSA_3_5] : []), ...(settimana ? [SETTIMANA_14_DIC] : []), ...(sabato ? [RIPRISTINA_19_DIC] : []), ...(cibo ? [PIANO_CIBO] : []), ...(ciboGiorni ? [PIANO_CIBO_GIORNI] : []), ...(goblet ? [GOBLET_21] : []), ...(merenda ? [MERENDA_21] : []), ...(pranzo22 ? [PRANZO_22] : []), ...(gobletSu ? [GOBLET_DOPO_GAMBE] : []), ...(pasti2122 ? [PASTI_21_22] : []), ...(corsa23 ? [CORSA_23] : []), ...(natale ? [PAUSA_NATALE] : []), ...(ciboNatale ? [CIBO_NATALE] : []), ...(tre && piano ? [SETTIMANA_28] : []), ...(ciboSpostato ? [CIBO_28] : []), ...(pastiRiletti ? [PASTI_RILETTI] : []), ...(piadina ? [PIADINA_26] : []), ...(proteine ? [PROTEINE_WHEY] : []), ...(leggero && piano ? [INIZIO_LEGGERO] : []), ...(normale && piano ? [SETTIMANA_NORMALE] : []), ...(lente && piano ? [TRE_LENTE] : []), ...(ordine && piano ? [SETTIMANA_29] : []), ...(sabato2 && piano ? [SABATO_LEGGERO] : []), ...(facePull && piano ? [FACE_PULL] : []), ...(legCurl && piano ? [LEG_CURL_IN_FONDO] : []), ...(stacco && piano ? [STACCO_2] : []), ...(gambe && piano ? [GAMBE_CORSA] : []), ...(pesoMese ? [PESO_MESE] : []), ...(dueGiorni && (piano || ricostruito) ? [DUE_GIORNI] : []), ...(domenica && piano ? [DOMENICA_27] : []), ...(fatte.includes(PIANO_RITROVATO) ? [] : [PIANO_RITROVATO])])
  return ricostruito
}
