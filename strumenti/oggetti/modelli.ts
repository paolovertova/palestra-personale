import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/* Gli oggetti 3D dell'app. Qui si modellano e si fotografano a giro completo: l'app mostra solo le foto. */

const m = (color: string, x: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, ...x })
const metallo = (c: string) => m(c, { metalness: 0.95, roughness: 0.24 })
type G = THREE.BufferGeometry
const p = (g: G, mat: THREE.Material, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1) => {
  const o = new THREE.Mesh(g, mat)
  o.position.set(x, y, z)
  o.rotation.set(...r)
  if (typeof s === 'number') o.scale.setScalar(s)
  else o.scale.set(...s)
  o.castShadow = o.receiveShadow = true
  return o
}
const box = (a: number, b: number, c: number, r = 0.08) => new RoundedBoxGeometry(a, b, c, 5, r)
const cil = (a: number, b: number, h: number, n = 48) => new THREE.CylinderGeometry(a, b, h, n)
const sfera = (r: number) => new THREE.SphereGeometry(r, 48, 32)
const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 12, 32)
const toro = (r: number, t: number, arco = Math.PI * 2) => new THREE.TorusGeometry(r, t, 24, 64, arco)
const sagoma = (s: THREE.Shape, h: number, b = 0.08) => new THREE.ExtrudeGeometry(s, { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: 8, curveSegments: 40 }).translate(0, 0, -h / 2)
const forma = (f: (s: THREE.Shape) => void) => {
  const s = new THREE.Shape()
  f(s)
  return s
}
const gruppo = (...l: THREE.Object3D[]) => new THREE.Group().add(...l)
const H = Math.PI / 2

export const OGGETTI: Record<string, () => THREE.Object3D> = {
  casa: () =>
    gruppo(
      p(box(1.35, 0.95, 1.15), m('#ffd9a0'), 0, -0.3),
      p(sagoma(forma((s) => { s.moveTo(-0.98, 0); s.lineTo(0, 0.86); s.lineTo(0.98, 0); s.lineTo(-0.98, 0) }), 1.3, 0.07), m('#ff5b4a'), 0, 0.17),
      p(box(0.26, 0.55, 0.26, 0.05), m('#c96a44'), 0.52, 0.72, 0.12),
      p(box(0.38, 0.62, 0.1, 0.05), m('#8a4b2c'), 0, -0.46, 0.57),
      p(sfera(0.035), metallo('#ffd36a'), 0.11, -0.46, 0.64),
      ...[-0.45, 0.45].map((x) => p(box(0.26, 0.28, 0.08, 0.04), m('#7fd4ff', { emissive: '#2f8fd0', emissiveIntensity: 0.4 }), x, -0.2, 0.57)),
      p(box(0.4, 0.3, 0.08, 0.04), m('#7fd4ff', { emissive: '#2f8fd0', emissiveIntensity: 0.4 }), 0, -0.2, -0.57),
      p(cil(1.12, 1.0, 0.18), m('#6fcf5a'), 0, -0.86),
    ),
  montagna: () => {
    const cima = (r: number, h: number, x: number, z: number, y: number, c: string) => {
      const punta = r * 0.44
      return [p(new THREE.ConeGeometry(r, h, 7), m(c, { flatShading: true, clearcoat: 0.2 }), x, y + h / 2, z), p(new THREE.ConeGeometry(punta, h * 0.42, 7), m('#ffffff', { flatShading: true, clearcoat: 0.3 }), x, y + h * 0.805, z)]
    }
    return gruppo(
      ...cima(0.82, 1.6, 0, 0, -0.76, '#7d86c8'),
      ...cima(0.5, 0.95, 0.56, 0.32, -0.76, '#9a90d8'),
      ...cima(0.42, 0.75, -0.55, 0.38, -0.76, '#8a86d0'),
      p(cil(1.12, 0.95, 0.2), m('#5cc46a'), 0, -0.86),
      ...[[0.1, 0.82], [-0.85, -0.2], [0.75, -0.45], [-0.3, -0.85]].map(([x, z]) => p(new THREE.ConeGeometry(0.14, 0.38, 7), m('#2f9a5a', { flatShading: true }), x, -0.58, z)),
      p(cil(0.018, 0.018, 0.34), m('#fff'), 0, 0.98),
      p(box(0.24, 0.15, 0.03, 0.014), m('#ff4f3d'), 0.13, 1.07),
    )
  },
  calendario: () =>
    gruppo(
      p(box(1.55, 1.5, 0.34, 0.14), m('#ffffff'), 0, -0.08),
      p(box(1.57, 0.5, 0.36, 0.14), m('#5b8cff'), 0, 0.46),
      ...[-0.42, 0.42].map((x) => p(toro(0.13, 0.045), metallo('#dfe6f5'), x, 0.74, 0, [0, H, 0])),
      ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, -1].map((z) => p(box(0.23, 0.2, 0.06, 0.03), m(i === 5 ? '#ff7a35' : '#c5d2f2'), -0.48 + (i % 4) * 0.32, -0.12 - Math.floor(i / 4) * 0.33, z * 0.17))),
    ),
  grafico: () =>
    gruppo(
      p(box(1.8, 0.16, 0.85, 0.07), m('#4b3a86'), 0, -0.82),
      ...([[-0.56, 0.55, '#c9b2ff'], [0, 0.95, '#a47dff'], [0.56, 1.5, '#7d4dff']] as const).map(([x, h, c]) => p(box(0.42, h, 0.42, 0.1), m(c), x, -0.76 + h / 2)),
      p(new THREE.OctahedronGeometry(0.17), m('#ffd24a', { emissive: '#ff9a00', emissiveIntensity: 0.3, flatShading: true }), 0.56, 0.98),
    ),
  kettlebell: () =>
    gruppo(
      p(sfera(0.74), m('#2f9bff'), 0, -0.28),
      p(cil(0.44, 0.48, 0.16), m('#1f6fc4'), 0, -0.93),
      p(toro(0.4, 0.115, Math.PI), metallo('#e6ebf5'), 0, 0.46),
      ...[-0.4, 0.4].map((x) => p(cap(0.115, 0.25), metallo('#e6ebf5'), x, 0.36, 0, [0, 0, x * 0.35])),
      ...[1, -1].map((z) => p(cil(0.34, 0.34, 0.06), m('#ffffff'), 0, -0.26, z * 0.7, [H, 0, 0])),
      ...[1, -1].map((z) => p(sagoma(forma((s) => { for (let i = 0; i < 10; i++) { const a = H + (i * Math.PI) / 5; const r = i % 2 ? 0.1 : 0.2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } }), 0.03, 0.015), m('#ff8a35'), 0, -0.26, z * 0.75)),
    ),
  scarpa: () => {
    const lato = forma((s) => {
      s.moveTo(-0.95, -0.38)
      s.lineTo(1.0, -0.38)
      s.quadraticCurveTo(1.14, -0.05, 0.78, 0.02)
      s.quadraticCurveTo(0.4, 0.1, 0.14, 0.48)
      s.quadraticCurveTo(-0.05, 0.6, -0.2, 0.42)
      s.quadraticCurveTo(-0.45, 0.28, -0.72, 0.56)
      s.quadraticCurveTo(-1.02, 0.6, -0.98, 0.2)
      s.closePath()
    })
    const suola = forma((s) => {
      s.moveTo(-1.0, -0.62)
      s.lineTo(0.8, -0.62)
      s.quadraticCurveTo(1.2, -0.56, 1.16, -0.36)
      s.lineTo(-1.02, -0.36)
      s.quadraticCurveTo(-1.14, -0.5, -1.0, -0.62)
    })
    return gruppo(
      p(sagoma(lato, 0.4, 0.15), m('#ff6a2c')),
      p(sagoma(suola, 0.52, 0.12), m('#ffffff')),
      p(box(1.5, 0.05, 0.86, 0.02), m('#ffb35c'), -0.05, -0.69),
      ...[0, 1, 2].flatMap((i) => [1, -1].map((z) => p(box(0.09, 0.4, 0.05, 0.02), m('#ffffff'), -0.28 + i * 0.19, -0.02, z * 0.345, [0, 0, -0.45]))),
      ...[0, 1, 2].map((i) => p(cap(0.035, 0.34), m('#ffffff'), 0.22 + i * 0.17, 0.52 - i * 0.16, 0, [H, 0, 0])),
    )
  },
  tappetino: () => {
    const s = new THREE.Shape()
    const e = (a: number, r: number) => [Math.cos(a) * r, Math.sin(a) * r] as const
    const giri = 3.2 * Math.PI * 2
    for (let i = 0; i <= 150; i++) { const a = (i / 150) * giri; s[i ? 'lineTo' : 'moveTo'](...e(a, 0.12 + (a / giri) * 0.5)) }
    for (let i = 150; i >= 0; i--) { const a = (i / 150) * giri; s.lineTo(...e(a, 0.03 + (a / giri) * 0.5)) }
    return gruppo(
      p(sagoma(s, 1.5, 0.02).rotateY(H), m('#2fd3a2', { roughness: 0.6, clearcoat: 0.2 })),
      ...[-0.45, 0.45].map((x) => p(toro(0.64, 0.05), m('#ffffff'), x, 0.0, 0, [0, H, 0])),
      p(cil(0.1, 0.1, 1.5), m('#0f8f6c'), 0, 0, 0, [0, 0, H]),
    ).rotateZ(0.35)
  },
  luna: () =>
    gruppo(
      p(sagoma(forma((s) => { s.absarc(0, 0, 0.85, 0.8, Math.PI * 2 - 0.8, false); s.absarc(0.42, 0, 0.635, -1.297, 1.297, true) }), 0.4, 0.05), m('#ffcf55'), 0.05, 0, 0, [0, 0, -0.35]),
      ...[[0.62, 0.3, 0.22], [0.42, -0.2, 0.13]].map(([x, y, r]) => p(sagoma(forma((s) => { for (let i = 0; i < 10; i++) { const a = H + (i * Math.PI) / 5; const q = i % 2 ? r * 0.5 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } }), 0.08, 0.04), m('#ffffff'), x, y)),
    ),
  capsula: () =>
    gruppo(
      p(new THREE.CylinderGeometry(0.46, 0.46, 0.62, 48, 1, true), m('#ffffff'), 0, -0.31),
      p(new THREE.SphereGeometry(0.46, 48, 24, 0, Math.PI * 2, H, H), m('#ffffff'), 0, -0.62),
      p(new THREE.CylinderGeometry(0.49, 0.49, 0.62, 48, 1, true), m('#8a6cff'), 0, 0.31),
      p(new THREE.SphereGeometry(0.49, 48, 24, 0, Math.PI * 2, 0, H), m('#8a6cff'), 0, 0.62),
      p(toro(0.475, 0.022), m('#6a4be0'), 0, 0.0, 0, [H, 0, 0]),
    ).rotateZ(-0.6),
  uovo: () => {
    const punti = (da: number, a: number, r: number) => Array.from({ length: 40 }, (_, i) => { const t = (da + ((a - da) * i) / 39) * Math.PI; return new THREE.Vector2(Math.max(0, Math.sin(t) * r * (1 + 0.17 * Math.cos(t))), -Math.cos(t) * r * 1.28) })
    const fetta = (da: number, a: number, c: string, r = 0.74) => p(new THREE.LatheGeometry(punti(da, a, r), 64), m(c, { side: THREE.DoubleSide, clearcoat: 1, roughness: 0.25 }))
    return gruppo(
      fetta(0, 1, '#58c4f5'),
      fetta(0.4, 0.62, '#ffffff', 0.755),
      ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return p(sfera(0.085), m('#ffc93a'), Math.cos(a) * 0.74, 0, Math.sin(a) * 0.74) }),
      ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return p(sfera(0.075), m('#ff8f5a'), Math.cos(a) * 0.47, 0.61, Math.sin(a) * 0.47) }),
    ).rotateZ(-0.16)
  },
  mela: () => {
    const punti = Array.from({ length: 50 }, (_, i) => { const a = (i / 49) * Math.PI; const r = 0.8 * (1 - 0.1 * Math.cos(a * 2)); return new THREE.Vector2(Math.max(0, Math.sin(a) * r * 1.02), -Math.cos(a) * r + 0.26 * Math.exp(-((Math.PI - a) ** 2) * 9) * -1 + 0.14 * Math.exp(-(a ** 2) * 9)) })
    return gruppo(
      p(new THREE.LatheGeometry(punti, 64), m('#ff4a45', { clearcoat: 1, roughness: 0.25 }), 0, -0.12),
      p(cap(0.045, 0.32), m('#7a4a2a'), 0.04, 0.66, 0, [0, 0, -0.25]),
      p(sfera(0.26), m('#5fd05a'), 0.33, 0.8, 0, [0, 0, 0.45], [1.15, 0.24, 0.62]),
    )
  },
  cuore: () =>
    gruppo(
      p(sagoma(forma((s) => { s.moveTo(0, -0.82); s.bezierCurveTo(-0.55, -0.45, -0.95, -0.05, -0.86, 0.35); s.bezierCurveTo(-0.76, 0.78, -0.2, 0.8, 0, 0.42); s.bezierCurveTo(0.2, 0.8, 0.76, 0.78, 0.86, 0.35); s.bezierCurveTo(0.95, -0.05, 0.55, -0.45, 0, -0.82) }), 0.26, 0.2), m('#ff4f7e', { clearcoat: 1, roughness: 0.22 }), 0, 0.03, 0, [0, 0, 0], 0.93),
      ...[1, -1].map((z) => p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.6, 0], [-0.24, 0], [-0.12, 0.26], [0.06, -0.3], [0.19, 0], [0.6, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.05), 90, 0.045, 12), m('#ffffff'), 0, 0.04, z * 0.32)),
    ),
  cartello: () =>
    gruppo(
      p(cil(0.075, 0.085, 1.75), m('#9a6238'), 0, -0.08),
      ...([[0.42, 1, '#ffb35c', 0.1], [0.0, -1, '#ff7f45', -0.08]] as const).map(([y, v, c, r]) => p(sagoma(forma((s) => { s.moveTo(-0.62 * v, -0.14); s.lineTo(0.46 * v, -0.14); s.lineTo(0.76 * v, 0.02); s.lineTo(0.46 * v, 0.18); s.lineTo(-0.62 * v, 0.18); s.closePath() }), 0.1, 0.04), m(c), 0, y, 0.09, [0, r, 0])),
      p(cil(0.72, 0.62, 0.18), m('#6fcf5a'), 0, -0.93),
      p(new THREE.DodecahedronGeometry(0.15), m('#a5a8c8', { flatShading: true }), 0.35, -0.8, 0.2),
    ),
  termometro: () =>
    gruppo(
      p(cap(0.23, 1.15), m('#ffffff'), 0, 0.22),
      p(sfera(0.4), m('#ffffff'), 0, -0.6),
      ...[1, -1].flatMap((z) => [p(cap(0.075, 0.7), m('#ff3f4f', { emissive: '#ff2030', emissiveIntensity: 0.25 }), 0, 0.0, z * 0.18), p(sfera(0.25), m('#ff3f4f', { emissive: '#ff2030', emissiveIntensity: 0.25 }), 0, -0.6, z * 0.2), ...[0, 1, 2].map((i) => p(box(0.12, 0.04, 0.04, 0.015), m('#8fa0c8'), 0.13, 0.25 + i * 0.2, z * 0.2))]),
    ).rotateZ(-0.5),
  medaglia: () =>
    gruppo(
      ...[-1, 1].map((v) => p(box(0.34, 0.95, 0.07, 0.03), m(v < 0 ? '#3f8bff' : '#ff5b4a'), v * 0.25, 0.55, -0.02 * v, [0, 0, v * 0.42])),
      p(cil(0.62, 0.62, 0.17), m('#ffb52e', { metalness: 0.45, roughness: 0.3 }), 0, -0.35, 0, [H, 0, 0]),
      ...[1, -1].map((z) => p(toro(0.54, 0.05), m('#ffd35c', { metalness: 0.4, roughness: 0.3 }), 0, -0.35, z * 0.08)),
      ...[1, -1].map((z) => p(sagoma(forma((s) => { for (let i = 0; i < 10; i++) { const a = H + (i * Math.PI) / 5; const r = i % 2 ? 0.16 : 0.34; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } }), 0.04, 0.025), m('#fff4c8'), 0, -0.36, z * 0.1)),
    ),
  bersaglio: () =>
    gruppo(
      ...([[0.92, '#ff4f4a'], [0.68, '#ffffff'], [0.45, '#ff4f4a'], [0.22, '#ffffff']] as const).map(([r, c], i) => p(cil(r, r, 0.24 + i * 0.05), m(c), 0, 0, 0, [H, 0, 0])),
      p(cil(0.035, 0.035, 0.9), metallo('#d5dcec'), 0.24, 0.17, 0.52, [H - 0.35, 0, -0.45]),
      p(new THREE.ConeGeometry(0.13, 0.28, 4), m('#4f9bff', { flatShading: true }), 0.46, 0.33, 0.95, [-H - 0.35, 0, 0.45]),
    ),
}

const LATO = 144
export const PASSI_GIRO = 24
/** Fotografa un oggetto in 24 posizioni, una accanto all'altra. */
export function fotografa(nome: string): string {
  const [r, scena, camera] = studio()
  const o = OGGETTI[nome]()
  const perno = new THREE.Group().add(o)
  // centrato e grande uguale per tutti, contando il giro completo
  const b = new THREE.Box3().setFromObject(o)
  const c = b.getCenter(new THREE.Vector3())
  o.position.sub(c)
  let [raggio, alto] = [0, 0]
  o.updateMatrixWorld(true)
  const v = new THREE.Vector3()
  o.traverse((x) => {
    if (!(x instanceof THREE.Mesh)) return
    const q = x.geometry.attributes.position
    for (let i = 0; i < q.count; i += 3) {
      v.fromBufferAttribute(q, i).applyMatrix4(x.matrixWorld)
      raggio = Math.max(raggio, Math.hypot(v.x, v.z))
      alto = Math.max(alto, Math.abs(v.y))
    }
  })
  perno.scale.setScalar(0.95 / Math.max(raggio, alto + raggio * 0.12))
  scena.add(perno)
  const t = document.createElement('canvas')
  t.width = LATO * PASSI_GIRO
  t.height = LATO
  const g = t.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  for (let i = 0; i < PASSI_GIRO; i++) {
    perno.rotation.y = -0.42 + (i / PASSI_GIRO) * Math.PI * 2
    r.render(scena, camera)
    g.drawImage(r.domElement, i * LATO, 0, LATO, LATO)
  }
  scena.remove(perno)
  return t.toDataURL('image/webp', 0.86)
}

let s: [THREE.WebGLRenderer, THREE.Scene, THREE.PerspectiveCamera] | undefined
function studio() {
  if (s) return s
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  r.setSize(LATO * 2, LATO * 2)
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  r.toneMapping = THREE.NeutralToneMapping
  r.toneMappingExposure = 0.92
  const scena = new THREE.Scene()
  scena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture
  scena.environmentIntensity = 0.36
  const sole = new THREE.DirectionalLight('#fff2de', 2.9)
  sole.position.set(-2.2, 4, 3.4)
  sole.castShadow = true
  sole.shadow.mapSize.setScalar(1024)
  sole.shadow.radius = 4
  sole.shadow.normalBias = 0.03
  const dietro = new THREE.DirectionalLight('#8fc4ff', 1.8)
  dietro.position.set(3, 1.5, -3)
  scena.add(sole, dietro)
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30)
  camera.position.set(0, 1.15, 5.15)
  camera.lookAt(0, 0, 0)
  s = [r, scena, camera]
  return s
}
/* La faccina di «Come stai»: 49 foto da triste (1) a felice (10), con la testa girata verso il pallino del cerchio. */
const tra = (v: number, da: number, a: number) => Math.min(1, Math.max(0, (v - da) / (a - da)))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Un punto della faccia portato sulla pelle della pallina. */
const sulla = (x: number, y: number, su = 0) => new THREE.Vector3(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))).multiplyScalar(1 + su)
/** Un cordoncino con le punte tonde che segue la pelle. */
const cordone = (f: (t: number) => [number, number], r: number, mat: THREE.Material, su = 0.005) => {
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => sulla(...f(i / 24), su)))
  return gruppo(p(new THREE.TubeGeometry(c, 60, r, 14), mat), ...[0, 1].map((t) => { const q = c.getPoint(t); return p(sfera(r), mat, q.x, q.y, q.z) }))
}
/** Una toppa tra due curve, appoggiata sulla pelle. */
const toppa = (sopra: (u: number) => [number, number], sotto: (u: number) => [number, number], mat: THREE.Material, su: number) => {
  const [N, M] = [48, 16]
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= M; j++) {
      const [a, b] = [sopra(i / N), sotto(i / N)]
      pos.push(...sulla(mix(a[0], b[0], j / M), mix(a[1], b[1], j / M), su).toArray())
      if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1) }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  mat.side = THREE.DoubleSide
  return p(g, mat)
}
const TINTE: [number, string][] = [[1, '#6f86ff'], [3, '#5aa9ff'], [5, '#5fdcb0'], [6.2, '#ffd93b'], [8, '#ffb52e'], [10, '#ff8f3a']]
const SCURO = '#2b1626'
function faccina(v: number) {
  const k = Math.max(1, TINTE.findIndex((t) => t[0] >= v))
  const tinta = new THREE.Color(TINTE[k - 1][1]).lerp(new THREE.Color(TINTE[k][1]), tra(v, TINTE[k - 1][0], TINTE[k][0]))
  const o = gruppo(p(new THREE.SphereGeometry(1, 96, 64), m('#fff', { color: tinta, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.3 })))
  const [giu, su, ridi] = [1 - tra(v, 1, 4.5), tra(v, 5.5, 10), tra(v, 8.6, 9.2)]
  const nero = m(SCURO, { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })
  const bianco = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  for (const l of [-1, 1]) {
    const c = sulla(l * 0.34, 0.16)
    if (ridi < 1) {
      const occhio = gruppo(
        p(sfera(1), nero, 0, 0, 0, [0, 0, 0], [0.158, 0.215, 0.06]),
        // due riflessi, dalla stessa parte in tutti e due gli occhi
        p(sfera(1), bianco, -0.05, 0.088, 0.052, [0, 0, 0], [0.052, 0.06, 0.014]),
        p(sfera(1), bianco, 0.052, -0.082, 0.054, [0, 0, 0], [0.024, 0.029, 0.01]),
      )
      occhio.position.copy(c)
      occhio.lookAt(c.clone().multiplyScalar(2))
      occhio.scale.y = 1 - ridi * 0.8
      o.add(occhio)
    } else o.add(cordone((t) => [l * 0.34 + (t - 0.5) * 0.36, 0.09 + Math.sin(t * Math.PI) * 0.15], 0.046, nero))
    // le sopracciglia: verso l'alto al centro quando sei triste, alzate quando sei felice
    const alto = 0.48 + su * 0.05
    o.add(cordone((t) => [l * (0.2 + t * 0.27), alto + giu * 0.1 * (1 - 2 * t) + Math.sin(t * Math.PI) * mix(0.03, 0.06, su)], 0.034, m(SCURO, { roughness: 0.5 })))
    if (v > 5) {
      const q = sulla(l * 0.6, -0.12)
      const guancia = p(sfera(1), m('#ff5a6e', { transparent: true, opacity: tra(v, 5, 8) * 0.42, roughness: 0.6, clearcoat: 0.3 }), q.x * 0.985, q.y * 0.985, q.z * 0.985, [0, 0, 0], [0.17, 0.115, 0.03])
      guancia.lookAt(q.multiplyScalar(2))
      guancia.castShadow = false
      o.add(guancia)
    }
  }
  // la bocca: un cordone che si piega, poi si apre in una risata con denti e lingua
  const apre = tra(v, 6.8, 10)
  const larga = mix(0.27, 0.42, tra(v, 4, 10))
  const y = mix(-0.42, -0.24, tra(v, 1, 10))
  const piega = mix(0.19, -0.2, tra(v, 1, 8))
  const x = (u: number) => (u * 2 - 1) * larga
  const arco = (u: number) => 1 - (u * 2 - 1) ** 2
  const sopra = (u: number): [number, number] => [x(u), y + arco(u) * mix(piega, -0.07, apre)]
  const sotto = (u: number): [number, number] => [x(u) * (1 - 0.06 * apre * arco(u)), y + Math.sqrt(arco(u)) * arco(u) ** (0.5 * (1 - apre)) * mix(piega, -0.44, apre)]
  if (apre > 0) {
    o.add(toppa(sopra, sotto, m('#5a1226', { roughness: 0.7, clearcoat: 0 }), 0.006))
    const lingua = (u: number): [number, number] => { const [a, b] = [sopra(u), sotto(u)]; return [b[0], Math.min(a[1], b[1] + Math.max(0, 0.19 * apre * Math.sqrt(Math.max(0, 1 - ((u - 0.5) / 0.32) ** 2))))] }
    o.add(toppa(lingua, sotto, m('#ff6b81', { roughness: 0.35 }), 0.012))
    const denti = (u: number): [number, number] => { const [a, b] = [sopra(u), sotto(u)]; return [a[0], Math.max(b[1], a[1] - 0.1 * apre)] }
    o.add(toppa(sopra, denti, m('#ffffff', { roughness: 0.25 }), 0.014))
  }
  const labbro = m(SCURO, { roughness: 0.3 })
  o.add(cordone(sopra, mix(0.042, 0.022, apre), labbro))
  if (apre > 0) o.add(cordone(sotto, mix(0.042, 0.022, apre), labbro))
  // la lacrima scende finché non stai meglio
  if (v < 2.6) {
    const q = sulla(0.44, mix(-0.28, -0.02, tra(v, 1, 2.6)), 0.03)
    const g = 1 - tra(v, 1.8, 2.6)
    o.add(p(new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => { const t = i / 23; return new THREE.Vector2(0.095 * Math.sin(t * Math.PI) * (1 - t * 0.55), -0.1 + t * 0.27) }), 32), m('#d4f1ff', { roughness: 0.05, clearcoat: 1, emissive: '#5fb8ff', emissiveIntensity: 0.35 }), q.x, q.y, q.z, [0, 0, 0], Math.max(0.01, g)))
  }
  return o
}
const PEZZI = 7
export function facce(): string {
  const [r, scena, camera] = studio()
  const lato = 340
  const t = document.createElement('canvas')
  t.width = t.height = lato * PEZZI
  const g = t.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  for (let i = 0; i < PEZZI * PEZZI; i++) {
    const v = 1 + (i / (PEZZI * PEZZI - 1)) * 9
    const o = faccina(v)
    o.scale.setScalar(0.94)
    // dove sta il pallino: stesso giro del Quadrante
    const a = ((135 + ((v - 1) / 9) * 270) * Math.PI) / 180
    o.rotation.set(Math.sin(a) * 0.12 - 0.2, Math.cos(a) * 0.22, 0)
    scena.add(o)
    r.render(scena, camera)
    g.drawImage(r.domElement, (i % PEZZI) * lato, Math.floor(i / PEZZI) * lato, lato, lato)
    scena.remove(o)
  }
  return t.toDataURL('image/webp', 0.86)
}

Object.assign(window, { fotografa: (n: string) => (n === 'facce' ? facce() : fotografa(n)), NOMI: [...Object.keys(OGGETTI), 'facce'] })
