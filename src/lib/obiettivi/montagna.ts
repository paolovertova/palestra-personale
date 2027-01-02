import type { Dati } from '../coach/analisi'
import { serieLavoro } from '../allenamento/calcoli'
import { numero } from '../allenamento/piano'
import { NOMI_CORSA } from '../corsa/corsa'

/** La montagna del 2027: ogni corsa e ogni giorno di palestra è un passo sul sentiero. Non si segna niente in più. */
export const PRIMO_PASSO = '2026-12-28'
export const PASSI = 200
/** Le tappe del sentiero. 200 passi sono circa 4 allenamenti a settimana. */
export const CAMPI = [
  { a: 0, nome: 'La valle' },
  { a: 40, nome: 'Il bosco' },
  { a: 80, nome: 'Il lago' },
  { a: 120, nome: 'Le rocce' },
  { a: 160, nome: 'Il ghiacciaio' },
  { a: PASSI, nome: 'La cima' },
]

export interface Passo {
  data: string
  tipo: 'corsa' | 'palestra'
  testo: string
  voto?: number
}

export function passiFatti(d: Pick<Dati, 'corse' | 'sedute'>): Passo[] {
  const passi: Passo[] = []
  for (const data of new Set(d.corse.map((c) => c.data))) {
    const l = d.corse.filter((c) => c.data === data)
    passi.push({ data, tipo: 'corsa', testo: `${NOMI_CORSA[l[0].tipo] ?? 'Corsa'}, ${numero(Math.round(l.reduce((t, c) => t + c.km, 0) * 100) / 100)} km`, voto: l.find((c) => c.voto)?.voto })
  }
  const sedute = d.sedute.filter((s) => !s.mini && serieLavoro(s).length)
  for (const data of new Set(sedute.map((s) => s.data))) {
    const l = sedute.filter((s) => s.data === data)
    const voti = l.flatMap((s) => s.voto ?? [])
    passi.push({ data, tipo: 'palestra', testo: `Palestra, ${l.length} ${l.length === 1 ? 'esercizio' : 'esercizi'}`, voto: voti.length ? Math.round(voti.reduce((a, b) => a + b, 0) / voti.length) : undefined })
  }
  return passi.filter((p) => p.data >= PRIMO_PASSO && p.data < '2028-01-01').sort((a, b) => a.data.localeCompare(b.data) || a.tipo.localeCompare(b.tipo))
}

/** La prossima tappa e quanti passi mancano. In cima non c'è più. */
export const prossimoCampo = (fatti: number) => CAMPI.find((c) => c.a > fatti)
export const campoRaggiunto = (fatti: number) => CAMPI.filter((c) => c.a <= fatti).at(-1)!

/* ---------- la forma del sentiero (disegno largo 390) ---------- */
export type P = [number, number]
export const LARGA = 390
export const ALTA = 3330
/** Il sentiero comincia un po' sopra il fondo: sotto ci sono i cartelli. */
export const VALLE = 3000
export const CIMA = 420

const ampiezza = (y: number) => Math.min(126, (y - CIMA) * 0.2 + 2)
export const sentieroA = (y: number) => 195 + ampiezza(y) * Math.sin(((VALLE - y) / (VALLE - CIMA)) * Math.PI * 16)

const PUNTI: P[] = Array.from({ length: 1301 }, (_, i) => {
  const y = VALLE - ((VALLE - CIMA) * i) / 1300
  return [sentieroA(y), y]
})
const LUNGO = PUNTI.reduce<number[]>((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - PUNTI[i - 1][0], p[1] - PUNTI[i - 1][1]) : 0], [])

/** Il punto del sentiero dopo n passi (anche a metà tra due). */
export function puntoDelPasso(n: number): P {
  const l = (Math.min(PASSI, Math.max(0, n)) / PASSI) * LUNGO[LUNGO.length - 1]
  let [a, b] = [0, LUNGO.length - 1]
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (LUNGO[m] <= l) a = m
    else b = m
  }
  const k = (l - LUNGO[a]) / (LUNGO[b] - LUNGO[a] || 1)
  return [PUNTI[a][0] + (PUNTI[b][0] - PUNTI[a][0]) * k, PUNTI[a][1] + (PUNTI[b][1] - PUNTI[a][1]) * k]
}
/** Il sentiero come linea, fino a un certo passo. */
export function lineaFino(n: number): string {
  const [x, y] = puntoDelPasso(n)
  return [...PUNTI.filter((p) => p[1] > y), [x, y] as P].filter((_, i, t) => i % 3 === 0 || i === t.length - 1).map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join('')
}
