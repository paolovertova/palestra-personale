import { conCambio, RIPOSO as FERMO, type GiornoPiano, type Piano, type VocePiano } from './piano'

/**
 * Dal 28 dicembre 2026: 3 corse e 2 palestra, coi km ripartiti da quelli di adesso
 * (2 km, 3,25 km e la lunga da 3,75 km, tutte lente: le ripetute più avanti, con più km nelle gambe).
 */
export const DAL_28 = '2026-12-28'

const v = (esercizio: string, serie: number, rip: number, recupero = 90): VocePiano => ({ esercizio, serie, rip, recupero })
const RIPOSO: GiornoPiano = { tipo: 'riposo', nome: 'Riposo', esercizi: [] }
const LENTA = '5 minuti di camminata, poi corri a 8:15-8:45 al km riuscendo a parlare. Alla fine altri 5 minuti di camminata.'

/**
 * I due giorni di palestra per crescere, decisi con Paolo il 25 dicembre: le gambe (leg press, goblet squat e affondi) stanno
 * nel giorno a corpo libero, prima del riposo; con gli zavorrati solo un richiamo, perché sabato c'è la corsa lunga.
 */
const MARTEDI: GiornoPiano = {
  tipo: 'palestra',
  nome: 'Trazioni e dip a corpo libero, petto, gambe',
  esercizi: [v('trazioni', 4, 6, 150), v('dip', 4, 8, 150), v('leg', 3, 10, 150), v('panca-manubri', 3, 8, 150), { ...v('goblet-squat', 3, 10), kg: 14 }, v('affondi', 2, 8), v('alzate-cavo', 3, 12), v('curl-martello', 3, 10)],
}
const VENERDI: GiornoPiano = {
  tipo: 'palestra',
  nome: 'Trazioni e dip zavorrati, schiena, braccia',
  esercizi: [v('trazioni-zavorrate', 4, 5, 150), v('dip-zavorrati', 4, 6, 150), v('rem', 3, 10), v('leg-curl', 3, 12), v('croci', 3, 12), v('curl', 3, 10), v('push', 3, 12), v('plank-laterale', 2, 30)],
}

/** Le tre corse, tutte tranquille per costruire la base (decise con Paolo il 27 dicembre): 2 e 3,25 km fissi, cresce solo la lunga. */
const LUNEDI: GiornoPiano = { tipo: 'corsa', nome: 'Corsa facile', esercizi: [], corsa: { tipo: 'facile', km: 2, dal: DAL_28, testo: LENTA, fissa: true } }
const GIOVEDI: GiornoPiano = { tipo: 'corsa', nome: 'Corsa media', esercizi: [], corsa: { tipo: 'facile', km: 3.25, dal: DAL_28, testo: LENTA, fissa: true } }
const SABATO: GiornoPiano = { tipo: 'corsa', nome: 'Corsa lunga', esercizi: [], corsa: { tipo: 'lunga', km: 3.75, dal: DAL_28, testo: LENTA } }

/** Le gambe dopo le due corse brevi, a corpo libero: il lunedì poco (il giorno dopo ci sono leg press e squat), il giovedì di più. */
const GAMBE: Record<number, VocePiano[]> = {
  0: [v('ponte-glutei', 2, 12, 45), v('alzate-fianco', 2, 12, 45), v('polpacci-libero', 2, 15, 45)],
  3: [v('sedia-muro', 2, 30, 45), v('ponte-una-gamba', 2, 8, 45), v('gradino', 2, 8, 45), v('polpacci-piegati', 2, 15, 45)],
}
/** Aggiunge la mini scheda di gambe alle corse di lunedì e giovedì; mai alla lunga. */
export function conGambeDopoCorsa(p: Piano): Piano {
  const metti = (giorni: GiornoPiano[]) => giorni.map((g, i) => (GAMBE[i] && g.tipo === 'corsa' && g.corsa?.tipo !== 'lunga' && !g.mini ? { ...g, mini: true, esercizi: GAMBE[i] } : g))
  if (p.prossimo?.dal === DAL_28) return { ...p, prossimo: { ...p.prossimo, giorni: metti(p.prossimo.giorni) } }
  return p.prima?.al === DAL_28 ? { ...p, giorni: metti(p.giorni) } : p
}

export const GIORNI_28: GiornoPiano[] = [
  LUNEDI,
  MARTEDI,
  RIPOSO,
  GIOVEDI,
  VENERDI,
  SABATO,
  RIPOSO,
]

/** Mette la settimana nuova al posto della fase prevista; i kg scritti nel piano di prima restano sugli stessi esercizi. */
export function conSettimana28(p: Piano): Piano {
  const kg = new Map<string, number>()
  for (const g of [...(p.prossimo?.giorni ?? []), ...p.giorni]) for (const x of g.esercizi) if (x.kg) kg.set(x.esercizio, x.kg)
  const giorni = GIORNI_28.map((g) => ({ ...g, esercizi: g.esercizi.map((x) => (kg.has(x.esercizio) ? { ...x, kg: kg.get(x.esercizio) } : x)) }))
  // i cambi dal 28 in poi si riferivano alla settimana di prima
  const cambi = Object.fromEntries(Object.entries(p.cambi ?? {}).filter(([d]) => d < DAL_28))
  return {
    ...p,
    cambi,
    prossimo: { dal: DAL_28, nome: '3 corse e 2 palestra', giorni },
    alternative: {
      ...p.alternative,
      '2027-01-01': { nome: 'Capodanno senza palestra', esercizi: [v('trazioni', 4, 5, 150), v('dip', 4, 7, 150), v('piegamenti', 4, 10), v('plank-laterale', 2, 30)], nota: 'Al parco o a casa. Se non hai sbarra e parallele, fai solo piegamenti e plank.', attiva: false },
    },
  }
}

/** Mette i due giorni di palestra nuovi nella fase dal 28 (già iniziata o no). Il resto e i kg già scritti non si toccano. */
export function conDueGiorni(p: Piano): Piano {
  const kg = new Map([...p.giorni, ...(p.prossimo?.giorni ?? [])].flatMap((g) => g.esercizi.flatMap((x): [string, number][] => (x.kg ? [[x.esercizio, x.kg]] : []))))
  const metti = (giorni: GiornoPiano[]) =>
    giorni.map((g, i) => {
      const nuovo = i === 1 ? MARTEDI : i === 4 ? VENERDI : null
      // solo al posto dei due giorni di prima: se li hai cambiati tu restano i tuoi
      if (!nuovo || g.tipo !== 'palestra' || !NOMI_PRIMA.includes(g.nome)) return g
      return { ...nuovo, esercizi: nuovo.esercizi.map((x) => (kg.has(x.esercizio) ? { ...x, kg: kg.get(x.esercizio) } : x)) }
    })
  if (p.prossimo?.dal === DAL_28) return { ...p, prossimo: { ...p.prossimo, giorni: metti(p.prossimo.giorni) } }
  return p.prima?.al === DAL_28 ? { ...p, giorni: metti(p.giorni) } : p
}
const NOMI_PRIMA = ['Trazioni e dip zavorrati, gambe, braccia', 'Trazioni e dip a corpo libero, petto, spalle']

/** Domenica 27 con gli zavorrati, così non è uguale a martedì 29 (solo al posto dell'allenamento provvisorio di pianoPaolo). */
export function domenicaZavorrati(p: Piano): Piano {
  const metti = (giorni: GiornoPiano[]) => giorni.map((g, i) => (i === 6 && g.nome === NOMI_PRIMA[1] ? VENERDI : g))
  if (p.prossimo?.dal === DAL_28) return { ...p, giorni: metti(p.giorni) }
  return p.prima?.al === DAL_28 ? { ...p, prima: { ...p.prima, giorni: metti(p.prima.giorni) } } : p
}

/**
 * La prima settimana dal 28 dicembre si fa leggera (deciso con Paolo il 27): lunedì camminata e mobilità al posto della corsa,
 * giovedì 2 km lenti al posto delle ripetute, palestra e corsa lunga alleggerite. Le corse piene partono il 4 gennaio.
 * I giorni che hai già spostato a mano restano come li hai messi.
 */
export function conInizioLeggero(p: Piano): Piano {
  const speciali: Record<string, GiornoPiano> = {
    '2026-12-28': { tipo: 'mobilita', nome: 'Camminata di 20-30 minuti e mobilità', esercizi: [] },
    '2026-12-31': { tipo: 'corsa', nome: 'Corsa facile', esercizi: [], corsa: { tipo: 'facile', km: 2, dal: DAL_28, testo: `Al posto delle ripetute, solo se ti senti bene: se no, una camminata. ${LENTA}` } },
  }
  return { ...p, leggere: [...(p.leggere ?? []).filter((x) => x !== DAL_28), DAL_28], speciali: { ...speciali, ...p.speciali } }
}

/** Tutta la settimana dal 28 torna normale (deciso con Paolo il 27 sera): via camminata, corsa facile e carichi leggeri. */
export const GIORNI_NORMALI = ['28', '29', '30', '31'].map((d) => `2026-12-${d}`).concat('2027-01-01', '2027-01-02', '2027-01-03')
export function conSettimanaNormale(p: Piano): Piano {
  const speciali = Object.fromEntries(Object.entries(p.speciali ?? {}).filter(([d]) => !GIORNI_NORMALI.includes(d)))
  return { ...p, speciali, leggere: (p.leggere ?? []).filter((x) => x !== DAL_28) }
}

/** Mette le tre corse tranquille nella settimana dal 28 già salvata; un giorno che non è più di corsa resta com'è. */
export function conTreCorseLente(p: Piano): Piano {
  const nuove: Record<number, GiornoPiano> = { 0: LUNEDI, 3: GIOVEDI, 5: SABATO }
  const metti = (giorni: GiornoPiano[]) => giorni.map((g, i) => (nuove[i] && g.tipo === 'corsa' ? nuove[i] : g))
  if (p.prossimo?.dal === DAL_28) return { ...p, prossimo: { ...p.prossimo, giorni: metti(p.prossimo.giorni) } }
  return p.prima?.al === DAL_28 ? { ...p, giorni: metti(p.giorni) } : p
}

/**
 * I giorni dal 29 dicembre al 3 gennaio rimessi in ordine: martedì riposo, giovedì la palestra del martedì,
 * venerdì la corsa facile da 2 km, sabato la palestra del venerdì, domenica riposo. Dal 4 gennaio la settimana tipo.
 */
export const conSettimana29 = (p: Piano): Piano => conCambio(p, { '2026-12-29': FERMO, '2026-12-30': FERMO, '2026-12-31': 1, '2027-01-01': 0, '2027-01-02': 4, '2027-01-03': FERMO })

/** La palestra di sabato 2 gennaio, più leggera: lat machine al posto delle trazioni, dip senza zavorra, pesi abbassati dall'app. */
const SABATO_2: GiornoPiano = {
  tipo: 'palestra',
  nome: 'Palestra leggera',
  esercizi: [v('lat', 4, 10), v('dip', 3, 8, 150), v('rem', 3, 10), v('leg-curl', 3, 12), v('croci', 3, 12), v('curl', 3, 10), v('push', 3, 12), v('plank-laterale', 2, 30)].map((x) => ({ ...x, fisse: true })),
}
/** Giovedì 31 e venerdì 1 riposo, sabato 2 palestra leggera, domenica 3 riposo. Da lunedì 4 la settimana tipo. */
export function conSabatoLeggero(p: Piano): Piano {
  const dopo = conCambio(p, { '2026-12-31': FERMO, '2027-01-01': FERMO, '2027-01-02': null, '2027-01-03': FERMO })
  return { ...dopo, leggere: [...(p.leggere ?? []).filter((x) => x !== DAL_28), DAL_28], speciali: { ...dopo.speciali, '2027-01-02': SABATO_2 } }
}
