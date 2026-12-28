import * as THREE from 'three'

export const mat = (colore: string, altro: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: colore, flatShading: true, ...altro })
export const pezzo = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = true
  return o
}

/** Il corridore: gambe e braccia girano sull'anca e sulla spalla. Guarda verso +z. */
export function corridore() {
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

