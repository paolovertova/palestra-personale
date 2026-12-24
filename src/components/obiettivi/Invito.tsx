import { ChartSpline, ChevronRight } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import type { Dati } from '../../lib/coach/analisi'
import { numero } from '../../lib/allenamento/piano'
import { leggiCorrezioni, statoObiettivi, TAPPE } from '../../lib/obiettivi/anno'
import { Montagna } from './Montagna'

/** In cima a Oggi: la montagna degli obiettivi e la strada per i grafici. */
export function Invito({ d }: { d: Dati }) {
  const c = useLiveQuery(leggiCorrezioni, [])
  if (!c) return null
  const s = statoObiettivi(d, c)
  const prossima = TAPPE.find((t) => s.km < t.km)
  return (
    <div className="grid gap-2">
      <Link to="/obiettivi" className="relative block h-44 overflow-hidden rounded-3xl bg-[#0a1030] text-white shadow-card transition-transform active:scale-[.985]">
        <span className="absolute top-0 right-0 size-44" aria-hidden="true">
          <Montagna km={s.km} mini />
        </span>
        <span className="absolute top-0 right-0 h-full w-[178px] bg-linear-to-r from-[#0a1030] to-transparent to-45%" />
        <span className="relative grid h-full max-w-[56%] content-between p-5">
          <span className="font-titolo leading-none font-extrabold tracking-tight">
            <span className="block text-base font-semibold">Obiettivi</span>
            <span className="block text-[44px]">2027</span>
          </span>
          <span className="text-[14px] leading-snug text-[#c9cff0]">{prossima ? `Mancano ${numero(Math.round((prossima.km - s.km) * 100) / 100)} km ai ${prossima.nome.replace(' ', '\u00a0')}` : 'Sei in cima alla montagna!'}</span>
        </span>
      </Link>
      <Link to="/progressi" className="flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-s1 px-4 font-semibold shadow-card">
        <ChartSpline className="size-5 text-acct" aria-hidden="true" />
        <span className="flex-1">Sto migliorando?</span>
        <ChevronRight className="size-5 text-mut" aria-hidden="true" />
      </Link>
    </div>
  )
}
