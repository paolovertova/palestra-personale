import clsx from 'clsx'
import { useEffect, useRef, type RefObject } from 'react'
import { CAMPI, PASSI, prossimoCampo, type Passo } from '../../lib/obiettivi/montagna'
import { momentoDi, type Momento } from '../scene/Scene'
import { montaMontagna, type Comandi, type FotoAppesa } from './scena3d'

const CIELO: Record<Momento, string> = {
  alba: 'linear-gradient(180deg, #2a2360 0%, #7a4a90 38%, #f0896f 74%, #ffc98f 100%)',
  giorno: 'linear-gradient(180deg, #1d5fc0 0%, #4f9fe8 45%, #a9dcfa 85%, #d8f1ff 100%)',
  tramonto: 'linear-gradient(180deg, #241a52 0%, #7a2f74 42%, #e0604e 76%, #ffb067 100%)',
  notte: 'linear-gradient(180deg, #050818 0%, #131a4c 48%, #33338a 82%, #57469c 100%)',
}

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

/** La montagna in 3D: la scena vera è in scena3d.ts, qui ci sono il cielo e i cartelli. */
export default function Montagna3D({ passi, foto, da, calmo, scelto, comandi, onPasso, onFoto, onArrivato, onErrore }: Props) {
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
    const v = vivi.current
    try {
      comandi.current = montaMontagna(casa.current!, {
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
    } catch (e) {
      console.warn('3D non disponibile', e)
      v.onErrore()
      return
    }
    return () => {
      comandi.current?.chiudi()
      comandi.current = null
    }
  }, [impronta, momento, calmo, comandi])

  useEffect(() => comandi.current?.scegli(scelto), [scelto, comandi])

  return (
    <div ref={casa} className="absolute inset-0 overflow-hidden" style={{ background: CIELO[momento] }}>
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
            <span className={clsx('block rounded-2xl px-3 py-1.5 text-center leading-tight whitespace-nowrap', preso ? 'bg-[#ffb35c] text-[#3a1a05]' : 'bg-[#0b1030]/75')}>
              <b className="block font-titolo text-[15px]">{preso || c === prossimo || c.a === PASSI ? c.nome : 'Tra le nuvole'}</b>
              <span className="block text-[12px]">{preso ? 'raggiunto' : `passo ${c.a}`}</span>
            </span>
          </p>
        )
      })}
    </div>
  )
}
