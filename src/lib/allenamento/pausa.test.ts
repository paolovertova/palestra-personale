import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fattoIl, type Dati } from '../coach/analisi'
import { conCambio, giornoDelPiano, scambia, type GiornoPiano, type Piano } from './piano'
import { pausaNatale } from './sostituzioni'

const g = (tipo: GiornoPiano['tipo'], nome: string): GiornoPiano => ({ tipo, nome, esercizi: [] })
const piano: Piano = { giorni: [g('palestra', 'A'), g('riposo', 'Riposo'), g('corsa', 'Corsa facile'), g('palestra', 'B'), g('corsa', 'Corsa lunga'), g('riposo', 'Riposo'), g('palestra', 'C')] }
const nomi = (p: Piano) => ['24', '25', '26', '27'].map((d) => giornoDelPiano(p, `2026-12-${d}`).nome)
const GIUSTI = ['Pausa festività', 'Pausa festività', 'Corsa lunga', 'C']

describe('pausa di Natale', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 24, 13) }))
  afterEach(() => void vi.useRealTimers())

  it('24 e 25 in pausa, 26 corsa e 27 palestra, anche se la corsa era già stata spostata', () => {
    expect(nomi(pausaNatale(piano))).toEqual(GIUSTI)
    expect(nomi(pausaNatale(scambia(piano, '2026-12-25', '2026-12-26')))).toEqual(GIUSTI)
    // la settimana dopo resta quella di sempre
    expect(giornoDelPiano(pausaNatale(piano), '2026-12-31').nome).toBe('B')
  })

  it('la pausa non conta come giorno saltato e si può togliere', () => {
    const p = pausaNatale(piano)
    expect(fattoIl({ piano: p, sedute: [], corse: [], mobilita: [] } as unknown as Dati, '2026-12-24').previsto).toBe(false)
    expect(giornoDelPiano(conCambio(p, { '2026-12-24': null }), '2026-12-24').nome).toBe('B')
  })
})
