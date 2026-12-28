import { describe, expect, it } from 'vitest'
import { CIMA, indiceDelPasso, LUOGHI, puntoDelPasso3D, PUNTI } from './cervino'
import { CAMPI, PASSI } from './montagna'

describe('il sentiero del Cervino', () => {
  it('va avanti a ogni passo e finisce in cima', () => {
    for (let i = 1; i <= PASSI; i++) expect(indiceDelPasso(i)).toBeGreaterThan(indiceDelPasso(i - 1))
    expect(indiceDelPasso(PASSI)).toBe(PUNTI - 1)
    puntoDelPasso3D(PASSI).forEach((v, k) => expect(v).toBeCloseTo(CIMA[k], 1))
  })
  it('ogni campo è più in alto di quello prima, alla quota del cartello', () => {
    CAMPI.forEach((c, i) => {
      const y = puntoDelPasso3D(c.a)[1]
      if (i) expect(y).toBeGreaterThan(puntoDelPasso3D(CAMPI[i - 1].a)[1])
      expect(Math.abs(y * 1000 - Number(/(\d+) m/.exec(LUOGHI[i])![1]))).toBeLessThan(30)
    })
  })
})
