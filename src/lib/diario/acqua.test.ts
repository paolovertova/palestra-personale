import { expect, it } from 'vitest'
import { beviAcqua, leggiAcqua, scriviLitri } from './acqua'

it('l’acqua si somma, non va sotto zero e l’obiettivo arriva una volta sola', async () => {
  const g = '2027-01-05'
  expect(await beviAcqua(g, -250)).toEqual({ ora: 0, arrivato: false })
  for (let i = 0; i < 3; i++) await beviAcqua(g, 500)
  expect(await beviAcqua(g, 250)).toEqual({ ora: 1750, arrivato: false })
  expect(await beviAcqua(g, 250)).toEqual({ ora: 2000, arrivato: true })
  expect(await beviAcqua(g, 250)).toEqual({ ora: 2250, arrivato: false })
  expect([await leggiAcqua(g), await leggiAcqua('2027-01-06')]).toEqual([2250, 0])
  expect([scriviLitri(2000), scriviLitri(1750), scriviLitri(0)]).toEqual(['2', '1,75', '0'])
})
