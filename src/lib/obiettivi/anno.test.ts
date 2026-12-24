import { describe, expect, it } from 'vitest'
import type { Corsa, Misure, Seduta } from '../../db/db'
import { BANDIERE, quotaSentiero, statoObiettivi } from './anno'

const corsa = (data: string, km: number, ritmo: number): Corsa => ({ id: data, data, km, minuti: km * ritmo, tipo: 'facile', fonte: 'manuale' })
const seduta = (data: string, esercizio: string, kg: number, rip: number): Seduta => ({ id: `${data}|${esercizio}`, data, esercizio, serie: [{ kg, rip, fatta: true }] })
const oggi = new Date('2027-03-01T12:00:00')
const vuoto = { corse: [] as Corsa[], sedute: [] as Seduta[], misure: [] as Misure[], oggi }

describe('obiettivi 2027', () => {
  it('senza dati parte da zero', () => {
    const s = statoObiettivi(vuoto)
    expect(s.totale).toBe(0)
    expect(s.ritmo.ora).toBeNull()
    expect(s.settimane).toHaveLength(52)
    expect(s.settimane.filter((w) => w.giorni !== null)).toHaveLength(9)
  })
  it('legge corse, trazioni e peso da quello che segni', () => {
    const s = statoObiettivi({ ...vuoto, corse: [corsa('2026-12-23', 3, 8), corsa('2027-02-20', 5, 7)], sedute: [seduta('2027-02-01', 'trazioni', 0, 6), seduta('2027-02-02', 'trazioni-zavorrate', 7.5, 5)], misure: [{ id: '2026-12-20', peso: 70 }, { id: '2027-02-20', peso: 74 }] })
    expect(s.km).toBe(5)
    expect(s.quote['corsa-5']).toBe(1)
    expect(s.ritmo.quota).toBeCloseTo(0.5)
    expect(s.forza.trazioni).toMatchObject({ valore: 6, quota: 0.6 })
    expect(s.forza['trazioni-kg'].quota).toBe(0.5)
    expect(s.peso.quota).toBeCloseTo(0.5)
  })
  it('10 km in un’ora è fatto solo con 10 km veri', () => {
    expect(statoObiettivi({ ...vuoto, corse: [corsa('2027-01-10', 3, 8), corsa('2027-02-10', 3, 5.5)] }).ritmo).toMatchObject({ fatto: false, quota: 0.95 })
    expect(statoObiettivi({ ...vuoto, corse: [corsa('2027-02-10', 10, 6)] }).ritmo).toMatchObject({ fatto: true, quota: 1 })
  })
  it('conta le settimane con almeno 4 giorni e rispetta le correzioni', () => {
    const giorni = ['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-10'].map((g) => corsa(g, 3, 8))
    const s = statoObiettivi({ ...vuoto, corse: giorni }, { valori: { 'muscle-up': 1 }, traguardi: { trazioni: 12 } })
    expect(s.buone).toBe(1)
    expect(s.forza['muscle-up'].quota).toBeCloseTo(1 / 3)
    expect(s.forza.trazioni.traguardo).toBe(12)
  })
  it('il sentiero tocca le bandiere alle tappe', () => {
    expect([0, 5, 10, 21.1, 30].map(quotaSentiero)).toEqual([0, ...BANDIERE, 1])
  })
})
