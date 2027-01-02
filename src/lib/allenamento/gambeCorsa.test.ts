import { expect, it } from 'vitest'
import { svgCorpo, haCorpo } from '../esercizi/corpo'
import { trovaEsercizio } from '../esercizi/catalogo'
import { passiFatti } from '../obiettivi/montagna'
import { giornoDelPiano, haMiniScheda, type Piano } from './piano'
import { conGambeDopoCorsa, conSettimana28 } from './settimana28'

const base = conSettimana28({ giorni: Array.from({ length: 7 }, () => ({ tipo: 'riposo' as const, nome: 'Riposo', esercizi: [] })) } as Piano)
const p = { ...base, giorni: base.prossimo!.giorni, prima: { al: '2026-12-28', giorni: base.giorni }, prossimo: undefined } as Piano

it('gambe dopo le corse di lunedì e giovedì, mai dopo la lunga; i km non cambiano', () => {
  const dopo = conGambeDopoCorsa(p)
  const conMini = dopo.giorni.map((g, i) => (haMiniScheda(g) ? i : -1)).filter((i) => i >= 0)
  expect(conMini).toEqual([0, 3])
  dopo.giorni.forEach((g, i) => expect(g.corsa).toEqual(p.giorni[i].corsa))
  for (const i of [1, 2, 4, 5, 6]) expect(dopo.giorni[i]).toEqual(p.giorni[i])
  for (const v of [...dopo.giorni[0].esercizi, ...dopo.giorni[3].esercizi]) {
    const e = trovaEsercizio(v.esercizio)!
    expect(e, v.esercizio).toBeTruthy()
    if (v.esercizio !== 'ponte-glutei') expect(haCorpo(e.modello) && svgCorpo(e.modello, 'B', e, e.nome).length > 500, v.esercizio).toBe(true)
  }
  expect(giornoDelPiano(dopo, '2027-01-04').esercizi.length).toBe(3)
  expect(conGambeDopoCorsa(dopo)).toEqual(dopo)
})
it('la mini scheda non conta come giorno di palestra né come passo sulla montagna', () => {
  const seduta = { id: '2027-01-04|ponte-glutei', data: '2027-01-04', esercizio: 'ponte-glutei', serie: [{ kg: 0, rip: 12, fatta: true }] }
  expect(passiFatti({ corse: [], sedute: [{ ...seduta, mini: true }] })).toHaveLength(0)
  expect(passiFatti({ corse: [], sedute: [seduta] })).toHaveLength(1)
})
