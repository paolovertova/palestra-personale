import * as THREE from 'three'
import { creaDrago, type Aspetto } from './drago'

export interface ScenaDrago {
  /** Un salto di gioia con la giravolta. */
  gioia: () => void
  gira: (dx: number) => void
  sonno: (dorme: boolean) => void
  smonta: () => void
}

export function montaDrago(casa: HTMLElement, a: Omit<Aspetto, 'piccolo' | 'via'> & { calmo: boolean }): ScenaDrago {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  r.setPixelRatio(Math.min(2, devicePixelRatio))
  r.toneMapping = THREE.NeutralToneMapping
  r.domElement.style.cssText = 'display:block;width:100%;height:100%'
  casa.append(r.domElement)

  const scena = new THREE.Scene()
  scena.add(new THREE.HemisphereLight('#e6eeff', '#8f86a0', 1.7))
  const sole = new THREE.DirectionalLight('#fff1da', 3)
  sole.position.set(-2.4, 4, 3.2)
  const dietro = new THREE.DirectionalLight('#9cc4ff', 2)
  dietro.position.set(3, 2.5, -3)
  scena.add(sole, dietro)

  const drago = creaDrago({ ...a, piccolo: false })
  drago.muovi(0.6)
  scena.add(drago.g)
  const ombra = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){gl_FragColor=vec4(.02,.03,.1,.42*smoothstep(.5,.05,length(v)));}' }))
  ombra.scale.set(0.9 + a.eta * 0.5, 1, 0.6 + a.eta * 0.3)
  sole.castShadow = true
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  sole.shadow.mapSize.setScalar(1024)
  sole.shadow.normalBias = 0.02
  Object.assign(sole.shadow.camera, { left: -2.6, right: 2.6, top: 3, bottom: -2 })
  ombra.position.y = -0.28
  scena.add(ombra)

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40)
  const alto = 0.96 + a.eta * 0.3
  const lontano = 6.6 + a.eta * 1.7
  const misura = () => {
    const [w, h] = [casa.clientWidth || 1, casa.clientHeight || 1]
    r.setSize(w, h, false)
    camera.aspect = w / h
    const d = lontano * Math.max(1, 0.95 / camera.aspect)
    camera.position.set(0, alto + 0.25, d)
    camera.lookAt(0, alto, 0)
    camera.updateProjectionMatrix()
    r.render(scena, camera)
  }
  const guarda = new ResizeObserver(misura)
  guarda.observe(casa)
  misura()

  let giro = -0.12
  let voluto = giro
  let felice = 0
  let dorme = 0
  let vuoleDormire = 0
  let tempo = 0.6
  let prima = 0
  let id = 0
  const disegna = (dt: number) => {
    dorme += (vuoleDormire - dorme) * Math.min(1, dt * 2.5)
    felice = Math.max(0, felice - dt / 1.3)
    const f = 1 - felice
    tempo += dt * (1 - dorme * 0.6 + (felice > 0 ? 1.6 : 0))
    giro += (voluto - giro) * Math.min(1, dt * 7)
    drago.muovi(tempo, dorme, Math.sin(Math.PI * felice))
    drago.g.rotation.y = giro + (felice > 0 ? Math.PI * 2 * f * f * (3 - 2 * f) : 0)
    drago.g.position.y = felice > 0 ? Math.sin(Math.PI * f) * 0.28 : 0
    r.render(scena, camera)
  }
  // trenta disegni al secondo bastano, e la batteria ringrazia
  const passo = (ms: number) => {
    id = requestAnimationFrame(passo)
    if (ms - prima < 31 || document.hidden) return
    const dt = Math.min(0.08, (ms - prima) / 1000)
    prima = ms
    disegna(dt)
  }
  disegna(0)
  if (!a.calmo) id = requestAnimationFrame(passo)

  return {
    gioia: () => {
      if (!a.calmo && !felice) felice = 1
    },
    gira: (dx) => {
      voluto += dx * 0.011
      if (a.calmo) {
        giro = voluto
        disegna(0)
      }
    },
    sonno: (x) => {
      vuoleDormire = x ? 1 : 0
      if (a.calmo) {
        dorme = vuoleDormire
        disegna(0)
      }
    },
    smonta: () => {
      cancelAnimationFrame(id)
      guarda.disconnect()
      scena.traverse((o) => {
        const m = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>
        if (!m.isMesh) return
        m.geometry.dispose()
        m.material.map?.dispose()
        m.material.bumpMap?.dispose()
        m.material.dispose()
      })
      r.dispose()
      r.forceContextLoss()
      r.domElement.remove()
    },
  }
}
