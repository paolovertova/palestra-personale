/**
 * Disegni degli esercizi (partenza e arrivo) presi dalla raccolta libera Everkinetic
 * (github.com/everkinetic/data), licenza CC BY-SA 4.0. Sono nella cartella public/esercizi
 * come <id>-a.svg (partenza) e <id>-b.svg (arrivo), alleggeriti con svgo e con i muscoli
 * colorati (rosso i principali, rosa i secondari) aggiunti sotto le linee come immagine.
 * Gli esercizi senza disegno usano ancora l'omino generato dal codice.
 */
const CON_DISEGNO = new Set<string>([
  'affondi', 'alzate', 'chest', 'croci', 'crunch', 'curl', 'curl-martello', 'dip', 'french-press', 'hip-thrust', 'lat',
  'leg', 'leg-curl', 'leg-curl-seduto', 'leg-ext', 'lento-manubri', 'panca', 'panca-inclinata', 'piegamenti', 'plank-laterale',
  'polpacci', 'ponte-glutei', 'pulley', 'push', 'rem', 'spalle', 'spinte-inclinate', 'squat', 'stacco', 'step-up', 'trazioni', 'wide-chest',
])

export const CREDITI_DISEGNI = 'Disegni degli esercizi: Everkinetic (everkinetic.com), licenza CC BY-SA 4.0'
export const LICENZA_DISEGNI = 'https://creativecommons.org/licenses/by-sa/4.0/deed.it'

export function haDisegno(id: string | undefined): boolean {
  return !!id && CON_DISEGNO.has(id)
}

/** Indirizzo del disegno, rispettando la cartella in cui è pubblicata l'app. */
export function urlDisegno(id: string, posizione: 'A' | 'B'): string {
  return `${import.meta.env.BASE_URL}esercizi/${id}-${posizione === 'A' ? 'a' : 'b'}.svg`
}
