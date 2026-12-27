import { describe, expect, it } from 'vitest'
import { PASSI } from './montagna'
import { ALTO, altezza, larghezzaA, profilo, strada, trattoDelPasso } from './plastico'

describe('la montagna in 3D', () => {
  it('ogni passo porta più in alto, fino alla cima', () => {
    let prima = -1
    for (let i = 0; i <= PASSI; i++) {
      const y = strada(trattoDelPasso(i))[1]
      expect(y).toBeGreaterThan(prima)
      prima = y
    }
    expect(trattoDelPasso(PASSI)).toBeCloseTo(1, 5)
    expect(prima).toBeGreaterThan(ALTO * 0.95)
  })
  it('la strada è appoggiata al terreno', () => {
    for (let i = 0; i <= PASSI; i++) {
      const [x, y, z] = strada(trattoDelPasso(i))
      expect(altezza(x, z)).toBeCloseTo(y, 2)
    }
  })
  it('larghezza e altezza sono una il contrario dell’altra', () => {
    for (const r of [0, 2, 5, 8]) expect(larghezzaA(profilo(r))).toBeCloseTo(r, 5)
  })
})
