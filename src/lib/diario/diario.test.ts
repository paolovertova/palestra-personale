import { describe, expect, it } from 'vitest'
import { aggiungiCibo, nuovoId, togliCibo } from './diario'

describe('diario', () => {
  it('aggiunge e toglie cibi da un pasto', () => {
    let p = aggiungiCibo({}, 'pranzo', ' pasta con gamberetti ')
    p = aggiungiCibo(p, 'pranzo', 'insalata')
    p = aggiungiCibo(p, 'pranzo', '   ')
    expect(p.pranzo).toEqual(['pasta con gamberetti', 'insalata'])
    expect(togliCibo(p, 'pranzo', 0).pranzo).toEqual(['insalata'])
  })
  it('id leggibili e senza doppioni', () => {
    expect(nuovoId('Omega 3', [])).toBe('omega-3')
    expect(nuovoId('Creatina', ['creatina'])).toBe('creatina-2')
    expect(nuovoId('Vitamina D è', [])).toBe('vitamina-d-e')
  })
})
