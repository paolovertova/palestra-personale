import * as THREE from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { CIMA, indiceDelPasso, PUNTI, sentiero, type V3 } from '../../lib/obiettivi/cervino'
import { CAMPI, PASSI } from '../../lib/obiettivi/montagna'
import type { Momento } from '../scene/Scene'

/* Il Cervino vero. Rilievo e foto: swisstopo; montagne attorno: Copernicus. Preparati da strumenti/prepara.py. Misure in chilometri. */

export interface FotoAppesa {
  passo: number
  id: string
  immagine: string
  altre: number
}
export interface Opzioni {
  passi: ('corsa' | 'palestra')[]
  foto: FotoAppesa[]
  /** Da che passo parte la salita (poi arriva fino all'ultimo). */
  da: number
  momento: Momento
  calmo: boolean
  /** I cartelli dei campi, disegnati dalla pagina: qui si spostano soltanto. */
  cartelli: (HTMLElement | null)[]
  onPasso: (i: number | null) => void
  onFoto: (id: string) => void
  onArrivato: () => void
}

interface Luce {
  sole: string
  forza: number
  da: V3
  ambiente: number
  alto: string
  terra: string
  zenit: string
  orizzonte: string
  alone: string
  foschia: number
  esposizione: number
}
const LUCI: Record<Momento, Luce> = {
  alba: { sole: '#ff9a5e', forza: 5.2, da: [1, 0.3, 0.12], ambiente: 1.5, alto: '#8fa4e6', terra: '#5b4a5e', zenit: '#27448f', orizzonte: '#e9b7a0', alone: '#ffb070', foschia: 0.034, esposizione: 0.95 },
  giorno: { sole: '#fff1dd', forza: 3.9, da: [0.85, 0.95, -0.12], ambiente: 0.95, alto: '#a9c8ff', terra: '#6f6a60', zenit: '#0d3f96', orizzonte: '#86b4e4', alone: '#dcebff', foschia: 0.013, esposizione: 0.88 },
  tramonto: { sole: '#ff7f45', forza: 5.2, da: [-0.75, 0.3, -0.75], ambiente: 1.35, alto: '#8c9cd8', terra: '#54465a', zenit: '#2b2f74', orizzonte: '#e58f72', alone: '#ff9a50', foschia: 0.034, esposizione: 0.95 },
  notte: { sole: '#a9c2ff', forza: 1.35, da: [0.55, 0.7, -0.65], ambiente: 0.62, alto: '#5470c8', terra: '#1c2140', zenit: '#040818', orizzonte: '#1b2a5c', alone: '#6f8fe0', foschia: 0.03, esposizione: 0.95 },
}

/* ---------- i dati: rilievo e foto, scaricati una volta e poi tenuti dal telefono ---------- */
const CASA = `${import.meta.env.BASE_URL}cervino/`
const FILE = ['vicino.bin', 'lontano.bin', 'rilievo.webp', 'lontano.webp', 'vicino.webp', 'cima.webp'] as const
const PESO = 7_700_000
const L = { colonne: 520, lontano: 360, larghezza: 43 }

export interface Dati {
  xe: Float32Array
  zn: Float32Array
  h: Uint16Array
  lontano: Uint16Array
  foto: Record<'rilievo' | 'lontano' | 'vicino' | 'cima', ImageBitmap>
}

export async function scarica(avanti: (quota: number) => void, stop: AbortSignal): Promise<Dati> {
  let presi = 0
  const pezzi = await Promise.all(
    FILE.map(async (f) => {
      const r = await fetch(`${CASA}${f}?v=1`, { signal: stop })
      if (!r.ok || !r.body) throw new Error(`Non trovo ${f}`)
      const lettore = r.body.getReader()
      const parti: Uint8Array<ArrayBuffer>[] = []
      for (;;) {
        const { done, value } = await lettore.read()
        if (done) break
        parti.push(value)
        presi += value.length
        avanti(Math.min(0.99, presi / PESO))
      }
      return new Blob(parti)
    }),
  )
  const [v, l] = [await pezzi[0].arrayBuffer(), await pezzi[1].arrayBuffer()]
  const n = L.colonne
  // sui telefoni con poca memoria la foto grande si rimpicciolisce
  const poca = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 4
  const apri = (b: Blob, w = 0) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(w && { resizeWidth: w, resizeQuality: 'high' as const }) })
  const [rilievo, lontano, vicino, cima] = await Promise.all([apri(pezzi[2]), apri(pezzi[3]), apri(pezzi[4], poca ? 2048 : 0), apri(pezzi[5], poca ? 2048 : 0)])
  return { xe: new Float32Array(v, 0, n), zn: new Float32Array(v, n * 4, n), h: new Uint16Array(v, n * 8, n * n), lontano: new Uint16Array(l), foto: { rilievo, lontano, vicino, cima } }
}

const cerca = (a: Float32Array, v: number) => {
  let [i, j] = [0, a.length - 1]
  while (j - i > 1) {
    const m = (i + j) >> 1
    if (a[m] <= v) i = m
    else j = m
  }
  return i
}
/** Quanto è alto il terreno in un punto. */
function quota(d: Dati, x: number, z: number): number {
  const n = L.colonne
  if (x < d.xe[0] || x > d.xe[n - 1] || z < d.zn[0] || z > d.zn[n - 1]) {
    const k = (v: number) => Math.min(L.lontano - 1, Math.max(0, Math.round(((v + L.larghezza / 2) / L.larghezza) * (L.lontano - 1))))
    return d.lontano[k(z) * L.lontano + k(x)] / 1e4
  }
  const [i, j] = [cerca(d.xe, x), cerca(d.zn, z)]
  const [u, v] = [(x - d.xe[i]) / (d.xe[i + 1] - d.xe[i]), (z - d.zn[j]) / (d.zn[j + 1] - d.zn[j])]
  const p = (a: number, b: number) => d.h[b * n + a] / 1e4
  return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v
}

function griglia(xs: ArrayLike<number>, zs: ArrayLike<number>, h: Uint16Array, uv: (x: number, z: number) => [number, number]) {
  const [n, m] = [xs.length, zs.length]
  const pos = new Float32Array(n * m * 3)
  const q = new Float32Array(n * m * 2)
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i
      pos.set([xs[i], h[k] / 1e4, zs[j]], k * 3)
      q.set(uv(xs[i], zs[j]), k * 2)
    }
  const idx = new Uint32Array((n - 1) * (m - 1) * 6)
  let c = 0
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [j * n + i, (j + 1) * n + i]
      idx[c++] = a
      idx[c++] = b
      idx[c++] = a + 1
      idx[c++] = a + 1
      idx[c++] = b
      idx[c++] = b + 1
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(q, 2))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.computeVertexNormals()
  return g
}

/** Un rumore fine per la roccia vista da vicino. */
function grana() {
  const n = 256
  const v = new Float32Array(n * n)
  for (const [passo, forza] of [[32, 0.3], [16, 0.25], [8, 0.2], [4, 0.15], [2, 0.1]]) {
    const m = n / passo
    const a = Float32Array.from({ length: m * m }, () => Math.random() - 0.5)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const [i, j, u, w] = [Math.floor(x / passo), Math.floor(y / passo), (x % passo) / passo, (y % passo) / passo]
        const p = (q: number, r: number) => a[((j + r) % m) * m + ((i + q) % m)]
        v[y * n + x] += forza * ((p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - w) + (p(0, 1) * (1 - u) + p(1, 1) * u) * w)
      }
  }
  const t = new THREE.DataTexture(Uint8Array.from({ length: n * n * 4 }, (_, i) => (i % 4 === 3 ? 255 : 128 + v[i >> 2] * 230)), n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

/** Il cartello con la foto: una stampa bianca con la punta in basso. */
function stampa(f: FotoAppesa) {
  const t = document.createElement('canvas')
  t.width = 200
  t.height = 256
  const c = t.getContext('2d')!
  c.fillStyle = '#fdfaf3'
  c.beginPath()
  c.roundRect(4, 4, 192, 218, 14)
  c.fill()
  c.beginPath()
  c.moveTo(82, 220)
  c.lineTo(100, 254)
  c.lineTo(118, 220)
  c.fill()
  c.fillStyle = '#c9d3ea'
  c.fillRect(16, 16, 168, 168)
  if (f.altre) {
    c.fillStyle = '#4a4660'
    c.font = '700 24px sans-serif'
    c.textAlign = 'right'
    c.fillText(`+${f.altre}`, 182, 211)
  }
  const tx = new THREE.CanvasTexture(t)
  tx.colorSpace = THREE.SRGBColorSpace
  const img = new Image()
  img.onload = () => {
    const l = Math.min(img.width, img.height)
    c.drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 16, 16, 168, 168)
    tx.needsUpdate = true
  }
  img.src = f.immagine
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, sizeAttenuation: false, toneMapped: false, alphaTest: 0.3 }))
  s.center.set(0.5, 0)
  s.scale.set(0.047, 0.06, 1)
  return s
}

/** Un tondo morbido o netto, per i pallini e per il segnale. */
function tondo(disegna: (c: CanvasRenderingContext2D) => void) {
  const t = document.createElement('canvas')
  t.width = t.height = 128
  disegna(t.getContext('2d')!)
  const tx = new THREE.CanvasTexture(t)
  tx.colorSpace = THREE.SRGBColorSpace
  return tx
}
const cerchio = (c: CanvasRenderingContext2D, r: number, colore: string) => {
  c.fillStyle = colore
  c.beginPath()
  c.arc(64, 64, r, 0, 7)
  c.fill()
}

export interface Comandi {
  doveSono: () => void
  intera: () => void
  scegli: (i: number | null) => void
  chiudi: () => void
}

/** Monta il Cervino dentro `casa`. Se il telefono non ha il 3D lancia un errore: ci pensa chi chiama. */
export function montaMontagna(casa: HTMLElement, d: Dati, o: Opzioni): Comandi {
  const fatti = o.passi.length
  const r = new THREE.WebGLRenderer({ antialias: true })
  let nitido = Math.min(2, devicePixelRatio)
  r.setPixelRatio(nitido)
  r.shadowMap.enabled = true
  r.shadowMap.autoUpdate = false // il sole sta fermo: le ombre si calcolano una volta sola
  r.toneMapping = THREE.ACESFilmicToneMapping
  r.domElement.className = 'absolute inset-0 block size-full touch-none'
  casa.prepend(r.domElement)

  const luce = LUCI[o.momento]
  r.toneMappingExposure = luce.esposizione
  const scena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(40, 1, 0.04, 90)
  const versoSole = new THREE.Vector3(...luce.da).normalize()
  const sole = new THREE.DirectionalLight(luce.sole, luce.forza)
  sole.target.position.set(1.5, 2.8, -0.6)
  sole.position.copy(sole.target.position).addScaledVector(versoSole, 14)
  sole.castShadow = true
  sole.shadow.mapSize.setScalar(Math.min(4096, r.capabilities.maxTextureSize))
  Object.assign(sole.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 26 })
  sole.shadow.bias = -0.0008
  sole.shadow.normalBias = 0.012
  scena.add(sole, sole.target, new THREE.HemisphereLight(luce.alto, luce.terra, luce.ambiente))

  /* ---------- il terreno ---------- */
  const comuni = {
    uSole: { value: versoSole },
    uOrizzonte: { value: new THREE.Color(luce.orizzonte) },
    uAlone: { value: new THREE.Color(luce.alone) },
    uZenit: { value: new THREE.Color(luce.zenit) },
    uFoschia: { value: luce.foschia },
  }
  const carta = (b: ImageBitmap, colore = true) => {
    const t = new THREE.Texture(b)
    t.flipY = false
    t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy())
    t.needsUpdate = true
    return t
  }
  const altre = [carta(d.foto.cima), carta(d.foto.rilievo, false), grana()]
  const terreno = (map: THREE.Texture, vicino: boolean) => {
    const m = new THREE.MeshLambertMaterial({ map })
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, comuni, vicino && { uCima: { value: altre[0] }, uRilievo: { value: altre[1] }, uGrana: { value: altre[2] } })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform vec3 uSole, uOrizzonte, uAlone; uniform float uFoschia;${vicino ? 'uniform sampler2D uCima, uRilievo, uGrana;' : ''}`)
        .replace(
          '#include <map_fragment>',
          vicino
            ? `vec2 uvC = (vP.xz + vec2(1.55, 2.0)) / 4.0;
               vec2 orlo = smoothstep(vec2(0.0), vec2(0.06), uvC) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uvC);
               float dentro = orlo.x * orlo.y;
               vec3 foto = texture2D(map, vMapUv).rgb;
               if (dentro > 0.0) foto = mix(foto, texture2D(uCima, uvC).rgb, dentro);
               float dist = length(cameraPosition - vP);
               vec3 pesi = pow(abs(normalize(cross(dFdx(vP), dFdy(vP)))), vec3(4.0)); pesi /= pesi.x + pesi.y + pesi.z;
               float g = 0.0;
               for (int i = 0; i < 2; i++) { vec3 q = vP * (i == 0 ? 7.0 : 31.0); g += (texture2D(uGrana, q.zy).r * pesi.x + texture2D(uGrana, q.xz).r * pesi.y + texture2D(uGrana, q.xy).r * pesi.z - 0.5) * (i == 0 ? 0.7 : 1.0); }
               foto *= 1.0 + g * 0.9 * smoothstep(5.0, 0.8, dist);
               diffuseColor.rgb *= foto;`
            : 'diffuseColor.rgb *= texture2D(map, vMapUv).rgb;',
        )
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>${vicino ? '\nif (dentro > 0.0) normal = normalize(mix(normal, normalize((viewMatrix * vec4(texture2D(uRilievo, uvC).rgb * 2.0 - 1.0, 0.0)).xyz), dentro));' : ''}`)
        .replace(
          '#include <opaque_fragment>',
          `#include <opaque_fragment>
           vec3 vista = vP - cameraPosition; float lungo = length(vista); vista /= lungo;
           float aria = 1.0 - exp(-lungo * uFoschia * (0.55 + 1.3 * exp(-max(vP.y - 1.4, 0.0) * 1.5)));
           aria = max(aria, smoothstep(17.0, 21.3, length(vP.xz)));
           gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uOrizzonte, uAlone, 0.55 * pow(max(dot(vista, uSole), 0.0), 6.0)), aria);`,
        )
    }
    m.customProgramCacheKey = () => (vicino ? 'vicino' : 'lontano')
    return m
  }
  // la foto vicina copre 10×9 km: dal bordo ovest-nord
  const vicino = new THREE.Mesh(griglia(d.xe, d.zn, d.h, (x, z) => [(x + 4.048) / 10, (z + 5.326) / 9]), terreno(carta(d.foto.vicino), true))
  vicino.castShadow = vicino.receiveShadow = true
  const assi = Float32Array.from({ length: L.lontano }, (_, i) => (i / (L.lontano - 1) - 0.5) * L.larghezza)
  const attorno = new THREE.Mesh(griglia(assi, assi, d.lontano, (x, z) => [(x + 22.048) / 44, (z + 22.026) / 44]), terreno(carta(d.foto.lontano), false))
  scena.add(vicino, attorno)

  /* ---------- il cielo ---------- */
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(80, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: comuni,
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uSole, uOrizzonte, uAlone, uZenit;
        void main() {
          vec3 v = normalize(vD); float s = max(dot(v, uSole), 0.0);
          vec3 basso = mix(uOrizzonte, uAlone, 0.55 * pow(s, 6.0));
          vec3 c = mix(basso, uZenit, pow(smoothstep(-0.02, 0.6, v.y), 0.55));
          c += uAlone * (0.35 * pow(s, 40.0) + 3.0 * smoothstep(0.99985, 0.99995, s));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  cielo.renderOrder = -2
  scena.add(cielo)
  if (o.momento === 'notte') {
    const p: number[] = []
    for (let i = 0; i < 1100; i++) {
      const [a, b] = [Math.random() * 6.283, Math.asin(Math.random())]
      p.push(Math.cos(a) * Math.cos(b) * 78, Math.sin(b) * 78, Math.sin(a) * Math.cos(b) * 78)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    const stelle = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe8ff', size: 1.7 * nitido, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false }))
    stelle.renderOrder = -1
    cielo.add(stelle)
  }

  /* ---------- il sentiero ---------- */
  const sopra = (p: V3, su: number) => new THREE.Vector3(p[0], Math.max(p[1], quota(d, p[0], p[2])) + su, p[2])
  const linea = Array.from({ length: PUNTI }, (_, i) => sopra(sentiero(i), 0.02))
  const nastro = (colore: string, largo: number, opaco: number, luminoso = 1) => {
    const g = new LineGeometry()
    g.setPositions(linea.flatMap((p) => p.toArray()))
    const m = new LineMaterial({ linewidth: largo, transparent: true, opacity: opaco, toneMapped: false, depthWrite: false })
    m.color.set(colore).multiplyScalar(luminoso)
    const l = new Line2(g, m)
    l.frustumCulled = false
    scena.add(l)
    return l
  }
  nastro('#ffffff', 2.6, 0.75)
  const alone = nastro('#ff7a1c', 11, 0.3)
  const accesa = nastro('#ff9a2e', 4.5, 1)

  const passo3D = (n: number, su = 0.022) => sopra(sentiero(indiceDelPasso(n)), su)
  const dove = o.passi.map((_, i) => passo3D(i + 1))
  const gp = new THREE.BufferGeometry().setFromPoints(dove.length ? dove : [new THREE.Vector3()])
  gp.setAttribute('color', new THREE.Float32BufferAttribute((dove.length ? o.passi : (['corsa'] as const)).flatMap((t) => new THREE.Color(t === 'corsa' ? '#ff3d0a' : '#1f7bff').toArray()), 3))
  const biglia = tondo((c) => {
    cerchio(c, 60, '#ffffff')
  })
  const dentro = tondo((c) => cerchio(c, 40, '#ffffff'))
  const puntini = (map: THREE.Texture, colorati: boolean) => {
    const p = new THREE.Points(gp, new THREE.PointsMaterial({ size: 13 * nitido, sizeAttenuation: false, map, vertexColors: colorati, transparent: true, alphaTest: 0.4, toneMapped: false, depthWrite: false }))
    p.frustumCulled = false
    scena.add(p)
    return p
  }
  puntini(biglia, false)
  puntini(dentro, true)

  const spritino = (map: THREE.Texture, scala: number) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, sizeAttenuation: false, toneMapped: false, depthWrite: false, transparent: true }))
    s.scale.setScalar(scala)
    scena.add(s)
    return s
  }
  const segno = spritino(
    tondo((c) => {
      c.strokeStyle = '#fff'
      c.lineWidth = 14
      c.beginPath()
      c.arc(64, 64, 52, 0, 7)
      c.stroke()
    }),
    0.028,
  )
  segno.visible = false
  // tu: un punto che pulsa e un filo di luce che si vede da lontano
  const onda = spritino(
    tondo((c) => {
      const g = c.createRadialGradient(64, 64, 8, 64, 64, 62)
      g.addColorStop(0, 'rgb(255 170 60 / 0.95)')
      g.addColorStop(1, 'rgb(255 120 20 / 0)')
      cerchio(c, 62, g as unknown as string)
    }),
    0.05,
  )
  const io = spritino(
    tondo((c) => {
      cerchio(c, 58, '#ffffff')
      cerchio(c, 42, '#ff7a1c')
    }),
    0.019,
  )
  io.renderOrder = 3 // davanti alla foto dello stesso giorno
  const raggio = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.7, 8, 1, true).translate(0, 0.35, 0),
    new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float a; void main() { a = 1.0 - uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float a; void main() { gl_FragColor = vec4(1.0, 0.72, 0.36, a * a * 0.85); }' }),
  )
  scena.add(raggio)

  const foto = o.foto.map((f) => {
    const s = stampa(f)
    s.position.copy(passo3D(f.passo, 0.03))
    scena.add(s)
    return { f, s, p: s.position }
  })

  /* ---------- la camera: un dito gira, due ingrandiscono e spostano ---------- */
  interface Vista {
    x: number
    y: number
    z: number
    a: number
    el: number
    d: number
  }
  let qui = Math.min(o.da, fatti)
  /** Da dove guardarti: con la cima alle tue spalle. */
  const daTe = (n: number): Vista => {
    const p = passo3D(n, 0)
    const lontano = Math.hypot(p.x, p.z)
    const verso = Math.atan2(p.z, p.x)
    const k = Math.min(1, lontano / 1.5)
    // vicino alla cima conta di più il lato da cui è più bello: nord-est
    const a = Math.atan2(Math.sin(verso) * k + Math.sin(-0.62) * (1 - k * 0.6), Math.cos(verso) * k + Math.cos(-0.62) * (1 - k * 0.6))
    // dalla valle si guarda in su, verso la cima
    const v = Math.min(1, lontano / 5.5)
    return { x: p.x * (1 - v * 0.12), y: p.y + 0.28 + v * 0.1, z: p.z * (1 - v * 0.12), a, el: 0.17 - v * 0.07, d: 2.5 + v * 0.5 }
  }
  const TUTTA: Vista = { x: 0.75, y: 3.3, z: -0.35, a: -0.6, el: 0.1, d: 6.6 }
  const meta: Vista = daTe(qui)
  const ora: Vista = o.calmo ? { ...meta } : { ...TUTTA, a: TUTTA.a - 1.1, el: 0.3, d: 15 }
  let libera = false
  const terra = (x: number, z: number) => quota(d, x, z)
  const guarda = () => {
    const c = Math.cos(ora.el) * ora.d
    camera.position.set(ora.x + Math.cos(ora.a) * c, ora.y + Math.sin(ora.el) * ora.d, ora.z + Math.sin(ora.a) * c)
    camera.position.y = Math.max(camera.position.y, terra(camera.position.x, camera.position.z) + 0.09)
    camera.lookAt(ora.x, ora.y, ora.z)
    cielo.position.copy(camera.position)
  }
  const limita = () => {
    meta.d = Math.min(16, Math.max(0.55, meta.d))
    meta.el = Math.min(1.35, Math.max(-0.12, meta.el))
    meta.x = Math.min(5.5, Math.max(-3.5, meta.x))
    meta.z = Math.min(3.2, Math.max(-4.8, meta.z))
  }

  const dita = new Map<number, { x: number; y: number }>()
  let mosso = 0
  let inizio = 0
  let slancio = 0
  let due: { d: number; x: number; y: number } | null = null
  const tela = r.domElement
  const coppia = () => {
    const [a, b] = [...dita.values()]
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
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
    due = dita.size === 2 ? coppia() : null
    slancio = 0
  }
  const sposta = (dx: number, dy: number) => {
    const k = (ora.d * 0.73) / casa.clientHeight
    const [s, c] = [Math.sin(ora.a), Math.cos(ora.a)]
    meta.x += (s * dx - c * dy) * k
    meta.z += (-c * dx - s * dy) * k
    limita()
    meta.y += (terra(meta.x, meta.z) + 0.2 - meta.y) * 0.35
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
      slancio = dx * 0.0052
      meta.a += slancio
      meta.el += dy * 0.004
    } else if (due) {
      const n = coppia()
      meta.d *= due.d / Math.max(1, n.d)
      sposta(n.x - due.x, n.y - due.y)
      due = n
    }
    limita()
  }
  const punto = new THREE.Vector3()
  /** Dove cade un punto sullo schermo; null se c'è una montagna davanti. */
  const schermo = (p: THREE.Vector3): { x: number; y: number } | null => {
    punto.copy(p).project(camera)
    if (punto.z > 1 || Math.abs(punto.x) > 1.3 || Math.abs(punto.y) > 1.3) return null
    for (let i = 1; i < 36; i++) {
      const t = (i / 36) ** 1.5 * 0.985 // più fitto vicino al punto
      const [x, y, z] = [p.x + (camera.position.x - p.x) * t, p.y + (camera.position.y - p.y) * t, p.z + (camera.position.z - p.z) * t]
      if (terra(x, z) > y + 0.004) return null
    }
    return { x: ((punto.x + 1) / 2) * casa.clientWidth, y: ((1 - punto.y) / 2) * casa.clientHeight }
  }
  const tocca = (e: PointerEvent) => {
    const b = casa.getBoundingClientRect()
    const [x, y] = [e.clientX - b.left, e.clientY - b.top]
    const vicinoA = <T,>(l: { p: THREE.Vector3; v: T }[], raggio: number, su = 0) =>
      l
        .flatMap(({ p, v }) => {
          const s = schermo(p)
          const dd = s ? Math.hypot(s.x - x, s.y - su - y) : Infinity
          return dd < raggio ? [{ d: dd, v }] : []
        })
        .sort((m, n) => m.d - n.d)[0]
    const f = vicinoA(foto.map((z) => ({ p: z.p, v: z.f.id })), 34, 38)
    if (f) return o.onFoto(f.v)
    const p = vicinoA(dove.slice(0, Math.floor(qui)).map((z, i) => ({ p: z, v: i })), 26)
    o.onPasso(p ? p.v : null)
  }
  const su = (e: PointerEvent) => {
    if (!dita.delete(e.pointerId)) return
    due = null
    if (mosso < 8 && e.type === 'pointerup' && e.timeStamp - inizio < 600) tocca(e)
  }
  const rotella = (e: WheelEvent) => {
    e.preventDefault()
    libera = true
    meta.d *= Math.exp(e.deltaY * 0.0012)
    limita()
  }
  const tasti = (e: KeyboardEvent) => {
    const m: Record<string, () => void> = { ArrowLeft: () => (meta.a -= 0.2), ArrowRight: () => (meta.a += 0.2), ArrowUp: () => (meta.el += 0.1), ArrowDown: () => (meta.el -= 0.1), '+': () => (meta.d *= 0.85), '-': () => (meta.d *= 1.18) }
    if (!m[e.key]) return
    e.preventDefault()
    libera = true
    m[e.key]()
    limita()
  }
  tela.tabIndex = 0
  tela.setAttribute('role', 'img')
  tela.setAttribute('aria-label', `Il Cervino in 3D: ${fatti} passi su ${PASSI}. Con le frecce giri, con più e meno ingrandisci.`)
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
    // in basso c'è il cartello: il centro sta un po' più su
    camera.setViewOffset(w, h, 0, h * 0.07, w, h)
  }
  const occhio = new ResizeObserver(misura)
  occhio.observe(casa)
  misura()

  /* ---------- il giro dei fotogrammi ---------- */
  const partenza = qui
  const attesa = o.calmo ? 0 : 3.2
  const durata = Math.min(7, 1.2 + (fatti - partenza) * 0.5)
  let arrivato = false
  let t0 = 0
  let prima = 0
  let lenti = 0
  let contati = 0
  let giro = 0
  const punti = CAMPI.slice(1).map((c) => (c.a === PASSI ? new THREE.Vector3(CIMA[0], CIMA[1] + 0.03, CIMA[2]) : passo3D(c.a, 0.03)))

  const disegna = (ms: number) => {
    t0 ||= ms
    const t = (ms - t0) / 1000
    const dt = Math.min(0.1, (ms - (prima || ms)) / 1000)
    // se il telefono fatica, meno punti e più fluidità
    if (prima && t > 2 && contati < 60) {
      contati++
      if (ms - prima > 30) lenti++
      if (contati === 60) {
        if (lenti > 30 && nitido > 1) {
          nitido = Math.max(1, nitido - 0.5)
          r.setPixelRatio(nitido)
          misura()
          contati = lenti = 0
        }
      }
    }
    prima = ms

    const k = o.calmo ? 1 : Math.min(1, Math.max(0, (t - attesa) / durata))
    if (!arrivato) {
      qui = partenza + (fatti - partenza) * (k * k * (3 - 2 * k))
      if (!libera) Object.assign(meta, daTe(qui))
      const i = indiceDelPasso(qui)
      for (const l of [accesa, alone]) {
        l.geometry.instanceCount = Math.floor(i)
        l.visible = i >= 1
      }
      gp.setDrawRange(0, Math.floor(qui))
      const p = passo3D(qui)
      for (const s of [io, onda, raggio]) s.position.copy(p)
      if (k >= 1) {
        arrivato = true
        o.onArrivato()
      }
    }
    const battito = o.calmo ? 0.5 : (t * 0.7) % 1
    onda.scale.setScalar(0.03 + battito * 0.06)
    onda.material.opacity = 1 - battito

    if (!dita.size && Math.abs(slancio) > 0.0002) {
      meta.a += slancio
      slancio *= 0.94
    }
    const segue = o.calmo ? 1 : 1 - Math.exp(-dt * (libera ? 10 : 1.5))
    for (const c of ['x', 'y', 'z', 'a', 'el', 'd'] as const) ora[c] += (meta[c] - ora[c]) * segue
    guarda()
    const grande = Math.min(1, Math.max(0.55, 3.2 / ora.d))
    for (const f of foto) f.s.scale.set(0.047 * grande, 0.06 * grande, 1)
    r.render(scena, camera)

    giro++
    punti.forEach((p, i) => {
      const el = o.cartelli[i]
      if (!el) return
      // se è coperto si guarda ogni tanto, la posizione sempre
      if (giro % 8 === i) {
        const s = schermo(p)
        el.style.opacity = s && s.y > 160 ? '1' : '0' // sotto i tasti in alto non si leggerebbe
      }
      punto.copy(p).project(camera)
      el.style.transform = `translate(${(((punto.x + 1) / 2) * casa.clientWidth).toFixed(1)}px, ${(((1 - punto.y) / 2) * casa.clientHeight).toFixed(1)}px) translate(-50%, -100%)`
    })
  }
  guarda()
  r.shadowMap.needsUpdate = true
  r.setAnimationLoop(disegna)

  const vola = (v: Vista) => {
    // il giro più corto
    const giri = Math.round((ora.a - v.a) / (Math.PI * 2))
    Object.assign(meta, v, { a: v.a + giri * Math.PI * 2 })
    slancio = 0
    libera = false
  }
  return {
    doveSono: () => vola(daTe(qui)),
    intera: () => {
      vola(TUTTA)
      if (!arrivato) libera = true
    },
    scegli(i) {
      segno.visible = i !== null
      if (i !== null) segno.position.copy(dove[i])
    },
    chiudi() {
      r.setAnimationLoop(null)
      occhio.disconnect()
      scena.traverse((x) => {
        const { geometry, material } = x as Partial<THREE.Mesh>
        geometry?.dispose()
        const m = material as (THREE.Material & { map?: THREE.Texture | null }) | undefined
        m?.map?.dispose()
        m?.dispose()
      })
      altre.forEach((t) => t.dispose())
      Object.values(d.foto).forEach((b) => b.close())
      sole.dispose()
      r.dispose()
      r.forceContextLoss()
      tela.remove()
    },
  }
}
