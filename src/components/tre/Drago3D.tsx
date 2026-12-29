import clsx from 'clsx'
import { useEffect, useRef, useState, type RefObject } from 'react'
import type { ScenaDrago } from './scenaDrago'

/** Il drago in 3D. Si scarica da solo; se il telefono non fa il 3D non compare e `onErrore` avvisa. */
export function Drago3D({ eta, forza, forma, dorme, scena, onErrore, className }: { eta: number; forza: number; forma: number; dorme: boolean; scena: RefObject<ScenaDrago | null>; onErrore?: () => void; className?: string }) {
  const casa = useRef<HTMLDivElement>(null)
  const [pronto, setPronto] = useState(false)
  const sonno = useRef(dorme)
  const guasto = useRef(onErrore)
  useEffect(() => {
    guasto.current = onErrore
  }, [onErrore])
  useEffect(() => {
    let via = false
    import('./scenaDrago')
      .then((m) => {
        if (via || !casa.current) return
        scena.current = m.montaDrago(casa.current, { eta, forza, forma, calmo: matchMedia('(prefers-reduced-motion: reduce)').matches })
        scena.current.sonno(sonno.current)
        setPronto(true)
      })
      .catch(() => guasto.current?.())
    return () => {
      via = true
      scena.current?.smonta()
      scena.current = null
      setPronto(false)
    }
  }, [eta, forza, forma, scena])
  useEffect(() => {
    sonno.current = dorme
    scena.current?.sonno(dorme)
  }, [dorme, scena])
  return <div ref={casa} aria-hidden="true" className={clsx('transition-opacity duration-500', !pronto && 'opacity-0', className)} />
}
