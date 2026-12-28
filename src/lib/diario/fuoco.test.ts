import { expect, it } from 'vitest'
import { fuoco } from './fuoco'

it('il fuoco cresce con i giorni di fila', () => {
  expect(fuoco(0)).toEqual({ livello: 0, mancano: 1 })
  expect(fuoco(5)).toEqual({ livello: 2, mancano: 2 })
  expect(fuoco(7)).toEqual({ livello: 3, mancano: 7 })
  expect(fuoco(200)).toEqual({ livello: 6, mancano: null })
})
