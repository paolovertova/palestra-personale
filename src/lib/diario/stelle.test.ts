import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from '../../db/db'
import { attivitaDelGiorno, cambiaStella, conAttivita, senzaAttivita, STELLE_INIZIALI, tutteLeStelle } from './stelle'

describe('attività stella', () => {
  it('si mettono e si tolgono; un giorno senza stelle non lascia traccia', async () => {
    expect(await cambiaStella('2026-12-25', 'scrivere')).toBe(1)
    expect(await cambiaStella('2026-12-25', 'leggere')).toBe(2)
    expect(await tutteLeStelle()).toEqual({ '2026-12-25': ['scrivere', 'leggere'] })
    await cambiaStella('2026-12-25', 'scrivere')
    await cambiaStella('2026-12-25', 'leggere')
    expect(await db.meta.get('stelle:2026-12-25')).toBeUndefined()
  })

  it('una tolta resta nei giorni in cui l’avevi fatta, e può tornare', () => {
    const l = senzaAttivita(conAttivita(STELLE_INIZIALI, ' Disegnare ', '🎨', 'x1'), 'x1')
    expect(attivitaDelGiorno(l, []).map((a) => a.nome)).toEqual(['Scrivere', 'Leggere', 'Skincare'])
    expect(attivitaDelGiorno(l, ['x1']).map((a) => a.nome)).toContain('Disegnare')
    const torna = conAttivita(l, 'disegnare', '🎸', 'x2')
    expect(torna).toHaveLength(4)
    expect(torna[3]).toEqual({ id: 'x1', nome: 'Disegnare', emoji: '🎸' })
    expect(conAttivita(l, '  ', '🎨', 'x3')).toBe(l)
  })
})
