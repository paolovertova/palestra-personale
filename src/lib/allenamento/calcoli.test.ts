import { describe, expect, it } from 'vitest'
import type { Seduta } from '../../db/db'
import { trovaEsercizio } from '../esercizi/catalogo'
import { consiglioCarico, dischi, massimale, riscaldamento, serieProposte } from './calcoli'

const seduta = (data: string, kg: number, rip: number[]): Seduta => ({ id: `${data}|chest`, data, esercizio: 'chest', serie: rip.map((r) => ({ kg, rip: r, fatta: true })) })
const chest = trovaEsercizio('chest')!
const voce = { esercizio: 'chest', serie: 3, rip: 10, recupero: 90 }

describe('calcoli', () => {
  it('massimale stimato', () => {
    expect(massimale(60, 10)).toBe(80)
    expect(massimale(100, 1)).toBe(100)
    expect(massimale(0, 5)).toBe(0)
  })

  it('dischi per lato', () => {
    expect(dischi(60)).toEqual({ perLato: [20], resto: 0 })
    expect(dischi(72.5)).toEqual({ perLato: [25, 1.25], resto: 0 })
    expect(dischi(21).resto).toBe(1)
  })

  it('riscaldamento solo per pesi da 20 kg in su', () => {
    expect(riscaldamento(15)).toEqual([])
    expect(riscaldamento(60).map((s) => s.kg)).toEqual([30, 42.5])
  })

  it('doppia progressione: sale, resta, cambia schema', () => {
    expect(consiglioCarico(chest, voce, []).tipo).toBe('inizio')
    expect(consiglioCarico(chest, voce, [seduta('2026-01-01', 40, [10, 10, 10])])).toMatchObject({ kg: 42.5, tipo: 'sali' })
    expect(consiglioCarico(chest, voce, [seduta('2026-01-01', 40, [10, 9, 8])])).toMatchObject({ kg: 40, tipo: 'resta' })
    const fermo = [seduta('2026-01-01', 40, [10, 9, 8]), seduta('2026-01-03', 40, [10, 9, 8]), seduta('2026-01-05', 40, [10, 8, 8])]
    expect(consiglioCarico(chest, voce, fermo)).toMatchObject({ tipo: 'fermo', rip: 8 })
  })

  it('giornata leggera: meno peso e una serie in meno', () => {
    const c = consiglioCarico(chest, voce, [seduta('2026-01-01', 40, [10, 10, 10])], true)
    expect(c).toMatchObject({ kg: 35, tipo: 'leggera' })
    expect(serieProposte(chest, voce, c, false, true)).toHaveLength(2)
    expect(serieProposte(chest, voce, c, true, true).filter((s) => s.riscaldamento)).toHaveLength(2)
  })
})

describe('peso di partenza dal piano', () => {
  it('senza storico usa i kg del piano', async () => {
    const { ESERCIZI } = await import('../esercizi/catalogo')
    const panca = ESERCIZI.find((e) => e.id === 'panca')!
    const c = consiglioCarico(panca, { esercizio: 'panca', serie: 4, rip: 8, recupero: 90, kg: 62.5 }, [])
    expect(c.kg).toBe(62.5)
  })
})

describe('com’è andata secondo te', () => {
  const con = (sensazione: Seduta['sensazione'], rip: number[]) => ({ ...seduta('2026-01-01', 40, rip), sensazione })
  it('facile: sale anche se mancava qualche ripetizione', () => {
    expect(consiglioCarico(chest, voce, [con('facile', [10, 9, 8])])).toMatchObject({ kg: 42.5, tipo: 'sali' })
  })
  it('medio: segue le ripetizioni fatte', () => {
    expect(consiglioCarico(chest, voce, [con('medio', [10, 10, 10])])).toMatchObject({ kg: 42.5, tipo: 'sali' })
    expect(consiglioCarico(chest, voce, [con('medio', [10, 9, 8])])).toMatchObject({ kg: 40, tipo: 'resta' })
  })
  it('difficile: resta se le ha fatte tutte, scende se no', () => {
    expect(consiglioCarico(chest, voce, [con('difficile', [10, 10, 10])])).toMatchObject({ kg: 40, tipo: 'resta' })
    expect(consiglioCarico(chest, voce, [con('difficile', [10, 8, 7])])).toMatchObject({ kg: 37.5, tipo: 'scendi' })
  })
})
