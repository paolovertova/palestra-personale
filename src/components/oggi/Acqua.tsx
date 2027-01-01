import { useLiveQuery } from 'dexie-react-hooks'
import { Check, GlassWater, Milk, Minus } from 'lucide-react'
import { ACQUA_AL_GIORNO, beviAcqua, leggiAcqua, scriviLitri } from '../../lib/diario/acqua'
import { Bottone } from '../ui/Bottone'
import { festeggia, scoppio } from '../ui/Festa'

/** L'acqua di oggi: a ogni bicchiere il livello sale e fa le onde. */
export function Acqua({ data }: { data: string }) {
  const ml = useLiveQuery(() => leggiAcqua(data), [data]) ?? 0
  const quota = Math.min(1, ml / ACQUA_AL_GIORNO)
  const fatto = quota >= 1
  const bevi = async (quanto: number, da?: HTMLElement) => {
    if (da) scoppio('💧', da)
    if ((await beviAcqua(data, quanto)).arrivato) festeggia(`${scriviLitri(ACQUA_AL_GIORNO)} litri bevuti! 💧`)
  }
  return (
    <div className="relative isolate mt-3 overflow-clip rounded-2xl bg-[#0d2a4a] p-3 text-white">
      <span className="absolute inset-0 -z-1 transition-transform duration-1000" style={{ transform: `translateY(${100 - quota * 100}%)` }} aria-hidden="true">
        <svg viewBox="0 0 800 12" preserveAspectRatio="none" className="onda-acqua absolute bottom-full left-0 h-2.5 w-[200%]">
          <path d="M0,12 V6 Q50,-4 100,6 T200,6 T300,6 T400,6 T500,6 T600,6 T700,6 T800,6 V12Z" fill="#1766ad" />
        </svg>
        <span className="absolute inset-0 bg-linear-to-b from-[#1766ad] to-[#0f4a86]" />
      </span>
      <p className="flex items-baseline gap-x-1.5 px-1 pt-1" role="status">
        <b className="font-titolo text-[22px] leading-tight font-extrabold tabular-nums">{scriviLitri(ml)}</b>
        <span className="text-[14px] text-white/85">di {scriviLitri(ACQUA_AL_GIORNO)} litri d’acqua</span>
        {fatto && <Check className="ml-auto size-6 self-center" strokeWidth={3.5} aria-label="Obiettivo fatto" />}
      </p>
      <div className="mt-3 flex gap-2 [&>button]:border-white/20 [&>button]:bg-[#08203a]/55 [&>button]:gap-1.5 [&>button]:px-1.5 [&>button]:text-white">
        <Bottone className="w-12 shrink-0" aria-label="Togli un bicchiere" disabled={!ml} onClick={() => void bevi(-250)}>
          <Minus aria-hidden="true" />
        </Bottone>
        <Bottone className="min-w-0 flex-1 whitespace-nowrap max-[359px]:text-[14px]" aria-label="Aggiungi un bicchiere, 250 ml" onClick={(e) => void bevi(250, e.currentTarget)}>
          <GlassWater aria-hidden="true" /> 250 ml
        </Bottone>
        <Bottone className="min-w-0 flex-1 whitespace-nowrap max-[359px]:text-[14px]" aria-label="Aggiungi una bottiglietta, mezzo litro" onClick={(e) => void bevi(500, e.currentTarget)}>
          <Milk aria-hidden="true" /> 500 ml
        </Bottone>
      </div>
    </div>
  )
}
