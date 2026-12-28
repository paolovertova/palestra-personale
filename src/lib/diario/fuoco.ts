/* Il fuoco dei giorni di fila: a ogni tappa cresce. */
export const TAPPE_FUOCO = [0, 1, 3, 7, 14, 30, 60]

/** Quanto è grande il fuoco (da 0 spento a 6) e tra quanti giorni cresce ancora. */
export function fuoco(serie: number): { livello: number; mancano: number | null } {
  const livello = TAPPE_FUOCO.findLastIndex((t) => serie >= t)
  const prossima = TAPPE_FUOCO[livello + 1]
  return { livello, mancano: prossima === undefined ? null : prossima - serie }
}
