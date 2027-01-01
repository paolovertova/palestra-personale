import { describe, expect, it } from 'vitest'
import { controlloDelMese } from './fineMese'

const foto = (data: string) => ({ data, tipo: 'fisico' as const })
describe('peso e foto di fine mese', () => {
  it('prima il punto di partenza, poi niente fino agli ultimi giorni', () => {
    expect(controlloDelMese('2027-01-02', [], [])).toEqual({ tipo: 'partenza', mese: '2027-01', peso: false, foto: false })
    expect(controlloDelMese('2027-01-02', [{ id: '2027-01-02', peso: 80 }], [])).toMatchObject({ tipo: 'partenza', peso: true, foto: false })
    const m = [{ id: '2027-01-02', peso: 80 }]
    const f = [foto('2027-01-03')]
    expect(controlloDelMese('2027-01-28', m, f)).toBeNull()
    expect(controlloDelMese('2027-01-29', m, f)).toEqual({ tipo: 'mese', mese: '2027-01', peso: false, foto: false })
    expect(controlloDelMese('2027-02-03', m, f)?.mese).toBe('2027-01')
    expect(controlloDelMese('2027-02-06', m, f)).toBeNull()
    expect(controlloDelMese('2027-01-31', [...m, { id: '2027-01-30', peso: 79 }], [...f, foto('2027-01-31')])).toBeNull()
    expect(controlloDelMese('2027-02-28', m, f)?.mese).toBe('2027-02')
  })
})
