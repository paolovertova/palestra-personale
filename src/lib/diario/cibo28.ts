import type { Pasti } from './diario'
import { cambiaPasto, pastiDelPiano, type PianoCibo } from './pianoCibo'

/** Dal 28 dicembre 2026 il piano alimentare segue la settimana con 3 corse e 2 palestra. */
export const CIBO_DAL = '2026-12-28'
const PIADINA_POLLO = 'Piadina con pollo a straccetti 120 g, insalata e pomodori'
const PRANZO_SENZA_POKE = 'Pasta 100 g al pomodoro con 2 scatolette di tonno'
const GRANOLA = ' + 30 g di granola'

/** La piadina con la bresaola diventa sempre quella col pollo a straccetti. */
const colPollo = (g: Pasti): Pasti => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v?.map((x) => (/piadina.*bresaola/i.test(x) ? PIADINA_POLLO : x))]))
/** Il poké non è più fisso: resta tra le idee, da scegliere quando capita. */
const senzaPoke = (g: Pasti): Pasti => (g.pranzo?.some((x) => /pok[eé]/i.test(x)) ? { ...g, pranzo: [PRANZO_SENZA_POKE] } : g)
/** L'hamburger passa dal mercoledì al lunedì: si aggiorna anche chi lo nomina. */
const hamburger = (g: Pasti): Pasti => (g.cena ? { ...g, cena: g.cena.map((x) => x.replace('Hamburger come mercoledì', 'Hamburger come lunedì')) } : g)
/** La granola a colazione solo nei giorni di allenamento. */
const granola = (g: Pasti, si: boolean): Pasti => {
  if (!g.colazione?.length || g.colazione.some((x) => /granola/i.test(x)) === si) return g
  return { ...g, colazione: si ? [...g.colazione.slice(0, -1), g.colazione[g.colazione.length - 1] + GRANOLA] : g.colazione.map((x) => x.replace(GRANOLA, '')) }
}

/**
 * I pasti passano ai nuovi giorni di corsa, palestra e riposo; restano al loro posto il pasto libero
 * del sabato sera e il pranzo in famiglia della domenica. La settimana prima del 28 resta com'era.
 * `oggi`: i pasti già passati, cambiati a mano, non si toccano.
 */
export function conCibo28(p: PianoCibo, oggi: string): PianoCibo {
  const prima = p.giorni.map(colPollo)
  // lun corsa, mar palestra, mer riposo, gio corsa, ven palestra, sab corsa, dom riposo ← da quale giorno di prima
  const giorni = [2, 0, 1, 4, 3, 5, 6].map((da, i) => granola(hamburger(senzaPoke(prima[da] ?? {})), i !== 2 && i !== 6))
  const idee = p.idee && Object.fromEntries(Object.entries(p.idee).map(([k, v]) => [k, v?.filter((x) => !/piadina.*bresaola/i.test(x))]))
  return {
    ...p,
    giorni,
    etichette: ['corsa', 'palestra', 'riposo', 'corsa', 'palestra', 'corsa', 'riposo'],
    prima: { al: CIBO_DAL, giorni: prima, ...(p.etichette ? { etichette: p.etichette } : {}) },
    ...(p.cambi ? { cambi: Object.fromEntries(Object.entries(p.cambi).map(([d, g]) => [d, d >= oggi ? colPollo(g) : g])) } : {}),
    ...(idee ? { idee } : {}),
  }
}

/** Sabato 26 dicembre, solo quel giorno: la piadina col pollo al posto della pasta. Un pasto già cambiato da te non si tocca. */
export function piadina26(p: PianoCibo): PianoCibo {
  const pasti = pastiDelPiano(p, '2026-12-26')
  const quale = (['pranzo', 'cena'] as const).find((k) => pasti?.[k]?.some((x) => /pasta/i.test(x)))
  return quale ? cambiaPasto(p, '2026-12-26', quale, [PIADINA_POLLO], false) : p
}

/**
 * La settimana riletta con Paolo il 1° gennaio, giorno per giorno: via quello che non mangia mai (frittata, pasta col tonno,
 * pasta col pollo), la carne col riso bollito sempre impanata. Vale da mercoledì 30 e per tutte le settimane dopo.
 */
const RISO_IMPANATA = 'Riso bollito 80 g, carne impanata 150 g, insalata'
const PASTA_GAMBERETTI = 'Pasta 100 g con gamberetti 150 g (circa 20) e panna 50 ml'
const RILETTI: [string, 'pranzo' | 'cena', string][] = [
  ['2026-12-30', 'pranzo', RISO_IMPANATA],
  ['2026-12-30', 'cena', 'Petto di pollo 150 g alla piastra, patate 200 g, insalata'],
  ['2026-12-31', 'cena', RISO_IMPANATA],
  ['2027-01-01', 'pranzo', PASTA_GAMBERETTI],
  ['2027-01-02', 'pranzo', PIADINA_POLLO],
  ['2027-01-03', 'cena', 'Hamburger di scottona 150 g, pane da hamburger, insalata, pomodori, 1 cucchiaino di maionese'],
]
export function conPastiRiletti(p: PianoCibo): PianoCibo {
  const dopo = RILETTI.reduce((q, [data, pasto, cosa]) => cambiaPasto(q, data, pasto, [cosa], true), p)
  const idee = p.idee && Object.fromEntries(Object.entries(p.idee).map(([k, v]) => [k, v?.filter((x) => !/^(pasta.*tonno|frittata)/i.test(x)).map((x) => (/^riso bollito.*carne 150/i.test(x) ? RISO_IMPANATA : x))]))
  // pranzo e merenda di venerdì 1, solo quel giorno
  const oggi = cambiaPasto({ ...dopo, ...(idee ? { idee } : {}) }, '2027-01-01', 'pranzo', ['Pasta rossa 100 g con gamberetti e panna, 1 mandarino'], false)
  return cambiaPasto(oggi, '2027-01-01', 'merenda', ['1 misurino di proteine (25 g) con 200 ml di latte, 1 mandarino'], false)
}
