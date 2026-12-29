import { expect, it } from 'vitest'
import { nomeUmore, umoreDaVoto } from './diario'

it('il voto del cerchio diventa una delle cinque facce', () => {
  expect([1, 2, 3, 5, 6, 8, 9, 10].map(umoreDaVoto)).toEqual([1, 1, 2, 3, 3, 4, 5, 5])
  expect(nomeUmore(1)).toBe('Triste')
  expect(nomeUmore(10)).toBe('Felice')
})
