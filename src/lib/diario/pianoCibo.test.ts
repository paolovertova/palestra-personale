import { describe, expect, it } from 'vitest'
import { cambiaPasto, daJsonGemini, giorniDelTitolo, leggiPianoTesto, pastiDelPiano, prossimoLunedi, rimettiGiorno, scambiaGiorni, scambiaPasto, type PianoCibo } from './pianoCibo'

describe('piano alimentare', () => {
  it('legge un piano con i giorni', () => {
    const g = leggiPianoTesto(`## Lunedì e giovedì
**Colazione (7:30):** yogurt greco 150 g, avena 40 g
- Spuntino: una mela
Pranzo:
- Riso 80 g
- Pollo 150 g
Spuntino: 20 g di mandorle
Cena: salmone e verdure

Martedì
Colazione: pane e marmellata
Pranzo: pasta al pomodoro`)!
    expect(g[0].colazione).toEqual(['yogurt greco 150 g, avena 40 g'])
    expect(g[0].spuntino).toEqual(['una mela'])
    expect(g[3].pranzo).toEqual(['Riso 80 g', 'Pollo 150 g'])
    expect(g[0].merenda).toEqual(['20 g di mandorle'])
    expect(g[0].cena).toEqual(['salmone e verdure'])
    expect(g[1].colazione).toEqual(['pane e marmellata'])
    expect(g[2]).toEqual({})
  })
  it('senza giorni vale per tutta la settimana', () => {
    const g = leggiPianoTesto('Colazione: latte e biscotti\nCena: minestrone')!
    expect(g.every((x) => x.cena?.[0] === 'minestrone')).toBe(true)
    expect(leggiPianoTesto('ciao come stai')).toBeNull()
  })
  it('riconosce i titoli dei giorni', () => {
    expect(giorniDelTitolo('Lunedì - Venerdì')).toEqual([0, 1, 2, 3, 4])
    expect(giorniDelTitolo('Weekend')).toEqual([5, 6])
    expect(giorniDelTitolo('Giorno 3')).toEqual([2])
    expect(giorniDelTitolo('Pasta al pomodoro')).toBeNull()
  })
  it('parte da lunedì, scambia e cambia', () => {
    expect(prossimoLunedi(new Date(2026, 11, 19))).toBe('2026-12-21')
    expect(prossimoLunedi(new Date(2026, 11, 21))).toBe('2026-12-21')
    const p: PianoCibo = { inizio: '2026-12-21', giorni: Array.from({ length: 7 }, (_, i) => ({ pranzo: [`pranzo ${i}`], cena: [`cena ${i}`] })) }
    expect(pastiDelPiano(p, '2026-12-20')).toBeNull()
    expect(pastiDelPiano(p, '2026-12-23')?.pranzo).toEqual(['pranzo 2'])
    const s = scambiaGiorni(p, '2026-12-21', '2026-12-24')
    expect(pastiDelPiano(s, '2026-12-21')?.cena).toEqual(['cena 3'])
    expect(pastiDelPiano(s, '2026-12-24')?.cena).toEqual(['cena 0'])
    expect(pastiDelPiano(s, '2026-12-28')?.cena).toEqual(['cena 0']) // la settimana dopo non cambia
    const q = scambiaPasto(p, '2026-12-21', '2026-12-22', 'pranzo')
    expect(pastiDelPiano(q, '2026-12-21')).toEqual({ pranzo: ['pranzo 1'], cena: ['cena 0'] })
    const una = cambiaPasto(p, '2026-12-22', 'cena', ['pizza', ' '], false)
    expect(pastiDelPiano(una, '2026-12-22')?.cena).toEqual(['pizza'])
    expect(pastiDelPiano(una, '2026-12-29')?.cena).toEqual(['cena 1'])
    const sempre = cambiaPasto(p, '2026-12-22', 'cena', ['pizza'], true)
    expect(pastiDelPiano(sempre, '2026-12-29')?.cena).toEqual(['pizza'])
    expect(pastiDelPiano(rimettiGiorno(una, '2026-12-22'), '2026-12-22')?.cena).toEqual(['cena 1'])
  })
  it('legge la risposta di Gemini', () => {
    const g = daJsonGemini('```json\n{"giorni":[{"colazione":["Yogurt 150 g"],"cena":["Pesce"]}]}\n```')!
    expect(g).toHaveLength(7)
    expect(g[6].colazione).toEqual(['Yogurt 150 g'])
    expect(daJsonGemini('boh')).toBeNull()
  })
})
