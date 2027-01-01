import { Plus, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTimer } from '../../store/timer'

/** Il recupero dentro la scheda dell'esercizio: l'anello si svuota, la barra in basso si nasconde finché questo si vede. */
export function AnelloRecupero() {
  const { fine, durata, prossimo, aggiungi, ferma, mostraAnello } = useTimer()
  const [ora, setOra] = useState(() => Date.now())
  const ref = useRef<HTMLDivElement>(null)
  const attivo = !!fine
  useEffect(() => {
    if (!attivo) return
    const t = setInterval(() => setOra(Date.now()), 200)
    return () => clearInterval(t)
  }, [attivo])
  useEffect(() => {
    const el = ref.current
    if (!attivo || !el || typeof IntersectionObserver !== 'function') return
    const o = new IntersectionObserver(([x]) => mostraAnello(x.isIntersecting), { rootMargin: '-60px 0px -90px 0px', threshold: 0.6 })
    o.observe(el)
    return () => {
      o.disconnect()
      mostraAnello(false)
    }
  }, [attivo, mostraAnello])
  if (!fine) return null
  const resto = Math.max(0, Math.min(durata, (fine - ora) / 1000))
  const s = Math.ceil(resto)
  return (
    <div ref={ref} role="timer" aria-live="off" aria-label="Recupero" className="carta-su flex items-center gap-4 rounded-3xl bg-black/25 p-4 max-[359px]:gap-3 max-[359px]:p-3">
      <span className="relative grid size-28 shrink-0 place-items-center max-[359px]:size-24">
        <svg viewBox="0 0 112 112" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="56" cy="56" r="49" fill="none" stroke="rgb(255 255 255 / .12)" strokeWidth="9" />
          <circle cx="56" cy="56" r="49" fill="none" stroke="var(--tinta)" strokeWidth="9" strokeLinecap="round" pathLength={1} strokeDasharray={`${durata ? resto / durata : 0} 2`} className="transition-[stroke-dasharray] duration-200 ease-linear" />
        </svg>
        <span className="relative font-titolo text-[32px] leading-none max-[359px]:text-[26px] font-extrabold tabular-nums">
          {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-titolo text-xl leading-tight font-extrabold">Recupera</p>
        {prossimo && <p className="mt-0.5 text-[14px] leading-snug text-white/75">Poi {prossimo}</p>}
        <div className="mt-2.5 flex gap-2">
          <button type="button" onClick={() => aggiungi(15)} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-white/12 px-3 text-[15px] whitespace-nowrap max-[359px]:px-2 max-[359px]:text-[13px] font-semibold active:scale-95">
            <Plus className="size-4" aria-hidden="true" /> 15 s
          </button>
          <button type="button" onClick={ferma} aria-label="Salta il recupero" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/12 px-3 text-[15px] whitespace-nowrap max-[359px]:px-2 max-[359px]:text-[13px] font-semibold active:scale-95">
            <SkipForward className="size-4" aria-hidden="true" /> Salta
          </button>
        </div>
      </div>
    </div>
  )
}
