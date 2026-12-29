import * as THREE from 'three'
import type { Momento } from '../scene/Scene'
import { corridore, mat, pezzo } from './corridore3d'
import { creaDrago, type Aspetto } from './drago'

type V3 = [number, number, number]
const LUCI: Record<Momento, { sole: string; forza: number; da: V3; alto: string; basso: string; ambiente: number; astro: V3; colore: string; nubi: string }> = {
  alba: { sole: '#ffc08a', forza: 2.6, da: [9, 6, 7], alto: '#c8b4ff', basso: '#8a6a88', ambiente: 1.5, astro: [0, 8.6, -30], colore: '#fff0c4', nubi: '#ffd9c8' },
  giorno: { sole: '#fff0d6', forza: 2.5, da: [8, 12, 8], alto: '#cfe6ff', basso: '#8aa0c0', ambiente: 1.55, astro: [10, 11.6, -30], colore: '#fff6cf', nubi: '#ffffff' },
  tramonto: { sole: '#ff9a5a', forza: 2.7, da: [-10, 5, 7], alto: '#c59ae0', basso: '#6a4870', ambiente: 1.35, astro: [0, 8.4, -30], colore: '#ffe9b0', nubi: '#ffb8a0' },
  notte: { sole: '#a9bcff', forza: 1.25, da: [7, 11, 5], alto: '#6f82d8', basso: '#2b3068', ambiente: 1.25, astro: [10, 11.4, -30], colore: '#fdf6dc', nubi: '#5a68a8' },
}
const TERRA = [
  { prato: '#f1f6ff', bosco: '#e3ecff', roccia: '#8593c4', cima: '#ffffff', pino: '#2f7566', strada: '#c9d6f0', cade: '#ffffff' },
  { prato: '#8fd468', bosco: '#6fbf62', roccia: '#8a8fc0', cima: '#ffffff', pino: '#2f8a5a', strada: '#ead7ae', cade: '#ffb8d2' },
  { prato: '#79c957', bosco: '#57ad58', roccia: '#8388b8', cima: '#e8eeff', pino: '#28794f', strada: '#ecd9aa', cade: '' },
  { prato: '#d6b45a', bosco: '#c08a48', roccia: '#8a7fae', cima: '#ffffff', pino: '#3a7550', strada: '#ead0a0', cade: '#ff9a3d' },
]

const caso = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453
  return v - Math.floor(v)
}
const liscio = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function rumore(x: number, y: number) {
  const n = (a: number, b: number) => caso(a * 1.37 + b * 57.1)
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [liscio(0, 1, x - i), liscio(0, 1, y - j)]
  return (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v
}
/** Le cime: x, z, altezza, larghezza. */
const CIME = [[-9.5, -13, 8.2, 7], [-2.8, -16, 6.4, 6], [3.6, -15, 8.9, 7.4], [10.5, -13, 6.9, 6.4], [16.5, -10, 7.4, 7], [-16.5, -9, 7.2, 7], [-22, -4, 6, 6], [22, -4, 6, 6]]
/** La valle: piana davanti, montagne vere dietro e ai lati. */
function quota(x: number, z: number) {
  let monti = 0
  for (const [cx, cz, h, w] of CIME) {
    const a = Math.atan2(z - cz, x - cx)
    const d = Math.hypot(x - cx, z - cz) / (w * (1 + 0.16 * Math.sin(a * 5 + cx) + 0.09 * Math.sin(a * 9 + cz)))
    if (d < 1) monti = Math.max(monti, h * (1 - d) ** 1.18 + (rumore(x * 0.9, z * 0.9) - 0.5) * 1.1 * liscio(1, 0.75, d) * liscio(0, 0.2, d))
  }
  const colline = liscio(3.5, 11, -z + Math.abs(x) * 0.12) * (0.9 + rumore(x * 0.3, z * 0.3) * 0.9)
  return (rumore(x * 0.35, z * 0.35) - 0.5) * 0.5 * liscio(2.5, 6, Math.hypot(x, z * 1.4)) + Math.max(monti, colline)
}

interface Opzioni {
  momento: Momento
  mese: number
  giorno: number
  calmo: boolean
  /** Hai toccato il drago. */
  onDrago: () => void
}
export interface ScenaPaese {
  /** Fa entrare il drago (o lo cambia, se è cresciuto). */
  drago: (a: Pick<Aspetto, 'eta' | 'forza' | 'forma'>, dorme: boolean) => void
  /** Un giro veloce di gioia. */
  gioia: () => void
  smonta: () => void
}

/** Quanto è grande il drago nel paese. */
const GRANDE = 1.95

/** Il paesino di Oggi: cambia con l'ora e la stagione, a Natale c'è l'albero e a Capodanno i fuochi. Lancia un errore se non c'è il 3D. */
export function montaPaese(casa: HTMLElement, { momento, mese, giorno, calmo, onDrago }: Opzioni): ScenaPaese {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  r.setPixelRatio(Math.min(2, devicePixelRatio))
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  r.shadowMap.autoUpdate = false
  const tela = r.domElement
  tela.className = 'absolute inset-0 block size-full touch-pan-y'
  casa.append(tela)
  const stagione = [11, 0, 1].includes(mese) ? 0 : mese < 5 ? 1 : mese < 8 ? 2 : 3
  const neve = stagione === 0
  const natale = (mese === 11 && giorno >= 8 && giorno <= 30) || (mese === 0 && giorno > 1 && giorno <= 6)
  const capodanno = (mese === 11 && giorno === 31) || (mese === 0 && giorno === 1)
  const [l, t] = [LUCI[momento], TERRA[stagione]]
  const buio = momento !== 'giorno'

  const scena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(31, 1, 0.5, 90)
  const sole = new THREE.DirectionalLight(l.sole, l.forza)
  sole.position.set(...l.da).multiplyScalar(1.6)
  sole.castShadow = true
  sole.shadow.mapSize.setScalar(2048)
  Object.assign(sole.shadow.camera, { left: -13, right: 13, top: 11, bottom: -9, near: 1, far: 50 })
  sole.shadow.normalBias = 0.05
  scena.add(sole, new THREE.HemisphereLight(l.alto, l.basso, l.ambiente))

  /* ---------- la valle ---------- */
  const g = new THREE.PlaneGeometry(52, 34, 130, 90).rotateX(-Math.PI / 2).translate(0, 0, -6)
  const pos = g.attributes.position
  const colori: number[] = []
  const c = new THREE.Color()
  const [prato, bosco, roccia, cima, strada] = [t.prato, t.bosco, t.roccia, t.cima, t.strada].map((x) => new THREE.Color(x))
  /** Quanto sei vicino alla stradina: un anello nel paese. */
  const inStrada = (x: number, z: number) => Math.abs(Math.hypot(x / 4.6, (z - 2.5) / 1.75) - 1)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (caso(i) - 0.5) * 0.18
    const z = pos.getZ(i) + (caso(i + 9999) - 0.5) * 0.18
    const y = quota(x, z)
    pos.setXYZ(i, x, y, z)
    const ripido = Math.hypot(quota(x + 0.3, z) - y, quota(x, z + 0.3) - y) / 0.3
    c.copy(prato).lerp(bosco, liscio(0.5, 2, y))
    c.lerp(roccia, liscio(neve ? 1.2 : 0.95, neve ? 1.9 : 1.5, ripido) * liscio(1, 2.4, y))
    c.lerp(cima, liscio(3.6, 5, y + caso(i + 77) * 0.8) * (1 - liscio(1.7, 2.6, ripido)))
    if (inStrada(x, z) < 0.13) c.copy(strada)
    colori.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colori, 3))
  g.computeVertexNormals()
  const suolo = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  suolo.receiveShadow = suolo.castShadow = true
  scena.add(suolo)

  /* ---------- le case ---------- */
  const bianco = mat('#ffffff')
  const vetro = new THREE.MeshBasicMaterial({ color: buio || neve ? '#ffd676' : '#9fd8ff' })
  const legno = mat('#7a4a2e')
  const comignoli: THREE.Vector3[] = []
  const triangolo = (largo: number, alto: number, lungo: number, m: THREE.Material) => {
    const s = new THREE.Shape([new THREE.Vector2(-largo / 2, 0), new THREE.Vector2(0, alto), new THREE.Vector2(largo / 2, 0)])
    return pezzo(new THREE.ExtrudeGeometry(s, { depth: lungo, bevelEnabled: false }).translate(0, 0, -lungo / 2), m)
  }
  const falde = (largo: number, alto: number, lungo: number, spesso: number, m: THREE.Material, su = 0) =>
    [-1, 1].map((v) => {
      const falda = Math.hypot(largo / 2, alto)
      const o = pezzo(new THREE.BoxGeometry(falda + 0.12, spesso, lungo), m, (v * largo) / 4, alto / 2 + su)
      o.rotation.z = -v * Math.atan2(alto, largo / 2)
      return o
    })
  const casetta = (x: number, z: number, giro: number, muri: string, tetto: string, s = 1, chiesa = false) => {
    const o = new THREE.Group()
    const m = mat(muri)
    const [w, h, p] = [1.25, 0.85, 1.45]
    const frontone = triangolo(w, 0.62, p, m)
    frontone.position.y = h
    const sopra = new THREE.Group().add(...falde(w + 0.34, 0.78, p + 0.32, 0.09, mat(tetto)), ...(neve ? falde(w + 0.3, 0.78, p + 0.38, 0.12, bianco, 0.1) : []))
    sopra.position.y = h - 0.1
    o.add(pezzo(new THREE.BoxGeometry(w, h, p), m, 0, h / 2), frontone, sopra, pezzo(new THREE.BoxGeometry(0.28, 0.5, 0.06), legno, 0, 0.25, p / 2))
    for (const v of [-1, 1]) o.add(pezzo(new THREE.BoxGeometry(0.22, 0.25, 0.05), vetro, v * 0.39, 0.5, p / 2), pezzo(new THREE.BoxGeometry(0.05, 0.27, 0.27), vetro, (v * w) / 2, 0.48, 0.32), pezzo(new THREE.BoxGeometry(0.05, 0.27, 0.27), vetro, (v * w) / 2, 0.48, -0.32))
    o.add(pezzo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12).rotateX(Math.PI / 2), vetro, 0, 1.08, p / 2))
    if (chiesa) {
      o.add(pezzo(new THREE.BoxGeometry(0.62, 2.1, 0.62), m, 0, 1.05, -0.75), pezzo(new THREE.ConeGeometry(0.56, 1.15, 4).rotateY(Math.PI / 4), mat(tetto), 0, 2.66, -0.75), pezzo(new THREE.BoxGeometry(0.2, 0.34, 0.66), vetro, 0, 1.68, -0.75))
      if (neve) o.add(pezzo(new THREE.ConeGeometry(0.33, 0.68, 4).rotateY(Math.PI / 4), bianco, 0, 2.94, -0.75))
    } else {
      o.add(pezzo(new THREE.BoxGeometry(0.22, 0.6, 0.22), mat('#a8593f'), 0.34, 1.42, -0.3))
      if (neve) o.add(pezzo(new THREE.BoxGeometry(0.27, 0.07, 0.27), bianco, 0.34, 1.75, -0.3))
    }
    o.scale.setScalar(s)
    o.rotation.y = giro
    o.position.set(x, quota(x, z) - 0.04, z)
    scena.add(o)
    o.updateMatrixWorld()
    if (!chiesa) comignoli.push(o.localToWorld(new THREE.Vector3(0.34, 1.85, -0.3)))
    return [x, z] as const
  }
  const case_ = [
    casetta(2.6, 1.9, -0.35, '#c9804f', '#c43f3a', 1.22),
    casetta(-2.7, 1.7, 0.5, '#e8b27a', '#3f6fb5', 1.05),
    casetta(0.2, -0.6, 0.12, '#f4e3c8', '#8a4a3a', 1.12, true),
    casetta(5.4, -0.7, -0.7, '#d99a62', '#2f8a78', 1),
    casetta(-5.5, -0.5, 0.75, '#c97a56', '#b8433f', 1),
    casetta(-2.6, -2.2, 0.25, '#e9c08c', '#7a4fa0', 0.85),
    casetta(3.1, -2.4, -0.2, '#d58a5a', '#c9632f', 0.85),
  ]

  /* ---------- gli alberi ---------- */
  const pini: THREE.Matrix4[] = []
  const tondi: THREE.Matrix4[] = []
  const q = new THREE.Quaternion()
  const SU = new THREE.Vector3(0, 1, 0)
  for (let n = 0; n < 420; n++) {
    const [x, z] = [(caso(n) - 0.5) * 34, 7 - caso(n + 500) * 19]
    const y = quota(x, z)
    if (y > 3.6 || inStrada(x, z) < 0.2 || case_.some(([a, b]) => Math.hypot(a - x, b - z) < 1.55)) continue
    const dentro = Math.hypot(x / 5.6, (z - 1.6) / 3.8) < 1
    if (dentro && caso(n + 40) > 0.12) continue
    if (z > 4.2 && Math.abs(x) < 4) continue // davanti resta aperto
    const s = 0.75 + caso(n + 900) * 0.75
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.05, z), q.setFromAxisAngle(SU, caso(n + 60) * 6.3), new THREE.Vector3(s, s, s))
    ;(stagione % 2 && caso(n + 70) < 0.45 ? tondi : pini).push(m)
  }
  const strato = (geo: THREE.BufferGeometry, m: THREE.Material, dove: THREE.Matrix4[]) => {
    const o = new THREE.InstancedMesh(geo, m, dove.length)
    dove.forEach((x, i) => o.setMatrixAt(i, x))
    o.castShadow = true
    scena.add(o)
    return o
  }
  strato(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 5).translate(0, 0.15, 0), legno, [...pini, ...tondi])
  const verde = mat(t.pino)
  for (const [raggio, alto, y] of [[0.46, 0.75, 0.66], [0.36, 0.65, 1.06], [0.24, 0.55, 1.44]]) {
    strato(new THREE.ConeGeometry(raggio, alto, 7).translate(0, y, 0), verde, pini)
    if (neve) strato(new THREE.ConeGeometry(raggio * 0.66, alto * 0.62, 7).translate(0, y + alto * 0.24, 0), bianco, pini)
  }
  if (tondi.length) {
    const chiome = strato(new THREE.IcosahedronGeometry(0.52, 1).translate(0, 0.85, 0), new THREE.MeshLambertMaterial({ flatShading: true }), tondi)
    const tinte = stagione === 1 ? ['#ffb3cf', '#ff9cc0', '#ffd6e4'] : ['#ff8f3a', '#e0592a', '#ffc04a']
    tondi.forEach((_, i) => chiome.setColorAt(i, c.set(tinte[i % 3])))
  }

  /* ---------- i lampioni, il pupazzo e l'albero di Natale ---------- */
  for (const [x, z] of [[-0.9, 4.65], [4.9, 3.6], [-4.95, 3.5]]) {
    const y = quota(x, z)
    scena.add(pezzo(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 6), mat('#3a4266'), x, y + 0.57, z), pezzo(new THREE.OctahedronGeometry(0.15), new THREE.MeshBasicMaterial({ color: buio ? '#ffe08a' : '#fff4d0' }), x, y + 1.25, z))
    if (buio) {
      const luce = new THREE.PointLight('#ffb35a', momento === 'notte' ? 7 : 4, 5, 1.7)
      luce.position.set(x, y + 1.3, z + 0.3)
      scena.add(luce)
    }
  }
  if (neve) {
    const p = new THREE.Group()
    const carbone = mat('#28304a')
    p.add(pezzo(new THREE.IcosahedronGeometry(0.33, 2), bianco, 0, 0.28), pezzo(new THREE.IcosahedronGeometry(0.24, 2), bianco, 0, 0.72), pezzo(new THREE.IcosahedronGeometry(0.17, 2), bianco, 0, 1.05))
    p.add(pezzo(new THREE.ConeGeometry(0.035, 0.2, 6).rotateX(Math.PI / 2), mat('#ff8a35'), 0, 1.04, 0.24), pezzo(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 12), carbone, 0, 1.26), pezzo(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 12), carbone, 0, 1.18), pezzo(new THREE.TorusGeometry(0.17, 0.05, 6, 16).rotateX(Math.PI / 2), mat('#e8483f'), 0, 0.91))
    for (const v of [-1, 1]) p.add(pezzo(new THREE.SphereGeometry(0.022, 6, 6), carbone, v * 0.06, 1.1, 0.155))
    p.position.set(0.6, quota(0.6, 2.9), 2.9)
    p.rotation.y = 0.15
    scena.add(p)
  }
  const lucine: THREE.Mesh[] = []
  if (natale) {
    const a = new THREE.Group()
    const scuro = mat('#1f7a55')
    ;[[0.95, 1.2, 0.85], [0.75, 1.05, 1.5], [0.54, 0.9, 2.1], [0.33, 0.7, 2.62]].forEach(([w, h, y]) => a.add(pezzo(new THREE.ConeGeometry(w, h, 9), scuro, 0, y)))
    a.add(pezzo(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 6), legno, 0, 0.15), pezzo(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#ffd84a' }), 0, 3.1))
    const palle = ['#ff5d5f', '#ffd84a', '#5cc8ff', '#8affc0'].map((x) => new THREE.MeshBasicMaterial({ color: x }))
    for (let i = 0; i < 34; i++) {
      const k = i / 34
      const b = pezzo(new THREE.SphereGeometry(0.062, 8, 6), palle[i % 4], Math.cos(i * 1.25) * (0.98 - k * 0.8), 0.42 + k * 2.3, Math.sin(i * 1.25) * (0.98 - k * 0.8))
      b.castShadow = false
      lucine.push(b)
      a.add(b)
    }
    a.position.set(-0.55, quota(-0.55, 1.7), 1.7)
    a.scale.setScalar(0.92)
    scena.add(a)
  }

  /* ---------- il cielo ---------- */
  const astro = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: l.colore }))
  astro.position.set(...l.astro)
  scena.add(astro)
  const tondo = document.createElement('canvas')
  tondo.width = tondo.height = 64
  const x2 = tondo.getContext('2d')!
  const sf = x2.createRadialGradient(32, 32, 0, 32, 32, 32)
  sf.addColorStop(0, 'rgb(255 255 255 / 1)')
  sf.addColorStop(0.35, 'rgb(255 255 255 / 0.4)')
  sf.addColorStop(1, 'rgb(255 255 255 / 0)')
  x2.fillStyle = sf
  x2.fillRect(0, 0, 64, 64)
  const morbido = new THREE.CanvasTexture(tondo)
  const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido, color: l.colore, opacity: momento === 'notte' ? 0.35 : 0.7, transparent: true, depthWrite: false }))
  alone.position.set(...l.astro)
  alone.scale.setScalar(12)
  scena.add(alone)
  const nubi: THREE.Group[] = []
  const nube = mat(l.nubi, { emissive: l.nubi, emissiveIntensity: 0.25 })
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Group()
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + caso(i * 7 + k) * 0.5, 1), nube)
      b.position.set((k - 2) * 0.85, caso(i * 3 + k) * 0.4, 0)
      b.scale.y = 0.62
      o.add(b)
    }
    o.position.set(-13 + i * 8, 8 + caso(i + 5) * 2, -17 - i)
    o.scale.setScalar(0.75)
    nubi.push(o)
    scena.add(o)
  }
  const punti = (quanti: number, colore: string, grande: number, f: (i: number) => V3) => {
    const b = new THREE.BufferGeometry()
    b.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: quanti }, (_, i) => f(i)).flat(), 3))
    const o = new THREE.Points(b, new THREE.PointsMaterial({ color: colore, size: grande, map: morbido, transparent: true, depthWrite: false }))
    o.frustumCulled = false
    scena.add(o)
    return o
  }
  if (momento === 'notte') punti(170, '#ffffff', 0.34, (i) => [(caso(i) - 0.5) * 60, 4 + caso(i + 300) * 18, -34])
  const FIOCCHI = t.cade ? (neve ? 260 : 46) : 0
  const cade = FIOCCHI ? punti(FIOCCHI, t.cade, neve ? 0.17 : 0.24, (i) => [(caso(i) - 0.5) * 20, caso(i + 1) * 9, 9 - caso(i + 2) * 15]) : null
  const fumi = comignoli.flatMap((p, i) =>
    [0, 1, 2].map((k) => {
      const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), nube)
      scena.add(o)
      return { o, p, fase: k / 3 + i * 0.17 }
    }),
  )
  const SCHEGGE = 34
  const botti = capodanno ? ['#ffd84a', '#5cc8ff', '#ff7aa8', '#6ee7b7'].map((x, i) => ({ o: punti(SCHEGGE, x, 0.95, () => [0, 0, 0]), dove: [-6 + i * 4, 7.2 + (i % 2) * 1.4, -7] as V3 })) : []

  // tu, che corri per il paese
  const io = corridore()
  io.g.scale.setScalar(1.05)
  scena.add(io.g)

  /* ---------- il drago: vola a serpente sopra le case, di notte dorme attorcigliato al campanile ---------- */
  let drago: ReturnType<typeof creaDrago> | null = null
  let dorme = 0
  let vuoleDormire = 0
  let volo = 2.2
  let fretta = 0
  const letto = new THREE.Vector3()
  const via = (u: number, s: number, dove: THREE.Vector3) => {
    const a = volo - u * 2.15
    dove.set(Math.cos(a) * 5, 5.15 + Math.sin(a * 2 + 0.5) * 0.75 + Math.sin(u * 15 - s * 1.8) * 0.42 * Math.min(1, u * 5 + 0.15), 0.7 + Math.sin(a) * 3.3 + Math.cos(u * 13 - s * 1.6) * 0.3)
    if (dorme > 0.001) {
      const b = 1.1 - u * 9.2
      const raggio = 0.86 + u * 0.32 + Math.sin(s * 0.9) * 0.015
      dove.lerp(letto.set(0.1 + Math.cos(b) * raggio, 3.35 - u * 1.25, -1.5 + Math.sin(b) * raggio), dorme * dorme * (3 - 2 * dorme))
    }
    dove.divideScalar(GRANDE)
  }
  const togli = (o: THREE.Object3D) =>
    o.traverse((x) => {
      const { geometry, material } = x as Partial<THREE.Mesh>
      geometry?.dispose()
      const m = material as THREE.MeshPhysicalMaterial | undefined
      m?.map?.dispose()
      m?.bumpMap?.dispose()
      m?.dispose()
    })
  /** Il dito è sul drago? Si guarda quanto è vicino al corpo, con un po' di margine. */
  const sulDrago = (x: number, y: number) => {
    if (!drago) return false
    const q = tela.getBoundingClientRect()
    const v = new THREE.Vector3()
    return drago.punti.some((p, i) => {
      if (i % 4) return false
      v.copy(p).multiplyScalar(GRANDE).project(camera)
      return Math.hypot(q.left + ((v.x + 1) / 2) * q.width - x, q.top + ((1 - v.y) / 2) * q.height - y) < 30
    })
  }

  /* ---------- un dito di lato gira il paese, poi torna al suo posto ---------- */
  let giro = calmo ? 0 : -0.5
  let voluto = 0
  let presa: number | null = null
  let mosso = 0
  tela.addEventListener('pointerdown', (e) => {
    presa = e.clientX
    mosso = 0
    try {
      tela.setPointerCapture(e.pointerId)
    } catch {
      /* il dito si è già alzato */
    }
  })
  tela.addEventListener('pointermove', (e) => {
    if (presa === null) return
    mosso += Math.abs(e.clientX - presa)
    voluto = Math.max(-0.95, Math.min(0.95, voluto - (e.clientX - presa) * 0.006))
    presa = e.clientX
    if (calmo) disegna(1000)
  })
  const lascia = () => (presa = null)
  tela.addEventListener('pointerup', lascia)
  tela.addEventListener('click', (e) => mosso < 9 && sulDrago(e.clientX, e.clientY) && onDrago())
  tela.addEventListener('pointercancel', lascia)

  let prima = 0
  const disegna = (ms: number) => {
    // trenta fotogrammi al secondo bastano, e la batteria ringrazia
    if (!calmo && presa === null && ms - prima < 30) return
    const dt = Math.min(0.1, (ms - prima) / 1000)
    prima = ms
    const s = ms / 1000
    if (presa === null && !calmo) voluto *= 1 - dt * 0.7
    giro += (voluto + (calmo ? 0 : Math.sin(s * 0.22) * 0.07) - giro) * (calmo ? 1 : 1 - Math.exp(-dt * 5))
    camera.position.set(Math.sin(giro) * 15.5, 4.1, Math.cos(giro) * 15.5)
    camera.lookAt(0, 3.05, 0)

    const a = -s * 0.32
    const [x, z] = [Math.cos(a) * 4.6, 2.5 + Math.sin(a) * 1.75]
    const passo = calmo ? 0.6 : s * 9
    io.g.position.set(x, quota(x, z) + 0.05 + Math.abs(Math.sin(passo)) * 0.05, z)
    io.g.rotation.y = Math.atan2(Math.sin(a) * 4.6, -Math.cos(a) * 1.75)
    io.gambe.forEach((o, i) => (o.rotation.x = Math.sin(passo + i * Math.PI) * 0.85))
    io.braccia.forEach((o, i) => (o.rotation.x = -Math.sin(passo + i * Math.PI) * 0.8))

    if (drago) {
      dorme = calmo ? vuoleDormire : dorme + (vuoleDormire - dorme) * Math.min(1, dt * 1.2)
      fretta = Math.max(0, fretta - dt / 2.5)
      if (!calmo) volo += dt * (0.34 + Math.sin(Math.PI * fretta) * 1.9) * (1 - dorme)
      drago.muovi(calmo ? 1 : s, dorme, Math.max(Math.sin(Math.PI * fretta), Math.sin(s * 0.45) ** 9))
    }

    if (cade) {
      const p = cade.geometry.attributes.position
      for (let i = 0; i < FIOCCHI; i++) {
        const y = 9 - ((s * (0.5 + caso(i + 3) * 0.5) + caso(i + 1) * 9) % 9)
        p.setXYZ(i, (caso(i) - 0.5) * 20 + Math.sin(s * 0.8 + i) * (neve ? 0.3 : 0.8), y, 9 - caso(i + 2) * 15)
      }
      p.needsUpdate = true
    }
    for (const f of fumi) {
      const v = (s * 0.2 + f.fase) % 1
      f.o.position.set(f.p.x + v * 0.22 + Math.sin(s + f.fase * 9) * 0.06, f.p.y + v * 0.75, f.p.z)
      f.o.scale.setScalar(Math.sin(Math.PI * Math.min(1, v * 1.05 + 0.02)) * (0.5 + v))
    }
    nubi.forEach((o, i) => (o.position.x = ((s * 0.12 + i * 8 + 40) % 34) - 17))
    lucine.forEach((o, i) => o.scale.setScalar(0.75 + 0.55 * Math.max(0, Math.sin(s * 2.2 + i * 1.9))))
    botti.forEach(({ o, dove }, n) => {
      const v = (s * 0.42 + n * 0.27) % 1
      const p = o.geometry.attributes.position
      for (let i = 0; i < SCHEGGE; i++) {
        const b = Math.acos(1 - (2 * (i + 0.5)) / SCHEGGE)
        const raggio = 2.3 * (1 - (1 - v) ** 3)
        p.setXYZ(i, dove[0] + Math.cos(i * 2.4) * Math.sin(b) * raggio, dove[1] + Math.cos(b) * raggio - v * v * 0.9, dove[2] + Math.sin(i * 2.4) * Math.sin(b) * raggio)
      }
      p.needsUpdate = true
      o.material.opacity = 1 - v * v
    })
    r.render(scena, camera)
  }

  const misura = () => {
    const [w, h] = [casa.clientWidth, casa.clientHeight]
    if (!w || !h) return
    r.setSize(w, h, false)
    // il paese sta in basso: sopra, dietro la barra del telefono, continua il cielo
    const utile = Math.min(h, w * 0.6)
    camera.aspect = w / utile
    camera.setViewOffset(w, utile, 0, utile - h, w, h)
    disegna(prima + 1000)
  }
  r.shadowMap.needsUpdate = true
  const occhio = new ResizeObserver(misura)
  occhio.observe(casa)
  const vista = new IntersectionObserver(([e]) => !calmo && r.setAnimationLoop(e.isIntersecting ? disegna : null))
  vista.observe(casa)

  return {
    drago: (a, sonno) => {
      vuoleDormire = sonno ? 1 : 0
      if (!drago) dorme = vuoleDormire
      else {
        scena.remove(drago.g)
        togli(drago.g)
      }
      drago = creaDrago({ ...a, piccolo: true, via })
      drago.g.scale.setScalar(GRANDE)
      // le ombre del paese sono ferme: la sua resterebbe disegnata a terra
      drago.g.traverse((o) => (o.castShadow = o.receiveShadow = false))
      scena.add(drago.g)
      if (calmo) disegna(prima + 1000)
    },
    gioia: () => {
      if (!fretta && !vuoleDormire) fretta = 1
    },
    smonta: () => {
    r.setAnimationLoop(null)
    occhio.disconnect()
    vista.disconnect()
    togli(scena)
    morbido.dispose()
    sole.dispose()
    r.dispose()
    r.forceContextLoss()
    tela.remove()
    },
  }
}
