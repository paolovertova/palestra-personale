import { describe, expect, it } from 'vitest'
import { leggiRighe, righeDaTesto, trovaData, trovaRecupero, trovaSerieFatte } from './leggiTesto'
import { riconosci } from './riconosci'
import { daJson, trovaJson } from './formato'

const oggi = new Date(2026, 11, 8, 12)
const leggi = (t: string) => leggiRighe(righeDaTesto(t), oggi)

describe('piano delle corse', () => {
  it('settimane e corse', async () => {
    const { inizioSettimana, sedutaCorsa } = await import('./leggiTesto')
    expect(inizioSettimana('7-13 dicembre', oggi)).toBe('2026-12-07')
    expect(inizioSettimana('28 dic - 3 gen', oggi)).toBe('2026-12-28')
    expect(inizioSettimana('18-24 gennaio', oggi)).toBe('2027-01-18')
    expect(sedutaCorsa('Ripetute 5 x 400 m')).toEqual({ tipo: 'ripetute', km: 4, testo: 'Ripetute 5 × 400 m, con 1 km lento prima e dopo' })
    expect(sedutaCorsa('Domenica 31: gara 10 km', true)).toEqual({ tipo: 'gara', km: 10, testo: 'Gara: 10 km' })
    expect(sedutaCorsa('3 km facili (fatto: 3,5 km)')).toMatchObject({ tipo: 'facile', km: 3 })
    expect(sedutaCorsa('–')).toBeNull()
  })
})

describe('pezzi', () => {
  it('date', () => {
    expect(trovaData('3/11', oggi)).toBe('2026-11-03')
    expect(trovaData('20/12', oggi)).toBe('2025-12-20')
    expect(trovaData('2026-10-05')).toBe('2026-10-05')
    expect(trovaData('Lunedì 3 novembre 2026')).toBe('2026-11-03')
    expect(trovaData('4x8-10')).toBeUndefined()
    expect(trovaData('5.2 km')).toBeUndefined()
  })
  it('recupero', () => {
    expect(trovaRecupero('rec 90')).toBe(90)
    expect(trovaRecupero('90"')).toBe(90)
    expect(trovaRecupero("1'30")).toBe(90)
    expect(trovaRecupero('recupero 2 min')).toBe(120)
    expect(trovaRecupero('4x8')).toBeUndefined()
  })
  it('serie fatte', () => {
    expect(trovaSerieFatte('Panca 60x8, 60x8, 62,5x6')).toEqual([{ kg: 60, rip: 8 }, { kg: 60, rip: 8 }, { kg: 62.5, rip: 6 }])
    expect(trovaSerieFatte('Lat 3x10 40kg')).toHaveLength(3)
    expect(trovaSerieFatte('Squat 80kg x 5 x 3')).toEqual([{ kg: 80, rip: 5 }, { kg: 80, rip: 5 }, { kg: 80, rip: 5 }])
    expect(trovaSerieFatte('Curl 12 kg 10/10/8').map((s) => s.rip)).toEqual([10, 10, 8])
  })
  it('riconosce gli esercizi', () => {
    expect(riconosci('Panca piana bilanciere')).toBe('panca')
    expect(riconosci('Panca inclinata manubri')).toBe('panca-inclinata')
    expect(riconosci('Lateral raise')).toBe('alzate')
    expect(riconosci('Lat pulldown presa larga')).toBe('lat')
    expect(riconosci('Rematore 1 lato')).toBe('rem')
    expect(riconosci('Curl a martello')).toBe('curl-martello')
    expect(riconosci('Leg curl sdraiato')).toBe('leg-curl')
    expect(riconosci('Hip thrust')).toBe('hip-thrust')
    expect(riconosci('Face pull')).toBeUndefined()
    expect(riconosci('Spinte inclinate alla macchina')).toBe('spinte-inclinate')
    expect(riconosci('Step-up su step da 50 cm, manubri')).toBe('step-up')
    expect(riconosci('Camminata laterale con elastico')).toBe('camminata-laterale')
    expect(riconosci('Leg raise appeso alla sbarra')).toBe('leg-raise')
    expect(riconosci('Plank laterale')).toBe('plank-laterale')
    expect(riconosci('Ponte glutei, 2" di tenuta')).toBe('ponte-glutei')
    expect(riconosci('Alzate laterali con manubri')).toBe('alzate')
  })
})

describe('piano scritto a mano', () => {
  it('giorni della settimana ed esercizi', () => {
    const r = leggi(`PIANO PALESTRA
Lunedì – Petto e tricipiti
1. Panca piana 4x8 60 kg rec 2 min
2. Croci ai cavi 3x12-15 — 90"
Martedì: corsa facile 6 km
Mercoledì - Schiena
- Lat machine 4 serie da 10 @ 45
- Face pull 3x15
Giovedì riposo`)
    expect(r.giorni.map((g) => [g.giorno, g.tipo, g.nome])).toEqual([
      [0, 'palestra', 'Petto e tricipiti'],
      [1, 'corsa', 'corsa facile 6 km'],
      [2, 'palestra', 'Schiena'],
      [3, 'riposo', 'riposo'],
    ])
    expect(r.giorni[0].esercizi[0]).toEqual({ nome: 'Panca piana', serie: 4, rip: 8, kg: 60, recupero: 120 })
    expect(r.giorni[0].esercizi[1]).toMatchObject({ nome: 'Croci ai cavi', serie: 3, rip: 15, recupero: 90 })
    expect(r.giorni[1].corsa).toEqual({ tipo: 'facile', km: 6 })
    expect(r.giorni[2].esercizi.map((e) => [e.nome, e.serie, e.rip, e.kg])).toEqual([
      ['Lat machine', 4, 10, 45],
      ['Face pull', 3, 15, undefined],
    ])
  })
  it('giorni A/B senza giorno della settimana', () => {
    const r = leggi(`Giorno A - Push\nPanca 4x8\nGiorno B - Pull\nTrazioni 3x6`)
    expect(r.giorni.map((g) => [g.giorno, g.nome, g.esercizi.length])).toEqual([
      [undefined, 'Giorno A - Push', 1],
      [undefined, 'Giorno B - Pull', 1],
    ])
  })
  it('diario per date', () => {
    const r = leggi(`3/11/2026\nPanca 60x8, 60x8, 60x7\nLat 3x10 40kg\nCorsa 5,2 km 31:20\n\n5/11/2026\nPeso 78,5`)
    expect(r.sedute).toEqual([
      { data: '2026-11-03', nome: 'Panca', serie: [{ kg: 60, rip: 8 }, { kg: 60, rip: 8 }, { kg: 60, rip: 7 }] },
      { data: '2026-11-03', nome: 'Lat', serie: Array(3).fill({ kg: 40, rip: 10 }) },
    ])
    expect(r.corse[0]).toMatchObject({ data: '2026-11-03', km: 5.2 })
    expect(r.corse[0].minuti).toBeCloseTo(31.33, 1)
    expect(r.misure).toEqual([{ data: '2026-11-05', peso: 78.5 }])
  })
})

describe('tabelle', () => {
  it('diario: una riga per serie', () => {
    const r = leggiRighe(
      [
        ['Data', 'Esercizio', 'Serie', 'Ripetizioni', 'Kg'],
        ['03/11/2026', 'Panca piana', '1', '8', '60'],
        ['', '', '2', '8', '60'],
        ['', '', '3', '7', '60'],
        ['', 'Lat machine', '3', '10', '45'],
      ],
      oggi,
    )
    expect(r.sedute).toEqual([
      { data: '2026-11-03', nome: 'Panca piana', serie: [{ kg: 60, rip: 8 }, { kg: 60, rip: 8 }, { kg: 60, rip: 7 }] },
      { data: '2026-11-03', nome: 'Lat machine', serie: Array(3).fill({ kg: 45, rip: 10 }) },
    ])
  })
  it('piano con colonne per ogni allenamento', () => {
    const r = leggiRighe(
      [
        ['LUNEDÌ - PETTO'],
        ['Esercizio', 'Serie', 'Rip', 'Recupero', '03/11', '10/11'],
        ['Panca piana', '4', '8-10', '90"', '60x8', '62,5'],
        ['Croci', '3', '12', '60"', '', ''],
        ['GIOVEDÌ - GAMBE'],
        ['Leg press', '4', '10', '2\'', '120', ''],
      ],
      oggi,
    )
    expect(r.giorni.map((g) => [g.giorno, g.nome])).toEqual([
      [0, 'PETTO'],
      [3, 'GAMBE'],
    ])
    expect(r.giorni[0].esercizi[0]).toEqual({ nome: 'Panca piana', serie: 4, rip: 10, kg: 62.5, recupero: 90 })
    expect(r.giorni[1].esercizi[0]).toMatchObject({ nome: 'Leg press', kg: 120, recupero: 120 })
    expect(r.sedute.map((s) => [s.data, s.nome, s.serie.length])).toEqual([
      ['2026-11-03', 'Panca piana', 1],
      ['2026-11-10', 'Panca piana', 4],
      ['2026-11-03', 'Leg press', 4],
    ])
  })
  it('tabella markdown incollata', () => {
    const r = leggi(`| Giorno | Esercizio | Serie | Rip | Kg |\n|---|---|---|---|---|\n| Lunedì | Panca | 4 | 8 | 60 |\n| Lunedì | Croci | 3 | 12 | 10 |\n| Venerdì | Squat | 5 | 5 | 80 |`)
    expect(r.giorni.map((g) => [g.giorno, g.esercizi.map((e) => e.nome)])).toEqual([
      [0, ['Panca', 'Croci']],
      [4, ['Squat']],
    ])
  })
})

describe('JSON', () => {
  it('legge la risposta di una chat', () => {
    const r = daJson(
      trovaJson('Ecco:\n```json\n{"piano":[{"giorno":"martedì","nome":"Gambe","tipo":"palestra","esercizi":[{"nome":"Squat","serie":"4","ripetizioni":"6-8","kg":"80 kg","superserie":null}]}],"allenamenti":[{"data":"2026-11-03","esercizi":[{"nome":"Squat","serie":[{"kg":80,"ripetizioni":8}]}]}],"corse":[],"misure":[{"data":"2026-11-01","peso":79}]}\n```'),
    )
    expect(r.giorni).toEqual([{ nome: 'Gambe', giorno: 1, tipo: 'palestra', esercizi: [{ nome: 'Squat', serie: 4, rip: 8, kg: 80 }] }])
    expect(r.sedute).toHaveLength(1)
    expect(r.misure).toEqual([{ data: '2026-11-01', peso: 79 }])
  })
})

describe('scheda a fasi con tabelle (come quelle fatte con Claude)', () => {
  it('panoramica, fasi, superset, carichi e registri', async () => {
    const { giorniIniziali } = await import('./applica')
    const righe = [
      ['Settimana tipo'],
      ['Giorno', 'Fase 1 (fino al 27 dicembre)', 'Fase 2 (dal 28 dicembre)'],
      ['Lunedì', 'Corsa facile o ripetute', 'Corsa facile corta'],
      ['Martedì', 'Palestra: gambe + petto', 'Palestra: trazioni'],
      ['Mercoledì', 'Riposo', 'Riposo'],
      [],
      ["Fase 1: dall'8 al 27 dicembre"],
      ['Martedì – Gambe + petto'],
      ['Blocco', 'Esercizio', 'Serie x rip.', 'Carico', 'Recupero'],
      ['2', 'Leg press', '3 x 10', 'Ne faresti 14-15', "2'"],
      ['A1', 'Spinte inclinate alla macchina', '3 x 8', '30 kg per lato', '–'],
      ['A2', 'Calf raise lenti (2" su, 3" giù)', '3 x 15', 'Corpo libero', `1'30"`],
      ['4', 'Plank', '3 x 40"', '–', "1'"],
      ['Niente leg extension per ora. Alla chest press, dopo 2 martedì con 4 x 10, sali di 5 kg.'],
      ['Fase 2: dal 28 dicembre al 24 gennaio'],
      ['Martedì – Trazioni e dip zavorrati'],
      ['Blocco', 'Esercizio', 'Serie x rip.', 'Carico', 'Recupero'],
      ['1', 'Leg press', '3 x 10', 'Stesso carico', "2'"],
      ['Piano corse'],
      ['Settimana', 'Lunedì', 'Giovedì', 'Corsa lunga', 'Note'],
      ['7-13 dicembre', '3 km facili', '–', 'Venerdì 4,5 km', 'Ripete'],
      ['Registro corse'],
      ['Data', 'Tipo', 'Distanza', 'Tempo / ritmo', 'Note'],
      ['Ven 27 novembre', 'Corsa lunga', '4 km', "30' · 7:30/km", 'FC media 150'],
      ['Lun 7 dicembre', 'Corsa facile', '3,5 km', '8:10/km'],
      ['Registro carichi'],
      ['Data', 'Esercizio', 'Carico', 'Serie x rip.', 'Note'],
      ['Mar 24 nov', 'Leg extension', '35 kg', '9, 8, 7', 'Troppo pesante'],
      ['Gio 26 nov', 'Curl a martello a scalare', '14 kg poi 8 kg', '2 serie: 8 + 8'],
      ['Dom 6 dic', 'Trazioni prone zavorrate', '+5 kg', '5 x 4'],
    ]
    const r = leggiRighe(righe, oggi)
    expect(r.giorni.map((g) => [g.giorno, g.tipo, g.fase, g.esercizi.length])).toEqual([
      [0, 'corsa', 1, 0],
      [1, 'palestra', 1, 4],
      [2, 'riposo', 1, 0],
      [0, 'corsa', 2, 0],
      [1, 'palestra', 2, 1],
      [2, 'riposo', 2, 0],
    ])
    expect(r.fasi).toEqual({ 1: '2026-12-08', 2: '2026-12-28' })
    expect(r.giorni[1].esercizi).toEqual([
      { nome: 'Leg press', serie: 3, rip: 10, recupero: 120 },
      { nome: 'Spinte inclinate alla macchina', serie: 3, rip: 8, kg: 30, superserie: 'A' },
      { nome: 'Calf raise lenti', serie: 3, rip: 15, recupero: 90, superserie: 'A' },
      { nome: 'Plank', serie: 3, rip: 40, recupero: 60 },
    ])
    expect(giorniIniziali(r.giorni)).toEqual([0, 1, 2, null, null, null])
    expect(r.settimaneCorsa).toEqual([
      { dal: '2026-12-07', corse: [{ tipo: 'facile', km: 3, testo: '3 km facili' }, { tipo: 'lunga', km: 4.5, testo: 'Corsa lunga: 4,5 km lenti' }] },
    ])
    expect(r.corse).toEqual([
      { data: '2026-11-27', km: 4, minuti: 30, tipo: 'lunga' },
      { data: '2026-12-07', km: 3.5, minuti: 28.6, tipo: 'facile' },
    ])
    expect(r.sedute.map((s) => [s.data, s.nome, s.serie.map((x) => `${x.kg}x${x.rip}`).join(' ')])).toEqual([
      ['2026-11-24', 'Leg extension', '35x9 35x8 35x7'],
      ['2026-11-26', 'Curl a martello a scalare', '14x8 14x8'],
      ['2026-12-06', 'Trazioni prone zavorrate', '5x4 5x4 5x4 5x4 5x4'],
    ])
  })

  it('PDF: il testo andato a capo torna nella sua cella', async () => {
    const { righeDaPezzi } = await import('./file')
    const p = (t: string, x: number, y: number) => ({ t, x, y, w: t.length * 5, h: 9.5 })
    const righe = righeDaPezzi([p('2', 85, 699), p('Leg press', 130, 699), p('3 x 10', 312, 699), p('Ne faresti', 385, 699), p('14-15', 385, 687), p("2'", 459, 699), p('3', 85, 669), p('Chest press', 130, 669)])
    expect(righe.map((r) => r.celle.map((c) => c.t))).toEqual([
      ['2', 'Leg press', '3 x 10', 'Ne faresti 14-15', "2'"],
      ['3', 'Chest press'],
    ])
  })
})

it('JSON con le fasi: si parte dalla prima, la seconda arriva da sola', async () => {
  const { giorniIniziali, faseProssima } = await import('./applica')
  const imp = daJson({
    fasi: { 2: '2026-12-28' },
    piano: [
      { fase: 1, giorno: 'martedì', nome: 'Gambe', esercizi: [{ nome: 'Leg press', serie: 3, ripetizioni: 10 }] },
      { fase: 2, giorno: 'martedì', nome: 'Trazioni', esercizi: [{ nome: 'Trazioni', serie: 4, ripetizioni: 5 }] },
    ],
  })
  expect(imp.fasi).toEqual({ 2: '2026-12-28' })
  expect(imp.giorni.map((g) => g.fase)).toEqual([1, 2])
  expect(giorniIniziali(imp.giorni)).toEqual([1, null])
  expect(faseProssima(imp, '2026-12-09')).toEqual({ fase: 2, dal: '2026-12-28' })
})

it('riconosce wide chest press, leg curl da seduto e palla medica', () => {
  expect(riconosci('Wide chest press')).toBe('wide-chest')
  expect(riconosci('Chest press')).toBe('chest')
  expect(riconosci('Leg curl da seduto')).toBe('leg-curl-seduto')
  expect(riconosci('Leg curl')).toBe('leg-curl')
  expect(riconosci('Slam ball 6 kg')).toBe('palla-medica')
})

it('JSON con i giorni spostati per una data', () => {
  const imp = daJson({ piano: [{ giorno: 'lunedì', nome: 'Corsa', tipo: 'corsa' }], cambi: { '2026-12-12': 'riposo', '2026-12-13': 'venerdì', 'domani': 'lunedì' } })
  expect(imp.cambi).toEqual({ '2026-12-12': 7, '2026-12-13': 4 })
})
