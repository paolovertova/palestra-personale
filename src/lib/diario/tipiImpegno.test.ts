import { describe, expect, it } from 'vitest'
import { tipoDalTitolo, tipoDi } from './tipiImpegno'

describe('tipi di impegno', () => {
  it('capisce di che si tratta dal titolo', () => {
    expect(['Visita dal medico', 'Compleanno di Marco', 'Esame di meccanica', 'Cena con i miei', 'Tennis', 'Cambio gomme', 'Fare la spesa', 'Boh', 'Esami del sangue'].map(tipoDalTitolo)).toEqual(['medico', 'compleanno', 'studio', 'tavola', 'sport', 'auto', 'casa', 'altro', 'medico'])
  })
  it('vince la tua scelta', () => {
    expect(tipoDi({ titolo: 'Cena', tipo: 'amici' })).toBe('amici')
    expect(tipoDi({ titolo: 'Cena', tipo: 'inventato' })).toBe('tavola')
  })
})
