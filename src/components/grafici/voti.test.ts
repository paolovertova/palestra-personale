import { describe, expect, it } from 'vitest'
import type { Corsa, Seduta } from '../../db/db'
import { votiNelTempo } from './voti'

describe('voti nel tempo', () => {
  it('mette in fila corse e palestra, con la media del giorno', () => {
    const v = votiNelTempo([{ id: 'a', data: '2027-01-04', km: 2, minuti: 17, voto: 8 }, { id: 'b', data: '2027-01-02', km: 3, minuti: 25 }] as Corsa[], [
      { id: 'x', data: '2027-01-03', esercizio: 'dip', voto: 6 },
      { id: 'y', data: '2027-01-03', esercizio: 'panca', voto: 9 },
      { id: 'z', data: '2027-01-03', esercizio: 'squat' },
    ] as Seduta[])
    expect(v.map((x) => [x.data, x.tipo, x.voto])).toEqual([['2027-01-03', 'palestra', 8], ['2027-01-04', 'corsa', 8]])
    expect(v[0].testo).toBe('palestra, media di 2 esercizi')
  })
})
