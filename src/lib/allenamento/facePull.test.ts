import { expect, it } from 'vitest'
import type { Piano } from './piano'
import { conFacePull } from './sostituzioni'

it('le croci della seduta coi dip zavorrati diventano face pull, il resto non cambia', () => {
  const v = (esercizio: string) => ({ esercizio, serie: 3, rip: 12, recupero: 90 })
  const g = (...e: string[]) => ({ tipo: 'palestra' as const, nome: '', esercizi: e.map(v) })
  const p = { giorni: [g('dip', 'croci'), g('dip-zavorrati', 'croci', 'curl')] } as Piano
  const dopo = conFacePull(p)
  expect(dopo.giorni[0]).toEqual(p.giorni[0])
  expect(dopo.giorni[1].esercizi.map((x) => x.esercizio)).toEqual(['dip-zavorrati', 'face-pull', 'curl'])
  expect(conFacePull(dopo)).toEqual(dopo)
})
