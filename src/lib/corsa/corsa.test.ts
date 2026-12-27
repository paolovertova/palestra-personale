import { describe, expect, it } from 'vitest'
import { formatoDurata, formatoRitmo, leggiDurata, leggiFileCorsa, PROGRAMMI, ritmoTranquillo, settimanaProgramma, stima5k, zoneCardiache } from './corsa'

describe('corsa', () => {
  it('ritmo e durata', () => {
    expect(formatoRitmo(5.5)).toBe('5:30')
    expect(formatoRitmo(5.999)).toBe('6:00')
    expect(formatoDurata(65.5)).toBe('1:05:30')
    expect(leggiDurata('42:30')).toBe(42.5)
    expect(leggiDurata('1:00:00')).toBe(60)
    expect(leggiDurata('abc')).toBeNull()
  })

  it('zone cardiache e stima dei 5 km', () => {
    const z = zoneCardiache(40, 60)
    expect(z.massima).toBe(180)
    expect(z.zone[1]).toMatchObject({ da: 132, a: 144 })
    expect(stima5k([{ id: 'x', data: '2026-01-01', km: 10, minuti: 60, tipo: 'facile', fonte: 'manuale' }])).toBeCloseTo(28.8, 0)
  })

  it('settimana del programma', () => {
    const p = PROGRAMMI[0]
    const inizio = new Date(2026, 0, 5, 12)
    expect(settimanaProgramma(p, inizio, new Date(2026, 0, 7, 12))).toBe(0)
    expect(settimanaProgramma(p, inizio, new Date(2026, 0, 13, 12))).toBe(1)
    expect(settimanaProgramma(p, inizio, new Date(2026, 3, 1, 12))).toBeNull()
  })

  it('legge un file GPX', () => {
    const gpx = `<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>
      <trkpt lat="45.0" lon="9.0"><ele>100</ele><time>2026-03-01T08:00:00Z</time><extensions><hr>140</hr></extensions></trkpt>
      <trkpt lat="45.009" lon="9.0"><ele>110</ele><time>2026-03-01T08:05:00Z</time><extensions><hr>150</hr></extensions></trkpt>
    </trkseg></trk></gpx>`
    const c = leggiFileCorsa(gpx)
    expect(c.km).toBeCloseTo(1, 1)
    expect(c.minuti).toBe(5)
    expect(c.fcMedia).toBe(145)
    expect(c.dislivello).toBe(10)
  })

  it('legge un file TCX', () => {
    const tcx = `<TrainingCenterDatabase><Activities><Activity><Lap><Track>
      <Trackpoint><Time>2026-03-01T08:00:00Z</Time><DistanceMeters>0</DistanceMeters><HeartRateBpm><Value>130</Value></HeartRateBpm></Trackpoint>
      <Trackpoint><Time>2026-03-01T08:30:00Z</Time><DistanceMeters>5000</DistanceMeters><HeartRateBpm><Value>150</Value></HeartRateBpm></Trackpoint>
    </Track></Lap></Activity></Activities></TrainingCenterDatabase>`
    expect(leggiFileCorsa(tcx)).toMatchObject({ km: 5, minuti: 30, fcMedia: 140 })
    expect(() => leggiFileCorsa('<gpx></gpx>')).toThrow()
  })

  it('il ritmo tranquillo è quello del piano, o quello che tieni davvero', () => {
    const c = (km: number, minuti: number, tipo: 'facile' | 'gara' = 'facile') => ({ id: `${km}`, data: '2026-12-01', km, minuti, tipo, fonte: 'manuale' as const })
    expect(ritmoTranquillo([undefined, 'poi corri a 8:15-8:45 al km'], [c(3, 30)])).toEqual([8.25, 8.75])
    expect(ritmoTranquillo([], [c(3, 24), c(2, 17), c(4, 36), c(5, 25, 'gara')])).toEqual([8.25, 8.75])
    expect(ritmoTranquillo([], [])).toBeNull()
  })
})
