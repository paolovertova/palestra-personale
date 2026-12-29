import * as THREE from 'three'
import { creaDrago } from '../../src/components/tre/drago'

/* Zeus che dorme acciambellato: una foto trasparente per ogni trasformazione (node strumenti/riposo/scatta.cjs). */
const GIRI = 2.6 * Math.PI * 2
const via = (u: number, _s: number, dove: THREE.Vector3) => {
  const b = Math.PI / 2 - 0.92 - u * GIRI
  // la testa sta in piano, appoggiata sul primo giro; poi i giri scendono e si allargano
  const giu = Math.max(0, u - 0.07) / 0.93
  const raggio = 0.6 + 0.36 * Math.min(1, giu * 1.5) + 0.3 * Math.max(0, u - 0.86) * 7
  dove.set(Math.cos(b) * raggio * 1.15, 0.66 * Math.max(0, 1 - giu * 1.25) - 0.1 * Math.max(0, 1 - u / 0.05) * 0.6, Math.sin(b) * raggio * 0.9)
}
Object.assign(window, {
  fotografa: (forma: number) => {
    const [W, H] = [640, 400]
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    r.setSize(W * 2, H * 2)
    r.toneMapping = THREE.NeutralToneMapping
    r.shadowMap.enabled = true
    const scena = new THREE.Scene()
    scena.add(new THREE.HemisphereLight('#e6ebff', '#6a5fb0', 2.8))
    const luna = new THREE.DirectionalLight('#ffe9c4', 3.4)
    luna.position.set(0.8, 4.2, 4.4)
    luna.castShadow = true
    luna.shadow.mapSize.setScalar(2048)
    luna.shadow.normalBias = 0.02
    Object.assign(luna.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 })
    const dietro = new THREE.DirectionalLight('#9fb4ff', 4.5)
    dietro.position.set(-3, 2.5, -3)
    scena.add(luna, dietro)
    const drago = creaDrago({ eta: [0.05, 0.25, 0.5, 0.8, 1][forma], forza: 0.4, forma, piccolo: false, via })
    drago.muovi(0.9, 1)
    scena.add(drago.g)
    // gli occhi chiusi: una riga chiara all'ingiù
    const occhi: THREE.Object3D[] = []
    drago.g.traverse((o) => Math.abs(Math.abs(o.position.x) - 0.103) < 1e-6 && Math.abs(o.position.y - 0.082) < 1e-6 && occhi.push(o))
    for (const o of occhi) {
      const riga = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 10, 30, Math.PI * 0.8).rotateZ(Math.PI * 1.1), new THREE.MeshBasicMaterial({ color: forma === 4 ? '#6a4a1c' : '#ffe9c4' }))
      riga.position.copy(o.position).add(new THREE.Vector3(Math.sign(o.position.x) * 0.034, 0.02, 0.034))
      riga.rotation.copy(o.rotation)
      o.visible = false
      o.parent!.add(riga)
    }
    const camera = new THREE.PerspectiveCamera(22, W / H, 0.1, 30)
    camera.position.set(0.12, 2.3, 7.6)
    camera.lookAt(0.12, 0.62, 0)
    r.render(scena, camera)
    const t = document.createElement('canvas')
    t.width = W
    t.height = H
    const g = t.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(r.domElement, 0, 0, W, H)
    return t.toDataURL('image/webp', 0.86)
  },
})
