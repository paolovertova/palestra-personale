import { describe, expect, it } from 'vitest'
import type { Corsa } from '../../db/db'
import { daGiorno } from '../../lib/allenamento/piano'
import { serieAndamento } from './serie'

const corsa = (data: string, km: number, minuti: number) => ({ id: data, data, km, minuti, tipo: 'facile' }) as Corsa
const dati = (corse: Corsa[]) => ({ corse, sedute: [], misure: [], oggi: daGiorno('2027-01-20') })

describe('serieAndamento', () => {
  it('con una sola corsa ha già un punto e la prossima tappa come meta', () => {
    const s = serieAndamento(dati([corsa('2026-12-23', 3.26, 27)]), {}).distanza
    expect(s.punti).toHaveLength(1)
    expect(s.meta).toMatchObject({ y: 5, nome: '5 km' })
  })
  it('la distanza sale solo quando allunghi, e la meta passa alla tappa dopo', () => {
    const s = serieAndamento(dati([corsa('2027-01-10', 5.2, 40), corsa('2026-12-23', 3, 27), corsa('2027-01-02', 2, 15)]), {}).distanza
    expect(s.punti.map((p) => p.y)).toEqual([3, 5.2])
    expect(s.meta?.nome).toBe('10 km')
    expect(s.cambio?.su).toBe(true)
  })
  it('il ritmo migliora quando i minuti al km scendono', () => {
    const s = serieAndamento(dati([corsa('2026-12-23', 3, 27), corsa('2027-01-10', 3, 24)]), {}).ritmo
    expect(s.cambio).toEqual({ testo: '60 secondi al km più veloce dall’inizio', su: true })
  })
})
