import { saltaRientro } from '../../lib/allenamento/scarico'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

/** Dopo i giorni di malattia: il primo allenamento è più leggero, poi si torna ai carichi di prima. */
export function Rientro({ data, corsa = false, fisse = false }: { data: string; corsa?: boolean; fisse?: boolean }) {
  return (
    <Card className="flex flex-wrap items-center gap-x-4 gap-y-3 border-[#4fbf8b]/50!">
      <svg viewBox="0 0 64 64" className="size-16 shrink-0" aria-hidden="true">
        <circle cx="32" cy="32" r="31" fill="#ffd98a" />
        <circle cx="32" cy="30" r="13" fill="#fff6d8" />
        <path d="M4,45 Q32,34 60,45 A31,31 0 0 1 4,45Z" fill="#7a4a2c" />
        <g className="dondola" style={{ transformOrigin: '32px 44px', animationDuration: '3.6s' }}>
          <path d="M32,44 q-1,-9 0,-19" stroke="#2f8f5c" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M32,31 q-15,1 -16,-12 q15,-1 16,12Z" fill="#4fbf8b" />
          <path d="M32,26 q1,-14 16,-13 q0,14 -16,13Z" fill="#6fd8a4" />
        </g>
      </svg>
      <div className="min-w-0 flex-1 basis-48">
        <h3 className="text-lg font-bold">Rientro leggero</h3>
        <p className="mt-0.5 text-[15px] text-mut">{corsa ? 'Si riparte piano: corsa più corta e tranquilla.' : `Si riparte piano: un po’ meno peso${fisse ? '' : ' e una serie in meno'}.`} Poi torni ai numeri di prima. Se non stai ancora bene, riposa.</p>
      </div>
      <Bottone piccolo onClick={() => void saltaRientro(data)}>
        Sto bene, fai come sempre
      </Bottone>
    </Card>
  )
}
