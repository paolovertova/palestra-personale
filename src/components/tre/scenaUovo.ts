import * as THREE from 'three'
import { mat, pezzo } from './corridore3d'

/** Ogni giorno un uovo dipinto diverso: fondo, fascia, disegni. */
const VESTITI = [
  ['#58c4f5', '#ffffff', '#ffd23f'],
  ['#ff8f5a', '#fff3d6', '#7a4ff0'],
  ['#9b7bff', '#ffe27a', '#ffffff'],
  ['#45d6a0', '#ffffff', '#ff7a59'],
  ['#ff7f9f', '#fff0f4', '#ffd23f'],
  ['#ffd04a', '#ffffff', '#3f9be8'],
  ['#4f7df0', '#ffd98a', '#ff8f6a'],
]
const caso = (n: number) => {
  const v = Math.sin(n * 91.7 + 13.3) * 43758.5453
  return v - Math.floor(v)
}
const RAGGIO = 1.15
/** La forma dell'uovo: una sfera più stretta in alto. */
const uovo = (v: THREE.Vector3) => {
  v.normalize()
  const k = 1 - 0.17 * v.y
  return v.set(v.x * k * RAGGIO, v.y * RAGGIO * 1.3, v.z * k * RAGGIO)
}

function dipinto(n: number) {
  const [fondo, fascia, segno] = VESTITI[n % VESTITI.length]
  const t = document.createElement('canvas')
  t.width = 1024
  t.height = 512
  const g = t.getContext('2d')!
  g.fillStyle = fondo
  g.fillRect(0, 0, 1024, 512)
  const zig = (y: number, alto: number, passo: number, spesso: number, colore: string) => {
    g.strokeStyle = colore
    g.lineWidth = spesso
    g.lineJoin = 'round'
    g.beginPath()
    for (let i = -1; i <= 1024 / passo + 1; i++) g.lineTo(i * passo, y + (i % 2 ? alto : -alto))
    g.stroke()
  }
  const pallini = (y: number, passo: number, r: number, colore: string, x0 = 0) => {
    g.fillStyle = colore
    for (let x = x0; x <= 1024; x += passo) {
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
  }
  g.fillStyle = fascia
  g.fillRect(0, 196, 1024, 116)
  zig(254, 26, 64, 18, segno)
  pallini(168, 64, 12, fascia, 32)
  pallini(340, 64, 12, fascia, 32)
  zig(116, 16, 64, 12, segno)
  zig(396, 16, 64, 12, segno)
  pallini(72, 128, 13, fascia)
  pallini(440, 128, 13, fascia)
  const x = new THREE.CanvasTexture(t)
  x.colorSpace = THREE.SRGBColorSpace
  x.wrapS = THREE.RepeatWrapping
  x.anisotropy = 4
  return x
}

interface Scaglia {
  o: THREE.Mesh
  centro: THREE.Vector3
  crepa: number
  verso: THREE.Vector3
  asse: THREE.Vector3
}

/** L'uovo nel nido. `colpo` lo crepa dove tocchi, `rompi` lo fa scoppiare. Lancia un errore se non c'è il 3D. */
export function montaUovo(casa: HTMLElement, { vestito, calmo }: { vestito: number; calmo: boolean }) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  r.setPixelRatio(Math.min(2, devicePixelRatio))
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  const tela = r.domElement
  tela.className = 'absolute inset-0 block size-full'
  casa.append(tela)
  const scena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60)
  const sole = new THREE.DirectionalLight('#fff0d8', 2.7)
  sole.position.set(-3.5, 6, 5)
  sole.castShadow = true
  sole.shadow.mapSize.setScalar(1024)
  Object.assign(sole.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
  sole.shadow.normalBias = 0.03
  const dietro = new THREE.DirectionalLight('#8fb4ff', 1.6)
  dietro.position.set(4, 2, -4)
  scena.add(sole, dietro, new THREE.HemisphereLight('#dfe8ff', '#6a5a9a', 1.5))

  /* ---------- il nido ---------- */
  const nido = new THREE.Group()
  const paglia = ['#c98f4a', '#a86f38', '#e0b06a', '#8a5a30'].map((c) => mat(c))
  const stecco = new THREE.CylinderGeometry(0.035, 0.05, 1.5, 5)
  for (let i = 0; i < 150; i++) {
    const a = caso(i) * Math.PI * 2
    const strato = caso(i + 200)
    const raggio = 1.02 + strato * 0.5 + (caso(i + 400) - 0.5) * 0.22
    const s = pezzo(stecco, paglia[i % 4], Math.cos(a) * raggio, -1.62 + strato * 0.62, Math.sin(a) * raggio)
    // sdraiato lungo il giro del nido, un po' storto
    s.rotation.set(0, -a + (caso(i + 800) - 0.5) * 0.8, 0)
    s.rotateX(Math.PI / 2 + (caso(i + 600) - 0.5) * 0.6)
    s.receiveShadow = true
    nido.add(s)
  }
  const fondo = pezzo(new THREE.CylinderGeometry(1.3, 0.9, 0.4, 20), paglia[1], 0, -1.62)
  nido.add(fondo)
  for (const [a, g] of [[0.5, 0.3], [2.2, -0.4], [3.9, 0.2], [5.4, -0.2]]) {
    const f = pezzo(new THREE.SphereGeometry(0.3, 8, 6), mat('#5fc46a'), Math.cos(a) * 1.62, -1.15, Math.sin(a) * 1.62)
    f.scale.set(1, 0.14, 0.5)
    f.rotation.set(0.3, -a, g)
    nido.add(f)
  }
  scena.add(nido)

  /* ---------- il guscio, già diviso in scaglie dai bordi irregolari ---------- */
  const corpo = new THREE.Group()
  scena.add(corpo)
  const SCAGLIE = 34
  const semi = Array.from({ length: SCAGLIE }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / SCAGLIE
    const a = i * 2.39996 + caso(i) * 0.7
    const q = Math.sqrt(1 - y * y)
    return new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q)
  })
  const sfera = new THREE.IcosahedronGeometry(1, 22).attributes.position
  const pezzi = semi.map(() => ({ p: [] as number[], n: [] as number[], u: [] as number[] }))
  const v = new THREE.Vector3()
  const c = new THREE.Vector3()
  for (let i = 0; i < sfera.count; i += 3) {
    c.set(0, 0, 0)
    const tre = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(sfera, i + k))
    tre.forEach((x) => c.add(x))
    c.normalize()
    let quale = 0
    let vicino = -2
    semi.forEach((s, k) => {
      const d = s.dot(c) + (caso(Math.round(c.x * 9) * 7 + Math.round(c.y * 9) * 31 + Math.round(c.z * 9) * 101) - 0.5) * 0.05 * (k % 3)
      if (d > vicino) [vicino, quale] = [d, k]
    })
    const d = pezzi[quale]
    const u0 = Math.atan2(c.z, c.x) / (Math.PI * 2)
    for (const x of tre) {
      let u = Math.atan2(x.z, x.x) / (Math.PI * 2)
      if (u - u0 > 0.5) u -= 1
      if (u0 - u > 0.5) u += 1
      d.u.push(Math.abs(x.y) > 0.999 ? u0 : u, 0.5 + Math.asin(Math.max(-1, Math.min(1, x.y))) / Math.PI)
      uovo(v.copy(x))
      d.p.push(v.x, v.y, v.z)
      v.set(v.x, v.y / 1.69 + 0.1, v.z).normalize()
      d.n.push(v.x, v.y, v.z)
    }
  }
  const pittura = dipinto(vestito)
  const fuori = new THREE.MeshStandardMaterial({ map: pittura, roughness: 0.42 })
  const dentro = new THREE.MeshLambertMaterial({ color: '#fff3dc', side: THREE.BackSide, emissive: '#ffcf80', emissiveIntensity: 0.35 })
  const scaglie: Scaglia[] = pezzi.map(({ p, n, u }, i) => {
    const centro = new THREE.Vector3()
    for (let k = 0; k < p.length; k += 3) centro.add(v.set(p[k], p[k + 1], p[k + 2]))
    centro.multiplyScalar(3 / Math.max(1, p.length))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.translate(-centro.x, -centro.y, -centro.z)
    const o = pezzo(g, fuori, centro.x, centro.y, centro.z)
    o.add(new THREE.Mesh(g, dentro))
    corpo.add(o)
    const via = centro.clone().normalize()
    return { o, centro, crepa: 0, verso: via.multiplyScalar(3.4 + caso(i + 9) * 3).add(new THREE.Vector3(0, 2 + caso(i + 30) * 1.6, 1.2)), asse: new THREE.Vector3(caso(i) - 0.5, caso(i + 1) - 0.5, caso(i + 2) - 0.5).normalize() }
  })
  // la luce che esce dalle crepe
  const cuore = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: '#fff0b0' }))
  cuore.scale.set(RAGGIO * 0.93, RAGGIO * 1.22, RAGGIO * 0.93)
  corpo.add(cuore)
  const lume = new THREE.PointLight('#ffc95a', 0, 9, 1.4)
  lume.position.set(0, 0.2, 2.4)
  scena.add(lume)

  const t = document.createElement('canvas')
  t.width = t.height = 64
  const x2 = t.getContext('2d')!
  const sf = x2.createRadialGradient(32, 32, 0, 32, 32, 32)
  sf.addColorStop(0, 'rgb(255 255 255 / 1)')
  sf.addColorStop(0.3, 'rgb(255 255 255 / 0.45)')
  sf.addColorStop(1, 'rgb(255 255 255 / 0)')
  x2.fillStyle = sf
  x2.fillRect(0, 0, 64, 64)
  const morbido = new THREE.CanvasTexture(t)
  const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido, color: '#ffd36a', transparent: true, opacity: 0.25, depthWrite: false }))
  alone.position.z = -1.8
  scena.add(alone)
  const POLVERE = 120
  const polvere = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(POLVERE * 3), 3)), new THREE.PointsMaterial({ map: morbido, color: '#ffe08a', size: 0.24, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  polvere.visible = false
  polvere.frustumCulled = false
  scena.add(polvere)

  let botta = 0 // la molla dell'ultimo colpo
  let spinta = 0
  let pende = 0
  let danno = 0
  let rotto = -1
  let prima = 0
  let s = 0
  const disegna = (ms: number) => {
    const dt = Math.min(0.05, (ms - prima) / 1000)
    prima = ms
    s += dt
    // una molla: il colpo schiaccia l'uovo e lui rimbalza
    spinta += (-botta * 420 - spinta * 13) * dt
    botta += spinta * dt
    pende *= Math.exp(-dt * 7)
    const trema = calmo || rotto >= 0 ? 0 : danno * danno * 0.03
    corpo.scale.set(1 + botta * 0.5, 1 - botta, 1 + botta * 0.5)
    corpo.rotation.set(0, (calmo ? 0 : s * 0.12) + 0.4, pende + Math.sin(s * 47) * trema + (calmo ? 0 : Math.sin(s * 1.6) * 0.035))
    if (rotto < 0) {
      for (const f of scaglie) {
        f.o.position.copy(f.centro).multiplyScalar(1 + f.crepa * 0.035)
        f.o.scale.setScalar(1 - f.crepa * 0.055)
      }
    } else {
      const q = s - rotto
      const frena = (1 - Math.exp(-q * 1.5)) / 1.5
      for (const [i, f] of scaglie.entries()) {
        f.o.position.copy(f.centro).addScaledVector(f.verso, frena * (calmo ? 0.4 : 1)).y -= 4.4 * q * q
        f.o.quaternion.setFromAxisAngle(f.asse, q * (4 + caso(i) * 5))
        f.o.visible = q < 2.4
      }
      cuore.scale.setScalar(Math.max(0.001, 1 + q * 3))
      cuore.material.transparent = true
      cuore.material.opacity = Math.max(0, 1 - q * 2.6)
      cuore.visible = q < 0.4
      const p = polvere.geometry.attributes.position
      for (let i = 0; i < POLVERE; i++) {
        const a = i * 2.39996
        const y = 1 - (2 * (i + 0.5)) / POLVERE
        const w = Math.sqrt(1 - y * y) * (1 - Math.exp(-q * (1.2 + caso(i)))) * (2 + caso(i + 5) * 2.6)
        p.setXYZ(i, Math.cos(a) * w + Math.sin(s + i) * 0.12, y * w * 0.9 + 0.4 - q * 0.12, Math.sin(a) * w)
      }
      p.needsUpdate = true
      polvere.visible = true
      polvere.material.opacity = Math.max(0, 1 - q / 5)
    }
    const luce = rotto < 0 ? danno : Math.max(0.55, 2.6 - (s - rotto) * 2.4)
    lume.intensity = luce * (rotto < 0 ? 4.5 : 9)
    alone.material.opacity = 0.16 + Math.min(1, luce) * 0.45
    alone.scale.setScalar(6 + Math.min(2.6, luce) * 3)
    r.render(scena, camera)
    if (rotto >= 0 && s - rotto > 5) r.setAnimationLoop(null) // finito: il telefono riposa
  }
  const misura = () => {
    const [w, h] = [casa.clientWidth, casa.clientHeight]
    if (!w || !h) return
    r.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.set(0, 1.3, Math.max(8.2, 4.9 / Math.min(1, w / h)))
    camera.lookAt(0, -0.15, 0)
    camera.updateProjectionMatrix()
    r.render(scena, camera)
  }
  const occhio = new ResizeObserver(misura)
  occhio.observe(casa)
  misura()
  r.setAnimationLoop(disegna)

  const raggio = new THREE.Raycaster()
  return {
    /** Un colpo nel punto dello schermo; `quanto` è a che punto siamo, da 0 a 1. */
    colpo(x: number, y: number, quanto: number) {
      danno = quanto
      spinta += calmo ? 0 : 2.4 + quanto * 1.6
      const b = tela.getBoundingClientRect()
      const px = ((x - b.left) / b.width) * 2 - 1
      pende += calmo ? 0 : (px > 0 ? -1 : 1) * (0.07 + quanto * 0.09)
      raggio.setFromCamera(new THREE.Vector2(px, 1 - ((y - b.top) / b.height) * 2), camera)
      corpo.updateMatrixWorld()
      const [preso] = raggio.intersectObject(cuore)
      const dove = corpo.worldToLocal(preso ? preso.point.clone() : new THREE.Vector3(px * 0.9, 0.4, 1))
      for (const f of scaglie) f.crepa = Math.min(1.25, Math.max(f.crepa, quanto * 0.55 * (f.centro.distanceTo(dove) < 0.6 + quanto * 2.6 ? 1 : 0)) + Math.max(0, 1 - f.centro.distanceTo(dove) / 1.05) * 0.45)
    },
    rompi() {
      rotto = s
      spinta = 0
      botta = 0
    },
    smonta() {
      r.setAnimationLoop(null)
      occhio.disconnect()
      scena.traverse((o) => {
        const { geometry, material } = o as Partial<THREE.Mesh>
        geometry?.dispose()
        ;(material as THREE.Material | undefined)?.dispose()
      })
      pittura.dispose()
      morbido.dispose()
      sole.dispose()
      r.dispose()
      r.forceContextLoss()
      tela.remove()
    },
  }
}
export type ScenaUovo = ReturnType<typeof montaUovo>
