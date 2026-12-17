import { db, leggiMeta, scriviMeta } from '../../db/db'
import type { GiornoPiano, Piano, VocePiano } from './piano'

/**
 * Cambi di esercizio chiesti da te, fatti una volta sola sul piano salvato (anche nella fase dopo).
 * Il peso del vecchio esercizio non vale per il nuovo: si toglie, e il nuovo riparte dal suo storico.
 */
const SOSTITUZIONI: { id: string; da: string; a: string; zavorra?: boolean }[] = [
  { id: '2026-12-alzate-cavo', da: 'alzate', a: 'alzate-cavo' },
  // trazioni e dip con i kg nel piano sono quelli zavorrati: diventano esercizi a sé (i kg restano)
  { id: '2026-12-trazioni-zavorrate', da: 'trazioni', a: 'trazioni-zavorrate', zavorra: true },
  { id: '2026-12-dip-zavorrati', da: 'dip', a: 'dip-zavorrati', zavorra: true },
]

/**
 * Cambi di un giorno solo, chiesti da te: nel giorno che ha tutti gli esercizi di «giorno»,
 * l'esercizio «togli» lascia il posto alle voci in «metti» (una volta sola, anche nella fase dopo).
 */
const CAMBI_GIORNO: { id: string; giorno: string[]; togli: string; metti: VocePiano[] }[] = [
  {
    // giovedì (trazioni e dip zavorrati): via l'hip thrust, dentro una superserie di braccia
    id: '2026-12-giovedi-braccia',
    giorno: ['hip-thrust', 'step-up'],
    togli: 'hip-thrust',
    metti: [
      { esercizio: 'curl-martello', serie: 3, rip: 10, recupero: 90, kg: 20, superserie: 'B' },
      { esercizio: 'push', serie: 3, rip: 10, recupero: 90, kg: 15, superserie: 'B' },
    ],
  },
]

export function cambiaGiorno(p: Piano, giorno: string[], togli: string, metti: VocePiano[]): Piano {
  const giorni = (g: GiornoPiano[]) =>
    g.map((x) => (giorno.every((id) => x.esercizi.some((v) => v.esercizio === id)) ? { ...x, esercizi: x.esercizi.flatMap((v) => (v.esercizio === togli ? metti : [v])) } : x))
  return { ...p, giorni: giorni(p.giorni), ...(p.prossimo ? { prossimo: { ...p.prossimo, giorni: giorni(p.prossimo.giorni) } } : {}) }
}

/** Con «zavorra» cambia solo le voci che hanno dei kg nel piano, e i kg restano. */
export function sostituisci(p: Piano, da: string, a: string, zavorra = false): Piano {
  const giorni = (g: GiornoPiano[]) =>
    g.map((x) => ({
      ...x,
      esercizi: x.esercizi.map((v) => {
        if (v.esercizio !== da) return v
        if (zavorra) return v.kg ? { ...v, esercizio: a } : v
        const { kg: _kg, ...resto } = v
        return { ...resto, esercizio: a }
      }),
    }))
  return { ...p, giorni: giorni(p.giorni), ...(p.prossimo ? { prossimo: { ...p.prossimo, giorni: giorni(p.prossimo.giorni) } } : {}) }
}

export async function applicaSostituzioni(): Promise<void> {
  try {
    const fatte = await leggiMeta<string[]>('sostituzioni', [])
    const daFare = SOSTITUZIONI.filter((s) => !fatte.includes(s.id))
    const giorniDaFare = CAMBI_GIORNO.filter((c) => !fatte.includes(c.id))
    if (!daFare.length && !giorniDaFare.length) return
    const piano = (await db.meta.get('piano'))?.valore as Piano | undefined
    if (piano) {
      const dopo = daFare.reduce((p, s) => sostituisci(p, s.da, s.a, s.zavorra), piano)
      await scriviMeta('piano', giorniDaFare.reduce((p, c) => cambiaGiorno(p, c.giorno, c.togli, c.metti), dopo))
    }
    await scriviMeta('sostituzioni', [...fatte, ...daFare.map((s) => s.id), ...giorniDaFare.map((c) => c.id)])
  } catch {
    /* se non riesce ci riprova alla prossima apertura */
  }
}
