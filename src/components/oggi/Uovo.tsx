import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, NotebookPen, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { daGiorno } from '../../lib/allenamento/piano'
import { fraseDelGiorno } from '../../lib/diario/frasi'
import { pensieroDelGiorno } from '../../lib/diario/pensieri'
import { cambiaStella, leggiAttivita, leggiStelle } from '../../lib/diario/stelle'
import { segnaRotto } from '../../lib/diario/uovo'
import { preparaAudio, segnaleCrepa } from '../../lib/strumenti/suoni'
import type { ScenaUovo } from '../tre/scenaUovo'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppioStella } from '../ui/Festa'

const COLPI = 10

/** L'uovo del mattino a tutto schermo: lo tocchi finché si rompe, e dentro ci sono la frase, il pensiero e la domanda del giorno. */
export function Uovo({ data, nome, onRotto, onChiudi }: { data: string; nome: string; onRotto: () => void; onChiudi: () => void }) {
  const casa = useRef<HTMLDivElement>(null)
  const scena = useRef<ScenaUovo | null>(null)
  const conto = useRef(0)
  const [colpi, setColpi] = useState(0)
  const [senza3D, setSenza3D] = useState(false)
  const [svelato, setSvelato] = useState(false)
  const rotto = colpi >= COLPI

  useEffect(() => {
    let via = false
    import('../tre/scenaUovo')
      .then(({ montaUovo }) => {
        if (via || !casa.current) return
        scena.current = montaUovo(casa.current, { vestito: Math.round(daGiorno(data).getTime() / 86_400_000), calmo: matchMedia('(prefers-reduced-motion: reduce)').matches })
      })
      .catch(() => setSenza3D(true))
    return () => {
      via = true
      scena.current?.smonta()
      scena.current = null
    }
  }, [data])

  useEffect(() => {
    const tasto = (e: KeyboardEvent) => e.key === 'Escape' && onChiudi()
    document.addEventListener('keydown', tasto)
    const scorre = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tasto)
      document.body.style.overflow = scorre
    }
  }, [onChiudi])

  useEffect(() => {
    if (!rotto) return
    const t = setTimeout(() => setSvelato(true), 650)
    return () => clearTimeout(t)
  }, [rotto])

  const colpo = (x: number, y: number) => {
    if (conto.current >= COLPI) return
    preparaAudio()
    const n = ++conto.current
    setColpi(n)
    segnaleCrepa(n / COLPI)
    scena.current?.colpo(x, y, n / COLPI)
    if (n < COLPI) return
    scena.current?.rompi()
    segnaRotto(data)
    onRotto()
  }
  const p = pensieroDelGiorno(data)
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="L’uovo di oggi" className="velo fixed inset-0 z-50 overflow-hidden bg-[radial-gradient(circle_at_50%_46%,#4a3a8c,#1b1f55_48%,#0a0e2a)] text-white select-none">
      <div ref={casa} aria-hidden="true" className={clsx('absolute inset-0 transition-opacity duration-700', svelato && 'opacity-35')} />
      {senza3D && !rotto && <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-[180px]" style={{ rotate: `${colpi % 2 ? 6 : -6}deg` }}>🥚</span>}
      {!svelato && (
        <>
          <button
            type="button"
            autoFocus
            aria-label={`Tocca l’uovo finché si rompe: ${colpi} colpi su ${COLPI}`}
            className="absolute inset-0 touch-manipulation outline-none [-webkit-tap-highlight-color:transparent]"
            onPointerDown={(e) => colpo(e.clientX, e.clientY)}
            onPointerUp={preparaAudio}
            onClick={(e) => e.detail === 0 && colpo(innerWidth / 2, innerHeight / 2)}
          />
          <div className={clsx('pointer-events-none absolute inset-x-6 top-[calc(76px+env(safe-area-inset-top))] text-center transition-opacity', rotto && 'opacity-0')}>
            <p className="font-titolo text-[32px] leading-tight font-extrabold">{new Date().getHours() < 12 ? `Buongiorno${nome && `, ${nome}`}` : 'L’uovo di oggi'}</p>
            <p className="mt-2 text-[17px] text-white/80">{!colpi ? 'Tocca l’uovo finché si rompe' : colpi < 4 ? 'Ancora' : colpi < 8 ? 'Si sta crepando…' : 'Ci sei quasi!'}</p>
          </div>
        </>
      )}
      {!rotto && (
        <button type="button" onClick={onChiudi} className="absolute top-[calc(12px+env(safe-area-inset-top))] right-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold text-white/75">
          Più tardi <X className="size-4" aria-hidden="true" />
        </button>
      )}
      {svelato && (
        <div className="absolute inset-0 overflow-y-auto">
          <div className="testata-testo mx-auto flex min-h-full max-w-lg flex-col justify-center gap-7 px-6 pt-[calc(28px+env(safe-area-inset-top))] pb-[calc(28px+env(safe-area-inset-bottom))]">
            <p className="font-titolo text-[clamp(27px,8vw,38px)] leading-[1.12] font-extrabold text-balance">«{fraseDelGiorno(data)}»</p>
            <div>
              <h2 className="text-xl font-bold text-[#ffd86a]">{p.titolo}</h2>
              <p className="mt-1.5 text-[17px] leading-relaxed text-white/90">{p.testo}</p>
            </div>
            <div className="rounded-3xl bg-[#fff6e0] p-5 text-[#2a2350]">
              <p className="text-[14px] font-semibold text-[#7a5a1c]">La domanda di oggi</p>
              <p className="mt-1.5 font-titolo text-[22px] leading-snug font-extrabold text-balance">{p.domanda}</p>
              <p className="mt-2.5 text-[15px] text-[#5a5080]">Pensaci durante la giornata. La ritrovi in Oggi quando apri il diario.</p>
            </div>
            <Bottone variante="primario" className="min-h-13! w-full" onClick={onChiudi}>
              Inizia la giornata
            </Bottone>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

/** Dopo l'uovo, la domanda resta in Oggi: quando l'hai scritta sul diario accende la stella «Scrivere». */
export function DomandaDelGiorno({ data }: { data: string }) {
  const attivita = useLiveQuery(leggiAttivita, [])
  const fatte = useLiveQuery(() => leggiStelle(data), [data])
  const p = pensieroDelGiorno(data)
  const scritta = !!fatte?.includes('scrivere')
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-mut">
        <NotebookPen className="size-[18px]" aria-hidden="true" /> La domanda di oggi
      </h2>
      <p className="mt-1.5 font-titolo text-xl leading-snug font-bold text-balance">{p.domanda}</p>
      <details className="mt-2 text-[15px] text-mut">
        <summary className="min-h-8 cursor-pointer font-semibold text-acct">{p.titolo}</summary>
        <p className="mt-1 leading-relaxed">{p.testo}</p>
      </details>
      {attivita?.some((a) => a.id === 'scrivere' && !a.tolta) && (
        <Bottone
          className="mt-3"
          aria-pressed={scritta}
          onClick={(e) => {
            if (!scritta) scoppioStella(e.currentTarget)
            void cambiaStella(data, 'scrivere')
          }}
        >
          {scritta && <Check aria-hidden="true" />} {scritta ? 'Scritta sul diario' : 'L’ho scritta sul diario'}
        </Bottone>
      )}
    </Card>
  )
}
