import { describe, expect, it } from 'vitest'
import { PIANO_INIZIALE } from '../allenamento/piano'
import type { Dati } from '../coach/analisi'
import { obiettiviDelGiorno } from './obiettivi'

const base: Dati = {
  sedute: [],
  corse: [],
  misure: [],
  benessere: [],
  piano: { ...PIANO_INIZIALE, cambi: { '2026-12-20': 7 } },
  mobilita: [],
  oggi: new Date(2026, 11, 20),
  integratori: [
    { id: 'b12', nome: 'B12', quando: 'Mattina' },
    { id: 'zinco', nome: 'Zinco', quando: 'Pranzo' },
  ],
  presi: { '2026-12-20': ['b12'] },
  pasti: [['2026-12-20', { pranzo: ['pasta'], cena: ['pesce'] }]],
}

describe('obiettivi', () => {
  it('integratori, allenamento, come stai, cibo', () => {
    const o = Object.fromEntries(obiettiviDelGiorno(base).map((x) => [x.id, x]))
    expect(o.integratori).toMatchObject({ fatto: false, dettaglio: '1 di 2' })
    expect(o.allenamento.fatto).toBe(true) // giorno di riposo
    expect(o.umore.fatto).toBe(false)
    expect(o.cibo.fatto).toBe(true)
    const tutto = obiettiviDelGiorno({ ...base, presi: { '2026-12-20': ['b12', 'zinco'] }, benessere: [{ id: '2026-12-20', sonno: 3, fatica: 3, umore: 4, dolori: [] }] })
    expect(tutto.every((x) => x.fatto)).toBe(true)
  })
})
