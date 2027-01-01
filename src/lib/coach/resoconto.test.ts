import { describe, expect, it } from 'vitest'
import type { Dati } from './analisi'
import { resocontoDi, resoconto, scoperte } from './resoconto'
import { giornoMese } from '../diario/mese'

const riposo = { tipo: 'riposo' as const, nome: 'Riposo', esercizi: [] }
const corsa = (nome: string, km: number) => ({ tipo: 'corsa' as const, nome, esercizi: [], corsa: { tipo: 'facile' as const, km } })
const pesi = { tipo: 'palestra' as const, nome: 'Palestra', esercizi: [{ esercizio: 'lat', serie: 3, rip: 10, recupero: 90 }] }
const d = (x: Partial<Dati>): Dati => ({ sedute: [], corse: [], misure: [], benessere: [], mobilita: [], piano: { giorni: [corsa('Corsa facile', 2), pesi, riposo, corsa('Corsa media', 3), pesi, corsa('Corsa lunga', 4), riposo] }, oggi: new Date(2027, 0, 20, 10), ...x }) as Dati
const c = (data: string, km: number, voto?: number) => ({ id: data, data, km, minuti: km * 8, tipo: 'facile' as const, fonte: 'manuale' as const, voto })
const s = (data: string, kg: number, voto?: number) => ({ id: `${data}|lat`, data, esercizio: 'lat', serie: [1, 2, 3].map(() => ({ kg, rip: 10, fatta: true })), voto })

describe('resoconto ragionato', () => {
  it('a metà settimana confronta gli stessi giorni, e oggi non conta come saltato', () => {
    // lunedì 18 corsa fatta, martedì 19 palestra fatta; mercoledì 20 è oggi
    const r = resocontoDi(d({ corse: [c('2027-01-11', 2), c('2027-01-14', 3), c('2027-01-18', 2.5)], sedute: [s('2027-01-12', 50), s('2027-01-19', 52.5)] }), 'settimana')
    expect([r.da, r.a, r.inCorso, r.titolo]).toEqual(['2027-01-18', '2027-01-24', true, 'Sei in linea'])
    const a = Object.fromEntries(r.aree.map((x) => [x.id, x]))
    expect(a.allenamenti.valore).toBe('2 su 2')
    // la scorsa settimana fino a mercoledì erano 2 km, non 5
    expect(a.corsa.confronto).toEqual({ testo: '+0,5 km', meglio: true })
    expect(a.forza.valore).toBe('1 in crescita')
    expect(r.bene.join(' ')).toContain('Lat machine +5%')
    expect(r.mancano).toContain('sonno')
  })
  it('la mossa è una sola, la più importante: dolore prima di tutto, poi allenamenti saltati, poi il sonno', () => {
    const poco = Object.fromEntries(['18', '19', '20'].map((x) => [`2027-01-${x}`, { sonnoOre: 5.5 }]))
    const saltati = d({ corse: [c('2027-01-04', 2)], oggi: new Date(2027, 0, 24, 20), salute: poco as Dati['salute'] })
    const r = resocontoDi(saltati, 'settimana')
    expect(r.mossa.testo).toContain('Hai saltato 5 allenamenti')
    expect(r.occhio[0].testo).toContain('Dormi 5 h 30')
    const male = ['18', '19'].map((x) => ({ id: `2027-01-${x}`, sonno: 3, fatica: 3, umore: 3, dolori: ['Ginocchio'] }))
    expect(resocontoDi({ ...saltati, benessere: male }, 'settimana').mossa.testo).toContain('«ginocchio» 2 volte')
  })
  it('un salto grosso di km non è festeggiato', () => {
    const r = resocontoDi(d({ corse: [c('2027-01-11', 3), c('2027-01-13', 3), c('2027-01-18', 5), c('2027-01-19', 5)] }), 'settimana')
    expect(r.aree.find((x) => x.id === 'corsa')?.tono).toBe('medio')
    expect(r.mossa.testo).toContain('salto grosso')
  })
  it('i legami si dicono solo con abbastanza giorni', () => {
    const giorni = ['04', '05', '07', '08', '09', '11']
    const corse = giorni.map((x, i) => c(`2027-01-${x}`, 2, i < 3 ? 8 : 6))
    const salute = Object.fromEntries(giorni.map((x, i) => [`2027-01-${x}`, { sonnoOre: i < 3 ? 8 : 6 }])) as Dati['salute']
    expect(scoperte(d({ corse, salute }))[0]).toContain('voto medio 8, contro 6')
    expect(scoperte(d({ corse: corse.slice(0, 4), salute }))).toEqual([])
  })
  it('senza dati non si rompe, e il mese funziona', () => {
    expect(resocontoDi(d({}), 'mese').titolo).toBe('Mese fermo')
    expect(resoconto(d({}))).toContain('La prossima mossa')
    expect(resocontoDi(d({}), 'mese', new Date(2026, 11, 5)).a).toBe('2026-12-31')
  })
  it('nei riposi la mobilità di ogni giorno non diventa un allenamento nel calendario', () => {
    const x = d({ mobilita: [{ data: '2027-01-20', routine: 'mobilita-1' }] })
    expect(giornoMese(x, '2027-01-20')).toMatchObject({ tipo: 'riposo', fatto: false })
  })
})
