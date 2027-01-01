import { db, leggiMeta, scriviMeta } from '../../db/db'

/** Quanta acqua bere ogni giorno, in ml. Quella bevuta sta in meta "acqua:AAAA-MM-GG". */
export const ACQUA_AL_GIORNO = 2000
const MASSIMO = 6000

export const leggiAcqua = (data: string) => leggiMeta<number>(`acqua:${data}`, 0)
/** Aggiunge (o toglie, col meno) acqua. Restituisce il totale e se hai appena raggiunto l'obiettivo. */
export const beviAcqua = (data: string, ml: number) =>
  db.transaction('rw', db.meta, async () => {
    const prima = await leggiAcqua(data)
    const ora = Math.min(MASSIMO, Math.max(0, prima + ml))
    await scriviMeta(`acqua:${data}`, ora)
    return { ora, arrivato: prima < ACQUA_AL_GIORNO && ora >= ACQUA_AL_GIORNO }
  })
export const scriviLitri = (ml: number) => (ml / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })
