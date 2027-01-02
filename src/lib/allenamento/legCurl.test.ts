import { expect, it } from 'vitest'
import { giornoDelPiano, type Piano, serieDi } from './piano'
import { conSabatoLeggero } from './settimana28'
import { conLegCurlInFondo, conStaccoSabato } from './sostituzioni'

it('sabato 2: squat con la kettlebell in più, leg curl per ultimo, il resto identico', () => {
  const p = conSabatoLeggero({ giorni: Array.from({ length: 7 }, () => ({ tipo: 'riposo' as const, nome: 'Riposo', esercizi: [] })) } as Piano)
  const prima = giornoDelPiano(p, '2027-01-02').esercizi
  const dopo = conLegCurlInFondo(p)
  const ora = giornoDelPiano(dopo, '2027-01-02').esercizi
  expect(ora.map((v) => v.esercizio)).toEqual(['lat', 'dip', 'rem', 'croci', 'curl', 'push', 'plank-laterale', 'goblet-squat', 'leg-curl'])
  for (const v of prima) expect(ora.find((x) => x.esercizio === v.esercizio)).toEqual(v)
  expect(serieDi(ora.find((v) => v.esercizio === 'goblet-squat')!, 'rientro')).toBe(3)
  expect(giornoDelPiano(dopo, '2027-01-09')).toEqual(giornoDelPiano(p, '2027-01-09'))
  expect(giornoDelPiano(conLegCurlInFondo(dopo), '2027-01-02').esercizi).toEqual(ora)
})

it('sabato 2: lo stacco rumeno prende il posto del leg curl, solo quel giorno', () => {
  const p = conLegCurlInFondo(conSabatoLeggero({ giorni: Array.from({ length: 7 }, () => ({ tipo: 'palestra' as const, nome: 'X', esercizi: [{ esercizio: 'leg-curl', serie: 3, rip: 12, recupero: 90 }] })) } as Piano))
  const dopo = conStaccoSabato(p)
  const ids = (x: Piano, d: string) => giornoDelPiano(x, d).esercizi.map((v) => v.esercizio)
  expect(ids(dopo, '2027-01-02')).toEqual([...ids(p, '2027-01-02').slice(0, -1), 'stacco'])
  expect(ids(dopo, '2027-01-08')).toEqual(['leg-curl'])
  expect(conStaccoSabato(dopo)).toEqual(dopo)
})
