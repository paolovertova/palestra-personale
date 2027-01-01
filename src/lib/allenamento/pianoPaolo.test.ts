import { inRientro, leggiRientriSaltati } from './scarico'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, leggiMeta, scriviMeta } from '../../db/db'
import { creaBackup, ripristinaBackup } from '../backup'
import type { PianoCibo } from '../diario/pianoCibo'
import { trovaEsercizio } from '../esercizi/catalogo'
import { giornoDelPiano, leggiPiano, PIANO_INIZIALE, pianoDel, type Piano } from './piano'
import { GIORNI_PAOLO, togliCorsaDoppia } from './pianoPaolo'
import { applicaSostituzioni } from './sostituzioni'

const tipi = (p: Piano) => ['21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31'].map((d) => giornoDelPiano(pianoDel(p, `2026-12-${d}`), `2026-12-${d}`).tipo)
const GIUSTI = ['palestra', 'riposo', 'corsa', 'riposo', 'riposo', 'corsa', 'palestra', 'corsa', 'riposo', 'riposo', 'riposo']
const vuota = async () => {
  for (const t of db.tables) await t.clear()
}

describe('app vuota (appena rimessa nella Home)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 25, 9), toFake: ['Date'] })
    await vuota()
  })
  afterEach(() => void vi.useRealTimers())

  it('parte dal piano di Paolo, con la pausa di Natale e la settimana dal 28', async () => {
    await applicaSostituzioni()
    const p = await leggiPiano()
    expect(tipi(p)).toEqual(GIUSTI)
    expect(giornoDelPiano(p, '2026-12-25').nome).toBe('Pausa festività')
    // domenica 27 zavorrati, martedì 5 corpo libero con leg press, goblet squat e affondi
    expect(giornoDelPiano(p, '2026-12-27').esercizi[0].esercizio).toBe('trazioni-zavorrate')
    expect(giornoDelPiano(pianoDel(p, '2027-01-05'), '2027-01-05').esercizi.map((x) => x.esercizio)).toEqual(['trazioni', 'dip', 'leg', 'panca-manubri', 'goblet-squat', 'affondi', 'alzate-cavo', 'curl-martello'])
    // la lat machine solo sabato 2, che è l'unico giorno alleggerito
    expect(JSON.stringify(p.prossimo)).not.toContain('"lat"')
    expect(giornoDelPiano(pianoDel(p, '2027-01-02'), '2027-01-02').esercizi[0].esercizio).toBe('lat')
    expect([await leggiRientriSaltati()].map((s) => ['2027-01-02', '2027-01-04', '2027-01-05'].map((x) => inRientro(x, p, [], s)))[0]).toEqual([true, false, false])
    // dal 4 gennaio la settimana normale, con tre corse tranquille
    expect(['2026-12-28', '2027-01-04', '2027-01-07', '2027-01-09'].map((x) => giornoDelPiano(pianoDel(p, x), x).corsa?.km)).toEqual([2, 2, 3.25, 3.75])
    expect(inRientro('2026-12-29', { ...p, malato: ['2026-12-26', '2026-12-27'] }, [], await leggiRientriSaltati())).toBe(false)
  })

  it('si ripara anche se era già stata aperta con la versione di prima', async () => {
    await applicaSostituzioni()
    // com'era: cambi segnati come fatti, ma nessun piano salvato (o quello d'esempio)
    for (const piano of [undefined, PIANO_INIZIALE]) {
      const fatte = await leggiMeta<string[]>('sostituzioni', [])
      await scriviMeta('sostituzioni', fatte.filter((x) => !x.includes('28-tre-corse') && !x.includes('piano-ritrovato')))
      if (piano) await scriviMeta('piano', piano)
      else await db.meta.delete('piano')
      await applicaSostituzioni()
      expect(tipi(await leggiPiano())).toEqual(GIUSTI)
      expect(giornoDelPiano(await leggiPiano(), '2026-12-27').esercizi[0].esercizio).toBe('trazioni-zavorrate')
    }
  })

  it('importando il backup vincono i dati veri, senza corse doppie', async () => {
    const vero: Piano = { giorni: GIORNI_PAOLO.map((g, i) => (i === 6 ? { ...g, nome: 'Il mio' } : g)) }
    await scriviMeta('piano', vero)
    await db.corse.put({ id: 'mia', data: '2026-12-23', km: 3.3, minuti: 27, tipo: 'facile', fonte: 'manuale' })
    await applicaSostituzioni()
    const cibo = await leggiMeta<PianoCibo | null>('piano-cibo', null)
    await scriviMeta('piano-cibo', { ...cibo!, cambi: { ...cibo!.cambi, '2026-12-26': {} } })
    const copia = JSON.stringify(await creaBackup())

    await vuota()
    vi.setSystemTime(new Date(2026, 11, 25, 20))
    await applicaSostituzioni()
    await ripristinaBackup(copia)
    await togliCorsaDoppia()
    await applicaSostituzioni()
    expect(giornoDelPiano(await leggiPiano(), '2026-12-27').nome).toBe('Il mio')
    expect((await leggiMeta<PianoCibo | null>('piano-cibo', null))?.cambi?.['2026-12-26']).toEqual({})
    expect((await db.corse.toArray()).map((c) => c.id)).toEqual(['mia'])
  })

  it('un piano tuo non si tocca', async () => {
    await scriviMeta('piano', { giorni: GIORNI_PAOLO.map((g, i) => (i === 6 ? { ...g, nome: 'Il mio' } : g)) })
    await applicaSostituzioni()
    expect(giornoDelPiano(await leggiPiano(), '2026-12-27').nome).toBe('Il mio')
  })

  it('tutti gli esercizi esistono', () => {
    for (const x of GIORNI_PAOLO.flatMap((g) => g.esercizi)) expect(trovaEsercizio(x.esercizio), x.esercizio).toBeTruthy()
  })
})
