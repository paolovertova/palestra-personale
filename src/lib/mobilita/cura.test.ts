import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../db/db'
import { leggiMobilita } from '../coach/dati'
import type { GiornoPiano } from '../allenamento/piano'
import { curaDelGiorno, spuntaCura } from './cura'
import { durataRoutine, MOMENTI, MOVIMENTI, routinePronte, SCHEDE, trovaMovimento } from './movimenti'

const g = (x: Partial<GiornoPiano>): GiornoPiano => ({ tipo: 'riposo', nome: '', esercizi: [], ...x })
const m = (x: Partial<GiornoPiano>) => curaDelGiorno(g(x)).map((v) => v.momento)

describe('cura del corpo di ogni giorno', () => {
  beforeEach(() => db.meta.clear())
  it('la mattina sempre, il resto segue il giorno', () => {
    expect(m({})).toEqual(['mobilita', 'ginocchia', 'sera'])
    expect(m({ tipo: 'palestra' })).toEqual(['mobilita', 'primapesi', 'palestra'])
    expect(m({ tipo: 'corsa', corsa: { tipo: 'facile', km: 2 } })).toEqual(['mobilita', 'dinamico', 'statico', 'postura'])
    expect(m({ tipo: 'corsa', corsa: { tipo: 'lunga', km: 4 } })).toEqual(['mobilita', 'dinamico', 'statico'])
  })
  it('un tocco segna, un altro toglie a qualunque livello', async () => {
    expect(await spuntaCura('2027-01-02', 'mobilita', 1)).toBe(true)
    await spuntaCura('2027-01-02', 'sera', 2)
    expect(await spuntaCura('2027-01-02', 'mobilita', 3)).toBe(false)
    expect(await leggiMobilita()).toEqual([{ data: '2027-01-02', routine: 'sera-2' }])
  })
  it('le routine: movimenti che esistono, niente doppioni, niente allungamenti tenuti al mattino o prima di allenarsi', () => {
    for (const r of routinePronte()) {
      expect(new Set(r.movimenti).size, r.id).toBe(r.movimenti.length)
      for (const id of r.movimenti) {
        const x = trovaMovimento(id)
        expect(x, `${r.id}: ${id}`).toBeTruthy()
        if (['mobilita', 'dinamico', 'primapesi'].includes(r.momento!)) expect(x!.secondi && ['statico', 'palestra'].includes(x!.tipo), `${r.id}: ${id}`).toBeFalsy()
      }
      const min = durataRoutine(r, trovaMovimento)
      expect(min, `${r.id} dura ${min}`).toBeGreaterThanOrEqual(10)
      expect(min, `${r.id} dura ${min}`).toBeLessThanOrEqual(12)
    }
    expect(MOMENTI.map((x) => SCHEDE[x].nome).length).toBe(8)
    // ogni movimento della raccolta serve a qualcosa: nessun id ripetuto
    expect(new Set(MOVIMENTI.map((x) => x.id)).size).toBe(MOVIMENTI.length)
  })
})
