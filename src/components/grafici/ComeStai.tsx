import clsx from 'clsx'
import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { daGiorno, dataLunga } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { Medaglietta } from '../oggi/Alba'
import { classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { COLORI_VOTO, NOMI_VOTO } from '../ui/Voto'
import { votiNelTempo } from './voti'

const PASSO = 58
const ALTO = 172
const y = (v: number) => 26 + ((10 - v) / 9) * (ALTO - 52)

/** Come ti sei sentito, allenamento per allenamento: ogni punto è il paesaggio di quel giorno, la linea va dal rosso al verde. */
export function ComeStai({ d }: { d: Dati }) {
  const id = useId()
  const voti = votiNelTempo(d.corse, d.sedute).slice(-40)
  const [scelto, setScelto] = useState<string | null>(null)
  const fila = useRef<HTMLDivElement>(null)
  const quanti = voti.length
  // si parte dagli ultimi
  useEffect(() => {
    if (fila.current) fila.current.scrollLeft = fila.current.scrollWidth
  }, [quanti])
  if (!quanti)
    return (
      <Card className="lg:col-span-2">
        <h2 className="text-lg font-bold">Come ti sentivi</h2>
        <div className="mt-3 flex items-center gap-4">
          <Medaglietta voto={8} className="size-16 shrink-0" />
          <p className="text-[15px] text-mut">Dai un voto da 1 a 10 a una corsa o a un esercizio: qui si disegna la tua linea, dalla pioggia al sole.</p>
        </div>
        <Link to="/corsa" className={clsx(classiBottone('normale', true), 'mt-4')}>
          Vai alle corse
        </Link>
      </Card>
    )
  const x = (i: number) => PASSO / 2 + i * PASSO
  const largo = quanti * PASSO
  const linea = voti.map((v, i) => (i ? `C${x(i) - PASSO / 2},${y(voti[i - 1].voto)} ${x(i) - PASSO / 2},${y(v.voto)} ${x(i)},${y(v.voto)}` : `M${x(0)},${y(v.voto)}`)).join('')
  const ora = voti.find((v) => v.chiave === scelto) ?? voti[quanti - 1]
  return (
    <Card className="lg:col-span-2">
      <h2 className="text-lg font-bold">Come ti sentivi</h2>
      <p className="mt-1 min-h-11 text-[15px]" aria-live="polite">
        <b>
          {ora.voto}, {NOMI_VOTO[ora.voto].toLowerCase()}
        </b>
        <span className="block text-mut first-letter:uppercase">
          {dataLunga(ora.data)}, {ora.testo}
        </span>
      </p>
      <div ref={fila} className="senza-barra -mx-5 overflow-x-auto px-5">
        <div className="relative" style={{ width: largo, height: ALTO + 22 }}>
          <svg viewBox={`0 0 ${largo} ${ALTO}`} width={largo} height={ALTO} className="absolute inset-0" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(10)} y2={y(1)}>
                {[10, 8, 6, 4, 2, 1].map((v) => (
                  <stop key={v} offset={(10 - v) / 9} stopColor={COLORI_VOTO[v]} />
                ))}
              </linearGradient>
              <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(10)} y2={ALTO}>
                <stop offset="0" stopColor="#fff" stopOpacity=".3" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <mask id={`${id}m`}>
                <rect width={largo} height={ALTO} fill={`url(#${id}s)`} />
              </mask>
            </defs>
            {quanti > 1 && <path d={`${linea}V${ALTO} H${x(0)}Z`} fill={`url(#${id}l)`} mask={`url(#${id}m)`} />}
            <path d={linea} fill="none" stroke={`url(#${id}l)`} strokeWidth="5" strokeLinecap="round" />
          </svg>
          {voti.map((v, i) => (
            <button
              key={v.chiave}
              type="button"
              aria-pressed={v === ora}
              aria-label={`${dataLunga(v.data)}, ${v.testo}: ${v.voto} su 10`}
              onClick={() => setScelto(v.chiave)}
              className="absolute inset-y-0"
              style={{ left: i * PASSO, width: PASSO }}
            >
              <span className="absolute left-1/2 -translate-1/2" style={{ top: y(v.voto) }}>
                <Medaglietta voto={v.voto} className={clsx('size-10 transition-transform duration-300', v === ora && 'scale-125')} />
              </span>
              <span className={clsx('absolute inset-x-0 bottom-0 text-center text-[12px] tabular-nums', v === ora ? 'font-bold' : 'text-mut')}>
                {daGiorno(v.data).getDate()}/{daGiorno(v.data).getMonth() + 1}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}
