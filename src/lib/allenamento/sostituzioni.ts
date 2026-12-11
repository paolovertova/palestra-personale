import { db, leggiMeta, scriviMeta } from '../../db/db'
import type { GiornoPiano, Piano } from './piano'

/**
 * Cambi di esercizio chiesti da te, fatti una volta sola sul piano salvato (anche nella fase dopo).
 * Il peso del vecchio esercizio non vale per il nuovo: si toglie, e il nuovo riparte dal suo storico.
 */
const SOSTITUZIONI = [{ id: '2026-12-alzate-cavo', da: 'alzate', a: 'alzate-cavo' }]

export function sostituisci(p: Piano, da: string, a: string): Piano {
  const giorni = (g: GiornoPiano[]) =>
    g.map((x) => ({
      ...x,
      esercizi: x.esercizi.map((v) => {
        if (v.esercizio !== da) return v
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
    if (piano) await scriviMeta('piano', daFare.reduce((p, s) => sostituisci(p, s.da, s.a), piano))
    await scriviMeta('sostituzioni', [...fatte, ...daFare.map((s) => s.id)])
  } catch {
    /* se non riesce ci riprova alla prossima apertura */
  }
}
