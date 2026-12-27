import clsx from 'clsx'
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { scoppio } from '../ui/Festa'
import { NOMI_VOTO } from '../ui/Voto'

/* Il voto come un'alba: a 1 è notte e piove, trascinando il cerchio sorge il sole, a 10 è pieno giorno coi raggi. */

type Rgb = [number, number, number]
/** I colori del cielo (alto, basso), dei monti lontani e vicini, e dell'anello, ai voti 1, 4, 7 e 10. */
const TAPPE: { v: number; c: Rgb[] }[] = [
  { v: 1, c: [[10, 14, 42], [38, 42, 84], [30, 34, 72], [14, 18, 44], [104, 116, 196]] },
  { v: 4, c: [[44, 32, 92], [170, 78, 128], [84, 48, 108], [40, 24, 66], [214, 92, 150]] },
  { v: 7, c: [[96, 92, 184], [255, 158, 92], [160, 84, 116], [84, 40, 78], [255, 158, 84]] },
  { v: 10, c: [[44, 146, 236], [190, 234, 255], [88, 172, 148], [32, 112, 84], [255, 214, 72]] },
]
function colori(v: number) {
  const k = Math.max(1, TAPPE.findIndex((t) => t.v >= v))
  const [a, b] = [TAPPE[k - 1], TAPPE[k]]
  const x = (v - a.v) / (b.v - a.v)
  return a.c.map((da, i) => `rgb(${da.map((n, j) => Math.round(n + (b.c[i][j] - n) * x)).join(' ')})`)
}
export const coloreVoto = (v: number) => colori(v)[4]
const tra = (v: number, da: number, a: number) => Math.min(1, Math.max(0, (v - da) / (a - da)))

const STELLE = [[84, 84], [112, 62], [150, 54], [190, 66], [222, 92], [98, 118], [170, 88], [206, 124], [132, 98], [70, 128]]
const GOCCE = Array.from({ length: 16 }, (_, i) => [52 + i * 13, 60 + ((i * 47) % 90)])

/** Il paesaggio tondo per un voto (anche a metà tra due), con o senza numero. */
function Paesaggio({ v, morbido, numero = true }: { v: number; morbido?: boolean; numero?: boolean }) {
  const id = useId()
  const [alto, basso, lontani, vicini] = colori(v)
  const giu = 136 * (1 - tra(v, 1, 10))
  const stile = { transition: morbido ? 'transform .45s cubic-bezier(.2,.9,.3,1.2), opacity .4s' : undefined }
  return (
    <g clipPath={`url(#${id}c)`}>
      <defs>
        <clipPath id={`${id}c`}>
          <circle cx="150" cy="150" r="106" />
        </clipPath>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor={alto} />
          <stop offset="0.75" stopColor={basso} />
        </linearGradient>
        <radialGradient id={`${id}a`}>
          <stop offset="0" stopColor="#fff3c0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffd76a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="40" y="40" width="220" height="220" fill={`url(#${id}s)`} />
      <g fill="#fff" opacity={1 - tra(v, 2, 6)}>
        {STELLE.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.2} className="brilla" style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
      </g>
      <g style={{ transform: `translateY(${giu}px)`, ...stile }}>
        <g opacity={tra(v, 6.5, 10)} style={stile}>
          <g className="raggi-alba" style={{ transformOrigin: '150px 104px' }}>
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M145,72 L150,-40 L155,72Z" fill="#fff0ad" opacity="0.55" transform={`rotate(${i * 30} 150 104)`} />
            ))}
          </g>
        </g>
        <circle cx="150" cy="104" r={50 + v * 3.4} fill={`url(#${id}a)`} opacity={0.25 + tra(v, 1, 10) * 0.6} />
        <circle cx="150" cy="104" r={20 + v} fill="#ffe27a" />
      </g>
      <g opacity={1 - tra(v, 2, 4.5)} style={stile}>
        <g className="pioggia-alba" stroke="#a9c0f5" strokeWidth="2" strokeLinecap="round" opacity="0.7">
          {GOCCE.map(([x, y], i) => (
            <path key={i} d={`M${x},${y} l-4,13 M${x + 6},${y - 95} l-4,13`} />
          ))}
        </g>
        <path d="M78,104 q-2,-22 20,-22 q8,-20 30,-14 q20,-14 34,4 q24,-4 26,16 q18,2 16,18 q-2,12 -18,12 h-92 q-16,0 -16,-14Z" fill="#59618f" />
      </g>
      <g opacity={tra(v, 7.5, 9.5)} style={stile} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <path d="M78,112 q7,-8 12,0 q5,-8 12,0 M206,92 q6,-7 10,0 q4,-7 10,0 M200,134 q5,-6 9,0 q4,-6 9,0" />
      </g>
      <path d="M36,196 L82,150 L112,176 L158,132 L204,178 L230,156 L270,200 V262 H36Z" fill={lontani} />
      <path d="M36,216 Q90,178 150,200 T270,196 V262 H36Z" fill={vicini} />
      {numero && (
        <text x="150" y="243" textAnchor="middle" fill="#fff" fontSize="50" fontWeight="800" className="font-titolo tabular-nums">
          {Math.round(v)}
        </text>
      )}
    </g>
  )
}

/** Il voto in piccolo: una medaglietta col suo paesaggio. */
export const Medaglietta = ({ voto, className }: { voto: number; className?: string }) => (
  <svg viewBox="38 38 224 224" className={className} role="img" aria-label={`Ti sentivi ${voto} su 10`}>
    <Paesaggio v={voto} numero={false} />
    <circle cx="150" cy="150" r="107" fill="none" stroke={coloreVoto(voto)} strokeWidth="9" />
    <text x="150" y="240" textAnchor="middle" fill="#fff" stroke="rgb(0 0 0 / .35)" strokeWidth="6" paintOrder="stroke" fontSize="82" fontWeight="800" className="font-titolo">
      {voto}
    </text>
  </svg>
)

const R = 128
const punto = (v: number) => {
  const a = ((135 + ((v - 1) / 9) * 270) * Math.PI) / 180
  return [150 + R * Math.cos(a), 150 + R * Math.sin(a)]
}
const [x1, y1] = punto(1)
const [x10, y10] = punto(10)
const ARCO = `M${x1},${y1} A${R},${R} 0 1 1 ${x10},${y10}`

/** Il cerchio da trascinare. Il voto si salva quando alzi il dito; vanno bene anche un tocco sull'anello e le frecce. */
export function CerchioVoto({ voto, onVoto }: { voto?: number; onVoto: (v: number) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [dito, setDito] = useState<number | null>(null)
  // il contorno del focus serve solo a chi usa la tastiera
  const [tastiera, setTastiera] = useState(false)
  const ultimo = useRef(0)
  const v = dito ?? voto ?? 1
  const scelto = dito !== null || !!voto
  const [kx, ky] = punto(v)
  const colore = coloreVoto(v)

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
    if (n === 10 && voto !== 10) scoppio('☀️', svg.current)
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
      <svg
        ref={svg}
        viewBox="0 0 300 300"
        role="slider"
        tabIndex={0}
        aria-label="Come ti sentivi, da 1 a 10"
        aria-valuemin={1}
        aria-valuemax={10}
        aria-valuenow={Math.round(v)}
        aria-valuetext={scelto ? `${Math.round(v)}, ${NOMI_VOTO[Math.round(v)]}` : 'ancora da scegliere'}
        onKeyDown={tasto}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setTastiera(false)
          muovi(e, true)
        }}
        onPointerMove={(e) => dito !== null && muovi(e)}
        onPointerUp={lascia}
        onPointerCancel={() => setDito(null)}
        className={clsx('relative w-full max-w-[290px] touch-none rounded-full select-none', !tastiera && 'outline-none!')}
      >
        <Paesaggio v={v} morbido={dito === null} numero={scelto} />
        <path d={ARCO} fill="none" stroke="var(--s3)" strokeWidth="16" strokeLinecap="round" />
        {scelto && <path d={ARCO} pathLength={9} fill="none" stroke={colore} strokeWidth="16" strokeLinecap="round" strokeDasharray={`${Math.max(0.01, v - 1)} 20`} />}
        {!scelto && <circle cx={kx} cy={ky} r="15" fill="none" stroke="#fff" strokeWidth="3" className="invito-alba" style={{ transformOrigin: `${kx}px ${ky}px` }} />}
        <circle cx={kx} cy={ky} r="15" fill="#fff" stroke={colore} strokeWidth="6" />
      </svg>
      <p aria-hidden="true" className="relative -mt-3 min-h-8 font-titolo text-2xl font-extrabold">
        {scelto ? NOMI_VOTO[Math.round(v)] : <span className="text-lg text-mut">Trascina e fai sorgere il sole</span>}
      </p>
    </div>
  )
}
