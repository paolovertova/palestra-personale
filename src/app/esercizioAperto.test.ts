import { describe, expect, it } from 'vitest'
import { percorsoOggi, ricordaEsercizio } from './esercizioAperto'

const E = '/allenamento/2026-12-27/2'
describe('la scheda Oggi', () => {
  it('riporta all’esercizio aperto, finché non torni tu a Oggi', () => {
    expect(percorsoOggi('/mobilita', '2026-12-27')).toBe('/')
    ricordaEsercizio(E, '2026-12-27')
    expect(percorsoOggi(E, '2026-12-27')).toBe('/') // già nell'esercizio: ritoccando vai a Oggi
    ricordaEsercizio('/mobilita', '2026-12-27')
    expect(percorsoOggi('/mobilita', '2026-12-27')).toBe(E)
    expect(percorsoOggi('/mobilita', '2026-12-28')).toBe('/')
    ricordaEsercizio('/', '2026-12-27')
    expect(percorsoOggi('/mobilita', '2026-12-27')).toBe('/')
  })
})
