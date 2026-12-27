import { useEffect, useState } from 'react'
import { useTimer } from '../../store/timer'

/** Gli ultimi 3 secondi del recupero in grande su tutto lo schermo, poi «Via!». Non blocca i tocchi. */
export function ContoGrande() {
  const { fine, finiti } = useTimer()
  const [ora, setOra] = useState(0)
  const [via, setVia] = useState(false)
  useEffect(() => {
    if (!fine) return
    const t = setInterval(() => setOra(Date.now()), 100)
    return () => clearInterval(t)
  }, [fine])
  useEffect(() => {
    if (!finiti) return
    const a = setTimeout(() => setVia(true), 0)
    const t = setTimeout(() => setVia(false), 1100)
    return () => {
      clearTimeout(a)
      clearTimeout(t)
    }
  }, [finiti])
  const resto = fine && ora ? Math.ceil((fine - ora) / 1000) : 0
  const testo = resto >= 1 && resto <= 3 ? String(resto) : via && !fine ? 'Via!' : ''
  if (!testo) return null
  return (
    <div aria-hidden="true" className="conto-velo pointer-events-none fixed inset-0 z-50 grid place-items-center">
      <span key={testo} className="conto-anello absolute size-64 rounded-full border-8 border-acc" />
      <span key={`n${testo}`} className={`conto-numero font-titolo font-extrabold text-white ${testo === 'Via!' ? 'text-[110px]' : 'text-[220px]'} leading-none`}>
        {testo}
      </span>
    </div>
  )
}
