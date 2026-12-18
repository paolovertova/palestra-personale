import { describe, expect, it } from 'vitest'
import type { Corsa } from '../../db/db'
import { kmDiOggi, sensazioneDi } from './adattiva'

const c = (data: string, km: number, tipo: Corsa['tipo'], x: Partial<Corsa> = {}): Corsa => ({ id: data, data, km, minuti: km * 8, tipo, fonte: 'manuale', ...x })

describe('corsa che si adatta', () => {
  it('facile +0,5, medio uguale, difficile -0,5', () => {
    expect(kmDiOggi('facile', '2026-12-23', [c('2026-12-18', 3, 'facile', { sensazione: 'facile' })], 3).km).toBe(3.5)
    expect(kmDiOggi('facile', '2026-12-23', [c('2026-12-18', 3.5, 'facile', { sensazione: 'medio' })], 3).km).toBe(3.5)
    expect(kmDiOggi('facile', '2026-12-23', [c('2026-12-18', 3.5, 'facile', { sensazione: 'difficile' })], 3).km).toBe(3)
  })
  it('guarda l’ultima dello stesso tipo; la prima lunga parte dall’ultima corsa', () => {
    const corse = [c('2026-12-16', 4, 'lunga', { sensazione: 'difficile' }), c('2026-12-18', 3, 'facile', { sensazione: 'facile' })]
    expect(kmDiOggi('lunga', '2026-12-25', corse, 5).km).toBe(3.5)
    expect(kmDiOggi('lunga', '2026-12-25', [c('2026-12-18', 3.5, 'facile')], 5).km).toBe(4)
    expect(kmDiOggi('facile', '2026-12-23', [], 3).km).toBe(3)
  })
  it('senza «com’è andata» usa la fatica', () => {
    expect(sensazioneDi({ fatica: 3 })).toBe('facile')
    expect(sensazioneDi({ fatica: 9 })).toBe('difficile')
    expect(sensazioneDi({ fatica: 6 })).toBe('medio')
  })
})
