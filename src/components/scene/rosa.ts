import { useLayoutEffect, type RefObject } from 'react'
import { ROSA } from '../../app/versione'

/** Un colore dei paesaggi in versione rosa: i blu diventano rosa, gli scuri si schiariscono; bianchi, ori e pelle restano quasi uguali. */
export function inRosa(hex: string): string {
  let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  // i verdi accesi (foglie, prati) restano verdi; quelli scuri degli sfondi diventano rosa come i blu
  if (g > r + 12 && g > b + 4) {
    if (g > 135) return hex
    ;[g, b] = [b * 0.6, g * 1.25]
  }
  const nuovo = [0.7 * r + 0.7 * b, 0.35 * r + 0.6 * g, 0.2 * g + 0.75 * b].map((v) => Math.min(255, v))
  const buio = 0.72 * (1 - (0.3 * nuovo[0] + 0.6 * nuovo[1] + 0.1 * nuovo[2]) / 255) ** 2
  return `#${nuovo.map((v, i) => Math.round(v + ([255, 130, 185][i] - v) * buio).toString(16).padStart(2, '0')).join('')}`
}

const COLORI = ['fill', 'stroke', 'stop-color']

/** Nella versione rosa ricolora il disegno, dopo ogni ridisegno (`gia` ricorda cosa ho già cambiato). */
const gia = new WeakMap<Element, Record<string, string>>()
export function usaRosa(ref: RefObject<SVGSVGElement | null>) {
  useLayoutEffect(() => {
    if (!ROSA || !ref.current) return
    for (const e of ref.current.querySelectorAll('[fill],[stroke],[stop-color]')) {
      const fatti = gia.get(e) ?? {}
      for (const c of COLORI) {
        let v = e.getAttribute(c)
        if (!v || v === fatti[c]) continue
        if (/^#[0-9a-f]{3}$/i.test(v)) v = `#${v.slice(1).replace(/./g, '$&$&')}`
        if (!/^#[0-9a-f]{6}$/i.test(v)) continue
        fatti[c] = inRosa(v)
        e.setAttribute(c, fatti[c])
      }
      gia.set(e, fatti)
    }
  })
}
