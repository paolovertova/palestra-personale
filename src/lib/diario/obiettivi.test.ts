import { describe, expect, it } from 'vitest'
import { PIANO_INIZIALE } from '../allenamento/piano'
import type { Dati } from '../coach/analisi'
import { obiettiviDelGiorno } from './obiettivi'

const base: Dati = {
  sedute: [],
  corse: [],
  misure: [],
  benessere: [],
  piano: { ...PIANO_INIZIALE, cambi: { '2026-12-20': 7 } },
  mobilita: [],
  oggi: new Date(2026, 11, 20),
  integratori: [
    { id: 'b12', nome: 'B12', quando: 'Mattina' },
    { id: 'zinco', nome: 'Zinco', quando: 'Pranzo' },
  ],
  presi: { '2026-12-20': ['b12'] },
  pasti: [['2026-12-20', { pranzo: ['pasta'], cena: ['pesce'] }]],
}

describe('obiettivi', () => {
  it('integratori, allenamento, come stai, cibo', () => {
    const o = Object.fromEntries(obiettiviDelGiorno(base).map((x) => [x.id, x]))
    expect(o.integratori).toMatchObject({ fatto: false, dettaglio: '1 di 2' })
    expect(o.allenamento.fatto).toBe(true) // giorno di riposo
    expect(o.umore.fatto).toBe(false)
    // il piano alimentare parte il 21: oggi (20) non è un obiettivo
    expect(o.cibo).toBeUndefined()
    const tutto = obiettiviDelGiorno({ ...base, presi: { '2026-12-20': ['b12', 'zinco'] }, benessere: [{ id: '2026-12-20', sonno: 3, fatica: 3, umore: 4, dolori: [] }] })
    expect(tutto.every((x) => x.fatto)).toBe(true)
  })
  it('il piano alimentare conta dal giorno in cui parte', () => {
    const pianoCibo = { inizio: '2026-12-21', giorni: Array.from({ length: 7 }, () => ({ colazione: ['yogurt'], pranzo: ['riso'], merenda: ['gallette'], cena: ['pesce'] })) }
    const lun = { ...base, oggi: new Date(2026, 11, 21), pianoCibo, ciboFatti: { '2026-12-21': ['colazione' as const, 'pranzo' as const] } }
    const c = obiettiviDelGiorno(lun).find((x) => x.id === 'cibo')!
    expect(c).toMatchObject({ testo: 'Rispetta il piano alimentare', fatto: false, dettaglio: '2 di 4' })
    const tutto = { ...lun, ciboFatti: { '2026-12-21': ['colazione' as const, 'pranzo' as const, 'merenda' as const, 'cena' as const] } }
    expect(obiettiviDelGiorno(tutto).find((x) => x.id === 'cibo')!.fatto).toBe(true)
    expect(obiettiviDelGiorno({ ...base, pianoCibo }).find((x) => x.id === 'cibo')).toBeUndefined()
  })
})
