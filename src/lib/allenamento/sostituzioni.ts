import { db, leggiMeta, scriviMeta } from '../../db/db'
import type { GiornoPiano, Piano } from './piano'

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
    if (!daFare.length) return
    const piano = (await db.meta.get('piano'))?.valore as Piano | undefined
    if (piano) await scriviMeta('piano', daFare.reduce((p, s) => sostituisci(p, s.da, s.a, s.zavorra), piano))
    await scriviMeta('sostituzioni', [...fatte, ...daFare.map((s) => s.id)])
  } catch {
    /* se non riesce ci riprova alla prossima apertura */
  }
}
