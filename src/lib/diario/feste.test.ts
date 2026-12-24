import { describe, expect, it } from 'vitest'
import { festaDi } from './feste'
import { pastiDaSpuntare, pianoCiboTesto, pianoRispettato, rimettiGiorno, type PianoCibo } from './pianoCibo'

describe('feste', () => {
  it('albero a Natale e bottiglia a Capodanno, ogni anno', () => {
    expect(['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2026-12-26'].map((d) => festaDi(d)?.emoji)).toEqual(['🎄', '🎄', '🍾', '🍾', undefined])
  })

  it('il giorno di Natale senza piano alimentare non conta, la vigilia sì', () => {
    const p: PianoCibo = { inizio: '2026-12-21', giorni: Array.from({ length: 7 }, () => ({ cena: ['riso'] })), cambi: { '2026-12-25': {} } }
    expect(pianoRispettato(p, {}, '2026-12-25')).toBeNull()
    expect(pastiDaSpuntare(p, '2026-12-24')).toEqual(['cena'])
    expect(pianoCiboTesto(p, '2026-12-25')[1]).toContain('giorno libero')
    expect(pastiDaSpuntare(rimettiGiorno(p, '2026-12-25'), '2026-12-25')).toEqual(['cena'])
  })
})
