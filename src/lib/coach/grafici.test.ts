import { describe, expect, it } from 'vitest'
import { PIANO_INIZIALE } from '../allenamento/piano'
import type { Dati } from './analisi'
import { calcolaGrafico, estraiGrafici, graficiDaDomanda } from './grafici'

const d: Dati = {
  sedute: [
    { id: '2026-12-01|panca', data: '2026-12-01', esercizio: 'panca', serie: [{ kg: 40, rip: 8, fatta: true }] },
    { id: '2026-12-08|panca', data: '2026-12-08', esercizio: 'panca', serie: [{ kg: 42.5, rip: 8, fatta: true }] },
  ],
  corse: [
    { id: 'a', data: '2026-12-10', km: 3, minuti: 24, tipo: 'facile', fonte: 'manuale' },
    { id: 'b', data: '2026-12-13', km: 4, minuti: 32, tipo: 'facile', fonte: 'manuale' },
  ],
  misure: [{ id: '2026-12-01', peso: 80 }, { id: '2026-12-15', peso: 79.4 }],
  benessere: [
    { id: '2026-12-16', sonnoOre: 7, sonno: 3, fatica: 3, umore: 4, dolori: [] },
    { id: '2026-12-17', sonnoOre: 6.5, sonno: 3, fatica: 3, umore: 2, dolori: [] },
  ],
  piano: PIANO_INIZIALE,
  mobilita: [],
  oggi: new Date(2026, 11, 18),
  integratori: [{ id: 'b12', nome: 'Vitamina B12', quando: 'La mattina' }],
  presi: { '2026-12-18': ['b12'], '2026-12-17': ['b12'] },
}

describe('grafici del coach', () => {
  it('calcola i grafici dai dati veri', () => {
    const peso = calcolaGrafico(d, 'peso')
    expect(peso?.tipo === 'linea' && peso.punti.map((p) => p.y)).toEqual([80, 79.4])
    const integr = calcolaGrafico(d, 'integratori')
    expect(integr?.tipo === 'barre' && integr.barre[0].testo).toBe('2/7')
    const panca = calcolaGrafico(d, 'carico:panca')
    expect(panca?.tipo === 'linea' && panca.punti.map((p) => p.y)).toEqual([40, 42.5])
    expect(calcolaGrafico(d, 'inventato')).toBeNull()
  })
  it('capisce quale grafico chiede la domanda', () => {
    expect(graficiDaDomanda(d, 'fammi vedere il mio peso')).toEqual(['peso'])
    expect(graficiDaDomanda(d, 'quanto ho dormito?')).toEqual(['sonno'])
    expect(graficiDaDomanda(d, 'grafico dei km di corsa')).toEqual(['km'])
    expect(graficiDaDomanda(d, 'che pesi metto oggi?')).toEqual([])
  })
  it('toglie i segnaposto dalla risposta del coach', () => {
    expect(estraiGrafici('Stai andando bene.\n[grafico:km]\n[grafico:carico:panca]')).toEqual({ testo: 'Stai andando bene.', grafici: ['km', 'carico:panca'] })
  })
})
