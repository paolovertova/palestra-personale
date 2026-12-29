import { useId } from 'react'
import { nomeUmore } from '../../lib/diario/diario'
import { Quadrante } from './Quadrante'

/* La fiammella di «Come stai»: piccola e azzurra quando sei giù, un fuoco che ride e fa scintille quando sei al massimo. */

type Rgb = [number, number, number]
/** Il colore del fuoco ai voti 1, 4, 6, 8 e 10. */
const TAPPE: { v: number; c: Rgb }[] = [
  { v: 1, c: [79, 125, 255] },
  { v: 4, c: [79, 180, 255] },
  { v: 6, c: [255, 194, 58] },
  { v: 8, c: [255, 154, 42] },
  { v: 10, c: [255, 90, 36] },
]
/** Tra l'azzurro e il giallo passa dal bianco caldo, come una fiamma vera, invece che dal grigio. */
function tinta(v: number, bianco = 0) {
  const k = Math.max(1, TAPPE.findIndex((t) => t.v >= v))
  const [a, b] = [TAPPE[k - 1], TAPPE[k]]
  const x = (v - a.v) / (b.v - a.v)
  const chiaro = Math.max(bianco, a.v === 4 ? Math.sin(Math.PI * x) * 0.45 : 0)
  return `rgb(${a.c.map((n, j) => Math.round((n + (b.c[j] - n) * x) * (1 - chiaro) + [255, 248, 226][j] * chiaro)).join(' ')})`
}
const tra = (v: number, da: number, a: number) => Math.min(1, Math.max(0, (v - da) / (a - da)))
const SCURO = '#2a1020'
const FUORI = 'M100,26 C108,56 147,72 147,116 C147,146 126,162 100,162 C74,162 53,146 53,116 C53,96 66,88 70,68 C80,76 83,84 84,90 C94,74 98,52 100,26Z'
const DENTRO = 'M102,70 C106,90 131,98 131,126 C131,146 116,156 100,156 C84,156 69,146 69,128 C69,116 76,110 80,100 C86,105 88,110 90,114 C98,102 102,88 102,70Z'
const SCINTILLE = [[62, 78, 0], [138, 66, 0.7], [76, 50, 1.3], [128, 40, 1.9], [150, 92, 2.4]]

function Fiammella({ v }: { v: number }) {
  const id = useId().replace(/:/g, '')
  const colore = tinta(v)
  const ridi = tra(v, 7.8, 8.8)
  const giu = 1 - tra(v, 1, 3.5)
  const by = 141 - tra(v, 1, 6) * 4
  return (
    <svg viewBox="0 0 200 200" className="size-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}a`}>
          <stop offset="0" stopColor={colore} stopOpacity=".6" />
          <stop offset="1" stopColor={colore} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={colore} />
          <stop offset="1" stopColor={tinta(Math.max(1, v - 1.4), 0.12)} />
        </linearGradient>
      </defs>
      <g style={{ transform: `translate(100px, 172px) scale(${0.62 + tra(v, 1, 10) * 0.56}) translate(-100px, -162px)` }}>
        <circle cx="100" cy="112" r="98" fill={`url(#${id}a)`} />
        <ellipse cx="100" cy="162" rx="46" ry="7" fill={colore} opacity=".35" />
        <g className="fiammella">
          <path d={FUORI} fill={`url(#${id}f)`} />
          <path d={DENTRO} fill={tinta(v, 0.62)} className="fiammella-dentro" />
        </g>
        <g opacity={tra(v, 7.5, 9.5)} fill={tinta(v, 0.4)}>
          {SCINTILLE.map(([x, y, d]) => (
            <circle key={x} cx={x} cy={y} r="3.2" className="scintilla" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
        <g fill="none" stroke={SCURO} strokeWidth="4.6" strokeLinecap="round">
          <g opacity={giu} strokeWidth="3.4">
            <path d="M80,112 L91,107 M120,112 L109,107" />
          </g>
          <g opacity={1 - ridi} fill={SCURO} stroke="none">
            <g className="occhi" style={{ transformOrigin: '100px 121px' }}>
              {[86, 114].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="121" rx="5.4" ry={5.4 + tra(v, 1, 5) * 2} />
                  <circle cx={x - 1.7} cy="118" r="1.7" fill="#fff" />
                </g>
              ))}
            </g>
          </g>
          <path d="M79,124 q7,-10 14,0 M107,124 q7,-10 14,0" opacity={ridi} />
          <path d={`M89,${by} Q100,${by - 9 + tra(v, 1, 8) * 21} 111,${by}`} opacity={1 - ridi} />
          <path d="M87,133 Q100,137 113,133 Q111,151 100,151 Q89,151 87,133Z" fill={SCURO} stroke="none" opacity={ridi} />
          <path d="M93,146 Q100,140 107,146 Q104,150 100,150 Q96,150 93,146Z" fill="#ff6b7d" stroke="none" opacity={ridi} />
        </g>
      </g>
    </svg>
  )
}

/** «Come stai» da 1 a 10: girando il pallino la fiammella cresce. */
export const CerchioUmore = ({ voto, onVoto }: { voto?: number; onVoto: (v: number) => void }) => (
  <Quadrante voto={voto} onVoto={onVoto} colore={(v) => tinta(v)} nome={(n) => `${n} · ${nomeUmore(n)}`} domanda="Come stai, da 1 a 10" invito="Gira il pallino e accendi il fuoco" premio="🔥" figura={(v, scelto) => <Fiammella v={scelto ? v : 6} />} />
)
