import { describe, expect, it } from 'vitest'
import type { Dati } from '../coach/analisi'
import type { GiornoPiano } from '../allenamento/piano'
import { cartolina, cartolinaPronta } from './cartolina'

const g = (tipo: GiornoPiano['tipo']): GiornoPiano => ({ tipo, nome: tipo, esercizi: [] })
const piano = { giorni: [g('corsa'), g('riposo'), g('corsa'), g('riposo'), g('corsa'), g('riposo'), g('riposo')] }
const d = (corse: string[], malato: string[] = []) =>
  ({ piano: { ...piano, malato }, corse: corse.map((data) => ({ data, km: 2.5, minuti: 15, tipo: 'facile' })), sedute: [], mobilita: [], benessere: [], oggi: new Date(2026, 11, 27, 20) }) as unknown as Dati
const DOM = new Date(2026, 11, 27, 20)

describe('cartolina della settimana', () => {
  it('conta allenamenti, km e stelle e sceglie il paesaggio', () => {
    const c = cartolina(d(['2026-12-21', '2026-12-23', '2026-12-25']), { '2026-12-22': ['a', 'b'], '2026-12-20': ['a'] }, DOM)
    expect(c).toMatchObject({ da: '2026-12-21', a: '2026-12-27', allenamenti: 3, previsti: 3, km: 7.5, stelle: 2, titolo: 'Settimana perfetta', scena: 'progressi', inCorso: false })
    expect(cartolina(d(['2026-12-21']), {}, DOM).scena).toBe('corsa')
    expect(cartolina(d([]), {}, DOM)).toMatchObject({ scena: 'riposo', titolo: 'Settimana di riposo' })
  })
  it('un giorno di malattia non toglie la settimana perfetta', () => {
    expect(cartolina(d(['2026-12-21', '2026-12-23'], ['2026-12-25']), {}, DOM).titolo).toBe('Settimana perfetta')
  })
  it('compare la domenica sera e il lunedì', () => {
    expect(cartolinaPronta(new Date(2026, 11, 27, 17))).toBeNull()
    expect(cartolinaPronta(DOM)).toEqual(DOM)
    expect(cartolinaPronta(new Date(2026, 11, 28, 9))?.getDate()).toBe(27)
    expect(cartolinaPronta(new Date(2026, 11, 29, 9))).toBeNull()
  })
})
