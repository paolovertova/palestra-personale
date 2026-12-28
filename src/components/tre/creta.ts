import * as THREE from 'three'

/* Attrezzi per modellare: pezzi di creta che si fondono, corni, ciocche, occhi. Nessun modello da scaricare. */
export type P3 = [number, number, number]
/** Un pezzo di corpo: un cono arrotondato tra due punti. I pezzi si fondono tra loro come creta. */
export interface Pezzo {
  a: P3
  b: P3
  ra: number
  rb: number
  c: string
  k?: number
  s?: P3
}
export const V = (p: P3) => new THREE.Vector3(...p)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
interface Pronto {
  ax: number
  ay: number
  az: number
  bx: number
  by: number
  bz: number
  l2: number
  ra: number
  rb: number
  k: number
  c: THREE.Color
}
const prepara = (l: Pezzo[]): Pronto[] =>
  l.map((p) => {
    const [x, y, z] = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]]
    return { ax: p.a[0], ay: p.a[1], az: p.a[2], bx: x, by: y, bz: z, l2: x * x + y * y + z * z || 1e-9, ra: p.ra, rb: p.rb, k: p.k ?? 0.07, c: new THREE.Color(p.c) }
  })
const dist = (p: Pronto, x: number, y: number, z: number) => {
  const [dx, dy, dz] = [x - p.ax, y - p.ay, z - p.az]
  const t = Math.min(1, Math.max(0, (dx * p.bx + dy * p.by + dz * p.bz) / p.l2))
  return Math.hypot(dx - p.bx * t, dy - p.by * t, dz - p.bz * t) - mix(p.ra, p.rb, t)
}
export const specchia = (l: Pezzo[]): Pezzo[] => [...l, ...l.map((p) => ({ ...p, a: [-p.a[0], p.a[1], p.a[2]] as P3, b: [-p.b[0], p.b[1], p.b[2]] as P3 }))]
/** Fonde i pezzi in una pelle unica (surface nets), con colori sfumati e le ombre nelle pieghe. */
export function pelle(l: Pezzo[], passo: number, dipingi?: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void) {
  const q = prepara(l)
  const f = (x: number, y: number, z: number) => {
    let d = 9
    for (const p of q) {
      const e = dist(p, x, y, z)
      if (e > d + p.k) continue
      const h = Math.max(p.k - Math.abs(d - e), 0) / p.k
      d = Math.min(d, e) - h * h * p.k * 0.25
    }
    return d
  }
  const lo = [9, 9, 9],
    hi = [-9, -9, -9]
  for (const p of l)
    for (const [e, r] of [
      [p.a, p.ra],
      [p.b, p.rb],
    ] as [P3, number][])
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], e[i] - r - 0.06)
        hi[i] = Math.max(hi[i], e[i] + r + 0.06)
      }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / passo) + 1)
  const campo = new Float32Array(n[0] * n[1] * n[2]).fill(9)
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k)
  // prima a maglie larghe, poi fitto solo vicino alla pelle
  const B = 5
  for (let k = 0; k < n[2]; k += B)
    for (let j = 0; j < n[1]; j += B)
      for (let i = 0; i < n[0]; i += B) {
        const m = f(lo[0] + (i + B / 2) * passo, lo[1] + (j + B / 2) * passo, lo[2] + (k + B / 2) * passo)
        const lontano = Math.abs(m) > passo * B * 1.1
        for (let c = k; c < Math.min(n[2], k + B); c++) for (let b = j; b < Math.min(n[1], j + B); b++) for (let a = i; a < Math.min(n[0], i + B); a++) campo[at(a, b, c)] = lontano ? m : f(lo[0] + a * passo, lo[1] + b * passo, lo[2] + c * passo)
      }
  const idx = new Int32Array(campo.length).fill(-1)
  const pos: number[] = [],
    tri: number[] = []
  const e = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ]
  const v = new Float32Array(8)
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let neg = 0
        for (let c = 0; c < 8; c++) {
          v[c] = campo[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]
          if (v[c] < 0) neg++
        }
        if (!neg || neg === 8) continue
        let x = 0,
          y = 0,
          z = 0,
          m = 0
        for (const [a, b] of e) {
          if (v[a] < 0 === v[b] < 0) continue
          const t = v[a] / (v[a] - v[b])
          x += mix(a & 1, b & 1, t)
          y += mix((a >> 1) & 1, (b >> 1) & 1, t)
          z += mix(a >> 2, b >> 2, t)
          m++
        }
        idx[at(i, j, k)] = pos.length / 3
        pos.push(lo[0] + (i + x / m) * passo, lo[1] + (j + y / m) * passo, lo[2] + (k + z / m) * passo)
      }
  const quad = (a: number, b: number, c: number, d: number, gira: boolean) => {
    if (Math.min(a, b, c, d) < 0) return
    if (gira) tri.push(a, c, b, a, d, c)
    else tri.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const s = campo[at(i, j, k)] < 0
        if (s !== campo[at(i + 1, j, k)] < 0) quad(idx[at(i, j - 1, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i, j - 1, k)], !s)
        if (s !== campo[at(i, j + 1, k)] < 0) quad(idx[at(i - 1, j, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i - 1, j, k)], s)
        if (s !== campo[at(i, j, k + 1)] < 0) quad(idx[at(i - 1, j - 1, k)], idx[at(i, j - 1, k)], idx[at(i, j, k)], idx[at(i - 1, j, k)], !s)
      }
  const nor: number[] = [],
    col: number[] = []
  const P = new THREE.Vector3(),
    N = new THREE.Vector3(),
    C = new THREE.Color()
  const h = passo * 0.7
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]
    N.set(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize()
    let w = 0
    C.setRGB(0, 0, 0)
    for (const p of q) {
      const g = Math.exp(-Math.max(-0.05, dist(p, x, y, z)) * 42)
      w += g
      C.r += p.c.r * g
      C.g += p.c.g * g
      C.b += p.c.b * g
    }
    C.multiplyScalar(1 / w)
    dipingi?.(P.set(x, y, z), N, C)
    let ao = 0
    for (const s of [0.03, 0.07, 0.13]) ao += Math.max(0, s - f(x + N.x * s, y + N.y * s, z + N.z * s)) / s
    C.multiplyScalar(1 - Math.min(0.62, ao * 0.3))
    nor.push(N.x, N.y, N.z)
    col.push(C.r, C.g, C.b)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(tri)
  return { g, f }
}
export const curva = (l: P3[]) => new THREE.CatmullRomCurve3(l.map(V), false, 'catmullrom', 0.5)
/** Un corno o un dito: un tubo che si assottiglia, con gli anelli se `anelli` > 0. */
export function corno(l: P3[], r0: number, r1: number, anelli = 0, giri = 14, lungo = 48) {
  const c = curva(l),
    g = new THREE.TubeGeometry(c, lungo, 1, giri),
    p = g.attributes.position
  for (let i = 0; i <= lungo; i++) {
    const o = c.getPointAt(i / lungo),
      t = i / lungo
    const r = mix(r0, r1, t ** 0.85) * (1 + (anelli ? 0.09 * Math.sin(t * anelli * Math.PI * 2) * (1 - t) : 0))
    for (let k = 0; k <= giri; k++) {
      const n = i * (giri + 1) + k
      p.setXYZ(n, o.x + (p.getX(n) - o.x) * r, o.y + (p.getY(n) - o.y) * r, o.z + (p.getZ(n) - o.z) * r)
    }
  }
  g.computeVertexNormals()
  return g
}
/** Una lamina tra due curve (orecchie, membrane, pinne), con una pancia e il bordo smerlato. */
export function lamina(a: P3[], b: P3[], pancia: number, smerlo = 0, verso: P3 = [0, 0, 1]) {
  const [A, B] = [curva(a), curva(b)],
    U = 26,
    W = 14,
    pos: number[] = [],
    uv: number[] = [],
    id: number[] = [],
    w = V(verso)
  for (let i = 0; i <= U; i++)
    for (let j = 0; j <= W; j++) {
      const [t, s] = [i / U, j / W]
      const p = A.getPoint(t * (1 - smerlo * Math.sin(Math.PI * s)))
        .lerp(B.getPoint(t * (1 - smerlo * Math.sin(Math.PI * s))), s)
        .addScaledVector(w, Math.sin(Math.PI * s) * pancia * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1)))
      pos.push(p.x, p.y, p.z)
      uv.push(t, s)
      if (i < U && j < W) {
        const n = i * (W + 1) + j
        id.push(n, n + W + 1, n + 1, n + 1, n + W + 1, n + W + 2)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(id)
  g.computeVertexNormals()
  return g
}
/** Porta un punto sulla pelle. */
export function posa(f: (x: number, y: number, z: number) => number, [x, y, z]: P3, fuori = 0): P3 {
  for (let i = 0; i < 12; i++) {
    const h = 0.004,
      d = f(x, y, z) - fuori
    const [a, b, c] = [f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)],
      l = Math.hypot(a, b, c) || 1
    x -= (a / l) * d
    y -= (b / l) * d
    z -= (c / l) * d
  }
  return [x, y, z]
}
/** L'occhio: iride con le venature, pupilla verticale e i riflessi. */
export function occhio(r: number, iride: string, bordo: string, tondo = false) {
  const t = document.createElement('canvas')
  t.width = t.height = 512
  const g = t.getContext('2d')!
  g.fillStyle = '#17121c'
  g.fillRect(0, 0, 512, 512)
  const s = g.createRadialGradient(256, 300, 30, 256, 256, 232)
  s.addColorStop(0, '#ffffff')
  s.addColorStop(0.28, iride)
  s.addColorStop(0.78, bordo)
  s.addColorStop(1, '#120d18')
  g.fillStyle = s
  g.beginPath()
  g.arc(256, 256, 232, 0, 7)
  g.fill()
  g.globalAlpha = 0.22
  g.strokeStyle = '#ffffff'
  g.lineWidth = 3
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2,
      u = 90 + ((i * 37) % 40),
      w = 170 + ((i * 53) % 46)
    g.beginPath()
    g.moveTo(256 + Math.cos(a) * u, 256 + Math.sin(a) * u)
    g.lineTo(256 + Math.cos(a) * w, 256 + Math.sin(a) * w)
    g.stroke()
  }
  g.globalAlpha = 1
  g.fillStyle = '#0d0911'
  g.beginPath()
  g.ellipse(256, 256, tondo ? 118 : 66, tondo ? 132 : 158, 0, 0, 7)
  g.fill()
  const o = g.createLinearGradient(0, 0, 0, 260)
  o.addColorStop(0, 'rgb(10 6 14 / .75)')
  o.addColorStop(1, 'rgb(10 6 14 / 0)')
  g.fillStyle = o
  g.fillRect(0, 0, 512, 260)
  g.fillStyle = '#fff'
  g.beginPath()
  g.ellipse(188, 168, 50, 60, -0.4, 0, 7)
  g.fill()
  g.globalAlpha = 0.8
  g.beginPath()
  g.arc(332, 346, 24, 0, 7)
  g.fill()
  const x = new THREE.CanvasTexture(t)
  x.colorSpace = THREE.SRGBColorSpace
  x.anisotropy = 8
  const G = new THREE.SphereGeometry(r, 40, 28),
    p = G.attributes.position,
    u = G.attributes.uv
  for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + (p.getX(i) / r) * 0.62, 0.5 + (p.getY(i) / r) * 0.62)
  const o2 = new THREE.Mesh(G, new THREE.MeshPhysicalMaterial({ map: x, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#ffffff', emissiveMap: x, emissiveIntensity: 0.25 }))
  // la palpebra: una riga scura che segue la curva dell'occhio, con le ciglia che salgono fuori
  const riga = (su: number, giu: number, sp: number) =>
    new THREE.Mesh(
      corno(
        Array.from({ length: 9 }, (_, i): P3 => {
          const a = (i / 4 - 1) * 1.12,
            el = su + giu * (i / 4 - 1) ** 2
          return [Math.sin(a) * Math.cos(el) * r * 1.03, Math.sin(el) * r * 1.03, Math.cos(a) * Math.cos(el) * r * 1.03]
        }),
        sp,
        sp,
        0,
        8,
        30,
      ),
      new THREE.MeshStandardMaterial({ color: '#1c1420', roughness: 0.6 }),
    )
  o2.add(riga(0.74, -0.42, r * 0.105), riga(-0.72, 0.4, r * 0.05))
  return o2
}
/** Una ciocca di seta: larga alla radice, lunga, liscia, con una curva morbida e la punta fine. */
export function ciocca(da: THREE.Vector3, via: THREE.Vector3, cade: THREE.Vector3, lungo: number, largo: number) {
  const p1 = da.clone().addScaledVector(via, lungo * 0.4),
    p2 = p1
      .clone()
      .addScaledVector(via, lungo * 0.18)
      .addScaledVector(cade, lungo * 0.32),
    c = new THREE.CubicBezierCurve3(
      da,
      p1,
      p2,
      p2
        .clone()
        .addScaledVector(cade, lungo * 0.34)
        .addScaledVector(via, lungo * 0.12),
    )
  const N = 18,
    G = 8,
    g = new THREE.TubeGeometry(c, N, 1, G),
    p = g.attributes.position
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      o = c.getPointAt(t),
      r = largo * (1 - t ** 1.7) * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.5))) + 0.0006
    for (let k = 0; k <= G; k++) {
      const n = i * (G + 1) + k
      p.setXYZ(n, o.x + (p.getX(n) - o.x) * r, o.y + (p.getY(n) - o.y) * r, o.z + (p.getZ(n) - o.z) * r)
    }
  }
  g.computeVertexNormals()
  return g
}
