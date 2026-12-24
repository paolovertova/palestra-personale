import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

/** Vero se il telefono non ha chiesto meno movimento (e il browser sa animare). */
export const siMuove = () => typeof Element.prototype.animate === 'function' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Il riquadro entra salendo la prima volta che si vede: subito se è già sullo schermo, altrimenti quando ci arrivi scorrendo. */
export function usaEntrata<T extends HTMLElement>(ref: RefObject<T | null>) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !siMuove() || typeof IntersectionObserver !== 'function') return
    const entra = (ritardo: number) =>
      el.animate([{ opacity: 0, transform: 'translateY(26px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: ritardo, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' })
    const alto = el.getBoundingClientRect().top
    if (alto < window.innerHeight) {
      if (alto > -200) entra(Math.max(0, alto / window.innerHeight) * 260)
      return
    }
    const o = new IntersectionObserver(([v]) => {
      if (!v.isIntersecting) return
      o.disconnect()
      entra(0)
    })
    o.observe(el)
    return () => o.disconnect()
  }, [ref])
}

/** Le animazioni che girano di continuo si fermano quando il disegno esce dallo schermo: così non consumano batteria. */
export function usaVisibile<T extends Element>(ref: RefObject<T | null>) {
  const [visibile, setVisibile] = useState(true)
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver !== 'function') return
    const o = new IntersectionObserver(([v]) => setVisibile(v.isIntersecting))
    o.observe(ref.current)
    return () => o.disconnect()
  }, [ref])
  return visibile
}

/** Un numero che conta fino al suo valore. */
export function usaConteggio(valore: number, durata = 800) {
  const [n, setN] = useState(valore)
  const da = useRef(0)
  useLayoutEffect(() => {
    if (!siMuove() || da.current === valore) {
      da.current = valore
      setN(valore)
      return
    }
    const partenza = da.current
    let inizio = 0
    let id = 0
    const passo = (t: number) => {
      inizio ||= t
      const q = Math.min(1, (t - inizio) / durata)
      da.current = q === 1 ? valore : partenza + (valore - partenza) * (1 - (1 - q) ** 3)
      setN(da.current)
      if (q < 1) id = requestAnimationFrame(passo)
    }
    setN(partenza)
    id = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(id)
  }, [valore, durata])
  return n
}
