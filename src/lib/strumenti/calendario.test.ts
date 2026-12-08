import { describe, expect, it } from 'vitest'
import { PIANO_INIZIALE } from '../allenamento/piano'
import { promemoriaIcs } from './calendario'

describe('promemoria nel calendario', () => {
  it('un evento settimanale per ogni giorno di allenamento', () => {
    const ics = promemoriaIcs(PIANO_INIZIALE, '18:30', 60, new Date(2026, 11, 8, 10))
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(6)
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO')
    expect(ics).toContain('DTSTART:20261214T183000') // il prossimo lunedì
    expect(ics).toContain('DTSTART:20261208T183000') // martedì: oggi stesso
    expect(ics).not.toContain('BYDAY=SU')
  })
})
