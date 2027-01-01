import { describe, expect, it } from 'vitest'
import type { Corsa } from '../../db/db'
import { conVoto, kmDiOggi, sensazioneDi } from './adattiva'

const c = (data: string, km: number, tipo: Corsa['tipo'], x: Partial<Corsa> = {}): Corsa => ({ id: data, data, km, minuti: km * 8, tipo, fonte: 'manuale', ...x })

describe('corsa che si adatta', () => {
  it('si sale di 250 m a settimana; se è stata dura si resta uguali', () => {
    // mercoledì 23: 3,25 km → mercoledì 30: 3,5
    expect(kmDiOggi('facile', '2026-12-30', [c('2026-12-23', 3.25, 'facile', { sensazione: 'medio' })], 3).km).toBe(3.5)
    expect(kmDiOggi('facile', '2026-12-30', [c('2026-12-23', 3.25, 'facile', { sensazione: 'facile' })], 3).km).toBe(3.5)
    expect(kmDiOggi('facile', '2026-12-30', [c('2026-12-23', 3.25, 'facile')], 3).km).toBe(3.5)
    expect(kmDiOggi('facile', '2026-12-30', [c('2026-12-23', 3.25, 'facile', { sensazione: 'difficile' })], 3).km).toBe(3.25)
  })
  it('guarda l’ultima dello stesso tipo; la prima lunga parte dall’ultima corsa', () => {
    const corse = [c('2026-12-16', 4, 'lunga', { sensazione: 'difficile' }), c('2026-12-18', 3, 'facile', { sensazione: 'facile' })]
    expect(kmDiOggi('lunga', '2026-12-25', corse, 5).km).toBe(4)
    expect(kmDiOggi('lunga', '2026-12-25', [c('2026-12-18', 3.5, 'lunga', { sensazione: 'medio' }), c('2026-12-23', 3.25, 'facile')], 5).km).toBe(3.75)
    expect(kmDiOggi('lunga', '2026-12-25', [c('2026-12-23', 3.25, 'facile')], 5).km).toBe(3.5)
    expect(kmDiOggi('facile', '2026-12-23', [], 3).km).toBe(3)
  })
  it('il voto da 1 a 10: alto si sale, basso si resta', () => {
    expect([1, 4, 5, 7, 8, 10].map((v) => conVoto(v).sensazione)).toEqual(['difficile', 'difficile', 'medio', 'medio', 'facile', 'facile'])
    expect(conVoto(9)).toEqual({ voto: 9, sensazione: 'facile', fatica: 2 })
    expect(conVoto()).toEqual({ voto: undefined, sensazione: undefined, fatica: undefined })
    expect(kmDiOggi('lunga', '2027-01-09', [c('2027-01-02', 3.75, 'lunga', conVoto(3))], 3.75).km).toBe(3.75)
    expect(kmDiOggi('lunga', '2027-01-09', [c('2027-01-02', 3.75, 'lunga', conVoto(7))], 3.75).km).toBe(4)
  })
  it('senza «com’è andata» usa la fatica', () => {
    expect(sensazioneDi({ fatica: 3 })).toBe('facile')
    expect(sensazioneDi({ fatica: 9 })).toBe('difficile')
    expect(sensazioneDi({ fatica: 6 })).toBe('medio')
  })
  it('i km decisi da te valgono fino alla prima corsa fatta', () => {
    const prima = [c('2026-12-16', 4, 'facile', { sensazione: 'medio' })]
    const scelta = { data: '2026-12-18', km: 3.5 }
    expect(kmDiOggi('facile', '2026-12-19', prima, 3, scelta).km).toBe(3.5)
    // dopo una corsa fatta dal 18 in poi torna ad adattarsi
    expect(kmDiOggi('facile', '2026-12-22', [...prima, c('2026-12-19', 3.5, 'facile', { sensazione: 'facile' })], 3, scelta).km).toBe(3.75)
    // non vale per i giorni prima della scelta
    expect(kmDiOggi('facile', '2026-12-17', prima, 3, scelta).km).toBe(4.25)
  })
  it('mai oltre il 10% in più della corsa più lunga degli ultimi 30 giorni, e dopo una pausa si riparte corti', () => {
    // l'ultima lunga (8 km) è di due mesi fa; nell'ultimo mese solo 3 km
    expect(kmDiOggi('lunga', '2027-03-20', [c('2027-01-16', 8, 'lunga'), c('2027-03-10', 3, 'facile')], 5).km).toBe(3.25)
    expect(kmDiOggi('lunga', '2027-03-20', [c('2027-01-16', 8, 'lunga')], 5).km).toBe(5.5)
    expect(kmDiOggi('lunga', '2027-01-09', [c('2027-01-02', 10, 'lunga')], 5).km).toBe(10.25)
  })
})
