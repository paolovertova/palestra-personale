import { afterEach, describe, expect, it, vi } from 'vitest'
import { db, scriviMeta, type Corsa } from '../../db/db'
import { kmDiOggi } from '../corsa/adattiva'
import { trovaEsercizio } from '../esercizi/catalogo'
import { giornoDelPiano, leggiPiano, serieDi, type GiornoPiano, type Piano } from './piano'
import { conDueGiorni, conSabatoLeggero, conSettimana28, conSettimana29, DAL_28, GIORNI_28 } from './settimana28'

const g = (tipo: GiornoPiano['tipo'], nome: string, kg?: number): GiornoPiano => ({ tipo, nome, esercizi: kg ? [{ esercizio: 'leg', serie: 3, rip: 10, recupero: 90, kg }] : [] })
const vecchio: Piano = { giorni: [g('palestra', 'A', 80), g('riposo', 'R'), g('corsa', 'C'), g('palestra', 'B'), g('corsa', 'L'), g('riposo', 'R'), g('palestra', 'D')], cambi: { '2026-12-26': 4, '2026-12-30': 0 }, pause: { '2026-12-24': 'Pausa festività' } }
const c = (data: string, km: number, tipo: Corsa['tipo']): Corsa => ({ id: data, data, km, minuti: km * 8, tipo, fonte: 'manuale' })

describe('settimana dal 28 dicembre', () => {
  afterEach(() => void vi.useRealTimers())

  it('parte il 28 e i giorni prima restano com’erano', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 29, 10), toFake: ['Date'] })
    await scriviMeta('piano', conSettimana28(vecchio))
    const p = await leggiPiano()
    expect(p.prossimo).toBeUndefined()
    expect(['28', '29', '30', '31'].map((d) => giornoDelPiano(p, `2026-12-${d}`).tipo)).toEqual(['corsa', 'palestra', 'riposo', 'corsa'])
    expect(giornoDelPiano(p, '2026-12-26').nome).toBe('L')
    expect(giornoDelPiano(p, '2026-12-27').nome).toBe('D')
    expect(giornoDelPiano(p, '2026-12-29').esercizi.find((x) => x.esercizio === 'leg')?.kg).toBe(80)
    await db.meta.delete('piano')
  })

  it('l’alternativa di Capodanno vale solo quando la scegli', () => {
    const p = { ...conSettimana28(vecchio), giorni: GIORNI_28 }
    expect(giornoDelPiano(p, '2027-01-01').esercizi).toHaveLength(8)
    p.alternative!['2027-01-01'].attiva = true
    expect(giornoDelPiano(p, '2027-01-01').esercizi.map((x) => x.esercizio)).toEqual(['trazioni', 'dip', 'piegamenti', 'plank-laterale'])
    expect(giornoDelPiano(p, '2027-01-08').esercizi).toHaveLength(8)
  })

  it('mette i due giorni nuovi al posto dei vecchi, prima e dopo il 28, e lascia quelli cambiati da te', () => {
    const prima = GIORNI_28.map((x, i) => (i === 1 ? { ...x, nome: 'Trazioni e dip zavorrati, gambe, braccia', esercizi: [{ esercizio: 'trazioni-zavorrate', serie: 4, rip: 4, recupero: 150, kg: 10 }] } : i === 4 ? { ...x, nome: 'Il mio venerdì', esercizi: [] } : x))
    const cambi = { '2026-12-30': 1 }
    const dopo = conDueGiorni({ giorni: vecchio.giorni, cambi, prossimo: { dal: DAL_28, nome: 'x', giorni: prima } })
    expect(dopo.prossimo!.giorni[1].esercizi.map((x) => x.esercizio)).toEqual(['trazioni', 'dip', 'leg', 'panca-manubri', 'goblet-squat', 'affondi', 'alzate-cavo', 'curl-martello'])
    expect(dopo.prossimo!.giorni[1].esercizi[2].kg).toBe(80)
    expect(dopo.prossimo!.giorni[4].nome).toBe('Il mio venerdì')
    expect(dopo.cambi).toEqual(cambi)
    expect(conDueGiorni({ giorni: prima, prima: { al: DAL_28, giorni: vecchio.giorni } }).giorni[1].esercizi).toHaveLength(8)
    expect(conDueGiorni(vecchio)).toBe(vecchio)
  })

  it('dal 29 al 3: riposo, riposo, palestra, corsa da 2 km, palestra, riposo; poi la settimana tipo', () => {
    const p = conSettimana29({ giorni: GIORNI_28 })
    const giorni = ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05'].map((d) => giornoDelPiano(p, d))
    expect(giorni.map((x) => x.tipo)).toEqual(['riposo', 'riposo', 'palestra', 'corsa', 'palestra', 'riposo', 'corsa', 'palestra'])
    expect([giorni[2].nome, giorni[3].corsa?.km, giorni[4].nome]).toEqual([GIORNI_28[1].nome, 2, GIORNI_28[4].nome])
  })

  it('sabato 2 palestra leggera tra due riposi, poi la settimana tipo', () => {
    const p = conSabatoLeggero(conSettimana29({ giorni: GIORNI_28 }))
    const giorni = ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-09'].map((d) => giornoDelPiano(p, d))
    expect(giorni.map((x) => x.tipo)).toEqual(['riposo', 'riposo', 'palestra', 'riposo', 'corsa', 'palestra', 'corsa'])
    expect(giorni[2].esercizi.map((x) => `${x.esercizio} ${serieDi(x, 'rientro')}x${x.rip}`)).toEqual(['lat 4x10', 'dip 3x8', 'rem 3x10', 'leg-curl 3x12', 'croci 3x12', 'curl 3x10', 'push 3x12', 'plank-laterale 2x30'])
    expect(giorni[2].esercizi.every((x) => trovaEsercizio(x.esercizio))).toBe(true)
    expect(serieDi(giorni[5].esercizi[0], 'rientro')).toBe(3)
  })

  it('tutti gli esercizi esistono', () => {
    for (const x of GIORNI_28.flatMap((y) => y.esercizi)) expect(trovaEsercizio(x.esercizio), x.esercizio).toBeTruthy()
  })

  it('le corse fisse restano uguali, cambiate a mano solo per quel giorno', () => {
    const fatte = [c('2026-12-28', 2, 'facile')]
    const km = (data: string, scelta: { data: string; km: number } | null = null) => kmDiOggi('facile', data, fatte, 3.25, scelta, DAL_28, undefined, true).km
    expect([km('2026-12-31'), km('2027-01-07'), km('2026-12-31', { data: '2026-12-31', km: 3 }), km('2027-01-07', { data: '2026-12-31', km: 3 })]).toEqual([3.25, 3.25, 3, 3.25])
  })

  it('i km ripartono da 2 e 3,5, poi 250 m in più', () => {
    const prima = [c('2026-12-23', 3.26, 'facile'), c('2026-12-26', 3.5, 'lunga')]
    const scelta = { data: '2026-12-18', km: 3.5 }
    expect(kmDiOggi('facile', '2026-12-28', prima, 2, scelta, DAL_28).km).toBe(2)
    const dopo = [...prima, c('2026-12-28', 2, 'facile'), c('2026-12-31', 2.5, 'ripetute')]
    expect(kmDiOggi('lunga', '2027-01-02', dopo, 3.5, scelta, DAL_28).km).toBe(3.5)
    expect(kmDiOggi('facile', '2027-01-04', dopo, 2, scelta, DAL_28).km).toBe(2.25)
    expect(kmDiOggi('lunga', '2027-01-09', [...dopo, c('2027-01-02', 3.5, 'lunga')], 3.5, scelta, DAL_28).km).toBe(3.75)
  })
})
