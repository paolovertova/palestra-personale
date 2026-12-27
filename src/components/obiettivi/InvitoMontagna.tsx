import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Dati } from '../../lib/coach/analisi'
import { ALTA, LARGA, lineaFino, PASSI, passiFatti, prossimoCampo, puntoDelPasso } from '../../lib/obiettivi/montagna'
import { Corridore } from '../scene/Corridore'
import { Paesaggio } from './Paesaggio'

const FINESTRA = 215

/** In Oggi: il pezzo di montagna dove sei adesso. */
export function InvitoMontagna({ d }: { d: Dati }) {
  const n = passiFatti(d).length
  const [x, y] = puntoDelPasso(n)
  const da = Math.round(Math.min(ALTA - FINESTRA, y - 88))
  const prossimo = prossimoCampo(n)
  return (
    <Link to="/montagna" className="relative block overflow-hidden rounded-3xl text-white shadow-card transition-transform active:scale-[.985]" style={{ aspectRatio: `${LARGA}/${FINESTRA}` }}>
      <Paesaggio fatti={n} da={da} a={da + FINESTRA} className="absolute inset-0 size-full" />
      <svg viewBox={`0 ${da} ${LARGA} ${FINESTRA}`} className="absolute inset-0 size-full" aria-hidden="true">
        {n > 0 && <path d={lineaFino(n)} fill="none" stroke="#ffb35c" strokeWidth="9" strokeLinecap="round" />}
        <circle cx={x} cy={y} r="13" fill="#ff8a4c" className="impulso" style={{ transformOrigin: `${x}px ${y}px` }} />
        <Corridore x={x} y={y} scala={0.82} />
      </svg>
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-[#0b1030] to-transparent px-5 pt-12 pb-3.5">
        <span>
          <b className="block font-titolo text-xl leading-tight font-extrabold">La tua montagna</b>
          <span className="block text-[14px] text-white/85">
            {n} {n === 1 ? 'passo' : 'passi'} su {PASSI}
            {prossimo && n > 0 ? `, ${prossimo.a - n === 1 ? 'ne manca 1' : `ne mancano ${prossimo.a - n}`} per ${prossimo.nome.toLowerCase()}` : ''}
          </span>
        </span>
        <ChevronRight className="size-6 shrink-0" aria-hidden="true" />
      </span>
    </Link>
  )
}
