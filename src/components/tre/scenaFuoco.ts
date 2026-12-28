import * as THREE from 'three'

/** Il falò in 3D: un pezzo di prato nella notte. `livello` va da 0 (brace) a 6 (falò enorme). Lancia un errore se non c'è il 3D. */
export function accendi(casa: HTMLElement, livello: number, calmo: boolean): () => void {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  r.setPixelRatio(Math.min(2, devicePixelRatio))
  const tela = r.domElement
  tela.className = 'absolute inset-0 block size-full touch-pan-y cursor-grab'
  casa.append(tela)
  const scena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40)
  const mondo = new THREE.Group()
  scena.add(mondo, new THREE.HemisphereLight('#7f9cff', '#2a2350', 1.5))
  const luna = new THREE.DirectionalLight('#a9bdff', 1.1)
  luna.position.set(-4, 6, -3)
  scena.add(luna)
  const grande = [0, 0.72, 0.92, 1.12, 1.32, 1.55, 1.85][livello]
  const bagliore = new THREE.PointLight('#ff8a35', 0, 9, 1.6)
  bagliore.position.y = 0.7
  mondo.add(bagliore)

  const mat = (color: string, x: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x })
  const metti = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, ry = 0) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(x, y, z)
    o.rotation.y = ry
    mondo.add(o)
    return o
  }
  const caso = (n: number) => {
    const v = Math.sin(n * 91.7 + 4.1) * 43758.5
    return v - Math.floor(v)
  }

  // l'isola
  metti(new THREE.CylinderGeometry(2.05, 1.9, 0.22, 26), mat('#4f9a52'), 0, -0.11)
  metti(new THREE.CylinderGeometry(1.9, 0.5, 1.1, 13), mat('#6b4a4a'), 0, -0.76)
  metti(new THREE.CylinderGeometry(0.85, 0.9, 0.05, 20), mat('#5c4636'), 0, 0.02)
  // i sassi attorno
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2
    const s = metti(new THREE.DodecahedronGeometry(0.15 + caso(i) * 0.05), mat('#8f8cab'), Math.cos(a) * 0.82, 0.07, Math.sin(a) * 0.82, i)
    s.scale.y = 0.75
  }
  // la legna: più giorni, più ceppi
  const legno = mat('#7d4d2e')
  const taglio = mat('#d9a066')
  const ceppi = 4 + livello
  for (let i = 0; i < ceppi; i++) {
    const a = (i / ceppi) * Math.PI * 2 + 0.3
    const g = new THREE.Group()
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.85, 8), legno)
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 8), taglio)
    t.position.y = -0.43
    g.add(l, t)
    g.position.set(Math.cos(a) * 0.27, 0.27, Math.sin(a) * 0.27)
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.cos(a) * 0.95, 0.85, -Math.sin(a) * 0.95).normalize())
    mondo.add(g)
  }
  metti(new THREE.SphereGeometry(0.3, 12, 8).scale(1, 0.4, 1), new THREE.MeshBasicMaterial({ color: livello ? '#ff7a2a' : '#a8432a' }), 0, 0.08)
  // il bosco cresce insieme al fuoco
  const chioma = mat('#2f7d58')
  const tronco = mat('#6a4632')
  for (let i = 0; i < 3 + livello; i++) {
    const a = i * 2.4 + 0.9
    const d = 1.5 + caso(i + 20) * 0.28
    const s = 0.75 + caso(i + 40) * 0.5
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]
    metti(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 5), tronco, x, 0.1, z)
    ;[[0.26, 0.42, 0.36], [0.2, 0.36, 0.6], [0.13, 0.3, 0.8]].forEach(([q, h, y]) => metti(new THREE.ConeGeometry(q * s, h * s, 7), chioma, x, y * s + 0.04, z, i))
  }
  // un tronco per sedersi
  const panca = metti(new THREE.CylinderGeometry(0.13, 0.13, 0.8, 9).rotateZ(Math.PI / 2), legno, 0.85, 0.13, 1.05, 0.7)
  panca.updateMatrix()

  // le fiamme: più lingue, ognuna con cuore giallo e orlo rosso
  const tempo = { value: 0 }
  const lingua = (raggio: number, alta: number, x: number, z: number, fase: number, colori: [string, string, string], forte: number) => {
    const profilo = Array.from({ length: 22 }, (_, i) => {
      const t = i / 21
      return new THREE.Vector2(raggio * Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 - t * 0.35) + 0.001, t * alta)
    })
    const o = new THREE.Mesh(
      new THREE.LatheGeometry(profilo, 28),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { t: tempo, h: { value: alta }, f: { value: fase }, a: { value: new THREE.Color(colori[0]) }, b: { value: new THREE.Color(colori[1]) }, c: { value: new THREE.Color(colori[2]) }, forte: { value: forte * (1.1 - livello * 0.085) } },
        vertexShader: `uniform float t, h, f; varying float k; varying float lato;
          void main() {
            k = position.y / h; vec3 p = position; float s = k * k;
            p.x += (sin(t * 4.1 + k * 5.0 + f) * 0.16 + sin(t * 7.3 + k * 9.0 + f * 2.0) * 0.07) * s * h;
            p.z += (cos(t * 3.7 + k * 4.6 + f) * 0.14 + sin(t * 6.1 + k * 8.0 + f) * 0.06) * s * h;
            p.xz *= 1.0 + 0.13 * sin(t * 8.0 - k * 11.0 + f + atan(position.z, position.x) * 3.0);
            p.y *= 1.0 + 0.1 * sin(t * 5.2 + f);
            vec4 q = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * normal);
            lato = abs(dot(n, normalize(-q.xyz))); gl_Position = projectionMatrix * q;
          }`,
        fragmentShader: `uniform vec3 a, b, c; uniform float forte; varying float k; varying float lato;
          void main() {
            float cuore = smoothstep(0.15, 0.95, lato) * (1.0 - k * 0.85);
            vec3 col = mix(c, b, smoothstep(0.0, 0.45, cuore)); col = mix(col, a, smoothstep(0.4, 0.95, cuore));
            float al = smoothstep(0.02, 0.4, lato) * (1.0 - smoothstep(0.55, 1.0, k)) * smoothstep(0.0, 0.08, k) * forte;
            gl_FragColor = vec4(col * al, al);
            #include <colorspace_fragment>
          }`,
      }),
    )
    o.position.set(x * grande, 0.1, z * grande)
    mondo.add(o)
  }
  // dai 60 giorni il cuore diventa azzurro, come il fuoco più caldo
  const caldo: [string, string, string] = livello === 6 ? ['#bfe9ff', '#ffa53a', '#ff3a10'] : ['#ffe9a0', '#ff9a2a', '#f03408']
  if (livello) {
    lingua(0.4 * grande, 1.55 * grande, 0, 0, 0, caldo, 0.8)
    lingua(0.23 * grande, 1.0 * grande, 0, 0, 2, ['#ffffff', '#ffdf70', '#ff9a2a'], 0.75)
    ;[[0.2, 0.1], [-0.18, 0.14], [0.02, -0.22], [0.17, -0.14], [-0.2, -0.1]].slice(0, 2 + Math.min(3, livello - 1)).forEach(([x, z], i) => lingua(0.22 * grande, (0.85 + caso(i) * 0.35) * grande, x, z, i * 1.7 + 1, caldo, 0.6))
  }

  // le scintille (o il fumo sottile della brace)
  const quante = livello ? 10 + livello * 9 : 7
  const scintille = new THREE.BufferGeometry()
  const pos = new Float32Array(quante * 3)
  scintille.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  mondo.add(new THREE.Points(scintille, new THREE.PointsMaterial({ color: livello ? '#ffc05a' : '#8a7f9c', size: livello ? 0.045 : 0.08, transparent: true, opacity: livello ? 0.95 : 0.35, blending: livello ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false })))

  /* un dito di lato lo gira, su e giù scorre la pagina */
  let giro = 0.4
  let slancio = 0
  let presa: number | null = null
  tela.addEventListener('pointerdown', (e) => {
    presa = e.clientX
    slancio = 0
    try {
      tela.setPointerCapture(e.pointerId)
    } catch {
      /* il dito si è già alzato */
    }
  })
  tela.addEventListener('pointermove', (e) => {
    if (presa === null) return
    slancio = (e.clientX - presa) * 0.011
    giro += slancio
    presa = e.clientX
    if (calmo) disegna(0)
  })
  const lascia = () => (presa = null)
  tela.addEventListener('pointerup', lascia)
  tela.addEventListener('pointercancel', lascia)

  const disegna = (ms: number) => {
    const t = ms / 1000
    tempo.value = t
    if (presa === null && !calmo) {
      giro += slancio + 0.0022
      slancio *= 0.95
    }
    mondo.rotation.y = giro
    for (let i = 0; i < quante; i++) {
      const vita = (t * (0.22 + caso(i) * 0.25) + caso(i + 99)) % 1
      const a = caso(i + 7) * 6.28 + t * 0.7
      const largo = (0.08 + vita * 0.55) * (0.4 + grande * 0.5)
      pos.set([Math.cos(a) * largo, 0.25 + vita * (0.9 + 1.5 * grande), Math.sin(a) * largo], i * 3)
    }
    scintille.attributes.position.needsUpdate = true
    bagliore.intensity = livello ? (5 + grande * 8) * (0.88 + 0.12 * Math.sin(t * 11) * Math.sin(t * 7.3)) : 1
    r.render(scena, camera)
  }
  const misura = () => {
    const [w, h] = [casa.clientWidth, casa.clientHeight]
    if (!w || !h) return
    r.setSize(w, h, false)
    camera.aspect = w / h
    const d = 6.9 + grande * 0.95
    camera.position.set(0, d * 0.34, d)
    camera.lookAt(0, 0.1 + grande * 0.5, 0)
    // il falò sta a destra, i numeri a sinistra
    camera.setViewOffset(w, h, -w * 0.21, 0, w, h)
    if (calmo) disegna(900)
  }
  const occhio = new ResizeObserver(misura)
  occhio.observe(casa)
  // fuori dallo schermo si ferma
  const vista = new IntersectionObserver(([e]) => !calmo && r.setAnimationLoop(e.isIntersecting ? disegna : null))
  vista.observe(casa)
  misura()

  return () => {
    r.setAnimationLoop(null)
    occhio.disconnect()
    vista.disconnect()
    scena.traverse((x) => {
      const { geometry, material } = x as Partial<THREE.Mesh>
      geometry?.dispose()
      ;(material as THREE.Material | undefined)?.dispose()
    })
    r.dispose()
    r.forceContextLoss()
    tela.remove()
  }
}
