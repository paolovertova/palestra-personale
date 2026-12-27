import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CAMPI, PASSI } from '../../lib/obiettivi/montagna'
import { ALTO, altezza, angoloStrada, BORDO, caso, larghezzaA, strada, stradaVicina, TERRAZZE, trattoDelPasso, type V3 } from '../../lib/obiettivi/plastico'
import type { Momento } from '../scene/Scene'

export interface FotoAppesa {
  passo: number
  id: string
  immagine: string
  altre: number
}
export interface Opzioni {
  passi: ('corsa' | 'palestra')[]
  foto: FotoAppesa[]
  /** Da che passo parte il corridore (poi sale fino all'ultimo). */
  da: number
  momento: Momento
  calmo: boolean
  /** I cartelli dei campi, disegnati dalla pagina: qui si spostano soltanto. */
  cartelli: (HTMLElement | null)[]
  onPasso: (i: number | null) => void
  onFoto: (id: string) => void
  onArrivato: () => void
}

/** Sole, luce d'ambiente e forza delle luci per ogni ora. */
const LUCI: Record<Momento, { sole: string; forza: number; da: V3; cielo: string; terra: string; ambiente: number }> = {
  alba: { sole: '#ffc79a', forza: 2.5, da: [14, 9, 6], cielo: '#c9b8ff', terra: '#7a5a78', ambiente: 1.5 },
  giorno: { sole: '#fff3dc', forza: 2.7, da: [10, 20, 9], cielo: '#cfe8ff', terra: '#7d9a78', ambiente: 1.6 },
  tramonto: { sole: '#ff9d5c', forza: 2.8, da: [-14, 8, 8], cielo: '#d9a8e0', terra: '#6a4868', ambiente: 1.45 },
  notte: { sole: '#a9bdff', forza: 1.7, da: [-9, 17, 8], cielo: '#7f8fe0', terra: '#4a4f90', ambiente: 2 },
}

const quotaPasso = (n: number) => strada(trattoDelPasso(n))[1]
const TINTE: [number, THREE.Color][] = (
  [
    [0, '#8fd05f'],
    [quotaPasso(22), '#56b25c'],
    [quotaPasso(55), '#2f8a5e'],
    [quotaPasso(88), '#4b7f86'],
    [quotaPasso(112), '#8a82ae'],
    [quotaPasso(146), '#aab4e2'],
    [quotaPasso(160), '#f2f6ff'],
    [ALTO, '#ffffff'],
  ] as const
).map(([y, c]) => [y, new THREE.Color(c)])
function tinta(y: number, c: THREE.Color) {
  const i = Math.max(1, TINTE.findIndex(([q]) => q >= y) === -1 ? TINTE.length - 1 : TINTE.findIndex(([q]) => q >= y))
  const [a, b] = [TINTE[i - 1], TINTE[i]]
  return c.copy(a[1]).lerp(b[1], Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))))
}

function dipingi(g: THREE.BufferGeometry, colore: string) {
  const c = new THREE.Color(colore)
  const n = g.attributes.position.count
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3))
  return g.index ? g.toNonIndexed() : g
}
const unisci = (l: THREE.BufferGeometry[]) => mergeGeometries(l)!

/** Il terreno a cerchi, dalla cima al bordo dell'isola. */
function terreno() {
  const [CERCHI, SPICCHI] = [130, 230]
  const pos: number[] = []
  const col: number[] = []
  const idx: number[] = []
  const c = new THREE.Color()
  const roccia = new THREE.Color('#6d6a95')
  for (let i = 0; i <= CERCHI; i++) {
    const r = Math.max(0.001, BORDO * (i / CERCHI))
    for (let k = 0; k < SPICCHI; k++) {
      const a = (k / SPICCHI) * Math.PI * 2
      const b = i === CERCHI ? r * (0.97 + 0.04 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13 + 1)) : r
      const [x, z] = [Math.cos(a) * b, Math.sin(a) * b]
      const y = altezza(x, z)
      pos.push(x, y, z)
      tinta(y + (caso(i * 211 + k) - 0.5) * 0.7, c)
      // dove è ripido si vede la roccia
      const ripido = Math.abs(altezza(x * 1.03, z * 1.03) - y) / (b * 0.03 + 0.02)
      if (y > 1.5 && stradaVicina(x, z).d > 0.3) c.lerp(roccia, Math.min(0.55, Math.max(0, (ripido - 2.3) * 0.35)))
      col.push(c.r, c.g, c.b)
      if (i < CERCHI) {
        const [p, q] = [i * SPICCHI + k, i * SPICCHI + ((k + 1) % SPICCHI)]
        idx.push(p, q, p + SPICCHI, q, q + SPICCHI, p + SPICCHI)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Sotto l'isola: terra e roccia che finiscono a punta. */
function sotto() {
  const SPICCHI = 46
  const giri: [number, number][] = [[1, 0], [1, -0.5], [0.93, -1.3], [0.76, -2.7], [0.55, -4.2], [0.3, -5.9], [0.02, -7.4]]
  const pos: number[] = []
  const col: number[] = []
  const strati = ['#6a4a34', '#8a5f42', '#75536a', '#5d4a78', '#4d4377', '#40396c', '#352f60'].map((c) => new THREE.Color(c))
  const punto = (i: number, k: number): V3 => {
    const a = ((k % SPICCHI) / SPICCHI) * Math.PI * 2
    const sp = i > 1 ? 0.8 + caso(i * 53 + (k % SPICCHI)) * 0.4 : 1
    const r = BORDO * giri[i][0] * sp * (0.97 + 0.04 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13 + 1))
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    return [x, i ? giri[i][1] + (caso(i * 17 + (k % SPICCHI)) - 0.5) * 0.8 : altezza(x, z), z]
  }
  for (let i = 0; i < giri.length - 1; i++)
    for (let k = 0; k < SPICCHI; k++) {
      const [a, b, c, d] = [punto(i, k), punto(i, k + 1), punto(i + 1, k), punto(i + 1, k + 1)]
      for (const v of [a, b, c, b, d, c]) pos.push(...v)
      for (let q = 0; q < 6; q++) col.push(strati[i].r, strati[i].g, strati[i].b)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

const PEZZI = 1400
/** Un nastro steso sulla strada. */
function nastro(largo: number, su: number) {
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= PEZZI; i++) {
    const t = i / PEZZI
    const l = Math.min(largo, 0.03 + (1 - t) * 1.5)
    const [a, b] = [strada(t, -l), strada(t, l)]
    pos.push(a[0], a[1] + su, a[2], b[0], b[1] + su, b[2])
    if (i < PEZZI) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: (PEZZI + 1) * 6 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(idx)
  return g
}

const cono = (r: number, h: number, y: number, lati = 7) => new THREE.ConeGeometry(r, h, lati).translate(0, y, 0)
const MODELLI = {
  pino: () => unisci([dipingi(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 5).translate(0, 0.07, 0), '#6a4632'), dipingi(cono(0.21, 0.34, 0.29), '#2c7a52'), dipingi(cono(0.165, 0.3, 0.47), '#358a5b'), dipingi(cono(0.11, 0.25, 0.63), '#429a66')]),
  albero: () => unisci([dipingi(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 5).translate(0, 0.1, 0), '#7a5238'), dipingi(new THREE.IcosahedronGeometry(0.21, 0).translate(0, 0.38, 0), '#6fbf4e'), dipingi(new THREE.IcosahedronGeometry(0.14, 0).translate(0.1, 0.52, 0.04), '#86d160')]),
  sasso: () => dipingi(new THREE.DodecahedronGeometry(0.17, 0).scale(1.2, 0.75, 1), '#8d88b0'),
  ghiaccio: () => unisci([dipingi(cono(0.09, 0.5, 0.2, 5), '#a8e2ff'), dipingi(cono(0.06, 0.32, 0.12, 5).rotateZ(-0.35).translate(0.09, 0, 0.03), '#d4f3ff')]),
}

const mat = (colore: string, altro: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: colore, flatShading: true, ...altro })
const pezzo = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = true
  return o
}

function baita() {
  const g = new THREE.Group()
  const tetto = new THREE.CylinderGeometry(0.01, 0.62, 0.42, 4, 1).rotateY(Math.PI / 4)
  g.add(pezzo(new THREE.BoxGeometry(0.75, 0.42, 0.6), mat('#a5673f'), 0, 0.21), pezzo(tetto, mat('#d24a3d'), 0, 0.63), pezzo(new THREE.BoxGeometry(0.1, 0.3, 0.1), mat('#7d4a2d'), 0.2, 0.75, 0.05))
  const luce = new THREE.MeshBasicMaterial({ color: '#ffe08a' })
  g.add(pezzo(new THREE.BoxGeometry(0.13, 0.13, 0.62), luce, -0.22, 0.24), pezzo(new THREE.BoxGeometry(0.13, 0.13, 0.62), luce, 0.22, 0.24), pezzo(new THREE.BoxGeometry(0.14, 0.27, 0.63), mat('#5a3422'), 0, 0.13))
  return g
}

function tenda(viva: boolean) {
  const g = new THREE.Group()
  g.add(pezzo(new THREE.ConeGeometry(0.34, 0.42, 4).rotateY(Math.PI / 4), mat(viva ? '#ff8a4c' : '#7076a8'), 0, 0.21))
  g.add(pezzo(new THREE.ConeGeometry(0.13, 0.26, 3), new THREE.MeshBasicMaterial({ color: viva ? '#ffe08a' : '#2b3060' }), 0, 0.12, 0.18))
  g.add(pezzo(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), mat('#ffffff'), 0, 0.52), pezzo(new THREE.BoxGeometry(0.17, 0.1, 0.01), mat(viva ? '#ffd36a' : '#a2a8d0'), 0.09, 0.61))
  if (viva) g.add(pezzo(new THREE.ConeGeometry(0.07, 0.2, 5), new THREE.MeshBasicMaterial({ color: '#ffb13d' }), 0.42, 0.1, 0.1), pezzo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 6), mat('#6a4632'), 0.42, 0.02, 0.1))
  return g
}

/** Il corridore: gambe e braccia girano sull'anca e sulla spalla. Guarda verso +z. */
function corridore() {
  const g = new THREE.Group()
  const [pelle, maglia, corti, scarpa, capelli] = ['#f6bd9a', '#4fb8f2', '#22334f', '#ff7a35', '#3f2a20'].map((c) => mat(c, { flatShading: false }))
  const arto = (m: THREE.Material, r: number, l: number, x: number, y: number) => {
    const perno = new THREE.Group()
    perno.position.set(x, y, 0)
    perno.add(pezzo(new THREE.CapsuleGeometry(r, l, 3, 8), m, 0, -l / 2))
    g.add(perno)
    return perno
  }
  const gambe = [-0.055, 0.055].map((x) => {
    const p = arto(pelle, 0.036, 0.22, x, 0.32)
    p.add(pezzo(new THREE.CapsuleGeometry(0.047, 0.08, 3, 8), corti, 0, -0.05), pezzo(new THREE.BoxGeometry(0.075, 0.055, 0.14), scarpa, 0, -0.27, 0.03))
    return p
  })
  const braccia = [-0.125, 0.125].map((x) => {
    const p = arto(maglia, 0.031, 0.08, x, 0.56)
    p.add(pezzo(new THREE.CapsuleGeometry(0.026, 0.12, 3, 8).rotateX(-1.25), pelle, 0, -0.13, 0.07))
    return p
  })
  g.add(pezzo(new THREE.CapsuleGeometry(0.088, 0.16, 4, 10), maglia, 0, 0.47), pezzo(new THREE.SphereGeometry(0.095, 14, 10), pelle, 0, 0.75, 0.01), pezzo(new THREE.SphereGeometry(0.102, 14, 8, 0, Math.PI * 2, 0, 1.45).rotateX(-0.35), capelli, 0, 0.757, 0.005))
  g.scale.setScalar(1.12)
  return { g, gambe, braccia }
}

/** Il cartello con la foto: una stampa bianca, coi bordi. */
function stampa(f: FotoAppesa, pronta: () => void) {
  const t = document.createElement('canvas')
  t.width = 200
  t.height = 230
  const c = t.getContext('2d')!
  const foglio = () => {
    c.fillStyle = '#fdfaf3'
    c.beginPath()
    c.roundRect(4, 4, 192, 222, 12)
    c.fill()
    c.fillStyle = '#c9d3ea'
    c.fillRect(16, 16, 168, 168)
    if (f.altre) {
      c.fillStyle = '#4a4660'
      c.font = '700 24px sans-serif'
      c.textAlign = 'right'
      c.fillText(`+${f.altre}`, 182, 214)
    }
  }
  foglio()
  const tx = new THREE.CanvasTexture(t)
  tx.colorSpace = THREE.SRGBColorSpace
  const img = new Image()
  img.onload = () => {
    const l = Math.min(img.width, img.height)
    c.drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 16, 16, 168, 168)
    tx.needsUpdate = true
    pronta()
  }
  img.src = f.immagine
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx }))
  s.scale.set(0.95, 1.09, 1)
  return s
}

export interface Comandi {
  doveSono: () => void
  intera: () => void
  scegli: (i: number | null) => void
  chiudi: () => void
}

/** Monta la montagna dentro `casa`. Se il telefono non ha il 3D lancia un errore: ci pensa chi chiama. */
export function montaMontagna(casa: HTMLElement, o: Opzioni): Comandi {
  const fatti = o.passi.length
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  let nitido = Math.min(2, devicePixelRatio)
  r.setPixelRatio(nitido)
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  r.shadowMap.autoUpdate = false // le ombre si calcolano una volta sola: tutto il resto sta fermo
  r.domElement.className = 'absolute inset-0 block size-full touch-none'
  casa.prepend(r.domElement)

  const scena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(48, 1, 0.5, 160)
  const l = LUCI[o.momento]
  const sole = new THREE.DirectionalLight(l.sole, l.forza)
  sole.position.set(...l.da)
  sole.castShadow = true
  sole.shadow.mapSize.set(2048, 2048)
  Object.assign(sole.shadow.camera, { left: -15, right: 15, top: 17, bottom: -13, near: 0.5, far: 60 })
  sole.shadow.normalBias = 0.06
  scena.add(sole, new THREE.HemisphereLight(l.cielo, l.terra, l.ambiente))

  const suolo = new THREE.Mesh(terreno(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  suolo.receiveShadow = true
  suolo.castShadow = true
  scena.add(suolo, new THREE.Mesh(sotto(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })))

  // la strada: chiara quella che manca, accesa quella fatta
  const chiara = new THREE.Mesh(nastro(0.15, 0.06), new THREE.MeshLambertMaterial({ color: '#f6e6c6' }))
  chiara.receiveShadow = true
  const accesa = new THREE.Mesh(nastro(0.17, 0.085), new THREE.MeshLambertMaterial({ color: '#ffab45', emissive: '#ff8a1c', emissiveIntensity: 0.6 }))
  scena.add(chiara, accesa)

  // piante, sassi e ghiaccio
  const posti: Record<keyof typeof MODELLI, THREE.Matrix4[]> = { pino: [], albero: [], sasso: [], ghiaccio: [] }
  const q = new THREE.Quaternion()
  const SU = new THREE.Vector3(0, 1, 0)
  const [y1, y2, y3, y4] = [quotaPasso(16), quotaPasso(92), quotaPasso(150), ALTO * 0.93]
  const casetta = strada(0.012, 1.35)
  for (let n = 0; n < 1500; n++) {
    const a = caso(n) * Math.PI * 2
    const d = Math.sqrt(caso(n + 5000)) * (BORDO - 0.5)
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
    const y = altezza(x, z)
    const s = caso(n + 9000)
    if (stradaVicina(x, z).d < (y > 6 ? 0.32 : 0.42)) continue
    if (TERRAZZE.some((p) => Math.hypot(p.x - x, p.z - z) < 0.7) || Math.hypot(casetta[0] - x, casetta[2] - z) < 0.95) continue
    const tipo = y < y1 ? (s < 0.4 ? 'albero' : s < 0.66 ? 'pino' : s < 0.7 ? 'sasso' : null) : y < y2 ? (s < 0.72 ? 'pino' : s < 0.8 ? 'sasso' : null) : y < y3 ? (s < 0.5 ? 'sasso' : null) : y < y4 && s < 0.55 ? 'ghiaccio' : null
    if (!tipo) continue
    const g = 0.75 + caso(n + 12000) * 0.65
    posti[tipo].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.03, z), q.setFromAxisAngle(SU, caso(n + 3000) * 6.3), new THREE.Vector3(g, g, g)))
  }
  for (const tipo of Object.keys(posti) as (keyof typeof MODELLI)[]) {
    const m = new THREE.InstancedMesh(MODELLI[tipo](), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...(tipo === 'ghiaccio' && { emissive: '#3a78b8', emissiveIntensity: 0.35 }) }), posti[tipo].length)
    posti[tipo].forEach((x, i) => m.setMatrixAt(i, x))
    m.castShadow = true
    scena.add(m)
  }

  // baita, tende e bandiera
  const casaMia = baita()
  casaMia.position.set(casetta[0], altezza(casetta[0], casetta[2]) - 0.02, casetta[2])
  casaMia.rotation.y = Math.PI / 2 - angoloStrada(0.012)
  scena.add(casaMia)
  for (const p of TERRAZZE) {
    const t = tenda(fatti >= p.a)
    t.position.set(p.x, p.y, p.z)
    t.rotation.y = Math.PI / 2 - p.giro
    scena.add(t)
  }
  const cima = strada(1)
  const telo = new THREE.PlaneGeometry(1.15, 0.62, 12, 1).translate(0.575, 0, 0)
  const bandiera = new THREE.Mesh(telo, new THREE.MeshLambertMaterial({ color: fatti >= PASSI ? '#ffb02e' : '#ff4f62', side: THREE.DoubleSide, emissive: '#7a1020', emissiveIntensity: 0.4 }))
  bandiera.position.set(0, cima[1] + 1.35, 0)
  scena.add(pezzo(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 6), mat('#ffffff'), 0, cima[1] + 0.8), bandiera)

  // un pallino per ogni allenamento
  const pallini = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 12, 9), new THREE.MeshBasicMaterial(), Math.max(1, fatti))
  const dove = o.passi.map((_, i) => new THREE.Vector3(...strada(trattoDelPasso(i + 1))).add(new THREE.Vector3(0, 0.12, 0)))
  const colori = { corsa: new THREE.Color('#ff3d0a'), palestra: new THREE.Color('#1f7bff') }
  dove.forEach((p, i) => {
    pallini.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p))
    pallini.setColorAt(i, colori[o.passi[i]])
  })
  pallini.frustumCulled = false
  const segno = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
  segno.visible = false
  scena.add(pallini, segno)

  // le foto, piantate fuori dalla strada
  const foto = o.foto.map((f) => {
    const t = trattoDelPasso(f.passo)
    const [x, y, z] = strada(t, 0.2)
    const s = stampa(f, () => {})
    s.position.set(x, y + 1.12, z)
    scena.add(s, pezzo(new THREE.CylinderGeometry(0.022, 0.022, 0.65, 5), mat('#7a5238'), x, y + 0.32, z))
    return { f, s }
  })

  // le nuvole: quelle sulla strada si aprono quando ci arrivi, le altre girano intorno
  const batuffolo = new THREE.IcosahedronGeometry(1, 1)
  const bianco = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f9fd8', emissiveIntensity: 0.35, transparent: true, opacity: 0.93 })
  const nuvola = (n: number, scala: number) => {
    const g = new THREE.Group()
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(batuffolo, bianco)
      const s = 0.42 + caso(n * 9 + i) * 0.4
      b.position.set((i - 2) * 0.55, caso(n * 5 + i) * 0.3, (caso(n * 3 + i) - 0.5) * 0.5)
      b.scale.set(s * 1.2, s * 0.8, s)
      g.add(b)
    }
    g.scale.setScalar(scala)
    return g
  }
  const nuvole: { g: THREE.Group; a: number; r: number; y: number; v: number; ampio: number }[] = []
  CAMPI.slice(1).forEach((c, i) => {
    if (fatti >= c.a - 20) return
    const t = trattoDelPasso(c.a - 12)
    const [, y] = strada(t)
    ;[-0.32, 0.3].forEach((x, k) => nuvole.push({ g: nuvola(i * 2 + k, 0.62), a: angoloStrada(t) + x * (1 + i * 0.2), r: larghezzaA(y) + 1, y: y + 0.45 + k * 0.4, v: 0, ampio: 0.05 }))
  })
  for (let i = 0; i < 7; i++) nuvole.push({ g: nuvola(40 + i, 0.75 + caso(i + 60) * 0.5), a: i * 0.9, r: 11.5 + caso(i + 70) * 3.5, y: i % 3 ? 9 + caso(i + 80) * 6 : -1.8, v: 0.012 + caso(i + 90) * 0.014, ampio: 0 })
  nuvole.forEach((n) => scena.add(n.g))

  if (o.momento === 'notte' || o.momento === 'alba') {
    const g = new THREE.BufferGeometry()
    const p: number[] = []
    for (let i = 0; i < 420; i++) {
      const [a, b] = [caso(i) * Math.PI * 2, Math.asin(caso(i + 600) * 1.6 - 0.6)]
      p.push(Math.cos(a) * Math.cos(b) * 85, Math.sin(b) * 85, Math.sin(a) * Math.cos(b) * 85)
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    scena.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.85 })))
  }

  const io = corridore()
  scena.add(io.g)

  /* ---------- la camera: un dito gira e sale, due ingrandiscono ---------- */
  const VICINO = 18
  const AVANTI = 0.12 // lo guardi un filo di lato
  const INTERA = 40
  let qui = Math.min(o.da, fatti)
  const lui = (n: number) => {
    const t = trattoDelPasso(n)
    return { a: angoloStrada(t), y: strada(t)[1] }
  }
  const da = lui(qui)
  const meta = { a: da.a + AVANTI, y: da.y + 1.1, d: VICINO }
  const ora = o.calmo ? { ...meta } : { a: meta.a - 2.6, y: 6, d: INTERA + 12 }
  let libera = false // appena tocchi, la camera è tua
  const guarda = () => {
    const el = 0.2 + Math.max(0, (ora.d - 14) / 160)
    const rr = larghezzaA(ora.y) * (1 - Math.min(1, Math.max(0, (ora.d - 18) / 22)) * 0.6) + ora.d
    camera.position.set(Math.cos(ora.a) * rr * Math.cos(el), ora.y + rr * Math.sin(el), Math.sin(ora.a) * rr * Math.cos(el))
    camera.lookAt(0, ora.y, 0)
  }
  const limita = () => {
    meta.d = Math.min(INTERA + 12, Math.max(4.5, meta.d))
    meta.y = Math.min(ALTO + 0.5, Math.max(0.6, meta.y))
  }

  const dita = new Map<number, { x: number; y: number }>()
  let mosso = 0
  let inizio = 0
  let slancio = 0
  let pizzico = 0
  const tela = r.domElement
  const distanza = () => {
    const [a, b] = [...dita.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const giu = (e: PointerEvent) => {
    try {
      tela.setPointerCapture(e.pointerId)
    } catch {
      /* il dito si è già alzato */
    }
    dita.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dita.size === 1) {
      mosso = 0
      inizio = e.timeStamp
    } else mosso = 99
    if (dita.size === 2) pizzico = distanza()
    slancio = 0
  }
  const muovi = (e: PointerEvent) => {
    const prima = dita.get(e.pointerId)
    if (!prima) return
    const [dx, dy] = [e.clientX - prima.x, e.clientY - prima.y]
    dita.set(e.pointerId, { x: e.clientX, y: e.clientY })
    mosso += Math.abs(dx) + Math.abs(dy)
    if (mosso < 8) return
    libera = true
    if (dita.size === 1) {
      const passo = (ora.d + 6) / 1700
      meta.a += dx * passo * 0.42
      slancio = dx * passo * 0.42
      meta.y += dy * passo * 1.5
    } else if (dita.size === 2) {
      const d = distanza()
      if (pizzico) meta.d *= pizzico / d
      pizzico = d
    }
    limita()
  }
  const punto = new THREE.Vector3()
  /** Dove cade un punto sullo schermo; null se è dietro la montagna. */
  const schermo = (p: THREE.Vector3): { x: number; y: number } | null => {
    punto.copy(p).project(camera)
    if (punto.z > 1) return null
    const davanti = p.x * camera.position.x + p.z * camera.position.z
    if (Math.hypot(p.x, p.z) > 0.8 && davanti < Math.hypot(p.x, p.z) * Math.hypot(camera.position.x, camera.position.z) * 0.12) return null
    return { x: ((punto.x + 1) / 2) * casa.clientWidth, y: ((1 - punto.y) / 2) * casa.clientHeight }
  }
  const tocca = (e: PointerEvent) => {
    const b = casa.getBoundingClientRect()
    const [x, y] = [e.clientX - b.left, e.clientY - b.top]
    const vicino = <T,>(l: { p: THREE.Vector3; v: T }[], raggio: number) =>
      l
        .flatMap(({ p, v }) => {
          const s = schermo(p)
          const d = s ? Math.hypot(s.x - x, s.y - y) : Infinity
          return d < raggio ? [{ d, v }] : []
        })
        .sort((m, n) => m.d - n.d)[0]
    const f = vicino(foto.map((z) => ({ p: z.s.position, v: z.f.id })), Math.max(24, 330 / ora.d))
    if (f) return o.onFoto(f.v)
    const p = vicino(dove.slice(0, Math.floor(qui)).map((z, i) => ({ p: z, v: i })), 26)
    o.onPasso(p ? p.v : null)
  }
  const su = (e: PointerEvent) => {
    if (!dita.delete(e.pointerId)) return
    pizzico = 0
    if (mosso < 8 && e.type === 'pointerup' && e.timeStamp - inizio < 600) tocca(e)
  }
  const rotella = (e: WheelEvent) => {
    e.preventDefault()
    libera = true
    meta.d *= Math.exp(e.deltaY * 0.0012)
    limita()
  }
  const tasti = (e: KeyboardEvent) => {
    const m: Record<string, () => void> = { ArrowLeft: () => (meta.a -= 0.2), ArrowRight: () => (meta.a += 0.2), ArrowUp: () => (meta.y += 0.8), ArrowDown: () => (meta.y -= 0.8), '+': () => (meta.d *= 0.85), '-': () => (meta.d *= 1.18) }
    if (!m[e.key]) return
    e.preventDefault()
    libera = true
    m[e.key]()
    limita()
  }
  tela.tabIndex = 0
  tela.setAttribute('role', 'img')
  tela.setAttribute('aria-label', `La montagna in 3D: ${fatti} passi su ${PASSI}. Con le frecce giri e sali, con più e meno ingrandisci.`)
  tela.addEventListener('pointerdown', giu)
  tela.addEventListener('pointermove', muovi)
  tela.addEventListener('pointerup', su)
  tela.addEventListener('pointercancel', su)
  tela.addEventListener('wheel', rotella, { passive: false })
  tela.addEventListener('keydown', tasti)

  const misura = () => {
    const [w, h] = [casa.clientWidth, casa.clientHeight]
    if (!w || !h) return
    r.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const occhio = new ResizeObserver(misura)
  occhio.observe(casa)
  misura()

  /* ---------- il giro dei fotogrammi ---------- */
  const partenza = qui
  const attesa = o.calmo ? 0 : 1.9
  const durata = Math.min(6, 1.2 + (fatti - partenza) * 0.4)
  let arrivato = false
  let t0 = 0
  let prima = 0
  let lenti = 0
  let contati = 0
  const punti = CAMPI.slice(1).map((c) => {
    const p = TERRAZZE.find((x) => x.a === c.a)
    return p ? new THREE.Vector3(p.x, p.y + 0.95, p.z) : new THREE.Vector3(0, cima[1] + 2.15, 0)
  })
  const posTelo = telo.attributes.position

  const disegna = (ms: number) => {
    t0 ||= ms
    const t = (ms - t0) / 1000
    const dt = Math.min(0.1, (ms - (prima || ms)) / 1000)
    // se il telefono fatica, meno punti e più fluidità
    if (prima && t > 3 && contati < 90) {
      contati++
      if (ms - prima > 30) lenti++
      if (contati === 90 && lenti > 45 && nitido > 1.25) {
        nitido = 1.25
        r.setPixelRatio(nitido)
        misura()
      }
    }
    prima = ms

    const k = o.calmo ? 1 : Math.min(1, Math.max(0, (t - attesa) / durata))
    if (!arrivato) {
      qui = partenza + (fatti - partenza) * (1 - (1 - k) ** 2)
      const l = lui(qui)
      if (!libera) Object.assign(meta, { a: l.a + AVANTI, y: l.y + 1.1 })
      accesa.geometry.setDrawRange(0, Math.floor(trattoDelPasso(qui) * PEZZI) * 6)
      accesa.visible = qui > 0
      pallini.count = Math.floor(qui)
      if (k >= 1) {
        arrivato = true
        o.onArrivato()
      }
    }

    // lui corre sul posto, girato verso la salita
    const tr = trattoDelPasso(qui)
    const [x, y, z] = strada(tr)
    const [x2, , z2] = strada(Math.min(1, tr + 0.002))
    const falcata = o.calmo ? 0.6 : t * 9
    io.g.position.set(x, y + 0.07 + Math.abs(Math.sin(falcata)) * 0.05, z)
    if (tr < 0.998) io.g.rotation.y = Math.atan2(x2 - x, z2 - z)
    io.gambe.forEach((g, i) => (g.rotation.x = Math.sin(falcata + i * Math.PI) * 0.85))
    io.braccia.forEach((g, i) => (g.rotation.x = -Math.sin(falcata + i * Math.PI) * 0.8))

    if (!o.calmo) {
      for (let i = 0; i < posTelo.count; i++) posTelo.setZ(i, Math.sin(t * 5 - posTelo.getX(i) * 5) * 0.11 * posTelo.getX(i))
      posTelo.needsUpdate = true
    }
    for (const n of nuvole) {
      const a = n.a + (o.calmo ? 0 : n.v * t + Math.sin(t * 0.4 + n.r) * n.ampio)
      n.g.position.set(Math.cos(a) * n.r, n.y, Math.sin(a) * n.r)
      n.g.rotation.y = -a + Math.PI / 2
    }

    if (!dita.size && Math.abs(slancio) > 0.0002) {
      meta.a += slancio
      slancio *= 0.94
    }
    const segue = o.calmo ? 1 : 1 - Math.exp(-dt * (libera ? 11 : 2.1))
    ora.a += (meta.a - ora.a) * segue
    ora.y += (meta.y - ora.y) * segue
    ora.d += (meta.d - ora.d) * segue
    guarda()
    r.render(scena, camera)

    punti.forEach((p, i) => {
      const el = o.cartelli[i]
      if (!el) return
      const s = schermo(p)
      el.style.opacity = s ? '1' : '0'
      if (s) el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%) scale(${Math.min(1, Math.max(0.72, 17 / (ora.d + 3))).toFixed(2)})`
    })
  }
  r.shadowMap.needsUpdate = true
  r.setAnimationLoop(disegna)

  return {
    doveSono() {
      const l = lui(qui)
      // il giro più corto, senza fare tre volte il giro della montagna
      const giri = Math.round((ora.a - l.a - AVANTI) / (Math.PI * 2))
      Object.assign(meta, { a: l.a + AVANTI + giri * Math.PI * 2, y: l.y + 1.1, d: VICINO })
      slancio = 0
    },
    intera() {
      Object.assign(meta, { y: 5.2, d: INTERA + 4 })
      libera = true
    },
    scegli(i) {
      segno.visible = i !== null
      if (i !== null) segno.position.copy(dove[i])
    },
    chiudi() {
      r.setAnimationLoop(null)
      occhio.disconnect()
      scena.traverse((x) => {
        if (!(x instanceof THREE.Mesh || x instanceof THREE.Points || x instanceof THREE.Sprite)) return
        x.geometry.dispose()
        const m = x.material as THREE.Material & { map?: THREE.Texture | null }
        m.map?.dispose()
        m.dispose()
      })
      sole.dispose()
      r.dispose()
      r.forceContextLoss()
      tela.remove()
    },
  }
}
