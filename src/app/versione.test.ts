import { describe, expect, it } from 'vitest'
import { inRosa } from '../components/scene/rosa'
import { alFemminile, cassetto, ROSA, testo } from './versione'

describe('versione rosa', () => {
  it('nella versione normale non cambia niente', () => {
    expect(ROSA).toBe(false)
    expect(cassetto('palestra-personale')).toBe('palestra-personale')
    expect(testo('Bravo!')).toBe('Bravo!')
  })
  it('al femminile', () => {
    expect(alFemminile('Allenamento finito, bravo!')).toBe('Allenamento finito, brava!')
    expect(alFemminile('Stanco va bene. Arreso no.')).toBe('Stanca va bene. Arresa no.')
    expect(alFemminile('Seduto con schienale dritto')).toBe('Seduta con schienale dritto')
  })
})

describe('paesaggi in rosa', () => {
  it('il blu diventa rosa, il bianco resta chiaro', () => {
    expect(inRosa('#2f8fe0')).toMatch(/^#[b-f][0-9a-f][4-7][0-9a-f][b-d][0-9a-f]$/)
    expect(inRosa('#ffffff')).toBe('#fff2f2')
  })
})
