import { describe, expect, it } from 'vitest'
import type { Corsa } from '../../db/db'
import { daGiorno, PIANO_INIZIALE, type Piano } from '../allenamento/piano'
import type { Dati } from '../coach/analisi'
import { contaMese, giorniDelMese, primoGiorno } from './mese'

const dati = (x: Partial<Dati> = {}): Dati => ({ sedute: [], corse: [], misure: [], benessere: [], mobilita: [], piano: PIANO_INIZIALE, oggi: daGiorno('2026-12-24'), ...x })

describe('giorniDelMese', () => {
  it('dicembre 2026 parte di martedì e ha 31 giorni', () => {
    const m = giorniDelMese(dati(), 2026, 11)
    expect(m.vuoti).toBe(1)
    expect(m.giorni).toHaveLength(31)
  })
  it('un giorno in pausa dice il suo nome e non conta tra quelli in programma', () => {
    const base = contaMese(giorniDelMese(dati(), 2026, 11).giorni).previsti
    const piano: Piano = { ...PIANO_INIZIALE, cambi: { '2026-12-25': 7 }, pause: { '2026-12-25': 'Pausa festività' } }
    const m = giorniDelMese(dati({ piano }), 2026, 11)
    expect(m.giorni[24].pausa).toBe('Pausa festività')
    expect(contaMese(m.giorni).previsti).toBe(base - 1)
  })
  it('una corsa in un giorno di riposo si vede come corsa fatta', () => {
    const piano: Piano = { ...PIANO_INIZIALE, cambi: { '2026-12-23': 7 } }
    const corse = [{ id: 'a', data: '2026-12-23', km: 3, minuti: 27, tipo: 'facile' } as Corsa]
    expect(giorniDelMese(dati({ piano, corse }), 2026, 11).giorni[22]).toMatchObject({ tipo: 'corsa', fatto: true })
  })
  it('i giorni prima del primo allenamento segnato non contano come previsti', () => {
    const d = dati({ corse: [{ id: 'a', data: '2026-12-23', km: 3, minuti: 27, tipo: 'facile' } as Corsa] })
    expect(primoGiorno(d)).toBe('2026-12-23')
    const { giorni } = giorniDelMese(d, 2026, 11)
    const attesi = giorni.filter((x) => x.data >= '2026-12-23' && (x.fatto || x.g.tipo !== 'riposo')).length
    expect(contaMese(giorni, primoGiorno(d)).previsti).toBe(attesi)
  })
  it('i giorni dopo il cambio di fase usano già la fase nuova', () => {
    const giorni = PIANO_INIZIALE.giorni.map((g) => ({ ...g, tipo: 'mobilita' as const }))
    const piano: Piano = { ...PIANO_INIZIALE, prossimo: { dal: '2026-12-28', nome: 'Fase 2', giorni } }
    const m = giorniDelMese(dati({ piano }), 2026, 11).giorni
    expect(m[27].tipo).toBe('mobilita')
    expect(m[26].tipo).toBe(PIANO_INIZIALE.giorni[6].tipo)
  })
})
