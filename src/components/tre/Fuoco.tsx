import { useEffect, useRef, useState } from 'react'
import { fuoco } from '../../lib/diario/fuoco'
import { Fiamma } from '../scene/Icone'

const giorni = (n: number) => (n === 1 ? '1 giorno' : `${n} giorni`)

/** I giorni di fila in Oggi: un falò in 3D che cresce con te e si gira col dito. */
export function Fuoco({ serie }: { serie: number }) {
  const casa = useRef<HTMLDivElement>(null)
  const [piatto, setPiatto] = useState(false)
  const { livello, mancano } = fuoco(serie)
  useEffect(() => {
    let spegni: (() => void) | undefined
    let via = false
    // il 3D arriva dopo la pagina, così Oggi si apre subito
    import('./scenaFuoco')
      .then(({ accendi }) => {
        if (!via && casa.current) spegni = accendi(casa.current, livello, matchMedia('(prefers-reduced-motion: reduce)').matches)
      })
      .catch(() => !via && setPiatto(true))
    return () => {
      via = true
      spegni?.()
    }
  }, [livello])
  return (
    <section aria-label={`${giorni(serie)} di fila`} className="sotto-scena relative h-52 overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_71%_62%,#5a3050_0%,#231c48_42%,#0f1433_100%)] text-white shadow-card">
      <div ref={casa} className="absolute inset-0" />
      {piatto && <Fiamma spenta={!serie} className="absolute top-8 right-8 size-36" />}
      <div className="pointer-events-none absolute inset-y-0 left-0 flex w-[46%] flex-col justify-center pl-5">
        <b className="font-titolo text-[64px] leading-none font-extrabold tracking-tight tabular-nums">{serie}</b>
        <span className="mt-1 text-[17px] leading-tight font-semibold">{serie === 1 ? 'giorno di fila' : 'giorni di fila'}</span>
        <span className="mt-2 text-[14px] leading-snug text-white/80">{!serie ? 'Il prossimo allenamento lo accende.' : mancano ? `Tra ${giorni(mancano)} il fuoco cresce.` : 'Più grande di così non esiste.'}</span>
      </div>
    </section>
  )
}
