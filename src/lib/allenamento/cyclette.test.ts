import { describe, expect, it } from 'vitest'
import { minutiCyclette } from './cyclette'

describe('cyclette dopo la palestra', () => {
  it('parte da 10 e sale di 1 minuto ogni volta, fino a 20', () => {
    expect(minutiCyclette({}, '2026-12-24')).toBe(10)
    expect(minutiCyclette({ '2026-12-24': 10 }, '2026-12-27')).toBe(11)
    expect(minutiCyclette({ '2026-12-24': 10, '2026-12-27': 11 }, '2026-12-28')).toBe(12)
    expect(minutiCyclette({ '2027-02-01': 20 }, '2027-02-04')).toBe(20)
    // conta solo quello fatto prima di oggi
    expect(minutiCyclette({ '2026-12-27': 11 }, '2026-12-27')).toBe(10)
  })
})
