import { describe, expect, it } from 'vitest'
import { perLaVoce } from './voce'

describe('voce del Coach', () => {
  it('legge numeri e unità a parole', () => {
    expect(perLaVoce('Fai **3×10** a 42,5 kg')).toBe('Fai 3 serie da 10 a 42 virgola 5 chili')
    expect(perLaVoce('Corri 5 km a 5:30/km per 30 min')).toBe('Corri 5 chilometri a 5 e 30 al chilometro per 30 minuti')
  })
})
