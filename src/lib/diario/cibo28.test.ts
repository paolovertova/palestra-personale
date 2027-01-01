import { piadina26 } from './cibo28'
import { describe, expect, it } from 'vitest'
import { conCibo28, conPastiRiletti } from './cibo28'
import { cambiaPasto, etichettaDi, pastiDelPiano } from './pianoCibo'
import { PIANO_CIBO_PAOLO } from './pianoCiboPaolo'

const p = conCibo28({ ...PIANO_CIBO_PAOLO, cambi: { '2026-12-25': {} } }, '2026-12-24')
const del = (d: string) => pastiDelPiano(p, d)!
const NUOVI = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']

describe('piano alimentare dal 28 dicembre', () => {
  it('etichette e granola seguono i nuovi giorni', () => {
    expect(NUOVI.map((d) => etichettaDi(p, d))).toEqual(['corsa', 'palestra', 'riposo', 'corsa', 'palestra', 'corsa', 'riposo'])
    expect(NUOVI.map((d) => /granola/.test(del(d).colazione![0]))).toEqual([true, true, false, true, true, true, false])
    expect(NUOVI.every((d) => ['colazione', 'pranzo', 'merenda', 'cena'].every((m) => del(d)[m as 'cena']?.length))).toBe(true)
  })
  it('niente bresaola nella piadina, niente poké fisso; sabato libero e domenica in famiglia', () => {
    expect(JSON.stringify([p.giorni, p.prima, p.idee?.cena])).not.toMatch(/bresaola/)
    expect(JSON.stringify(p.giorni)).not.toMatch(/pok[eé]/i)
    expect(p.idee?.pranzo?.some((x) => /poké/i.test(x))).toBe(true)
    expect(del('2027-01-01').cena![0]).toMatch(/pollo a straccetti/)
    expect(del('2027-01-02').cena![0]).toMatch(/libero/)
    expect(del('2027-01-03').pranzo![0]).toMatch(/famiglia/)
    expect(del('2027-01-03').cena![0]).toMatch(/come lunedì/)
  })
  it('la settimana di prima resta, Natale resta libero', () => {
    expect(etichettaDi(p, '2026-12-21')).toBe('palestra')
    expect(del('2026-12-24').pranzo![0]).toMatch(/Poké/)
    expect(del('2026-12-24').cena![0]).toMatch(/pollo a straccetti/)
    expect(del('2026-12-25')).toEqual({})
  })
  it('correggere un pasto vale solo quel giorno', () => {
    const q = cambiaPasto(p, '2026-12-31', 'cena', ['Pizza'], false)
    expect(pastiDelPiano(q, '2026-12-31')!.cena).toEqual(['Pizza'])
    expect(pastiDelPiano(q, '2027-01-07')!.cena).not.toEqual(['Pizza'])
  })
})

describe('sabato 26 dicembre', () => {
  it('a pranzo la piadina col pollo, solo quel giorno', () => {
    const p = piadina26(conCibo28(PIANO_CIBO_PAOLO, '2026-12-25'))
    expect(pastiDelPiano(p, '2026-12-26')?.pranzo).toEqual(['Piadina con pollo a straccetti 120 g, insalata e pomodori'])
    expect(pastiDelPiano(p, '2026-12-26')?.cena?.[0]).toMatch(/Pasto fuori/)
    expect(pastiDelPiano(p, '2027-01-02')?.pranzo?.[0]).toMatch(/^Pasta/)
    expect(piadina26(p)).toBe(p)
  })
})

it('i pasti riletti valgono questa settimana e le prossime, lunedì e martedì restano', () => {
  const q = conPastiRiletti(p)
  const di = (d: string) => pastiDelPiano(q, d)!
  expect(di('2026-12-28')).toEqual(del('2026-12-28'))
  expect(di('2026-12-29')).toEqual(del('2026-12-29'))
  for (const [a, b] of [['2026-12-30', '2027-01-06'], ['2026-12-31', '2027-01-07'], ['2027-01-02', '2027-01-09'], ['2027-01-03', '2027-01-10']]) expect(di(b)).toEqual(di(a))
  expect([di('2026-12-30').pranzo![0], di('2026-12-31').cena![0]].every((x) => /impanata/.test(x))).toBe(true)
  expect(di('2027-01-08').pranzo![0]).toMatch(/gamberetti.*panna/)
  expect(di('2027-01-09').pranzo![0]).toMatch(/^Piadina con pollo/)
  expect(di('2027-01-09').cena![0]).toMatch(/libero/)
  expect(di('2027-01-10').cena![0]).toMatch(/^Hamburger di scottona/)
  expect(JSON.stringify([q.giorni, q.idee])).not.toMatch(/frittata|Pasta[^"]*(tonno|pollo)/i)
  // le proteine a merenda solo venerdì 1
  expect(di('2027-01-01').merenda![0]).toMatch(/proteine.*mandarino/)
  expect(di('2027-01-08').merenda).toEqual(del('2027-01-08').merenda)
})
