import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Conta } from '../ui/Conta'
import { Disegno, FONDO, type Momento, type Scena } from './Scene'

/** L'apertura di ogni sezione: il suo paesaggio a tutta larghezza, col titolo sopra. */
export function Testata({ scena, titolo, sottotitolo, azioni, momento, mese, vivo, children }: { scena: Scena; titolo: string; sottotitolo?: ReactNode; azioni?: ReactNode; momento?: Momento; mese?: number; vivo?: ReactNode; children?: ReactNode }) {
  const fondo = FONDO[scena]
  return (
    <header className="sotto-scena relative -mx-[clamp(16px,3vw,40px)] -mt-[calc(20px+var(--barra))] mb-5 overflow-hidden rounded-b-[28px] text-white lg:mx-0 lg:mt-0 lg:rounded-[28px]" style={{ background: fondo }}>
      <span aria-hidden="true" className="testata-velo absolute inset-x-0 top-0 z-1 h-[calc(var(--barra)+26px)] lg:hidden" />
      <div className={clsx('relative sm:absolute sm:inset-y-0 sm:right-0 sm:aspect-[390/230] sm:h-full overflow-hidden [mask-image:linear-gradient(0deg,transparent_1px,#000_44px)] sm:[mask-image:linear-gradient(90deg,transparent_1px,#000_34%)]', vivo ? 'h-[calc(var(--barra)+212px)]' : 'aspect-[390/248]')}>
        <Disegno scena={scena} momento={momento} mese={mese} className="parallasse block size-full" />
        {/* il paesaggio in 3D, se c'è, copre il disegno appena è pronto */}
        {vivo}
      </div>
      <div className="testata-testo relative flex flex-col justify-end gap-3 px-[clamp(16px,3vw,40px)] pt-1.5 pb-5 sm:min-h-[280px] sm:max-w-[60%] sm:p-8">
        <div>
          <h1 className="text-[clamp(32px,5vw,44px)] leading-[1.02] font-extrabold">{titolo}</h1>
          {sottotitolo && <p className="mt-1.5 max-w-md text-[15px] leading-snug text-white/85">{sottotitolo}</p>}
        </div>
        {children}
        {azioni && <div className="flex flex-wrap gap-2 [&>*]:border-white/20 [&>*]:bg-black/30 [&>*]:text-white [&>*]:backdrop-blur-sm">{azioni}</div>}
      </div>
    </header>
  )
}

/** Un numero grande dentro la testata. */
export const Dato = ({ valore, nome }: { valore: string; nome: string }) => (
  <span className="block">
    <span className="block font-titolo text-[26px] leading-none font-extrabold tracking-tight tabular-nums">
      <Conta testo={valore} />
    </span>
    <span className="mt-1 block text-[13px] text-white/80">{nome}</span>
  </span>
)
