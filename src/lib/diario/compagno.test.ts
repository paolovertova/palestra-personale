import { expect, it } from 'vitest'
import type { Dati } from '../coach/analisi'
import { daGiorno, PIANO_INIZIALE } from '../allenamento/piano'
import { crescita, etaDi, FORME, formaDi, puntiPer } from './compagno'

const dati = (x: Partial<Dati> = {}): Dati => ({ sedute: [], corse: [], misure: [], benessere: [], mobilita: [], piano: PIANO_INIZIALE, oggi: daGiorno('2027-01-14'), ...x })
const corsa = (data: string, km: number) => ({ id: data, data, km, minuti: km * 8, tipo: 'facile', voto: 7, fonte: 'manuale' }) as Dati['corse'][number]

it('senza niente di segnato è un cucciolo di livello 1', () => {
  const c = crescita(dati(), {})
  expect([c.livello, c.forma, c.punti, c.oggi]).toEqual([1, 0, 0, 0])
})

it('le corse e le stelle lo fanno crescere, e si vede cosa gli hai dato oggi', () => {
  const c = crescita(dati({ corse: [corsa('2027-01-12', 5), corsa('2027-01-14', 3)] }), { '2027-01-14': ['leggere', 'scrivere'] })
  expect(c.oggi).toBeGreaterThanOrEqual(20 + 12 + 10)
  expect(c.punti).toBeGreaterThanOrEqual(40 + 42)
  expect(c.livello).toBe(2)
  expect(c.fatti).toBe(c.punti - puntiPer(2))
})

it('allenarsi di più non lo fa mai tornare indietro', () => {
  let prima = 0
  for (let i = 1; i <= 25; i++) {
    const c = crescita(dati({ corse: Array.from({ length: i }, (_, k) => corsa(`2026-12-${String(k + 1).padStart(2, '0')}`, 4)) }), {})
    expect(c.punti).toBeGreaterThan(prima)
    expect(c.fatti).toBeLessThan(c.servono)
    prima = c.punti
  }
})

it('ogni trasformazione arriva al suo livello', () => {
  FORME.forEach((f, i) => {
    expect(formaDi(f.da)).toBe(i)
    if (i) expect(formaDi(f.da - 1)).toBe(i - 1)
  })
  expect(etaDi(1)).toBe(0)
  expect(etaDi(40)).toBe(1)
})
