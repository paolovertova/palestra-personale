import { describe, expect, it } from 'vitest'
import type { Corsa, Seduta } from '../../db/db'
import { CAMPI, passiFatti, PASSI, prossimoCampo, puntoDelPasso } from './montagna'

const corsa = (id: string, data: string, km = 2) => ({ id, data, km, minuti: 17, tipo: 'facile' }) as Corsa
const seduta = (data: string, esercizio: string, voto?: number) => ({ id: data + esercizio, data, esercizio, voto, serie: [{ kg: 10, rip: 8, fatta: true }] }) as Seduta

describe('la montagna del 2027', () => {
  it('un passo per ogni corsa e giorno di palestra, dal primo passo in poi', () => {
    const p = passiFatti({ corse: [corsa('a', '2026-12-23'), corsa('b', '2026-12-28'), corsa('c', '2027-01-02'), corsa('d', '2027-01-02', 1.5)], sedute: [seduta('2026-12-29', 'dip', 7), seduta('2026-12-29', 'panca', 8), { ...seduta('2026-12-30', 'dip'), serie: [] }] })
    expect(p.map((x) => [x.data, x.tipo])).toEqual([['2026-12-28', 'corsa'], ['2026-12-29', 'palestra'], ['2027-01-02', 'corsa']])
    expect(p[1]).toMatchObject({ testo: 'Palestra, 2 esercizi', voto: 8 })
    expect(p[2].testo).toContain('3,5 km')
  })
  it('il sentiero sale sempre, e in cima non ci sono più tappe', () => {
    for (let i = 1; i <= PASSI; i++) expect(puntoDelPasso(i)[1]).toBeLessThan(puntoDelPasso(i - 1)[1])
    expect(puntoDelPasso(PASSI + 30)).toEqual(puntoDelPasso(PASSI))
    expect(prossimoCampo(0)).toBe(CAMPI[1])
    expect(prossimoCampo(PASSI)).toBeUndefined()
  })
})
