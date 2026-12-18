import { describe, expect, it } from 'vitest'
import { cadeIl, delGiorno, fileIcs, momentoPromemoria, promemoriaTra, prossimi, type Appuntamento } from './calendario'
import { fraseDelGiorno } from './frasi'

const a = (x: Partial<Appuntamento>): Appuntamento => ({ id: 'a', data: '2026-12-21', titolo: 'Medico', promemoria: 60, ripeti: 'no', ...x })

describe('calendario', () => {
  it('ripetizioni', () => {
    expect(cadeIl(a({}), '2026-12-21')).toBe(true)
    expect(cadeIl(a({}), '2026-12-28')).toBe(false)
    expect(cadeIl(a({ ripeti: 'settimana' }), '2026-12-28')).toBe(true)
    expect(cadeIl(a({ ripeti: 'settimana' }), '2026-12-14')).toBe(false)
    expect(cadeIl(a({ ripeti: 'mese' }), '2027-01-21')).toBe(true)
    expect(cadeIl(a({ ripeti: 'anno' }), '2027-12-21')).toBe(true)
  })
  it('ordina per ora e trova i prossimi', () => {
    const tutti = [a({ id: '1', ora: '15:00', titolo: 'B' }), a({ id: '2', ora: '09:30', titolo: 'A' }), a({ id: '3', data: '2026-12-22' })]
    expect(delGiorno(tutti, '2026-12-21').map((x) => x.id)).toEqual(['2', '1'])
    expect(prossimi(tutti, '2026-12-21', 2).map(([d, x]) => `${d}:${x.id}`)).toEqual(['2026-12-21:2', '2026-12-21:1', '2026-12-22:3'])
  })
  it('promemoria', () => {
    const x = a({ ora: '10:00', promemoria: 60 })
    expect(momentoPromemoria(x, '2026-12-21')!.getHours()).toBe(9)
    expect(momentoPromemoria(a({ promemoria: null }), '2026-12-21')).toBeNull()
    const t = new Date(2026, 11, 21, 9, 0).getTime()
    expect(promemoriaTra([x], t - 30_000, t + 1).map((p) => p.chiave)).toEqual(['a@2026-12-21'])
    expect(promemoriaTra([x], t + 1, t + 60_000)).toEqual([])
  })
  it('file per il calendario del telefono', () => {
    const f = fileIcs(a({ ora: '10:30', ripeti: 'settimana', nota: 'Porta gli esami, grazie' }))
    expect(f).toContain('DTSTART:20261221T103000')
    expect(f).toContain('DTEND:20261221T113000')
    expect(f).toContain('RRULE:FREQ=WEEKLY')
    expect(f).toContain('TRIGGER:-PT60M')
    expect(f).toContain('Porta gli esami\\, grazie')
  })
  it('una frase al giorno, sempre la stessa nello stesso giorno', () => {
    expect(fraseDelGiorno('2026-12-18')).toBe(fraseDelGiorno('2026-12-18'))
    expect(fraseDelGiorno('2026-12-18')).not.toBe(fraseDelGiorno('2026-12-19'))
  })
})
