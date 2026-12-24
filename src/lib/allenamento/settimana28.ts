import type { GiornoPiano, Piano, VocePiano } from './piano'

/**
 * Dal 28 dicembre 2026: 3 corse e 2 palestra, coi km ripartiti da quelli di adesso
 * (2 km facili, ripetute brevi, 3,5 km lenti). Decisa con Paolo il 24 dicembre.
 */
export const DAL_28 = '2026-12-28'

const v = (esercizio: string, serie: number, rip: number, recupero = 90): VocePiano => ({ esercizio, serie, rip, recupero })
const RIPOSO: GiornoPiano = { tipo: 'riposo', nome: 'Riposo', esercizi: [] }
const LENTA = '5 minuti di camminata, poi corri a 8:15-8:45 al km riuscendo a parlare. Alla fine altri 5 minuti di camminata.'

export const GIORNI_28: GiornoPiano[] = [
  { tipo: 'corsa', nome: 'Corsa facile', esercizi: [], corsa: { tipo: 'facile', km: 2, dal: DAL_28, testo: LENTA } },
  {
    tipo: 'palestra',
    nome: 'Trazioni e dip zavorrati, gambe, braccia',
    esercizi: [v('trazioni-zavorrate', 4, 4, 150), v('dip-zavorrati', 4, 5, 150), v('rem', 3, 10), v('leg', 3, 10, 150), v('leg-curl', 3, 12), v('curl', 3, 10), v('push', 3, 12)],
  },
  RIPOSO,
  {
    tipo: 'corsa',
    nome: 'Ripetute',
    esercizi: [],
    corsa: { tipo: 'ripetute', km: 2.5, testo: '800 m lenti, poi 4 × 300 m a circa 7:15-7:30 al km con 2 minuti di camminata tra uno e l’altro, infine 500 m lenti.' },
  },
  {
    tipo: 'palestra',
    nome: 'Trazioni e dip a corpo libero, petto, spalle',
    esercizi: [v('trazioni', 4, 5, 150), v('dip', 4, 7, 150), v('panca-manubri', 4, 8, 150), v('croci', 3, 12), v('alzate-cavo', 3, 12), v('curl-martello', 3, 10), v('plank-laterale', 2, 30)],
  },
  { tipo: 'corsa', nome: 'Corsa lunga', esercizi: [], corsa: { tipo: 'lunga', km: 3.5, dal: DAL_28, testo: LENTA } },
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
