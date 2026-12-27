import { describe, expect, it } from 'vitest'
import { MOVIMENTI } from '../mobilita/movimenti'
import { ESERCIZI } from './catalogo'
import { haCorpo, SCENE, svgCorpo } from './corpo'
import { haDisegno } from './disegni'

describe('il corpo disegnato', () => {
  it('ogni movimento di mobilità e ogni esercizio ha il suo disegno', () => {
    expect(MOVIMENTI.filter((m) => !haCorpo(m.modello)).map((m) => m.id)).toEqual([])
    expect(ESERCIZI.filter((e) => !haDisegno(e.id) && !haCorpo(e.modello)).map((e) => e.id)).toEqual([])
  })
  it('esce sempre un disegno valido, e le due pose hanno lo stesso riquadro', () => {
    const riquadro = (s: string) => s.match(/viewBox="([^"]+)"/)![1]
    for (const k of Object.keys(SCENE)) {
      const [a, b] = (['A', 'B'] as const).map((p) => svgCorpo(k, p, { principali: ['glutei', 'spalle'], secondari: ['petto'] }, 'prova "x"'))
      expect(a + b, k).not.toMatch(/NaN|undefined|Infinity/)
      expect(riquadro(a), k).toBe(riquadro(b))
    }
  })
})
