import { Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTimer } from '../../store/timer'

/** Il recupero in corso: una barra sopra le schede, visibile in tutta l'app. */
export function BarraTimer() {
  const { fine, anello, durata, prossimo, aggiungi, ferma } = useTimer()
  const [, setTic] = useState(0)
  useEffect(() => {
    if (!fine) return
    const t = setInterval(() => setTic((x) => x + 1), 250)
    return () => clearInterval(t)
  }, [fine])
  if (!fine || anello) return null
  const resto = Math.max(0, Math.ceil((fine - Date.now()) / 1000))
  const quota = durata ? resto / durata : 0
  return (
    <div
      role="timer"
      aria-live="off"
      className="fixed inset-x-3 bottom-[calc(82px+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl overflow-hidden rounded-2xl bg-ink text-bg shadow-card lg:bottom-5"
    >
      <span className="absolute inset-y-0 left-0 bg-acc/25 transition-[width] duration-200" style={{ width: `${quota * 100}%` }} aria-hidden="true" />
      <div className="relative flex items-center gap-3 px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] opacity-75">Recupero{prossimo ? ` · poi ${prossimo}` : ''}</p>
          <p className="font-titolo text-[28px] leading-none font-extrabold tabular-nums">
            {Math.floor(resto / 60)}:{String(resto % 60).padStart(2, '0')}
          </p>
        </div>
        <button type="button" onClick={() => aggiungi(15)} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-bg/15 px-3 text-sm font-semibold">
          <Plus className="size-4" aria-hidden="true" />
          15 s
        </button>
        <button type="button" onClick={ferma} aria-label="Salta il recupero" className="grid size-11 place-items-center rounded-xl bg-bg/15">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
