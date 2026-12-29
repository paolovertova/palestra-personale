import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useCompagno } from '../../hooks/useCompagno'
import { etaDi } from '../../lib/diario/compagno'
import { CIELI, type Momento } from '../scene/Scene'
import type { ScenaPaese } from './scenaPaese'

/** Il paesino in cima a Oggi, in 3D, dove vive il drago: toccandolo si apre la sua pagina. Finché non è pronto (o se il 3D non c'è) resta il disegno sotto. */
export function Paese3D({ momento, mese, giorno }: { momento: Momento; mese: number; giorno: number }) {
  const casa = useRef<HTMLDivElement>(null)
  const [scena, setScena] = useState<ScenaPaese | null>(null)
  const vai = useNavigate()
  const apri = useRef(vai)
  useEffect(() => {
    apri.current = vai
  }, [vai])
  useEffect(() => {
    let fatta: ScenaPaese | undefined
    let via = false
    import('./scenaPaese')
      .then(({ montaPaese }) => {
        if (via || !casa.current) return
        fatta = montaPaese(casa.current, { momento, mese, giorno, calmo: matchMedia('(prefers-reduced-motion: reduce)').matches, onDrago: () => void apri.current('/compagno') })
        setScena(fatta)
      })
      .catch(() => {})
    return () => {
      via = true
      fatta?.smonta()
      setScena(null)
    }
  }, [momento, mese, giorno])

  const c = useCompagno()
  const [eta, forza, forma, dorme] = c ? [etaDi(c.livello), Math.round(c.forza * 4) / 4, c.forma, c.dorme] : [-1, 0, 0, false]
  useEffect(() => {
    if (!scena || eta < 0) return
    // prima si vede il paese, un attimo dopo arriva lui
    const t = setTimeout(() => scena.drago({ eta, forza, forma }, dorme), 350)
    const salta = () => scena.gioia()
    window.addEventListener('festa', salta)
    window.addEventListener('scoppio', salta)
    return () => {
      clearTimeout(t)
      window.removeEventListener('festa', salta)
      window.removeEventListener('scoppio', salta)
    }
  }, [scena, eta, forza, forma, dorme])
  return <div ref={casa} aria-hidden="true" className={clsx('absolute inset-0 transition-opacity duration-700', !scena && 'pointer-events-none opacity-0')} style={{ background: `linear-gradient(180deg, ${CIELI[momento].cielo.join(', ')} 72%)` }} />
}
