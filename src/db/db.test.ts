import { describe, expect, it } from 'vitest'
import { DatabasePalestra } from './db'

describe('data di modifica', () => {
  it('resta anche quando lo stesso dato si salva più volte', async () => {
    const d = new DatabasePalestra(`prova-aggiornato-${Math.random()}`)
    for (let i = 0; i < 4; i++) {
      await d.meta.put({ chiave: 'piano', valore: { giorni: i } })
      expect((await d.meta.get('piano'))?.aggiornato).toBeGreaterThan(0)
    }
    d.close()
  })
})
