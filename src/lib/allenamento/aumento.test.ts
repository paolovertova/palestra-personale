import { describe, expect, it } from 'vitest'
import type { Seduta } from '../../db/db'
import { aumentoPeso, bravoAumento, ripConPiuPeso } from './calcoli'

const s = (kg: number, fatta = true, rip = 10) => ({ kg, rip, fatta })
const ieri: Seduta = { id: '2026-12-14|chest', data: '2026-12-14', esercizio: 'chest', serie: [{ kg: 40, rip: 10, fatta: true, riscaldamento: true }, s(65), s(65), s(65)] }

describe('peso alzato', () => {
  it('capisce che hai messo 5 kg in più e conta le serie', () => {
    const a = aumentoPeso([s(70), s(70, false), s(70, false)], [ieri])!
    expect(a).toMatchObject({ prima: 65, ora: 70, totali: 3, fatte: 1 })
    expect(aumentoPeso([s(65), s(65)], [ieri])).toBeNull()
    // la prima volta confronta col piano
    expect(aumentoPeso([s(65)], [], 62.5)).toMatchObject({ prima: 62.5, ora: 65 })
  })
  it('medio dopo aver alzato: bravo', () => {
    const a = aumentoPeso([s(70), s(70), s(70)], [ieri])!
    const t = bravoAumento(a, 'medio')
    expect(t).toContain('Bravo! Hai alzato di +5 kg (da 65 a 70)')
    expect(t).toContain('3 serie su 3 a 70 kg, tutte da 10')
    expect(bravoAumento(aumentoPeso([s(70), s(70, true, 8)], [ieri])!, 'difficile')).toContain('(10, 8 ripetizioni)')
  })
  it('con più peso le ripetizioni scendono', () => {
    expect(ripConPiuPeso(65, 10, 70)).toBe(7)
    expect(ripConPiuPeso(65, 10, 65)).toBe(10)
    expect(ripConPiuPeso(65, 10, 60)).toBe(10)
    expect(ripConPiuPeso(14, 10, 20)).toBe(5) // mai più di 5 in meno
    expect(ripConPiuPeso(65, 12, 66.25)).toBe(11)
  })
})
