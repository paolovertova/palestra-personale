import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ciocca, corno, curva, lamina, occhio, pelle, posa, specchia, V, type P3, type Pezzo } from './creta'
const caso = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453
  return v - Math.floor(v)
}
const S = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** La pelle liscia, vellutata. */
const liscia = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.5, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff') })
interface Tinta {
  squama: string
  scura: string
  bordo: string
  pancia: string
  crine: string[]
  iride: string
  ciglio: string
}
/** Un colore per ogni trasformazione: cucciolo menta, giovane azzurro, forte viola, campione rosso, leggenda bianco e oro. */
const TINTE: Tinta[] = [
  { squama: '#62c9a4', scura: '#3f9f86', bordo: '#a6e8cf', pancia: '#fff3d6', crine: ['#ffc9a3', '#ffd3b2', '#fdbf97'], iride: '#ffcf3f', ciglio: '#c2520d' },
  { squama: '#4f9fe6', scura: '#2f6fc0', bordo: '#a9d8ff', pancia: '#f3f8ff', crine: ['#f4f8ff', '#ffffff', '#dcebff'], iride: '#ffc94a', ciglio: '#b9560f' },
  { squama: '#8a6fe0', scura: '#5a41b0', bordo: '#c9b8ff', pancia: '#f6ecff', crine: ['#ffb3dc', '#ffc4e4', '#f9a2d2'], iride: '#7ff0dc', ciglio: '#16808c' },
  { squama: '#e0524a', scura: '#a42c36', bordo: '#ffb48f', pancia: '#ffe9bd', crine: ['#ffcb5c', '#ffd878', '#fbbd45'], iride: '#ffd84a', ciglio: '#b8480c' },
  { squama: '#f3ecdc', scura: '#cdb98f', bordo: '#f0b93a', pancia: '#fffaf0', crine: ['#f6bd3c', '#ffd05c', '#eeac28'], iride: '#5cc8ff', ciglio: '#1b5fae' },
]

export interface Aspetto {
  /** Da 0 cucciolo a 1 leggenda. */
  eta: number
  /** Da 0 a 1: la palestra gli fa le zampe più grosse. */
  forza: number
  /** La trasformazione, da 0 a 4: decide i colori; dalla quarta ha la perla. */
  forma: number
  /** Quello che ti segue in tutta l'app: meno dettagli, per non scaldare il telefono. */
  piccolo: boolean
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
          g.globalAlpha = rilievo ? 1 : 0.45
          g.stroke(p)
          g.globalAlpha = 1
        }
      const [a, b] = [W * 0.385, W * 0.615],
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
        g.strokeStyle = rilievo ? '#111' : '#' + new THREE.Color(t.squama).lerp(new THREE.Color(t.bordo), 0.35).getHexString()
        g.stroke(p)
      }
      const x = new THREE.CanvasTexture(c)
      x.wrapS = x.wrapT = THREE.RepeatWrapping
      x.anisotropy = 8
      if (!rilievo) x.colorSpace = THREE.SRGBColorSpace
      return x
    }
  return new THREE.MeshPhysicalMaterial({ map: fai(false), bumpMap: fai(true), bumpScale: 0.9, roughness: 0.36, metalness: 0.12, clearcoat: 0.5, clearcoatRoughness: 0.3 })
}
/** Il drago: tutto il corpo segue una curva che ondeggia. `eta` da 0 cucciolo a 1 adulto. */
export function creaDrago({ eta, forza, forma, piccolo }: Aspetto) {
  const t = TINTE[forma] ?? TINTE[0],
    passo = piccolo ? 0.024 : 0.014,
    meno = piccolo ? 0.6 : 1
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
  const osso = new THREE.MeshPhysicalMaterial({ color: '#f6dfae', roughness: 0.35, clearcoat: 0.5 }),
    oro = new THREE.MeshPhysicalMaterial({ color: '#f3cf86', roughness: 0.28, metalness: 0.35, clearcoat: 0.6 }),
    nero = new THREE.MeshStandardMaterial({ color: '#1c1218' }),
    dente = new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.22 })

  /* ---------- la testa ---------- */
  const testa = new THREE.Group(),
    T = (x: number, y: number, z: number): P3 => [x, y, z],
    A = t.squama
  const [cS, cP] = [new THREE.Color(t.scura), new THREE.Color(t.pancia)],
    lm = 0.3 + 0.12 * eta // quanto è lungo il muso
  const { g: geo, f } = pelle(
    [
      { a: T(0, 0.05, -0.05), b: T(0, 0.07, 0.05), ra: 0.215, rb: 0.2, c: A, k: 0.09 },
      { a: T(0, -0.0, 0.14), b: T(0, 0.0, lm), ra: 0.128, rb: 0.092, c: A, k: 0.08 },
      { a: T(0, 0.05, lm + 0.045), b: T(0, 0.035, lm + 0.08), ra: 0.046, rb: 0.044, c: A, k: 0.05 },
      { a: T(0, -0.155, 0.04), b: T(0, -0.2, lm - 0.05), ra: 0.085, rb: 0.052, c: t.pancia, k: 0.028 },
      { a: T(0, -0.2, lm - 0.05), b: T(0, -0.2, lm), ra: 0.056, rb: 0.05, c: t.pancia, k: 0.03 },
      ...specchia([
        { a: T(0.12, -0.05, 0.02), b: T(0.1, -0.075, 0.13), ra: 0.115, rb: 0.075, c: A, k: 0.08 },
        { a: T(0.06, 0.15, 0.2), b: T(0.2, 0.2, 0.05), ra: 0.04, rb: 0.046, c: A, k: 0.055 },
        { a: T(0.1, -0.02, 0.22), b: T(0.19, -0.02, 0.12), ra: 0.032, rb: 0.03, c: A, k: 0.06 },
        { a: T(0.066, -0.05, 0.2), b: T(0.062, -0.052, lm + 0.02), ra: 0.052, rb: 0.046, c: A, k: 0.045 },
        { a: T(0.06, 0.03, lm + 0.055), b: T(0.074, 0.012, lm + 0.04), ra: 0.044, rb: 0.036, c: A, k: 0.035 },
        { a: T(0.035, 0.1, 0.22), b: T(0.03, 0.085, lm - 0.03), ra: 0.026, rb: 0.022, c: A, k: 0.045 },
      ]),
    ],
    passo,
    (p, n, c) => {
      c.lerp(cS, S(n.y, 0.55, 1) * 0.38 * S(p.z, 0.32, 0.1))
      if (p.y > -0.12) c.lerp(cP, S(-n.y, 0.2, 0.7) * S(p.z, 0.1, 0.25) * 0.85)
    },
  )
  met(geo, liscia(), testa)
  const bocca = met(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: '#7c1626', roughness: 0.6 }), testa)
  bocca.position.set(0, -0.125, 0.16)
  bocca.scale.set(0.082, 0.042, lm * 0.5)
  const lingua = met(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#ff7c8c', roughness: 0.35 }), testa)
  lingua.position.set(0, -0.147, lm * 0.58)
  lingua.scale.set(0.045, 0.014, 0.115)
  lingua.rotation.x = 0.12
  const k = 0.5 + 0.62 * eta,
    cresce = (l: P3[], q = k) => l.map((p) => p.map((n, i) => l[0][i] + (n - l[0][i]) * q) as P3)
  const baffi: THREE.Group[] = [],
    occhi: THREE.Mesh[] = [],
    zone = new Map<string, { q: THREE.BufferGeometry; da: P3 }[]>()
  // le ciocche si raccolgono per zona e poi si fondono: poche cose da disegnare, ma ogni zona ondeggia per conto suo
  const foglia = (zona: string, da: P3, via: P3, cade: P3, l: number, w: number, i: number) => {
    const q = colora(ciocca(new THREE.Vector3(), V(via).normalize(), V(cade), l, w), i).translate(...da)
    zone.set(zona, [...(zone.get(zona) ?? []), { q, da }])
  }
  for (const v of [1, -1]) {
    const q = (x: number, y: number, z: number) => T(v * x, y, z)
    const e = occhio(0.098, t.iride, t.ciglio)
    e.position.set(...q(0.118, 0.068, 0.132))
    e.rotation.set(-0.02, v * 0.56, v * 0.1)
    e.scale.set(0.95, 1.02, 0.8)
    testa.add(e)
    occhi.push(e)
    const nar = met(new THREE.SphereGeometry(0.019, 12, 8), nero, testa)
    nar.position.set(...posa(f, q(0.06, 0.03, lm + 0.12), -0.007))
    nar.scale.set(1, 0.72, 0.7)
    // corna da cervo
    const palco = cresce([q(0.085, 0.2, -0.03), q(0.15, 0.38, -0.13), q(0.17, 0.56, -0.28), q(0.27, 0.72, -0.36)]),
      cp = curva(palco)
    met(corno(palco, 0.036, 0.008, 8), osso, testa)
    for (const [u, dx, dy, dz, sp] of [
      [0.36, 0.1, 0.1, 0.08, 0.024],
      [0.62, 0.15, 0.05, -0.02, 0.02],
      [0.8, -0.05, 0.14, -0.02, 0.016],
    ] as const) {
      if (eta < 0.3 && u > 0.5) continue
      const b = cp.getPoint(u)
      met(
        corno(
          [
            [b.x, b.y, b.z],
            [b.x + v * dx * 0.62 * k, b.y + dy * 0.42 * k, b.z + dz * 0.6 * k],
            [b.x + v * dx * k, b.y + dy * k + 0.05 * k, b.z + dz * k],
          ],
          sp,
          0.004,
        ),
        osso,
        testa,
      )
    }
    // orecchie
    met(lamina([q(0.17, 0.13, -0.04), q(0.28, 0.2, -0.07), q(0.4, 0.2, -0.13)], [q(0.19, 0.03, -0.04), q(0.29, 0.06, -0.08), q(0.4, 0.2, -0.13)], -0.035), new THREE.MeshPhysicalMaterial({ color: A, side: THREE.DoubleSide, roughness: 0.5 }), testa)
    // baffi lunghi
    const b = new THREE.Group()
    b.position.set(...q(0.092, -0.0, lm + 0.035))
    met(
      corno(
        cresce(
          [
            [0, 0, 0],
            [v * 0.16, 0.07, 0.07],
            [v * 0.33, -0.05, 0.02],
            [v * 0.46, -0.2, -0.14],
            [v * 0.64, -0.12, -0.3],
            [v * 0.72, -0.24, -0.46],
          ],
          0.55 + 0.6 * eta,
        ),
        0.0145,
        0.002,
        0,
        10,
        70,
      ),
      oro,
      b,
    )
    testa.add(b)
    baffi.push(b)
    // zanne e denti
    for (const [z, l, r] of [
      [lm - 0.0, 0.062, 0.0135],
      [lm - 0.05, 0.028, 0.009],
      [lm - 0.09, 0.032, 0.009],
      [lm - 0.13, 0.026, 0.008],
    ]) {
      const p = q(0.068, -0.085, z)
      met(corno([p, [p[0] + v * 0.004, p[1] - l * 0.6, p[2] + 0.004], [p[0], p[1] - l, p[2]]], r, 0.001, 0, 10, 10), dente, testa)
    }
    met(corno([q(0.034, -0.165, lm - 0.005), q(0.037, -0.135, lm + 0.0), q(0.036, -0.112, lm - 0.002)], 0.009, 0.001, 0, 10, 10), dente, testa)
    // sopracciglia di fiamma
    for (let i = 0; i < 5; i++) foglia('ciglia' + v, q(0.085 + i * 0.03, 0.185 + i * 0.006, 0.165 - i * 0.026), [v * (0.35 + i * 0.13), 0.75 - i * 0.05, -0.5], [v * 0.3, 0.3, -0.7], 0.13 + i * 0.016, 0.022, i)
    // barba delle guance
    for (let i = 0; i < 9; i++) foglia('guancia' + v, q(0.15 - (i % 3) * 0.02, -0.12 - (i % 3) * 0.02, 0.09 - i * 0.02), [v * 0.55, -0.6 + i * 0.05, -0.35 - i * 0.04], [v * 0.1, -0.4, -0.5], (0.27 + caso(i) * 0.1) * (0.8 + 0.4 * eta), 0.021, i + 2)
  }
  for (let i = 0; i < 11; i++) foglia('barba', [(caso(i) - 0.5) * 0.06, -0.235, lm - 0.02 - (i % 4) * 0.035], [(caso(i + 5) - 0.5) * 0.5, -1, 0.15 - (i % 4) * 0.16], [0, -0.1, -0.5], (0.24 + caso(i + 9) * 0.12) * (0.7 + 0.5 * eta), 0.016, i)
  // la criniera, a giri dietro la testa
  const giri = piccolo ? 4 : 5,
    tante = piccolo ? 20 : 32
  for (let r = 0; r < giri; r++)
    for (let i = 0; i < tante; i++) {
      const a = -2.55 + (i / (tante - 1)) * 5.1 + caso(i + r * 40) * 0.12,
        q = 0.175 - r * 0.012,
        su = Math.cos(a),
        lato = Math.sin(a)
      foglia(
        'crine' + Math.floor((i / tante) * 8),
        [lato * q, 0.03 + su * q, -0.07 - r * 0.045],
        [lato * (0.95 - r * 0.12), su * (0.85 - r * 0.1) + 0.08, -0.62 - r * 0.22],
        [lato * 0.25, -0.62, -0.72],
        (0.46 + caso(i * 3 + r) * 0.2) * (0.68 + 0.5 * eta),
        piccolo ? 0.048 : 0.04,
        i + r,
      )
    }
  const mossi = [...zone.values()].map((l, i) => {
    const c = l.reduce((a, b) => a.add(V(b.da)), new THREE.Vector3()).divideScalar(l.length),
      o = met(mergeGeometries(l.map((x) => x.q)).translate(-c.x, -c.y, -c.z), seta, testa)
    o.position.copy(c)
    return { o, f: i * 1.3 }
  })

  /* ---------- il corpo: un tubo che segue la curva ---------- */
  const punti: P3[] = [
    [0, 1.42, 0.6],
    [0, 1.3, 0.38],
    [0, 1.0, 0.32],
    [0.05, 0.66, 0.42],
    [0.3, 0.44, 0.3],
    [0.62, 0.52, 0.0],
    [0.72, 0.86, -0.28],
    [0.4, 1.12, -0.5],
    [-0.05, 1.0, -0.56],
    [-0.42, 0.66, -0.4],
    [-0.74, 0.44, -0.12],
    [-1.08, 0.6, 0.06],
    [-1.2, 1.0, 0.0],
    [-0.98, 1.34, -0.14],
    [-1.1, 1.66, -0.24],
  ]
  const base = curva(punti),
    fine = 0.6 + 0.4 * eta,
    N = piccolo ? 110 : 180,
    G = piccolo ? 14 : 22,
    grosso = 0.142 - 0.012 * eta
  const R = (u: number) => grosso * (0.8 + 0.34 * S(u, 0.02, 0.24)) * (1 - 0.9 * S(u, 0.38, 1.02) ** 1.15)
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
      uv.push(j / G, (i / N) * fine * 24)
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
  testa.scale.setScalar(1.5 - 0.42 * eta)

  /* ---------- la cresta e la coda di fiamme ---------- */
  const CRE = Math.round((110 + 70 * eta) * meno),
    COD = Math.round(66 * meno),
    fg = ciocca(new THREE.Vector3(), new THREE.Vector3(0, 0.85, -0.5).normalize(), new THREE.Vector3(0, 0.05, -1), 1, piccolo ? 0.15 : 0.13)
  const fiamme = tinte.map((color) => {
    const o = new THREE.InstancedMesh(fg, new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, sheen: 0.8, sheenRoughness: 0.3 }), Math.ceil((CRE + COD) / 3))
    o.castShadow = true
    o.frustumCulled = false
    g.add(o)
    return o
  })

  /* ---------- le zampe ---------- */
  const zg = (av: boolean) => {
    const o = new THREE.Group(),
      z = av ? 1 : 0.35,
      { g: x } = pelle(
        [
          { a: [0, 0, 0], b: [0.14, -0.13, -0.05], ra: 0.098, rb: 0.062, c: A },
          { a: [0.14, -0.13, -0.05], b: [0.17, -0.27, 0.08 * z], ra: 0.056, rb: 0.038, c: A, k: 0.04 },
          { a: [0.17, -0.28, 0.08 * z], b: [0.17, -0.31, 0.12 * z], ra: 0.046, rb: 0.048, c: A, k: 0.04 },
          ...[-1.5, -0.5, 0.5, 1.5].map((q): Pezzo => ({ a: [0.17 + q * 0.026, -0.315, 0.13 * z], b: [0.17 + q * 0.052, -0.345, 0.13 * z + 0.085 - Math.abs(q) * 0.014], ra: 0.027, rb: 0.02, c: t.scura, k: 0.018 })),
          { a: [0.17, -0.315, 0.1 * z], b: [0.165, -0.35, 0.03 * z - 0.02], ra: 0.025, rb: 0.018, c: t.scura, k: 0.018 },
        ],
        passo,
      )
    met(x, liscia(), o)
    met(
      mergeGeometries(
        [-1.5, -0.5, 0.5, 1.5].map((q) => {
          const [a, c] = [0.17 + q * 0.054, 0.13 * z + 0.09 - Math.abs(q) * 0.014]
          return corno(
            [
              [a, -0.342, c],
              [a + q * 0.006, -0.352, c + 0.034],
              [a + q * 0.006, -0.385, c + 0.052],
            ],
            0.0155,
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
        Array.from({ length: 7 }, (_, i) =>
          colora(ciocca(new THREE.Vector3(0.13 + caso(i) * 0.02, -0.1 - i * 0.017, -0.07), new THREE.Vector3(0.35 + caso(i + 3) * 0.3, 0.45 - i * 0.13, -0.9).normalize(), new THREE.Vector3(0, 0.35, -0.7), 0.22 + caso(i + 6) * 0.06, 0.02), i),
        ),
      ),
      seta,
      o,
    )
    return o
  }
  const modelli = [zg(true), zg(false)],
    zampe = [
      [0.255, 0],
      [0.62, 1],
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
  perla.visible = forma >= 3
  g.add(perla)

  const M = new THREE.Matrix4(),
    q1 = new THREE.Vector3(),
    q2 = new THREE.Vector3(),
    su = new THREE.Vector3(0, 1, 0),
    dav = new THREE.Vector3()
  /** Ondeggia: tutto si rifà dalla curva. `sonno` da 0 sveglio a 1 addormentato. */
  const muovi = (s: number, sonno = 0) => {
    const batte = s % 4.3 < 0.16 ? 0.08 : 1
    occhi.forEach((e) => (e.scale.y = 1.02 * Math.max(0.08, Math.min(batte, 1 - sonno))))
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * fine,
        w = S(u, 0.04, 0.3)
      base.getPointAt(u, P[i])
      P[i].x += Math.sin(u * 13 - s * 1.7) * 0.055 * w
      P[i].y += Math.sin(u * 16 - s * 2.1) * 0.05 * w + Math.sin(s * 1.1) * 0.03
      P[i].z += Math.cos(u * 11 - s * 1.5) * 0.04 * w
    }
    for (let i = 0; i <= N; i++) D[i].subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize()
    U[0].set(0, 0.6, -1)
    for (let i = 0; i <= N; i++) {
      if (i) {
        U[i].copy(U[i - 1])
        q1.copy(su).addScaledVector(D[i], -su.dot(D[i]))
        U[i].addScaledVector(q1, 0.09)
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
    testa.position.copy(P[0]).add(q1.set(0, 0.03, 0.02))
    testa.rotation.set(0.1 + sonno * 0.32 + Math.sin(s * 1.1 + 0.6) * 0.05, Math.sin(s * 0.55) * 0.14, Math.sin(s * 0.8) * 0.05)
    baffi.forEach((b, i) => b.rotation.set(Math.sin(s * 1.6 + i) * 0.12, Math.sin(s * 1.3 + i * 2) * 0.12, Math.sin(s * 1.9 + i) * 0.1))
    mossi.forEach(({ o, f: h }) => o.rotation.set(Math.sin(s * 2.3 + h) * 0.05, 0, Math.sin(s * 1.9 + h * 1.3) * 0.05))
    for (let i = 0; i < CRE + COD; i++) {
      const co = i >= CRE,
        c = i - CRE,
        n = co ? N - 1 : Math.round((0.02 + (i / CRE) * 0.94) * N),
        r = R(n / N),
        l = co ? (0.4 + caso(c) * 0.16) * (0.7 + 0.4 * eta) : (0.17 + 0.07 * S(1 - i / CRE, 0.5, 1) + caso(i) * 0.05) * (0.95 + 0.1 * eta) * (0.6 + 0.4 * (r / grosso))
      const a = co ? c * 2.4 : (caso(i + 7) - 0.5) * 0.5 + Math.sin(s * 3 - i * 0.4) * 0.1,
        ap = co ? Math.sqrt(c / COD) * 0.27 : 0
      q1.copy(U[n]).multiplyScalar(Math.cos(a)).addScaledVector(L[n], Math.sin(a))
      dav.copy(D[n]).negate()
      if (co) {
        q2.copy(D[n]).multiplyScalar(1).addScaledVector(q1, ap).normalize()
        dav.copy(q1).addScaledVector(q2, -q1.dot(q2)).normalize()
        q1.copy(q2).addScaledVector(dav, -0.5).normalize()
        dav.addScaledVector(q1, -dav.dot(q1)).normalize()
      }
      q2.crossVectors(q1, dav).normalize()
      M.makeBasis(q2, q1, dav).scale(q2.set(co ? l : l * 0.9, l, l))
      q2.copy(P[n])
      if (!co) q2.addScaledVector(q1, r * 0.86)
      M.setPosition(q2)
      fiamme[i % 3].setMatrixAt(Math.floor(i / 3), M)
    }
    fiamme.forEach((o, i) => {
      o.count = Math.floor((CRE + COD - 1 - i) / 3) + 1
      o.instanceMatrix.needsUpdate = true
    })
    zampe.forEach(({ p, z, u, v }, i) => {
      const n = Math.min(N, Math.round((u / fine) * N * (0.72 + 0.28 * eta))),
        r = R(n / N)
      q1.copy(D[n]).negate()
      q2.crossVectors(U[n], q1).normalize()
      M.makeBasis(q2, U[n], q1)
      p.quaternion.setFromRotationMatrix(M)
      p.position
        .copy(P[n])
        .addScaledVector(q2, v * r * 0.62)
        .addScaledVector(U[n], -r * 0.3)
      const b = (1.28 - 0.24 * eta) * (0.94 + 0.2 * forza)
      p.scale.set(v * b, b, b)
      z.rotation.set(0.35 + Math.sin(s * 1.7 + i * 1.9) * 0.22, 0, Math.sin(s * 1.3 + i) * 0.1)
    })
    perla.position.set(-0.62 + Math.sin(s * 0.9) * 0.05, 1.12 + Math.sin(s * 1.4) * 0.06, 0.72)
    perla.rotation.z = Math.sin(s * 1.2) * 0.12
  }
  g.scale.setScalar(0.72 + 0.4 * eta)
  return { g, muovi }
}
