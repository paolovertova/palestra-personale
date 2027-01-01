import { expect, it } from 'vitest'
import { db } from '../../db/db'
import { leggiPiano, PIANO_INIZIALE, salvaPiano, type Piano } from './piano'

it('il cambio di fase non cancella un cambio fatto nello stesso momento', async () => {
  const p: Piano = { ...PIANO_INIZIALE, prossimo: { dal: '2020-01-06', nome: 'Dopo', giorni: [...PIANO_INIZIALE.giorni].reverse() } }
  await salvaPiano(p)
  await leggiPiano()
  await salvaPiano({ ...p, cambi: { '2027-01-02': 4 } })
  await new Promise((ok) => setTimeout(ok, 60))
  const dopo = (await db.meta.get('piano'))?.valore as Piano
  expect(dopo.cambi).toEqual({ '2027-01-02': 4 })
  expect(dopo.prossimo).toBeUndefined()
  expect(dopo.giorni[0].nome).toBe(PIANO_INIZIALE.giorni[6].nome)
})
