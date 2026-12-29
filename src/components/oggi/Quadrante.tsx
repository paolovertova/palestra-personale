import clsx from 'clsx'
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { scoppio } from '../ui/Festa'

const R = 128
const punto = (v: number) => {
  const a = ((135 + ((v - 1) / 9) * 270) * Math.PI) / 180
  return [150 + R * Math.cos(a), 150 + R * Math.sin(a)]
}
const [x1, y1] = punto(1)
const [x10, y10] = punto(10)
const ARCO = `M${x1},${y1} A${R},${R} 0 1 1 ${x10},${y10}`

interface Dati {
  voto?: number
  onVoto: (v: number) => void
  colore: (v: number) => string
  nome: (n: number) => string
  /** L'etichetta per chi non vede il cerchio. */
  domanda: string
  invito: string
  /** L'emoji che scoppia arrivando a 10. */
  premio: string
  /** Il disegno (SVG) dentro l'anello: `v` ha anche i decimali mentre trascini. */
  children?: (v: number, scelto: boolean, fermo: boolean) => ReactNode
  /** In alternativa una figura HTML, che riempie il tondo sotto l'anello. */
  figura?: (v: number, scelto: boolean) => ReactNode
}

/** Il cerchio da trascinare, da 1 a 10. Il voto arriva quando alzi il dito; vanno bene anche un tocco sull'anello e le frecce. */
export function Quadrante({ voto, onVoto, colore: tinta, nome, domanda, invito, premio, children, figura }: Dati) {
  const svg = useRef<SVGSVGElement>(null)
  const [dito, setDito] = useState<number | null>(null)
  // il contorno del focus serve solo a chi usa la tastiera
  const [tastiera, setTastiera] = useState(false)
  const ultimo = useRef(0)
  const v = dito ?? voto ?? 1
  const scelto = dito !== null || !!voto
  const [kx, ky] = punto(v)
  const colore = tinta(v)

  const muovi = (e: PointerEvent, inizio = false) => {
    const r = svg.current!.getBoundingClientRect()
    const gradi = (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI
    const giro = (gradi - 135 + 720) % 360
    // sotto, tra il 10 e l'1, il cerchio è aperto: vale il capo più vicino
    const nuovo = 1 + (giro > 315 ? 0 : Math.min(270, giro)) / 30
    // passando dal buco in basso non si salta dal 10 all'1 (e viceversa)
    if (!inizio && Math.abs(nuovo - ultimo.current) > 5) return
    if (Math.round(nuovo) !== Math.round(ultimo.current)) navigator.vibrate?.(8)
    ultimo.current = nuovo
    setDito(nuovo)
  }
  const lascia = () => {
    if (dito === null) return
    const n = Math.round(ultimo.current)
    setDito(null)
    onVoto(n)
    if (n === 10 && voto !== 10) scoppio(premio, svg.current)
  }
  const tasto = (e: KeyboardEvent) => {
    const n = { ArrowUp: (voto ?? 0) + 1, ArrowRight: (voto ?? 0) + 1, ArrowDown: (voto ?? 2) - 1, ArrowLeft: (voto ?? 2) - 1, Home: 1, End: 10 }[e.key]
    if (n === undefined) return
    e.preventDefault()
    setTastiera(true)
    onVoto(Math.min(10, Math.max(1, n)))
  }
  return (
    <div className="relative grid justify-items-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -inset-y-6" style={{ background: `radial-gradient(closest-side, ${colore}, transparent)`, opacity: scelto ? 0.08 + ((v - 1) / 9) * 0.5 : 0 }} />
      <div className="relative w-full max-w-[290px]">
      {figura && <div className="pointer-events-none absolute inset-[11%]">{figura(v, scelto)}</div>}
      <svg
        ref={svg}
        viewBox="0 0 300 300"
        role="slider"
        tabIndex={0}
        aria-label={domanda}
        aria-valuemin={1}
        aria-valuemax={10}
        aria-valuenow={Math.round(v)}
        aria-valuetext={scelto ? `${Math.round(v)}, ${nome(Math.round(v))}` : 'ancora da scegliere'}
        onKeyDown={tasto}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setTastiera(false)
          muovi(e, true)
        }}
        onPointerMove={(e) => dito !== null && muovi(e)}
        onPointerUp={lascia}
        onPointerCancel={() => setDito(null)}
        className={clsx('relative w-full touch-none rounded-full select-none', !tastiera && 'outline-none!')}
      >
        {children?.(v, scelto, dito === null)}
        <path d={ARCO} fill="none" stroke="var(--s3)" strokeWidth="16" strokeLinecap="round" />
        {scelto && <path d={ARCO} pathLength={9} fill="none" stroke={colore} strokeWidth="16" strokeLinecap="round" strokeDasharray={`${Math.max(0.01, v - 1)} 20`} />}
        {!scelto && <circle cx={kx} cy={ky} r="15" fill="none" stroke="#fff" strokeWidth="3" className="invito-alba" style={{ transformOrigin: `${kx}px ${ky}px` }} />}
        <circle cx={kx} cy={ky} r="15" fill="#fff" stroke={colore} strokeWidth="6" />
      </svg>
      </div>
      <p aria-hidden="true" className="relative -mt-3 min-h-8 font-titolo text-2xl font-extrabold">
        {scelto ? nome(Math.round(v)) : <span className="text-lg text-mut">{invito}</span>}
      </p>
    </div>
  )
}
