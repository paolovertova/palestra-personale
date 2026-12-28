import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { CIELI, type Momento } from '../scene/Scene'

/** Il paesino in cima a Oggi, in 3D. Finché non è pronto (o se il 3D non c'è) resta il disegno sotto. */
export function Paese3D({ momento, mese, giorno }: { momento: Momento; mese: number; giorno: number }) {
  const casa = useRef<HTMLDivElement>(null)
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    let smonta: (() => void) | undefined
    let via = false
    import('./scenaPaese')
      .then(({ montaPaese }) => {
        if (via || !casa.current) return
        smonta = montaPaese(casa.current, { momento, mese, giorno, calmo: matchMedia('(prefers-reduced-motion: reduce)').matches })
        setPronto(true)
      })
      .catch(() => {})
    return () => {
      via = true
      smonta?.()
      setPronto(false)
    }
  }, [momento, mese, giorno])
  return <div ref={casa} aria-hidden="true" className={clsx('absolute inset-0 transition-opacity duration-700', !pronto && 'pointer-events-none opacity-0')} style={{ background: `linear-gradient(180deg, ${CIELI[momento].cielo.join(', ')} 72%)` }} />
}
