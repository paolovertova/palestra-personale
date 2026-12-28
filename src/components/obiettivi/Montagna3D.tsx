import clsx from 'clsx'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { LUOGHI } from '../../lib/obiettivi/cervino'
import { CAMPI, PASSI, prossimoCampo, type Passo } from '../../lib/obiettivi/montagna'
import { momentoDi } from '../scene/Scene'
import { montaMontagna, scarica, type Comandi, type FotoAppesa } from './scena3d'

export interface Props {
  passi: Passo[]
  foto: FotoAppesa[]
  da: number
  calmo: boolean
  scelto: number | null
  comandi: RefObject<Comandi | null>
  onPasso: (i: number | null) => void
  onFoto: (id: string) => void
  onArrivato: () => void
  onErrore: () => void
}

/** La montagna in 3D: la scena vera è in scena3d.ts, qui ci sono i cartelli e l'attesa. */
export default function Montagna3D({ passi, foto, da, calmo, scelto, comandi, onPasso, onFoto, onArrivato, onErrore }: Props) {
  const [quanto, setQuanto] = useState(0)
  const casa = useRef<HTMLDivElement>(null)
  const cartelli = useRef<(HTMLElement | null)[]>([])
  const n = Math.min(PASSI, passi.length)
  const prossimo = prossimoCampo(n)
  const momento = momentoDi(new Date().getHours())
  // le funzioni e i dati più freschi, senza rimontare tutto a ogni tocco
  const vivi = useRef({ passi, foto, da, onPasso, onFoto, onArrivato, onErrore })
  useEffect(() => {
    vivi.current = { passi, foto, da, onPasso, onFoto, onArrivato, onErrore }
  })
  const impronta = `${n}|${foto.map((f) => `${f.id}${f.altre}`).join()}`

  useEffect(() => {
    const stop = new AbortController()
    scarica(setQuanto, stop.signal)
      .then((dati) => {
        if (stop.signal.aborted) return
        const v = vivi.current
        comandi.current = montaMontagna(casa.current!, dati, {
          passi: v.passi.slice(0, PASSI).map((p) => p.tipo),
          foto: v.foto,
          da: v.da,
          momento,
          calmo,
          cartelli: cartelli.current,
          onPasso: (i) => vivi.current.onPasso(i),
          onFoto: (id) => vivi.current.onFoto(id),
          onArrivato: () => vivi.current.onArrivato(),
        })
        setQuanto(1)
      })
      .catch((e) => {
        if (stop.signal.aborted) return
        console.warn('3D non disponibile', e)
        vivi.current.onErrore()
      })
    return () => {
      stop.abort()
      comandi.current?.chiudi()
      comandi.current = null
    }
  }, [impronta, momento, calmo, comandi])

  useEffect(() => comandi.current?.scegli(scelto), [scelto, comandi])

  return (
    <div ref={casa} className="absolute inset-0 overflow-hidden bg-[#0f1a3c]">
      {quanto < 1 && (
        <div className="absolute inset-0 grid place-content-center gap-3 text-center" role="status">
          <b className="font-titolo text-xl">Arriva il Cervino</b>
          <span className="block h-1.5 w-48 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full rounded-full bg-[#ffb35c] transition-[width]" style={{ width: `${quanto * 100}%` }} />
          </span>
          <span className="text-[14px] text-white/70">Solo la prima volta ci mette un po’</span>
        </div>
      )}
      {CAMPI.slice(1).map((c, i) => {
        const preso = n >= c.a
        return (
          <p
            key={c.a}
            ref={(el) => {
              cartelli.current[i] = el
            }}
            className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-300 will-change-transform"
          >
            <span className={clsx('block mb-2 rounded-xl px-2.5 py-1 text-center leading-tight whitespace-nowrap', preso ? 'bg-[#ffb35c] text-[#3a1a05]' : 'bg-[#0b1030]/65')}>
              <b className="block font-titolo text-[14px]">{LUOGHI[i + 1].split(',')[0]}</b>
              <span className="block text-[11px]">{preso ? 'raggiunto' : c === prossimo || c.a === PASSI ? `${LUOGHI[i + 1].split(', ')[1]}, passo ${c.a}` : `passo ${c.a}`}</span>
            </span>
          </p>
        )
      })}
      {quanto === 1 && <small className="pointer-events-none absolute right-3 bottom-[calc(76px+env(safe-area-inset-bottom))] text-[10px] text-white/70 lg:bottom-0.5">© swisstopo · Copernicus</small>}
    </div>
  )
}
