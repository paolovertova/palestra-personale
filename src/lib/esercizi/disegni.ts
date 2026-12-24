/**
 * Disegni degli esercizi (partenza e arrivo) presi dalla raccolta libera Everkinetic
 * (github.com/everkinetic/data), licenza CC BY-SA 4.0. Sono nella cartella public/esercizi
 * come <id>-a.svg (partenza) e <id>-b.svg (arrivo), alleggeriti con svgo e con i muscoli
 * colorati (rosso i principali, rosa i secondari) aggiunti sotto le linee come immagine.
 * Camminata laterale, palla medica e alzata al cavo sono disegni della raccolta ritoccati a mano
 * (elastico, palla, cavo aggiunti). Gli esercizi senza disegno usano ancora l'omino generato dal codice.
 */
import { haDuePosizioni } from './figure'

const CON_DISEGNO = new Set<string>([
  'affondi', 'alzate', 'alzate-cavo', 'alzate-posteriori', 'camminata-laterale', 'chest', 'croci', 'crunch', 'curl', 'curl-martello', 'dip', 'goblet-squat', 'french-press', 'hip-thrust', 'lat',
  'leg', 'leg-curl', 'leg-curl-seduto', 'leg-ext', 'leg-raise', 'lento-manubri', 'panca', 'panca-inclinata', 'piegamenti', 'plank', 'plank-laterale',
  'polpacci', 'ponte-glutei', 'palla-medica', 'pulley', 'push', 'rem', 'spalle', 'spinte-inclinate', 'squat', 'stacco', 'step-up', 'trazioni', 'wide-chest',
])

/** Esercizi che usano il disegno di un altro (stesso movimento) */
const STESSO_DISEGNO: Record<string, string> = { 'panca-manubri': 'panca-inclinata', 'trazioni-zavorrate': 'trazioni', 'dip-zavorrati': 'dip' }
const disegnoDi = (id: string) => STESSO_DISEGNO[id] ?? id

/** Esercizi con un solo disegno (solo <id>-b.svg) */
const UNA_POSIZIONE = new Set<string>(['camminata-laterale', 'plank'])

export const CREDITI_DISEGNI = 'Disegni degli esercizi: Everkinetic (everkinetic.com), licenza CC BY-SA 4.0'
export const LICENZA_DISEGNI = 'https://creativecommons.org/licenses/by-sa/4.0/deed.it'

export function haDisegno(id: string | undefined): boolean {
  return !!id && CON_DISEGNO.has(disegnoDi(id))
}

/** Indirizzo del disegno, rispettando la cartella in cui è pubblicata l'app. */
export function urlDisegno(id: string, posizione: 'A' | 'B'): string {
  return `${import.meta.env.BASE_URL}esercizi/${disegnoDi(id)}-${posizione === 'A' ? 'a' : 'b'}.svg`
}

/** Se l'esercizio va mostrato con due figure (partenza e arrivo) o con una sola. */
export function duePosizioni(id: string | undefined, modello: string | undefined): boolean {
  if (haDisegno(id)) return !UNA_POSIZIONE.has(disegnoDi(id!))
  return haDuePosizioni(modello)
}
