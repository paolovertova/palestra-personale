import { describe, expect, it } from 'vitest'
import { leggiPiano, PIANO_INIZIALE, salvaPiano } from './piano'

describe('fase successiva del piano', () => {
  it('quando arriva il giorno, il piano passa da solo alla fase dopo', async () => {
    const dopo = PIANO_INIZIALE.giorni.map((g) => ({ ...g, nome: `${g.nome} (fase 2)` }))
    await salvaPiano({ giorni: PIANO_INIZIALE.giorni, prossimo: { dal: '2099-01-01', nome: 'Fase 2', giorni: dopo } })
    expect((await leggiPiano()).giorni[0].nome).toBe(PIANO_INIZIALE.giorni[0].nome)
    await salvaPiano({ giorni: PIANO_INIZIALE.giorni, prossimo: { dal: '2000-01-01', nome: 'Fase 2', giorni: dopo } })
    const p = await leggiPiano()
    expect(p.giorni[0].nome).toContain('(fase 2)')
    expect(p.prossimo).toBeUndefined()
  })
})

describe('cambiare un giorno solo per una data', () => {
  it('scambia due giorni e torna al piano', async () => {
    const { scambia, conCambio, giornoDelPiano } = await import('./piano')
    const { corsaDelProgramma } = await import('./oggi')
    const piano = { giorni: PIANO_INIZIALE.giorni }
    // 2026-12-10 è giovedì (mobilità), 2026-12-11 venerdì (palestra)
    const p = scambia(piano, '2026-12-10', '2026-12-11')
    expect(giornoDelPiano(p, '2026-12-10').nome).toBe(PIANO_INIZIALE.giorni[4].nome)
    expect(giornoDelPiano(p, '2026-12-11').nome).toBe(PIANO_INIZIALE.giorni[3].nome)
    expect(giornoDelPiano(p, '2026-12-17').nome).toBe(PIANO_INIZIALE.giorni[3].nome)
    const r = conCambio(p, { '2026-12-10': 7 })
    expect(giornoDelPiano(r, '2026-12-10').tipo).toBe('riposo')
    expect(conCambio(r, { '2026-12-10': null, '2026-12-11': null }).cambi).toEqual({})
    // la corsa lunga del sabato spostata alla domenica resta la seconda corsa della settimana del programma
    const corse = scambia(piano, '2026-12-12', '2026-12-13')
    const prog = { id: 'personale', inizio: '2026-12-07', programma: { id: 'personale', nome: 'x', livello: '', obiettivo: '', settimane: [[{ tipo: 'facile' as const, km: 3, testo: 'a' }, { tipo: 'lunga' as const, km: 5, testo: 'b' }]] } }
    expect(corsaDelProgramma(corse, '2026-12-13', prog)?.seduta.km).toBe(5)
    expect(corsaDelProgramma(corse, '2026-12-12', prog)).toBeNull()
  })
})

describe('sostituzioni', () => {
  it('cambia l’esercizio in tutti i giorni, anche nella fase dopo, e toglie il peso vecchio', async () => {
    const { sostituisci } = await import('./sostituzioni')
    const g = (es: string[]) => ({ tipo: 'palestra' as const, nome: 'x', esercizi: es.map((e) => ({ esercizio: e, serie: 3, rip: 12, recupero: 75, kg: 8 })) })
    const p = sostituisci({ giorni: [g(['alzate', 'curl'])], prossimo: { dal: '2026-12-28', nome: 'Fase 2', giorni: [g(['alzate'])] } }, 'alzate', 'alzate-cavo')
    expect(p.giorni[0].esercizi.map((v) => v.esercizio)).toEqual(['alzate-cavo', 'curl'])
    expect(p.giorni[0].esercizi[0].kg).toBeUndefined()
    expect(p.giorni[0].esercizi[1].kg).toBe(8)
    expect(p.prossimo?.giorni[0].esercizi[0].esercizio).toBe('alzate-cavo')
  })

  it('con la zavorra cambia solo le voci con i kg, e i kg restano', async () => {
    const { sostituisci } = await import('./sostituzioni')
    const v = (kg?: number) => ({ esercizio: 'trazioni', serie: 5, rip: 3, recupero: 150, ...(kg ? { kg } : {}) })
    const p = sostituisci({ giorni: [{ tipo: 'palestra', nome: 'x', esercizi: [v(5), v()] }] }, 'trazioni', 'trazioni-zavorrate', true)
    expect(p.giorni[0].esercizi.map((x) => [x.esercizio, x.kg])).toEqual([['trazioni-zavorrate', 5], ['trazioni', undefined]])
  })
})

describe('cambi di un giorno', () => {
  it('toglie l’esercizio solo nel giorno giusto e mette le voci nuove al suo posto', async () => {
    const { cambiaGiorno } = await import('./sostituzioni')
    const g = (es: string[]) => ({ tipo: 'palestra' as const, nome: 'x', esercizi: es.map((e) => ({ esercizio: e, serie: 3, rip: 10, recupero: 90 })) })
    const metti = [{ esercizio: 'curl-martello', serie: 3, rip: 10, recupero: 90, superserie: 'B' }]
    const p = cambiaGiorno({ giorni: [g(['step-up', 'hip-thrust', 'leg-raise']), g(['hip-thrust'])] }, ['hip-thrust', 'step-up'], 'hip-thrust', metti)
    expect(p.giorni[0].esercizi.map((v) => v.esercizio)).toEqual(['step-up', 'curl-martello', 'leg-raise'])
    expect(p.giorni[1].esercizi.map((v) => v.esercizio)).toEqual(['hip-thrust'])
  })
})

describe('esercizi in più per un giorno', () => {
  it('compaiono solo in quella data, in fondo', async () => {
    const { conAggiunta, giornoDelPiano, PIANO_INIZIALE } = await import('./piano')
    const p = conAggiunta(PIANO_INIZIALE, '2026-12-21', { esercizio: 'goblet-squat', serie: 3, rip: 10, recupero: 90, kg: 14 })
    const g = giornoDelPiano(p, '2026-12-21')
    expect(g.esercizi.at(-1)).toMatchObject({ esercizio: 'goblet-squat', kg: 14 })
    expect(giornoDelPiano(p, '2026-12-28').esercizi.some((v) => v.esercizio === 'goblet-squat')).toBe(false)
    expect(giornoDelPiano(conAggiunta(p, '2026-12-21', null, 0), '2026-12-21').esercizi.length).toBe(g.esercizi.length - 1)
  })
})

describe('esercizio aggiunto dopo quelli dello stesso gruppo', () => {
  it('lo squat va dopo il leg curl, prima della superserie degli addominali', async () => {
    const { conAggiunta, giornoDelPiano } = await import('./piano')
    const { dopoStessoGruppo } = await import('./aggiunte')
    const v = (esercizio: string, superserie?: string) => ({ esercizio, serie: 3, rip: 10, recupero: 90, ...(superserie ? { superserie } : {}) })
    const lunedi = { tipo: 'palestra' as const, nome: 'Lunedì', esercizi: [v('chest'), v('leg'), v('leg-curl'), v('knee-tuck', 'A'), v('russian-twist', 'A')] }
    const piano = { giorni: [lunedi, ...Array.from({ length: 6 }, () => ({ tipo: 'riposo' as const, nome: 'Riposo', esercizi: [] }))] }
    const dopo = dopoStessoGruppo(lunedi, 'goblet-squat')
    const p = conAggiunta(piano, '2026-12-21', { esercizio: 'goblet-squat', serie: 3, rip: 10, recupero: 90, kg: 14, dopo })
    expect(giornoDelPiano(p, '2026-12-21').esercizi.map((x) => x.esercizio)).toEqual(['chest', 'leg', 'leg-curl', 'goblet-squat', 'knee-tuck', 'russian-twist'])
  })
})
