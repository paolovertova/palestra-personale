import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ciocca, corno, curva, occhio, pelle, posa, specchia, V, type P3, type Pezzo } from './creta'
const caso = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453
  return v - Math.floor(v)
}
const S = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const liscia = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, clearcoat: 0.18, clearcoatRoughness: 0.5 })
/** Una lingua di fuoco: parte larga, serpeggia e finisce a punta. */
const fuoco = (da: P3, via: P3, lungo: number, largo: number, n: number) => {
  const v = V(via).normalize()
  const lato = new THREE.Vector3().crossVectors(v, new THREE.Vector3(0.3, 1, 0.2)).normalize()
  const su = new THREE.Vector3().crossVectors(lato, v)
  const fase = caso(n) * 6.3
  const l = Array.from({ length: 7 }, (_, i): P3 => {
    const t = i / 6
    const o = Math.sin(fase + t * 7.5) * lungo * 0.075 * t ** 0.6
    return V(da).addScaledVector(v, t * lungo).addScaledVector(su, o + t * t * lungo * 0.16).addScaledVector(lato, o * 0.5).toArray()
  })
  return corno(l, largo, 0.0015, 0, 7, 26)
}
interface Tinta {
  squama: string
  scura: string
  bordo: string
  pancia: string
  crine: string[]
  iride: string
  ciglio: string
}
/** Nero come l'inchiostro, col fuoco che cambia a ogni trasformazione: rosso, azzurro, viola, oro; la leggenda è bianca. */
const NERO = { squama: '#1b1a21', scura: '#08080b', bordo: '#f1e3c4', pancia: '#efe0c0' }
const TINTE: Tinta[] = [
  { ...NERO, crine: ['#b02217', '#8c160f', '#cf3520'], iride: '#ffe08a', ciglio: '#c8501a' },
  { ...NERO, crine: ['#2f9bff', '#1c6fd8', '#6cc4ff'], iride: '#bff0ff', ciglio: '#1c6fd8' },
  { ...NERO, crine: ['#8a4dff', '#6a2fd8', '#b98aff'], iride: '#f0c8ff', ciglio: '#7a2fd0' },
  { ...NERO, crine: ['#ffb52e', '#f0901a', '#ffd46a'], iride: '#fff0a0', ciglio: '#e07a10' },
  { squama: '#f4eee2', scura: '#cfc2a8', bordo: '#d99a1c', pancia: '#fffaf0', crine: ['#d8331f', '#b8241a', '#f0a92c'], iride: '#ffd84a', ciglio: '#c8501a' },
]

export interface Aspetto {
  /** Da 0 cucciolo a 1 leggenda. */
  eta: number
  /** Da 0 a 1: la palestra gli fa le zampe più grosse. */
  forza: number
  /** La trasformazione, da 0 a 4: decide i colori; dalla quarta ha la perla. */
  forma: number
  /** Quello che vola nel paese: meno dettagli, per non scaldare il telefono. */
  piccolo: boolean
  /** La strada da seguire (coda compresa: `u` da 0 testa a 1 coda). Senza, sta nella sua posa. */
  via?: (u: number, s: number, dove: THREE.Vector3) => void
}
/** Le squame a tegola e le piastre della pancia, disegnate una volta: colore e rilievo. */
function manto(t: Tinta, k: number) {
  const [W, H, N, F] = [2048, 512, 30, 8],
    fai = (rilievo: boolean) => {
      const c = document.createElement('canvas')
      c.width = W * k
      c.height = H * k
      const g = c.getContext('2d')!
      g.scale(k, k)
      const w = W / N,
        h = H / F
      g.fillStyle = rilievo ? '#333' : t.scura
      g.fillRect(0, 0, W, H)
      for (let j = F + 1; j >= -2; j--)
        for (let i = -1; i <= N; i++) {
          const x = (i + (((j % 2) + 2) % 2) / 2) * w,
            y = j * h
          const p = new Path2D()
          p.moveTo(x, y)
          p.lineTo(x, y + h * 0.95)
          p.bezierCurveTo(x + w * 0.04, y + h * 1.5, x + w * 0.32, y + h * 1.72, x + w / 2, y + h * 1.84)
          p.bezierCurveTo(x + w * 0.68, y + h * 1.72, x + w * 0.96, y + h * 1.5, x + w, y + h * 0.95)
          p.lineTo(x + w, y)
          p.closePath()
          const s = g.createLinearGradient(0, y + h * 0.4, 0, y + h * 1.84)
          if (rilievo) {
            s.addColorStop(0, '#444')
            s.addColorStop(0.85, '#eee')
            s.addColorStop(1, '#fff')
          } else {
            s.addColorStop(0, t.scura)
            s.addColorStop(0.62, t.squama)
            s.addColorStop(1, t.squama)
          }
          g.fillStyle = s
          g.fill(p)
          g.lineWidth = rilievo ? 5 : 6
          g.strokeStyle = rilievo ? '#111' : t.bordo
          g.globalAlpha = rilievo ? 1 : k < 1 ? 0.3 : 0.8
          g.stroke(p)
          g.globalAlpha = 1
        }
      const [a, b] = [W * 0.35, W * 0.65],
        ph = H / 4
      for (let j = 4; j >= -1; j--) {
        const y = j * ph,
          p = new Path2D()
        p.moveTo(a, y - 16)
        p.quadraticCurveTo(a - 16, y + ph * 0.6, a + 22, y + ph + 4)
        p.quadraticCurveTo((a + b) / 2, y + ph + 44, b - 22, y + ph + 4)
        p.quadraticCurveTo(b + 16, y + ph * 0.6, b, y - 16)
        p.closePath()
        const s = g.createLinearGradient(0, y, 0, y + ph + 34)
        if (rilievo) {
          s.addColorStop(0, '#555')
          s.addColorStop(1, '#fff')
        } else {
          s.addColorStop(0, '#' + new THREE.Color(t.pancia).multiplyScalar(0.62).getHexString())
          s.addColorStop(0.5, t.pancia)
          s.addColorStop(1, t.pancia)
        }
        g.fillStyle = s
        g.fill(p)
        g.lineWidth = 7
        g.strokeStyle = rilievo ? '#111' : '#' + new THREE.Color(t.squama).lerp(new THREE.Color(t.bordo), 0.08).getHexString()
        g.stroke(p)
      }
      const x = new THREE.CanvasTexture(c)
      x.wrapS = x.wrapT = THREE.RepeatWrapping
      x.anisotropy = 8
      if (!rilievo) x.colorSpace = THREE.SRGBColorSpace
      return x
    }
  return new THREE.MeshPhysicalMaterial({ map: fai(false), bumpMap: fai(true), bumpScale: 0.9, roughness: 0.4, metalness: 0.05, clearcoat: 0.45, clearcoatRoughness: 0.3 })
}
/** Il drago: tutto il corpo segue una curva che ondeggia. `eta` da 0 cucciolo a 1 adulto. */
export function creaDrago({ eta, forza, forma, piccolo, via }: Aspetto) {
  const t = TINTE[forma] ?? TINTE[0],
    passo = piccolo ? 0.028 : 0.014
  const g = new THREE.Group(),
    met = (geo: THREE.BufferGeometry, m: THREE.Material, dove: THREE.Object3D) => {
      const x = new THREE.Mesh(geo, m)
      x.castShadow = x.receiveShadow = true
      dove.add(x)
      return x
    }
  const tinte = t.crine.map((c) => new THREE.Color(c)),
    seta = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.8, sheenRoughness: 0.3, sheenColor: new THREE.Color('#fff4e0') })
  const colora = (q: THREE.BufferGeometry, i: number) => {
    const c = tinte[((i % 3) + 3) % 3],
      n = q.attributes.position.count,
      a = new Float32Array(n * 3)
    for (let j = 0; j < n; j++) c.toArray(a, j * 3)
    q.setAttribute('color', new THREE.BufferAttribute(a, 3))
    return q
  }
  const osso = new THREE.MeshPhysicalMaterial({ color: '#f1e2c0', roughness: 0.35, clearcoat: 0.5 }),
    nero = new THREE.MeshStandardMaterial({ color: '#1c1218' }),
    dente = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.22 })

  /* ---------- la testa ---------- */
  const testa = new THREE.Group(),
    ganascia = new THREE.Group(),
    A = t.squama,
    lm = 0.56 + 0.08 * eta // quanto è lungo il muso
  const [cS, cP, cR] = [t.scura, t.pancia, '#8c1a1c'].map((x) => new THREE.Color(x))
  testa.add(ganascia)
  ganascia.position.set(0, -0.055, 0.05)
  const { g: geo, f } = pelle(
    [
      { a: [0, 0.03, -0.1], b: [0, 0.055, 0.07], ra: 0.15, rb: 0.155, c: A, k: 0.09 },
      { a: [0, 0.01, 0.14], b: [0, 0.0, lm], ra: 0.115, rb: 0.07, c: A, k: 0.08 },
      { a: [0, 0.05, lm - 0.02], b: [0, 0.042, lm + 0.035], ra: 0.058, rb: 0.05, c: A, k: 0.05 },
      ...[0.27, 0.36, 0.44].map((z, i): Pezzo => ({ a: [0, 0.105 - i * 0.012, z], b: [0, 0.122 - i * 0.012, z - 0.03], ra: 0.026, rb: 0.012, c: A, k: 0.03 })),
      ...specchia([
        { a: [0.1, -0.02, 0.0], b: [0.1, -0.035, 0.13], ra: 0.105, rb: 0.07, c: A, k: 0.07 },
        // l'arcata bassa verso il naso: lo sguardo cattivo
        { a: [0.05, 0.1, 0.3], b: [0.165, 0.185, 0.06], ra: 0.03, rb: 0.046, c: A, k: 0.035 },
        { a: [0.165, 0.185, 0.06], b: [0.21, 0.26, -0.08], ra: 0.04, rb: 0.008, c: A, k: 0.03 },
        { a: [0.088, -0.05, 0.16], b: [0.055, -0.045, lm + 0.01], ra: 0.036, rb: 0.036, c: A, k: 0.035 },
        { a: [0.045, 0.045, lm + 0.03], b: [0.072, 0.03, lm - 0.01], ra: 0.036, rb: 0.028, c: A, k: 0.03 },
      ]),
    ],
    passo,
    (p, n, c) => {
      c.lerp(cS, S(n.y, 0.3, 1) * 0.6)
      c.lerp(cR, S(-n.y, 0.35, 0.75) * S(p.z, 0.1, 0.2) * S(0.075 - Math.abs(p.x), 0, 0.03))
      // un filo chiaro sul labbro, come nei disegni a inchiostro
      c.lerp(cP, S(p.y, -0.1, -0.075) * S(-0.045 - p.y, 0, 0.02) * S(p.z, 0.1, 0.2) * S(Math.abs(p.x), 0.05, 0.075) * 0.85)
    },
  )
  met(geo, liscia(), testa)
  const lg = lm - 0.1
  const { g: sotto } = pelle(
    [
      { a: [0, -0.045, -0.03], b: [0, -0.055, lg], ra: 0.082, rb: 0.046, c: A, k: 0.05 },
      { a: [0, -0.05, lg], b: [0, -0.03, lg + 0.035], ra: 0.048, rb: 0.038, c: A, k: 0.04 },
      ...specchia([{ a: [0.08, -0.015, 0.0], b: [0.042, -0.018, lg], ra: 0.036, rb: 0.026, c: A, k: 0.03 }]),
    ],
    passo,
    (p, n, c) => {
      c.lerp(cP, S(-n.y, 0.35, 0.8) * 0.9)
      c.lerp(cR, S(n.y, 0.3, 0.7) * S(0.06 - Math.abs(p.x), 0, 0.03))
      c.lerp(cP, S(p.y, -0.012, 0.004) * S(Math.abs(p.x), 0.03, 0.05) * 0.85)
    },
  )
  met(sotto, liscia(), ganascia)
  const rossa = new THREE.MeshPhysicalMaterial({ color: '#e2413c', roughness: 0.3, clearcoat: 0.6 })
  const lingua = met(corno([[0, 0.0, 0.03], [0, 0.045, 0.16], [0, 0.04, 0.3], [0, 0.03, lg - 0.08], [0.01, 0.085, lg + 0.01]], 0.042, 0.006), rossa, ganascia)
  lingua.scale.set(1.15, 0.8, 1)
  const cresciuto = 0.78 + 0.4 * eta
  const baffi: THREE.Group[] = [],
    occhi: THREE.Mesh[] = [],
    zone = new Map<string, { q: THREE.BufferGeometry; da: P3 }[]>()
  // le fiamme si raccolgono per zona e poi si fondono: poche cose da disegnare, ma ogni zona ondeggia per conto suo
  const foglia = (zona: string, da: P3, verso: P3, l: number, w: number, i: number) => zone.set(zona, [...(zone.get(zona) ?? []), { q: colora(fuoco(da, verso, l * cresciuto, w, i), i), da }])
  const spine: THREE.BufferGeometry[] = []
  for (const v of [1, -1]) {
    const q = (x: number, y: number, z: number): P3 => [v * x, y, z]
    const e = occhio(0.056, t.iride, t.ciglio)
    e.position.set(...q(0.103, 0.082, 0.185))
    e.rotation.set(0.05, v * 0.82, v * -0.34)
    e.scale.set(1.1, 0.66, 0.75)
    testa.add(e)
    occhi.push(e)
    const nar = met(new THREE.SphereGeometry(0.018, 12, 8), nero, testa)
    nar.position.set(...posa(f, q(0.05, 0.05, lm + 0.1), -0.006))
    nar.scale.set(1, 0.75, 0.7)
    // le corna lunghe, buttate all'indietro
    const h = (l: P3[]) => l.map((p) => p.map((n, i) => l[0][i] + (n - l[0][i]) * cresciuto) as P3)
    met(corno(h([q(0.075, 0.16, -0.02), q(0.13, 0.32, -0.16), q(0.19, 0.42, -0.4), q(0.24, 0.6, -0.62), q(0.27, 0.86, -0.74)]), 0.043, 0.004, 13), osso, testa)
    met(corno(h([q(0.125, 0.3, -0.13), q(0.2, 0.42, -0.14), q(0.24, 0.56, -0.2)]), 0.022, 0.002, 5), osso, testa)
    // baffi lunghi
    const b = new THREE.Group()
    b.position.set(...q(0.07, 0.015, lm + 0.0))
    met(corno([[0, 0, 0], [v * 0.14, 0.05, 0.1], [v * 0.32, -0.03, 0.08], [v * 0.44, -0.2, -0.04], [v * 0.6, -0.2, -0.18], [v * 0.72, -0.36, -0.24]].map((p) => p.map((n) => n * (0.8 + 0.35 * eta)) as P3), 0.0135, 0.0015, 0, 8, 60), new THREE.MeshPhysicalMaterial({ color: t.squama, roughness: 0.4, clearcoat: 0.5 }), b)
    testa.add(b)
    baffi.push(b)
    // zanne e denti
    const denti: THREE.BufferGeometry[] = [],
      denti2: THREE.BufferGeometry[] = []
    for (let i = 0; i < 9; i++) {
      const z = lm - 0.005 - i * 0.043,
        l = i === 1 ? 0.12 : i === 0 ? 0.05 : 0.038 + (i % 3) * 0.012,
        x = 0.052 + (lm - z) * 0.085
      denti.push(corno([q(x, -0.06, z), q(x + 0.004, -0.06 - l * 0.6, z + 0.006), q(x - 0.004, -0.06 - l, z - 0.012)], i === 1 ? 0.018 : 0.011, 0.001, 0, 8, 10))
      const z2 = lg + 0.015 - i * 0.043,
        l2 = i === 1 ? 0.095 : 0.034 + (i % 2) * 0.012,
        x2 = 0.038 + (lg - z2) * 0.09
      denti2.push(corno([q(x2, -0.01, z2), q(x2 + 0.004, l2 * 0.6, z2 + 0.004), q(x2 - 0.002, l2, z2 - 0.01)], i === 1 ? 0.015 : 0.0095, 0.001, 0, 8, 10))
    }
    met(mergeGeometries(denti), dente, testa)
    met(mergeGeometries(denti2), dente, ganascia)
    // le spine chiare dietro la guancia
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + i * 0.36
      const [y, z] = [0.02 + Math.sin(a) * 0.13, -0.03 - Math.cos(a) * 0.05]
      const l = 0.17 + caso(i + 3) * 0.08
      spine.push(corno([q(0.145, y, z), q(0.2, y + Math.sin(a) * l * 0.4, z - l * 0.45), q(0.215, y + Math.sin(a) * l * 0.75, z - l)], 0.028, 0.001, 0, 8, 12))
    }
    // fiamme: sopra gli occhi, sulle guance
    for (let i = 0; i < 3; i++) foglia('ciglia' + v, q(0.15 + i * 0.015, 0.2, 0.05 - i * 0.05), [v * (0.5 + i * 0.15), 0.6, -0.8], 0.26 + i * 0.05, 0.02, i)
    for (let i = 0; i < (piccolo ? 4 : 7); i++) foglia('guancia' + v, q(0.13, -0.05 - (i % 3) * 0.02, 0.05 - i * 0.025), [v * 0.55, -0.55 + i * 0.07, -0.75], 0.36 + caso(i) * 0.16, 0.024, i + 2)
  }
  met(mergeGeometries(spine), osso, testa)
  // la barba, sotto la ganascia
  const barba = mergeGeometries(Array.from({ length: piccolo ? 6 : 12 }, (_, i) => colora(fuoco([(caso(i) - 0.5) * 0.07, -0.085, lg + 0.02 - i * (piccolo ? 0.05 : 0.026)], [(caso(i + 5) - 0.5) * 0.7, -0.9, -0.5], (0.2 + caso(i + 9) * 0.13) * cresciuto, 0.018, i), i)))
  met(barba, seta, ganascia)
  // la criniera di fuoco, a giri dietro la testa
  const giri = piccolo ? 3 : 5,
    tante = piccolo ? 9 : 15
  for (let r = 0; r < giri; r++)
    for (let i = 0; i < tante; i++) {
      const a = -2.3 + (i / (tante - 1)) * 4.6 + caso(i + r * 40) * 0.2,
        [su, lato] = [Math.cos(a), Math.sin(a)]
      foglia('crine' + Math.floor((i / tante) * 6), [lato * 0.13, 0.03 + su * 0.13, -0.06 - r * 0.05], [lato * (0.75 - r * 0.08), su * 0.6 + 0.12, -0.85 - r * 0.1], (0.52 + caso(i * 3 + r) * 0.42) * (su > 0 ? 1.1 : 0.75), piccolo ? 0.042 : 0.032, i + r * 5)
    }
  const mossi = [...zone.values()].map((l, i) => {
    const c = l.reduce((a, b) => a.add(V(b.da)), new THREE.Vector3()).divideScalar(l.length),
      o = met(mergeGeometries(l.map((x) => x.q)).translate(-c.x, -c.y, -c.z), seta, testa)
    o.position.copy(c)
    return { o, f: i * 1.3 }
  })

  /* ---------- il corpo: un tubo che segue la curva ---------- */
  const punti: P3[] = [
    [-0.12, 1.66, 0.62],
    [0.02, 1.72, 0.36],
    [0.42, 1.66, 0.12],
    [0.82, 1.32, 0.0],
    [0.72, 0.92, 0.12],
    [0.2, 0.76, 0.3],
    [-0.4, 0.84, 0.3],
    [-0.88, 0.62, 0.14],
    [-0.86, 0.22, 0.04],
    [-0.36, 0.02, 0.08],
    [0.3, 0.16, 0.1],
    [0.86, 0.08, -0.06],
    [1.2, 0.42, -0.36],
    [0.96, 0.94, -0.6],
    [0.3, 1.3, -0.66],
    [-0.42, 1.36, -0.56],
    [-0.98, 1.66, -0.46],
    [-0.94, 2.14, -0.4],
    [-0.46, 2.34, -0.36],
  ]
  const base = curva(punti),
    fine = via ? 1 : 0.88 + 0.12 * eta,
    N = piccolo ? 120 : 240,
    G = piccolo ? 14 : 22,
    grosso = 0.142 + 0.012 * eta
  const R = (u: number) => grosso * (0.78 + 0.4 * S(u, 0.02, 0.26)) * (1 - 0.93 * S(u, 0.45, 1.03) ** 1.2)
  const P = Array.from({ length: N + 1 }, () => new THREE.Vector3()),
    D = P.map(() => new THREE.Vector3()),
    U = P.map(() => new THREE.Vector3()),
    L = P.map(() => new THREE.Vector3())
  const tubo = new THREE.BufferGeometry(),
    pos = new Float32Array((N + 1) * (G + 1) * 3),
    nor = new Float32Array(pos.length),
    uv: number[] = [],
    id: number[] = []
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= G; j++) {
      uv.push(j / G, (i / N) * fine * 34)
      if (i < N && j < G) {
        const n = i * (G + 1) + j
        id.push(n, n + G + 1, n + 1, n + 1, n + G + 1, n + G + 2)
      }
    }
  tubo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  tubo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  tubo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  tubo.setIndex(id)
  const mm = manto(t, piccolo ? 0.5 : 1)
  mm.map!.flipY = mm.bumpMap!.flipY = false
  met(tubo, mm, g).frustumCulled = false
  g.add(testa)
  testa.scale.setScalar(1.34 - 0.14 * eta)

  /* ---------- la cresta e la coda di fiamme ---------- */
  const CRE = piccolo ? 40 : 74,
    COD = piccolo ? 16 : 30,
    // le punte della schiena, nere come le squame, e la coda di fuoco
    punta = corno([[0, -0.1, 0.05], [0, 0.32, 0.0], [0, 0.66, -0.26], [0, 0.86, -0.66]], 0.21, 0.004, 0, 7, 14).applyMatrix4(new THREE.Matrix4().makeScale(0.55, 1, 1)),
    fiamme = [new THREE.InstancedMesh(punta, new THREE.MeshPhysicalMaterial({ color: t.scura, roughness: 0.4, clearcoat: 0.5 }), CRE), ...tinte.map((color, i) => new THREE.InstancedMesh(fuoco([0, 0, 0], [0, 0.9, -0.4], 1, 0.075, i + 4), new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, sheen: 0.8, sheenRoughness: 0.3 }), Math.ceil(COD / 3)))]
  for (const o of fiamme) {
    o.castShadow = true
    o.frustumCulled = false
    g.add(o)
  }

  /* ---------- le zampe ---------- */
  const zg = (av: boolean) => {
    const o = new THREE.Group(),
      z = av ? 1 : 0.35,
      { g: x } = pelle(
        [
          { a: [0, 0, 0], b: [0.14, -0.13, -0.05], ra: 0.092, rb: 0.056, c: A },
          { a: [0.14, -0.13, -0.05], b: [0.17, -0.27, 0.08 * z], ra: 0.05, rb: 0.034, c: A, k: 0.04 },
          { a: [0.17, -0.28, 0.08 * z], b: [0.17, -0.31, 0.12 * z], ra: 0.046, rb: 0.048, c: A, k: 0.04 },
          ...[-1.5, -0.5, 0.5, 1.5].map((q): Pezzo => ({ a: [0.17 + q * 0.026, -0.315, 0.13 * z], b: [0.17 + q * 0.068, -0.33, 0.13 * z + 0.1 - Math.abs(q) * 0.018], ra: 0.026, rb: 0.021, c: t.scura, k: 0.018 })),
          { a: [0.17, -0.315, 0.1 * z], b: [0.165, -0.35, 0.03 * z - 0.02], ra: 0.025, rb: 0.018, c: t.scura, k: 0.018 },
        ],
        passo,
      )
    met(x, liscia(), o)
    met(
      mergeGeometries(
        [-1.5, -0.5, 0.5, 1.5].map((q) => {
          const [a, c] = [0.17 + q * 0.07, 0.13 * z + 0.105 - Math.abs(q) * 0.018]
          return corno(
            [
              [a, -0.325, c],
              [a + q * 0.008, -0.33, c + 0.05],
              [a + q * 0.004, -0.41, c + 0.085],
            ],
            0.02,
            0.001,
            0,
            10,
            12,
          )
        }),
      ),
      osso,
      o,
    )
    met(
      mergeGeometries(
        Array.from({ length: 6 }, (_, i) => colora(fuoco([0.13, -0.09 - i * 0.022, -0.07], [0.3 + caso(i + 3) * 0.3, 0.42 - i * 0.16, -0.9], 0.24 + caso(i + 6) * 0.14, 0.02, i), i)),
      ),
      seta,
      o,
    )
    return o
  }
  const modelli = [zg(true), zg(false)],
    zampe = [
      [0.24, 0],
      [0.53, 1],
    ].flatMap(([u, q]) =>
      [1, -1].map((v) => {
        const p = new THREE.Group(),
          z = modelli[q].clone()
        p.add(z)
        p.scale.set(v, 1, 1)
        g.add(p)
        return { p, z, u, v }
      }),
    )

  /* ---------- la perla ---------- */
  const perla = new THREE.Group()
  met(new THREE.SphereGeometry(0.085 + 0.03 * eta, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#fff3d6', roughness: 0.08, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, emissive: '#ffcf7a', emissiveIntensity: 0.45 }), perla)
  met(
    mergeGeometries(
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2
        return colora(ciocca(new THREE.Vector3(Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.02), new THREE.Vector3(Math.cos(a) + 0.2, Math.sin(a) + 0.7, 0).normalize(), new THREE.Vector3(0, 1, 0), 0.15 + 0.05 * (i % 2), 0.022), i)
      }),
    ),
    seta,
    perla,
  )
  perla.visible = forma >= 3 && !via
  g.add(perla)

  const M = new THREE.Matrix4(),
    q1 = new THREE.Vector3(),
    q2 = new THREE.Vector3(),
    su = new THREE.Vector3(0, 1, via ? 0 : -0.6).normalize(),
    dav = new THREE.Vector3()
  /** Ondeggia: tutto si rifà dalla curva. `sonno` da 0 sveglio a 1 addormentato. */
  const muovi = (s: number, sonno = 0, ruggito = 0) => {
    const batte = s % 4.3 < 0.16 ? 0.08 : 1
    occhi.forEach((e) => (e.scale.y = 0.66 * Math.max(0.08, Math.min(batte, 1 - sonno))))
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * fine,
        w = S(u, 0.04, 0.3)
      if (via) {
        via(u, s, P[i])
        continue
      }
      base.getPointAt(u, P[i])
      P[i].x += Math.sin(u * 16 - s * 1.5) * 0.05 * w
      P[i].y += Math.sin(u * 19 - s * 1.9) * 0.042 * w + Math.sin(s * 1.1) * 0.03
      P[i].z += Math.cos(u * 11 - s * 1.5) * 0.04 * w
    }
    for (let i = 0; i <= N; i++) D[i].subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize()
    U[0].set(0, 0.6, via ? 0 : -1)
    for (let i = 0; i <= N; i++) {
      if (i) {
        U[i].copy(U[i - 1])
        q1.copy(su).addScaledVector(D[i], -su.dot(D[i]))
        U[i].addScaledVector(q1, via ? 0.2 : 0.07)
      }
      U[i].addScaledVector(D[i], -U[i].dot(D[i])).normalize()
      L[i].crossVectors(U[i], D[i]).normalize()
    }
    for (let i = 0, n = 0; i <= N; i++) {
      const r = R((i / N) * (0.94 + 0.06 * eta) * 1.0) * (1 + Math.sin(s * 2.2 - i * 0.05) * 0.012)
      for (let j = 0; j <= G; j++, n += 3) {
        const a = (j / G) * Math.PI * 2,
          [cs, sn] = [Math.cos(a), Math.sin(a)]
        for (let e = 0; e < 3; e++) {
          const x = U[i].getComponent(e) * cs + L[i].getComponent(e) * sn
          nor[n + e] = x
          pos[n + e] = P[i].getComponent(e) + x * r
        }
      }
    }
    tubo.attributes.position.needsUpdate = tubo.attributes.normal.needsUpdate = true
    testa.position.copy(P[0])
    if (via) {
      // la testa guarda dove sta andando
      dav.copy(D[0]).negate()
      q1.copy(U[0]).addScaledVector(dav, -U[0].dot(dav)).normalize()
      testa.quaternion.setFromRotationMatrix(M.makeBasis(q2.crossVectors(q1, dav), q1, dav))
    } else {
      testa.position.y += 0.03
      testa.rotation.set(0.06 + sonno * 0.32 - ruggito * 0.22 + Math.sin(s * 1.1 + 0.6) * 0.05, -0.34 + Math.sin(s * 0.55) * 0.14, Math.sin(s * 0.8) * 0.05)
    }
    ganascia.rotation.x = (0.36 + Math.sin(s * 1.3) * 0.05) * (1 - sonno * 0.9) + ruggito * 0.24
    baffi.forEach((b, i) => b.rotation.set(Math.sin(s * 1.6 + i) * 0.12, Math.sin(s * 1.3 + i * 2) * 0.12, Math.sin(s * 1.9 + i) * 0.1))
    mossi.forEach(({ o, f: h }) => o.rotation.set(Math.sin(s * 2.3 + h) * 0.05, 0, Math.sin(s * 1.9 + h * 1.3) * 0.05))
    for (let i = 0; i < CRE + COD; i++) {
      const co = i >= CRE,
        c = i - CRE,
        n = co ? N - Math.round((c % 5) * N * 0.012) : Math.round((0.03 + (i / CRE) * 0.9) * N),
        r = R(n / N),
        l = co ? 0.4 + caso(c) * 0.24 : (0.11 + 0.75 * r) * (0.8 + caso(i) * 0.35)
      const a = co ? c * 2.4 : Math.sin(s * 3 - i * 0.4) * 0.06
      q1.copy(U[n]).multiplyScalar(Math.cos(a)).addScaledVector(L[n], Math.sin(a))
      dav.copy(D[n]).negate()
      if (co) {
        // a ventaglio, verso la fine della coda
        q2.copy(D[n]).addScaledVector(q1, 0.12 + (c % 4) * 0.11).normalize()
        dav.copy(q1).addScaledVector(q2, -q1.dot(q2)).normalize()
        q1.copy(q2)
      }
      q2.crossVectors(q1, dav).normalize()
      M.makeBasis(q2, q1, dav).scale(q2.set(l, l, l))
      q2.copy(P[n])
      if (!co) q2.addScaledVector(q1, r * 0.9)
      M.setPosition(q2)
      if (co) fiamme[1 + (c % 3)].setMatrixAt(Math.floor(c / 3), M)
      else fiamme[0].setMatrixAt(i, M)
    }
    fiamme.forEach((o, i) => {
      o.count = i ? Math.floor((COD - i) / 3) + 1 : CRE
      o.instanceMatrix.needsUpdate = true
    })
    zampe.forEach(({ p, z, u, v }, i) => {
      const n = Math.min(N, Math.round(u * N)),
        r = R(n / N)
      q1.copy(D[n]).negate()
      q2.crossVectors(U[n], q1).normalize()
      M.makeBasis(q2, U[n], q1)
      p.quaternion.setFromRotationMatrix(M)
      p.position
        .copy(P[n])
        .addScaledVector(q2, v * r * 0.62)
        .addScaledVector(U[n], -r * 0.3)
      const b = 1.45 * (0.94 + 0.2 * forza)
      p.scale.set(v * b, b, b)
      z.rotation.set(0.35 + Math.sin(s * 1.7 + i * 1.9) * 0.22, 0, Math.sin(s * 1.3 + i) * 0.1)
    })
    perla.position.set(-0.95 + Math.sin(s * 0.9) * 0.05, 1.2 + Math.sin(s * 1.4) * 0.06, 0.75)
    perla.rotation.z = Math.sin(s * 1.2) * 0.12
  }
  if (!via) g.scale.setScalar(0.84 + 0.24 * eta)
  return { g, muovi, punti: P }
}
