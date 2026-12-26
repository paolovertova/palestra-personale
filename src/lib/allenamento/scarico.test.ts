import { describe, expect, it } from 'vitest'
import type { Corsa, Seduta } from '../../db/db'
import { trovaEsercizio } from '../esercizi/catalogo'
import { kmDiOggi } from '../corsa/adattiva'
import { consiglioCarico, serieProposte } from './calcoli'
import { inScarico, leggeroIl, senzaLeggeri, settimanaCiclo } from './scarico'

const corsa = (data: string, km: number): Corsa => ({ id: data, data, km, minuti: km * 8, tipo: 'lunga', fonte: 'manuale' })
const seduta = (data: string, kg: number): Seduta => ({ id: data, data, esercizio: 'panca-manubri', serie: [1, 2, 3].map(() => ({ kg, rip: 10, fatta: true })) })

describe('settimana di scarico', () => {
  it('cade ogni quinta settimana, dal 28 dicembre', () => {
    expect(settimanaCiclo('2026-12-27')).toBeNull()
    expect(settimanaCiclo('2026-12-28')).toBe(1)
    expect(settimanaCiclo('2027-01-24')).toBe(4)
    expect(['2027-01-25', '2027-01-31', '2027-03-01'].every((d) => inScarico(d))).toBe(true)
    // anche dopo il cambio dell'ora
    expect(settimanaCiclo('2027-04-05')).toBe(5)
    expect(inScarico('2027-02-01')).toBe(false)
    expect(inScarico('2027-01-28', ['2027-01-25'])).toBe(false)
  })
  it('accorcia le corse e poi riparte dai km di prima', () => {
    const s = (d: string) => inScarico(d)
    const prima = [corsa('2027-01-16', 4), corsa('2027-01-23', 4.25)]
    expect(kmDiOggi('lunga', '2027-01-30', prima, 3, null, '', s).km).toBe(3.25)
    expect(kmDiOggi('lunga', '2027-02-06', [...prima, corsa('2027-01-30', 3.25)], 3, null, '', s).km).toBe(4.5)
    // la gara non si accorcia
    expect(kmDiOggi('gara', '2027-01-31', [], 10, null, '2027-01-31', s).km).toBe(10)
  })
  it('alleggerisce i pesi e non rovina i progressi', () => {
    const e = trovaEsercizio('panca-manubri')!
    const voce = { esercizio: e.id, serie: 3, rip: 10, recupero: 90, kg: 20 }
    const storico = [seduta('2027-01-19', 20)]
    const pieno = consiglioCarico(e, voce, storico)
    const leggero = consiglioCarico(e, voce, storico, 'scarico')
    expect(leggero.kg).toBeLessThan(pieno.kg)
    expect(leggero.testo).toContain('scarico')
    expect(serieProposte(e, voce, leggero, false, 'scarico')).toHaveLength(2)
    expect(consiglioCarico(e, voce, senzaLeggeri([...storico, seduta('2027-01-26', leggero.kg)], leggeroIl({}, [], [])))).toEqual(pieno)
  })
})
