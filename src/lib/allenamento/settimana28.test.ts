import { afterEach, describe, expect, it, vi } from 'vitest'
import { db, scriviMeta, type Corsa } from '../../db/db'
import type { Dati } from '../coach/analisi'
import { kmDiOggi } from '../corsa/adattiva'
import { obiettiviDelGiorno } from '../diario/obiettivi'
import { leggiNumeroPassi } from '../diario/passi'
import { trovaEsercizio } from '../esercizi/catalogo'
import { giornoDelPiano, leggiPiano, type GiornoPiano, type Piano } from './piano'
import { conDueGiorni, conSettimana28, DAL_28, GIORNI_28 } from './settimana28'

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

  it('tutti gli esercizi esistono', () => {
    for (const x of GIORNI_28.flatMap((y) => y.esercizi)) expect(trovaEsercizio(x.esercizio), x.esercizio).toBeTruthy()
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

describe('passi', () => {
  it('l’obiettivo si completa arrivando ai passi del giorno', () => {
    const d = { sedute: [], corse: [], misure: [], benessere: [], mobilita: [], piano: vecchio, oggi: new Date(2026, 11, 22), obiettivoPassi: 8000 } as unknown as Dati
    const passi = (x: Dati) => obiettiviDelGiorno(x).find((o) => o.id === 'passi')
    expect(passi({ ...d, passi: { '2026-12-22': 6500 } })).toMatchObject({ fatto: false, dettaglio: '6.500' })
    expect(passi({ ...d, passi: { '2026-12-22': 8000 } })?.fatto).toBe(true)
    expect([leggiNumeroPassi('8.450'), leggiNumeroPassi('ciao')]).toEqual([8450, null])
  })
})
