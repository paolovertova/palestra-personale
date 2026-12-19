import { describe, expect, it } from 'vitest'
import type { Corsa } from '../../db/db'
import { giornoDelPiano, PIANO_INIZIALE, type Piano } from './piano'
import { scambioPerCorsa } from './scambi'
import { conCambio, RIPOSO } from './piano'
import { ripristina19, settimanaDel14 } from './sostituzioni'

// la settimana tipo di Paolo: lun palestra, mar riposo, mer corsa, gio palestra, ven corsa, sab riposo, dom palestra
const g = (tipo: 'palestra' | 'corsa' | 'riposo', nome: string) => ({ tipo, nome, esercizi: [], ...(tipo === 'corsa' ? { corsa: { tipo: 'facile' as const, km: 3 } } : {}) })
const piano: Piano = { ...PIANO_INIZIALE, giorni: [g('palestra', 'Petto'), g('riposo', 'Riposo'), g('corsa', 'Ripetute'), g('palestra', 'Trazioni'), g('corsa', 'Lunga'), g('riposo', 'Riposo'), g('palestra', 'Spalle')] }
const corsa = (data: string): Corsa => ({ id: data, data, km: 3, minuti: 24, tipo: 'facile', fonte: 'manuale' })

describe('scambi', () => {
  it('una corsa in un giorno di palestra prende il posto della corsa della settimana', () => {
    // giovedì 17 corro invece di fare palestra: la corsa di venerdì 18 va a giovedì, la palestra a venerdì
    const p = scambioPerCorsa(piano, '2026-12-17', [])!
    expect(giornoDelPiano(p, '2026-12-17').tipo).toBe('corsa')
    expect(giornoDelPiano(p, '2026-12-18').nome).toBe('Trazioni')
    // se la corsa di venerdì è già fatta, prende quella di mercoledì
    const q = scambioPerCorsa(piano, '2026-12-17', [corsa('2026-12-18')])!
    expect(giornoDelPiano(q, '2026-12-16').nome).toBe('Trazioni')
    // in un giorno di corsa non serve
    expect(scambioPerCorsa(piano, '2026-12-18', [])).toBeNull()
  })
  it('la settimana del 14 dicembre come l’hai fatta', async () => {
    const p = await settimanaDel14(piano)
    expect(giornoDelPiano(p, '2026-12-16').tipo).toBe('riposo')
    expect(giornoDelPiano(p, '2026-12-19').nome).toBe('Spalle')
    expect(giornoDelPiano(p, '2026-12-20').tipo).toBe('riposo')
    // se sabato e domenica li hai già cambiati tu, li lascia come sono
    const mio = { ...piano, cambi: { '2026-12-19': 6, '2026-12-20': 5 } }
    expect((await settimanaDel14(mio)).cambi).toMatchObject(mio.cambi)
  })
  it('sabato 19 rimesso com’era dopo un tocco sbagliato', async () => {
    const giusto = await settimanaDel14(piano)
    const controlla = (p: Piano) => {
      expect(giornoDelPiano(p, '2026-12-16').tipo).toBe('riposo')
      expect(giornoDelPiano(p, '2026-12-17').nome).toBe('Trazioni')
      expect(giornoDelPiano(p, '2026-12-18').nome).toBe('Lunga')
      expect(giornoDelPiano(p, '2026-12-19').nome).toBe('Spalle')
      expect(giornoDelPiano(p, '2026-12-20').tipo).toBe('riposo')
    }
    // «Salto: oggi riposo»
    controlla(ripristina19(conCambio(giusto, { '2026-12-19': RIPOSO })))
    // «Rimetti come da piano»
    controlla(ripristina19(conCambio(giusto, { '2026-12-19': null })))
    // scambiato con venerdì
    controlla(ripristina19(conCambio(giusto, { '2026-12-19': 4, '2026-12-18': 6 })))
    // se è già giusto non cambia niente
    expect(ripristina19(giusto)).toBe(giusto)
  })
})
