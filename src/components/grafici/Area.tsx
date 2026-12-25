import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { Punto } from './Linea'

/** Curva morbida che non supera mai i valori veri (interpolazione monotona). */
function curva(p: [number, number][]): string {
  if (p.length < 2) return ''
  const m = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0] || 1))
  const t = p.map((_, i) => (i === 0 ? m[0] : i === p.length - 1 ? m[i - 1] : m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i])))
  return p.slice(1).reduce((d, q, i) => {
    const h = (q[0] - p[i][0]) / 3
    return `${d}C${(p[i][0] + h).toFixed(1)},${(p[i][1] + t[i] * h).toFixed(1)} ${(q[0] - h).toFixed(1)},${(q[1] - t[i + 1] * h).toFixed(1)} ${q[0].toFixed(1)},${q[1].toFixed(1)}`
  }, `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`)
}

const breve = (x: number) => new Date(x).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })

/**
 * L'andamento di una cosa sola e la strada che manca fino al traguardo:
 * in alto è sempre «meglio» (con «alContrario» i valori piccoli stanno in alto, come il ritmo di corsa).
 */
export function GraficoArea({ punti, colore, formatta, descrizione, meta, fascia, alContrario = false, altezza = 210 }: {
  punti: Punto[]
  colore: string
  formatta: (v: number) => string
  descrizione: string
  /** Dove vuoi arrivare e quando: la strada che manca è tratteggiata, con la bandiera in fondo. */
  meta?: { x: number; y: number; nome: string }
  fascia?: { da: number; a: number }
  alContrario?: boolean
  altezza?: number
}) {
  const id = useId().replace(/:/g, '')
  const rif = useRef<HTMLDivElement>(null)
  const [largo, setLargo] = useState(0)
  const [attivo, setAttivo] = useState<number | null>(null)
  useEffect(() => {
    if (!rif.current) return
    const o = new ResizeObserver(([e]) => setLargo(e.contentRect.width))
    o.observe(rif.current)
    return () => o.disconnect()
  }, [])
  const H = altezza
  const pad = { s: 4, d: 22, a: 40, b: 24 }
  const valori = [...punti.map((p) => p.y), ...(meta ? [meta.y] : []), ...(fascia ? [fascia.da, fascia.a] : [])]
  const [min, max] = [Math.min(...valori), Math.max(...valori)]
  const aria = (max - min || Math.abs(max) || 1) * 0.12
  const ultimo = punti[punti.length - 1]
  const x0 = punti[0].x
  // se la data è già passata la bandiera resta un po' più avanti di dove sei
  const x1 = !meta ? ultimo.x + 1 : Math.max(meta.x, ultimo.x + (ultimo.x - x0) * 0.25 + 7 * 864e5)
  // la parte già fatta occupa almeno un terzo del grafico, anche quando il traguardo è lontano
  const parte = punti.length < 2 ? 0 : !meta ? 1 : Math.max(0.34, (ultimo.x - x0) / (x1 - x0))
  const px = (x: number) => pad.s + 8 + (x <= ultimo.x ? (punti.length < 2 ? 0 : ((x - x0) / (ultimo.x - x0 || 1)) * parte) : parte + ((x - ultimo.x) / (x1 - ultimo.x)) * (1 - parte)) * (largo - pad.s - pad.d - 8)
  const py = (y: number) => {
    const t = (y - min + aria) / (max - min + 2 * aria)
    return pad.a + (alContrario ? t : 1 - t) * (H - pad.a - pad.b)
  }
  const pti = punti.map((p): [number, number] => [px(p.x), py(p.y)])
  const d = curva(pti)
  const base = H - pad.b
  const k = attivo ?? punti.length - 1
  const [ux, uy] = pti[k]
  const [mx, my] = [px(x1), py(meta?.y ?? ultimo.y)]
  const [fx, fy] = pti[pti.length - 1]
  const strada = `M${fx},${fy} C${fx + (mx - fx) * 0.45},${fy} ${fx + (mx - fx) * 0.55},${my} ${mx},${my}`
  const muovi = (clientX: number) => {
    const x = clientX - rif.current!.getBoundingClientRect().left
    setAttivo(pti.reduce((m, p, i) => (Math.abs(p[0] - x) < Math.abs(pti[m][0] - x) ? i : m), 0))
  }
  return (
    <figure>
      <div
        ref={rif}
        role="img"
        aria-label={`${descrizione}. Ultimo valore: ${ultimo.etichetta}.${meta ? ` Traguardo: ${meta.nome}` : ''}`}
        tabIndex={0}
        className="relative touch-pan-y rounded-xl"
        style={{ height: H }}
        onPointerMove={(e) => muovi(e.clientX)}
        onPointerDown={(e) => muovi(e.clientX)}
        onPointerLeave={() => setAttivo(null)}
        onBlur={() => setAttivo(null)}
        onKeyDown={(e) => {
          const v = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
          if (v) setAttivo(Math.min(punti.length - 1, Math.max(0, k + v)))
        }}
      >
        {largo > 0 && (
          <svg width={largo} height={H} className="block overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={colore} stopOpacity=".34" />
                <stop offset="1" stopColor={colore} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`M0,${base} H${largo}`} stroke="var(--line)" />
            {fascia && <rect x="0" y={Math.min(py(fascia.da), py(fascia.a))} width={largo} height={Math.abs(py(fascia.da) - py(fascia.a))} rx="6" fill={colore} opacity=".16" />}
            {meta && (
            <>
            <path d={`${strada}V${base}H${fx}Z`} fill={colore} opacity=".07" className="sfuma" />
            <path d={strada} fill="none" stroke="var(--mut)" strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" className="sfuma" />
            <g transform={`translate(${mx},${my})`}>
              <circle r="4" fill="var(--ink)" />
              <path d="M0,0 V-24" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
              <path d="M0,-25 h15 l-4,5.5 4,5.5 h-15Z" fill="#ffcf5a" className="bandiera" />
              <text x="-8" y="-13" textAnchor="end" fontSize="14" fontWeight="700" fill="var(--ink)">
                {meta.nome}
              </text>
            </g>
            </>
            )}
            {d && (
              <>
                <path d={`${d}L${pti[pti.length - 1][0]},${base}L${pti[0][0]},${base}Z`} fill={`url(#${id}f)`} className="sfuma" />
                <path d={d} fill="none" stroke={colore} strokeWidth="2.5" strokeLinecap="round" pathLength={1} className="disegna" />
              </>
            )}
            {attivo !== null && <path d={`M${ux},${pad.a - 8} V${base}`} stroke="var(--mut)" strokeWidth="1" />}
            <circle cx={ux} cy={uy} r="6" fill={colore} className={attivo === null ? 'impulso' : undefined} style={{ transformOrigin: `${ux}px ${uy}px` }} />
            <circle cx={ux} cy={uy} r="7.5" fill="var(--s1)" />
            <circle cx={ux} cy={uy} r="5" fill={colore} />
            <text x="2" y={H - 6} fontSize="12" fill="var(--mut)">
              {breve(x0)}
            </text>
            {parte > 0 && fx > 90 && fx < largo - 110 && (
              <text x={fx} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--mut)">
                {breve(ultimo.x)}
              </text>
            )}
            <text x={largo - 2} y={H - 6} textAnchor="end" fontSize="12" fill="var(--mut)">
              {meta ? new Date(x1).toLocaleDateString('it-IT', { month: 'short', year: 'numeric' }) : punti.length > 1 && breve(ultimo.x)}
            </text>
          </svg>
        )}
        {attivo !== null && (
          <div
            role="status"
            className="pointer-events-none absolute -top-2 z-10 rounded-xl border border-line bg-s1 px-2.5 py-1.5 text-[13px] whitespace-nowrap shadow-card"
            style={ux > largo / 2 ? { right: largo - ux + 10 } : { left: ux + 10 }}
          >
            {punti[k].etichetta}
          </div>
        )}
      </div>
      {punti.length > 1 && (
        <details className="mt-1 text-[14px]">
          <summary className="inline-flex min-h-9 cursor-pointer items-center gap-1 text-mut">
            Vedi i numeri <ChevronDown className="size-4" aria-hidden="true" />
          </summary>
          <ul className="max-h-48 overflow-y-auto tabular-nums">
            {[...punti].reverse().map((p) => (
              <li key={p.x + p.etichetta} className="flex justify-between border-t border-line py-1.5">
                <span className="text-mut">{breve(p.x)}</span>
                <b className="font-semibold">{formatta(p.y)}</b>
              </li>
            ))}
          </ul>
        </details>
      )}
    </figure>
  )
}
