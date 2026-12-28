import dati from './cervino.json'
import { CAMPI, PASSI } from './montagna'

/* Il Cervino vero: la via normale svizzera, dal bosco di Furi alla cima. In chilometri dalla cima: x verso est, y la quota, z verso sud. */

export type V3 = [number, number, number]
const P = dati.punti
export const PUNTI = P.length / 3
export const CIMA: V3 = [0, 4.478, 0]
/** I posti veri che corrispondono ai campi. */
export const LUOGHI = ['Furi, 1860 m', 'Bosco di Furi, 2330 m', 'Lago Nero, 2550 m', 'Capanna Hörnli, 3260 m', 'Bivacco Solvay, 4000 m', 'Cervino, 4478 m']

/** Il punto del sentiero numero i, anche a metà tra due. */
export function sentiero(i: number): V3 {
  const v = Math.min(PUNTI - 1, Math.max(0, i))
  const a = Math.min(PUNTI - 2, Math.floor(v))
  const f = v - a
  return [0, 1, 2].map((k) => P[a * 3 + k] * (1 - f) + P[a * 3 + 3 + k] * f) as V3
}

/** A che punto del sentiero sei dopo n passi: ogni campo sta nel suo posto vero. */
export function indiceDelPasso(n: number): number {
  const v = Math.min(PASSI, Math.max(0, n))
  const i = Math.max(1, CAMPI.findIndex((c) => c.a >= v))
  const [a, b] = [CAMPI[i - 1].a, CAMPI[i].a]
  return dati.tappe[i - 1] + ((dati.tappe[i] - dati.tappe[i - 1]) * (v - a)) / (b - a)
}
export const puntoDelPasso3D = (n: number) => sentiero(indiceDelPasso(n))
