import { CAMPI, PASSI } from './montagna'

/* La forma della montagna in 3D: un'isola con la strada scavata che sale a spirale. Solo conti, niente disegno. */

export type V3 = [number, number, number]
export const ALTO = 15
export const BORDO = 10.8
/** Da dove parte la strada (raggio) e quanti giri fa. */
const PARTENZA = 8
const GIRI = 6

const liscio = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const caso = (n: number) => {
  const x = Math.sin(n * 91.7 + 13.3) * 43758.5453
  return x - Math.floor(x)
}
const nodo = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function rumore(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [liscio(0, 1, x - i), liscio(0, 1, y - j)]
  const a = nodo(i, j) + (nodo(i + 1, j) - nodo(i, j)) * u
  const b = nodo(i, j + 1) + (nodo(i + 1, j + 1) - nodo(i, j + 1)) * u
  return a + (b - a) * v - 0.5
}

/** L'altezza della montagna liscia a un certo raggio. */
export const profilo = (r: number) => ALTO * (1 - Math.min(1, r / 9)) ** 1.25
/** Il contrario: quanto è larga la montagna a una certa altezza. */
export const larghezzaA = (y: number) => 9 * (1 - (Math.min(ALTO, Math.max(0, y)) / ALTO) ** (1 / 1.25))

const raggio = (t: number) => PARTENZA * (1 - t) + 0.1 * t
/** Il punto della strada: 0 è la partenza, 1 la cima. */
export function strada(t: number, di = 0): V3 {
  const r = raggio(t)
  const a = t * GIRI * Math.PI * 2
  return [Math.cos(a) * (r + di), profilo(r), Math.sin(a) * (r + di)]
}
export const angoloStrada = (t: number) => t * GIRI * Math.PI * 2

// i giri bassi sono più lunghi: i passi si dividono un po' per lunghezza e un po' per altezza
const FINE = 1200
const LUNGO = Array.from({ length: FINE + 1 }, (_, i) => strada(i / FINE)).reduce<number[]>((l, p, i, tutti) => [...l, i ? l[i - 1] + Math.hypot(...p.map((v, k) => v - tutti[i - 1][k])) : 0], [])
const meta = Array.from({ length: FINE + 1 }, (_, i) => (0.4 * LUNGO[i]) / LUNGO[FINE] + (0.6 * i) / FINE)
/** Dove sei sulla strada (da 0 a 1) dopo n passi, anche a metà tra due. */
export function trattoDelPasso(n: number): number {
  const v = Math.min(1, Math.max(0, n / PASSI))
  let [a, b] = [0, FINE]
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (meta[m] <= v) a = m
    else b = m
  }
  return (a + (v - meta[a]) / (meta[b] - meta[a])) / FINE
}

/** Le terrazze dei campi: un po' di piano fuori dalla strada, dove sta la tenda. */
export const TERRAZZE = CAMPI.slice(1, -1).map((c) => {
  const t = trattoDelPasso(c.a)
  const [x, y, z] = strada(t, 0.62)
  return { a: c.a, x, y, z, giro: angoloStrada(t) }
})

/** Quanto è lontana la strada più vicina, e quanto è alta lì. */
export function stradaVicina(x: number, z: number): { d: number; y: number } {
  const r = Math.hypot(x, z)
  const u = ((Math.atan2(z, x) / (Math.PI * 2)) % 1 + 1) % 1
  let m = { d: Infinity, y: 0 }
  for (let k = 0; k < GIRI; k++) {
    const rs = raggio((u + k) / GIRI)
    const d = Math.abs(r - rs)
    if (d < m.d) m = { d, y: profilo(rs) }
  }
  return m
}

export function altezza(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const ruvido = liscio(0.3, 3, r) * (1 - 0.6 * liscio(7, 9, r))
  const a = Math.atan2(z, x)
  // costoni e canaloni, più forti a metà montagna
  const costoni = (Math.abs(Math.sin(a * 2.5 + 0.6 + r * 0.25)) - 0.55) * 1.5 + Math.sin(a * 9 + r) * 0.22
  let y = profilo(r) + costoni * liscio(0.4, 2.2, r) * (1 - liscio(4.5, 8, r)) + ruvido * (rumore(x * 0.75 + 7, z * 0.75) * 1.3 + rumore(x * 1.9, z * 1.9 + 3) * 0.55)
  for (const p of TERRAZZE) {
    const d = Math.hypot(x - p.x, z - p.z)
    if (d < 0.75) y += (p.y - 0.02 - y) * liscio(0.75, 0.45, d)
  }
  const v = stradaVicina(x, z)
  const largo = Math.min(0.25, r * 0.3 + 0.03)
  return y + (v.y - y) * liscio(largo * 1.8, largo, v.d)
}
