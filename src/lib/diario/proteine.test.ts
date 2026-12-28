import { expect, it } from 'vitest'
import type { Dati } from '../coach/analisi'
import { PIANO_INIZIALE } from '../allenamento/piano'
import { conProteine, PROTEINE } from './diario'
import { integratoriCompleti } from './obiettivi'

it('le proteine si aggiungono una volta sola e non rendono incompleti i giorni già completi', () => {
  const lista = [{ id: 'b12', nome: 'Vitamina B12', quando: 'La mattina' }]
  const dopo = conProteine(lista)
  expect(dopo).toEqual([...lista, PROTEINE])
  expect(conProteine(dopo)).toBe(dopo)
  const d: Dati = { sedute: [], corse: [], misure: [], benessere: [], mobilita: [], piano: PIANO_INIZIALE, oggi: new Date(2026, 11, 29), integratori: dopo, presi: { '2026-12-20': ['b12'], '2026-12-21': [PROTEINE.id] } }
  expect(integratoriCompleti(d, '2026-12-20')).toEqual({ presi: 1, totale: 1 })
  expect(integratoriCompleti(d, '2026-12-21')).toEqual({ presi: 0, totale: 1 })
})
