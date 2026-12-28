import { beforeEach, expect, it, vi } from 'vitest'
import { pensieroDelGiorno, PENSIERI } from './pensieri'
import { segnaDopo, segnaRotto, siPresenta, uovoRotto } from './uovo'

beforeEach(() => {
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) })
})

it('l’uovo si presenta da solo solo di mattina, finché non lo rompi', () => {
  expect(siPresenta('2027-01-14', 7)).toBe(true)
  expect(siPresenta('2027-01-14', 2)).toBe(false)
  expect(siPresenta('2027-01-14', 15)).toBe(false)
  segnaRotto('2027-01-14')
  expect(uovoRotto('2027-01-14')).toBe(true)
  expect(siPresenta('2027-01-14', 8)).toBe(false)
  expect(siPresenta('2027-01-15', 8)).toBe(true)
})

it('se lo rimandi non torna fuori da solo, ma resta da rompere', () => {
  segnaDopo('2027-01-14')
  expect(siPresenta('2027-01-14', 9)).toBe(false)
  expect(uovoRotto('2027-01-14')).toBe(false)
})

it('un pensiero al giorno, senza ripetersi finché non sono finiti (anche col cambio dell’ora)', () => {
  const visti = Array.from({ length: PENSIERI.length }, (_, i) => {
    const d = new Date(2027, 2, 10 + i, 12)
    return pensieroDelGiorno(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`).titolo
  })
  expect(new Set(visti).size).toBe(PENSIERI.length)
})
