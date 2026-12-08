import { describe, expect, it } from 'vitest'
import { leggiPiano, PIANO_INIZIALE, salvaPiano } from './piano'

describe('fase successiva del piano', () => {
  it('quando arriva il giorno, il piano passa da solo alla fase dopo', async () => {
    const dopo = PIANO_INIZIALE.giorni.map((g) => ({ ...g, nome: `${g.nome} (fase 2)` }))
    await salvaPiano({ giorni: PIANO_INIZIALE.giorni, prossimo: { dal: '2099-01-01', nome: 'Fase 2', giorni: dopo } })
    expect((await leggiPiano()).giorni[0].nome).toBe(PIANO_INIZIALE.giorni[0].nome)
    await salvaPiano({ giorni: PIANO_INIZIALE.giorni, prossimo: { dal: '2000-01-01', nome: 'Fase 2', giorni: dopo } })
    const p = await leggiPiano()
    expect(p.giorni[0].nome).toContain('(fase 2)')
    expect(p.prossimo).toBeUndefined()
  })
})
