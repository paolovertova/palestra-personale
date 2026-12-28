import { beforeEach, expect, it, vi } from 'vitest'
import { giorno } from '../allenamento/piano'
import { DOMANDE, domandaDelGiorno, PILLOLE, pillolaDelGiorno } from './pensieri'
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

it('una pillola e una domanda al giorno, senza ripetersi finché non sono finite (anche col cambio dell’ora)', () => {
  const giorni = (n: number) => Array.from({ length: n }, (_, i) => giorno(new Date(2027, 2, 10 + i, 12)))
  expect(new Set(giorni(PILLOLE.length).map((x) => pillolaDelGiorno(x).titolo)).size).toBe(PILLOLE.length)
  expect(new Set(giorni(DOMANDE.length).map(domandaDelGiorno)).size).toBe(DOMANDE.length)
})
