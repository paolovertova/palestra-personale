import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from '../../db/db'
import { appuntamentiStella, attivitaDelGiorno, cambiaStella, conAttivita, idStellaAppuntamento, leggiStelle, senzaAttivita, stellaDiAppuntamento, STELLE_INIZIALI, tutteLeStelle } from './stelle'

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

  it('un appuntamento fatto diventa una stella, anche se poi cambi il titolo', async () => {
    const a = { id: 'k1', titolo: 'Dentista | ore 9' }
    await cambiaStella('2026-12-26', idStellaAppuntamento(a))
    const fatte = await leggiStelle('2026-12-26')
    expect(appuntamentiStella(fatte)).toEqual([{ id: 'app:k1|Dentista | ore 9', nome: 'Dentista | ore 9', emoji: '📌' }])
    expect(stellaDiAppuntamento(fatte, { ...a, id: 'k1' })).toBe(fatte[0])
    expect(stellaDiAppuntamento(fatte, { id: 'k' })).toBeUndefined()
  })
})
