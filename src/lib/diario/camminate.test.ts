import { describe, expect, it } from 'vitest'
import { kmTra, leggiKm } from './camminate'

describe('camminate', () => {
  it('legge i km come li scrivi', () => {
    expect(['6,5', '6.5 km', '7', '0', 'ciao', '150', ''].map(leggiKm)).toEqual([6.5, 6.5, 7, null, null, null, null])
  })
  it('somma i km di una settimana', () => {
    expect(kmTra({ '2026-12-20': 3, '2026-12-22': 2.2, '2026-12-27': 6.5 }, '2026-12-21', '2026-12-27')).toBe(8.7)
    expect(kmTra(undefined, '2026-12-21', '2026-12-27')).toBe(0)
  })
})
