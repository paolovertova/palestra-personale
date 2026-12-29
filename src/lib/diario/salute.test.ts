import { expect, it } from 'vitest'
import { leggiAppunti, leggiCampo, oreTonde, scriviOre } from './salute'

const OGGI = '2026-12-29'
const leggi = (t: string) => leggiAppunti(t, OGGI)

it('legge passi e sonno in tutti i modi in cui li può scrivere il comando', () => {
  expect(leggi('data: 2026-12-29\npassi: 549\nsonno: 8:32')).toEqual({ data: OGGI, passi: 549, sonnoOre: 8.53 })
  expect(leggi('Passi: 9.750 passi Sonno: 8 h 32 min')).toEqual({ data: OGGI, passi: 9750, sonnoOre: 8.53 })
  expect(leggi('passi:\n120\n300,0\n129\nsonno:\n1:05:00\n45:00\n0:10:00')).toEqual({ data: OGGI, passi: 549, sonnoOre: 2 })
  expect(leggi('passi: 549.0 sonno: 8,5')).toMatchObject({ passi: 549, sonnoOre: 8.5 })
  expect(leggi('sonno: 512')).toEqual({ data: OGGI, sonnoOre: 8.53 })
  expect(leggi('sonno: 30720')).toEqual({ data: OGGI, sonnoOre: 8.53 })
  expect(leggi('passi: 0 sonno:')).toEqual({ data: OGGI, passi: 0 })
})

it('un comando di ieri va su ieri, e un testo qualsiasi non si prende', () => {
  expect(leggi('data: 28/12/2026 passi: 9000')?.data).toBe('2026-12-28')
  expect(leggi('data: 2027-01-05 passi: 9000')?.data).toBe(OGGI)
  expect(leggi('ciao, ci vediamo alle 8:32')).toBeNull()
  expect(leggi('passi: sonno:')).toBeNull()
  expect(leggi('sonno: 40:00')).toBeNull()
})

it('punteggio e HRV a mano', () => {
  expect([leggiCampo('95', 100), leggiCampo(' 72 ', 300), leggiCampo('', 100), leggiCampo('950', 100), leggiCampo('ciao', 100), leggiCampo('0', 100)]).toEqual([95, 72, undefined, undefined, undefined, undefined])
})

it('ore scritte e arrotondate', () => {
  expect([scriviOre(8.53), scriviOre(8), oreTonde(8.53), oreTonde(7.8)]).toEqual(['8 h 32 min', '8 h', 8.5, 8])
})

// due notti come le copia il comando: prima tutti i nomi, poi tutte le durate, attaccate all'ultimo nome
const NOTTI = `In Bed\nCore\nDeep\nAwake\nCore\nREM\nIn Bed\nCore\nDeep\nAwake\nREM7:00:00\n3:00:00\n1:00:00\n30:00\n2:00:00\n30:00\n8:00:30\n3:30\n5:27:00\n2:00\n2:28:00`

it('dalle fasi prende solo l’ultima notte, senza «In Bed» e i risvegli', () => {
  expect(leggi(`passi: 604\n${NOTTI}`)).toEqual({ data: OGGI, passi: 604, sonnoOre: 7.98 })
  expect(leggi(NOTTI)).toEqual({ data: OGGI, sonnoOre: 7.98 })
  // la prima fase finita prima di «In Bed»
  expect(leggi('In Bed\nCore\nCore\nIn Bed\nREM\n5:00:00\n5:00:00\n30:00\n8:00:00\n7:30:00')).toEqual({ data: OGGI, sonnoOre: 8 })
  expect(leggi('passi: 604\nCore\nREM7:00:00')).toEqual({ data: OGGI, passi: 604 })
  expect(leggi('il core del testo alle 8:32')).toBeNull()
})
