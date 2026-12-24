import type { ReactNode } from 'react'
import { Conta } from '../ui/Conta'
import { Disegno, FONDO, type Momento, type Scena } from './Scene'

/** L'apertura di ogni sezione: il suo paesaggio a tutta larghezza, col titolo sopra. */
export function Testata({ scena, titolo, sottotitolo, azioni, momento, mese, children }: { scena: Scena; titolo: string; sottotitolo?: string; azioni?: ReactNode; momento?: Momento; mese?: number; children?: ReactNode }) {
  const fondo = FONDO[scena]
  return (
    <header className="relative -mx-[clamp(16px,3vw,40px)] -mt-5 mb-5 overflow-hidden rounded-b-[28px] text-white lg:mx-0 lg:mt-0 lg:rounded-[28px]" style={{ background: fondo }}>
      <div className="relative aspect-[390/205] sm:absolute sm:inset-y-0 sm:right-0 sm:aspect-[390/230] sm:h-full overflow-hidden">
        <Disegno scena={scena} momento={momento} mese={mese} className="parallasse block size-full" />
        <div className="absolute inset-y-0 -left-0.5 hidden w-1/3 sm:block" style={{ background: `linear-gradient(90deg, ${fondo}, transparent)` }} />
        <div className="absolute inset-x-0 -bottom-px h-10 sm:hidden" style={{ background: `linear-gradient(0deg, ${fondo}, transparent)` }} />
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
