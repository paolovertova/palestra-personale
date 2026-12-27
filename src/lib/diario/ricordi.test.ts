import { describe, expect, it } from 'vitest'
import type { Foto } from '../../db/db'
import { rifCamminata, rifCorsa, ricordi } from './ricordi'

const f = (id: string, data: string, rif: string, tipo: Foto['tipo'] = 'uscita'): Foto => ({ id, tipo, rif, data, immagine: '' })

describe('ricordi', () => {
  it('ogni foto ha i km della sua uscita, dalla più recente; le altre foto restano fuori', () => {
    const r = ricordi([f('a', '2026-12-23', rifCorsa('x')), f('b', '2026-12-27', rifCamminata('2026-12-27')), f('c', '2026-12-26', rifCorsa('tolta')), f('d', '2026-12-28', 'chest', 'esercizio')], [{ id: 'x', km: 3.26 }], { '2026-12-27': 6.5 })
    expect(r.map((x) => [x.foto.id, x.che, x.km])).toEqual([['b', 'camminata', 6.5], ['c', 'corsa', undefined], ['a', 'corsa', 3.26]])
  })
})
