import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fattoIl, serieDiGiorni, type Dati } from '../coach/analisi'
import { obiettiviDelGiorno, obiettiviDellaSettimana } from '../diario/obiettivi'
import { conCambio, conMalato, giornoDelPiano, scambia, type GiornoPiano, type Piano } from './piano'
import { inRientro } from './scarico'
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

describe('giorno di malattia', () => {
  const d = (p: Piano) =>
    ({ piano: p, sedute: [], corse: ['2026-12-23', '2026-12-25', '2026-12-27'].map((data) => ({ data, km: 2, minuti: 15, tipo: 'facile' })), mobilita: [], benessere: [], integratori: [{ id: 'x', nome: 'X', quando: '' }], presi: { '2026-12-25': ['x'] }, oggi: new Date(2026, 11, 27, 12) }) as unknown as Dati
  const p: Piano = { giorni: piano.giorni.map((x) => (x.tipo === 'riposo' ? x : g('corsa', x.nome))), cambi: { '2026-12-26': 0 } }
  const malato = conMalato(p, '2026-12-26', true)

  it('non spezza i giorni di fila, ma non si aggiunge', () => {
    expect(serieDiGiorni(d(p))).toBe(1)
    expect(serieDiGiorni({ ...d(malato), corse: [...d(malato).corse, { data: '2026-12-24' }] } as unknown as Dati)).toBe(4)
  })
  it('esce da obiettivi e settimana, e tolto torna tutto com’era', () => {
    expect(obiettiviDelGiorno(d(malato), '2026-12-26')).toEqual([])
    const prima = obiettiviDellaSettimana(d(p))
    const dopo = obiettiviDellaSettimana(d(malato))
    expect(dopo.allenamenti.previsti).toBe(prima.allenamenti.previsti - 1)
    expect(dopo.integratori.passati).toBe(prima.integratori.passati - 1)
    expect(giornoDelPiano(conMalato(malato, '2026-12-26', false), '2026-12-26').nome).toBe('A')
  })
})

describe('rientro dalla malattia', () => {
  it('il primo allenamento è leggero, poi si torna come prima', () => {
    const p = { malato: ['2026-12-26'] }
    expect(inRientro('2026-12-26', p, [])).toBe(false)
    expect(inRientro('2026-12-27', p, ['2026-12-23'])).toBe(true)
    expect(inRientro('2026-12-28', p, ['2026-12-27'])).toBe(false)
    expect(inRientro('2026-12-27', p, [], ['2026-12-27'])).toBe(false)
    expect(inRientro('2027-01-08', p, [])).toBe(false)
  })
  it('dopo tre giorni di fila i leggeri sono due', () => {
    const p = { malato: ['2026-12-24', '2026-12-25', '2026-12-26'] }
    expect(inRientro('2026-12-29', p, ['2026-12-27'])).toBe(true)
    expect(inRientro('2026-12-30', p, ['2026-12-27', '2026-12-29'])).toBe(false)
  })
})
