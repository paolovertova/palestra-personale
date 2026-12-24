import { useId } from 'react'
import { BANDIERE, quotaSentiero, TAPPE } from '../../lib/obiettivi/anno'

type P = [number, number]

/** Il sentiero: dalla valle alla cima, a tornanti. */
const SENTIERO: P[] = [[44, 424], [120, 412], [196, 394], [236, 374], [196, 352], [128, 336], [118, 314], [170, 296], [244, 280], [268, 260], [232, 240], [186, 224], [188, 204], [228, 188], [252, 170], [234, 152], [222, 136], [238, 118], [236, 98]]

/** Curva morbida che passa per tutti i punti (Catmull-Rom), campionata fitta. */
function liscia(p: P[], passi = 14): P[] {
  const r: P[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]]
    for (let k = 0; k < passi; k++) {
      const t = k / passi
      const f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t)
      r.push([f(0), f(1)])
    }
  }
  return [...r, p[p.length - 1]]
}
const CURVA = liscia(SENTIERO)
const LUNGHEZZE = CURVA.reduce<number[]>((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - CURVA[i - 1][0], p[1] - CURVA[i - 1][1]) : 0], [])
const TOTALE = LUNGHEZZE[LUNGHEZZE.length - 1]

const indiceA = (q: number) => Math.max(1, LUNGHEZZE.findIndex((l) => l >= Math.min(1, q) * TOTALE - 1e-6))
const puntoA = (q: number): P => CURVA[q <= 0 ? 0 : indiceA(q)]
const linea = (p: P[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')

const STELLE: [number, number, number][] = [[30, 40, 1.1], [62, 92, 0.8], [88, 28, 1.4], [122, 66, 0.9], [150, 24, 0.8], [172, 104, 1], [206, 40, 1.2], [262, 30, 0.8], [292, 74, 1.3], [322, 26, 0.9], [352, 58, 1.1], [372, 104, 0.8], [312, 122, 0.8], [40, 140, 0.9], [104, 126, 0.7], [140, 150, 0.7], [18, 98, 0.7]]
const ABETI: [number, number, number][] = [[14, 446, 1.15], [34, 458, 0.9], [66, 466, 1.1], [292, 440, 0.8], [314, 446, 1.15], [338, 438, 0.95], [358, 450, 1.3], [382, 440, 1], [272, 456, 1], [98, 470, 0.8]]

/** La montagna della corsa: si sale dai primi 5 km fino alla mezza maratona. Notte e alba anche col tema chiaro. */
export function Montagna({ km, mini = false }: { km: number; mini?: boolean }) {
  const id = useId().replace(/:/g, '')
  const q = quotaSentiero(km)
  const [mx, my] = puntoA(q)
  const fatto = CURVA.slice(0, (q <= 0 ? 0 : indiceA(q)) + 1)
  const u = (n: string) => `url(#${id}${n})`
  return (
    <svg viewBox={mini ? '0 52 390 390' : '0 0 390 480'} className="block h-auto w-full" role="img" aria-label={`La salita della corsa: sei a ${km.toLocaleString('it-IT')} km, le bandiere sono a 5, 10 e 21 km`}>
      <defs>
        <linearGradient id={`${id}cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1030" />
          <stop offset=".38" stopColor="#2a2a63" />
          <stop offset=".62" stopColor="#8a4a78" />
          <stop offset=".82" stopColor="#ff8f5a" />
          <stop offset="1" stopColor="#ffd08a" />
        </linearGradient>
        <radialGradient id={`${id}sole`}>
          <stop offset="0" stopColor="#ffe9b8" stopOpacity=".95" />
          <stop offset=".25" stopColor="#ffc27a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff8f5a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}lontani`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d4a86" />
          <stop offset="1" stopColor="#e08a7c" />
        </linearGradient>
        <linearGradient id={`${id}medi`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#43407c" />
          <stop offset="1" stopColor="#7d4f80" />
        </linearGradient>
        <linearGradient id={`${id}luce`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b6bb0" />
          <stop offset=".55" stopColor="#34427f" />
          <stop offset="1" stopColor="#1a2450" />
        </linearGradient>
        <linearGradient id={`${id}ombra`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38407f" />
          <stop offset="1" stopColor="#121a3c" />
        </linearGradient>
        <linearGradient id={`${id}neve`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffd9c2" />
        </linearGradient>
        <linearGradient id={`${id}valle`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141b3d" />
          <stop offset="1" stopColor="#080c1e" />
        </linearGradient>
        <linearGradient id={`${id}velo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb27a" stopOpacity="0" />
          <stop offset="1" stopColor="#ffb27a" stopOpacity=".28" />
        </linearGradient>
        <filter id={`${id}alone`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width="390" height="480" fill={u('cielo')} />
      {STELLE.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" className="stella" style={{ animationDelay: `${(i % 6) * 0.7}s` }} />
      ))}
      <circle cx="70" cy="274" r="140" fill={u('sole')} />
      <circle cx="70" cy="274" r="24" fill="#fff0c9" />
      {/* catene lontane */}
      <path d="M0,318 L34,286 58,300 96,252 128,284 160,262 196,300 250,250 300,292 338,258 390,300 V480 H0Z" fill={u('lontani')} />
      <path d="M0,364 L40,322 70,346 118,296 150,330 214,350 290,312 330,268 362,300 390,280 V480 H0Z" fill={u('medi')} />
      <rect y="250" width="390" height="230" fill={u('velo')} />
      {/* la montagna: versante al sole e versante in ombra */}
      <path d="M-20,452 L38,392 62,366 84,330 104,314 124,270 150,238 160,204 184,172 196,136 216,116 236,84 L246,128 238,168 256,208 244,262 262,318 250,380 270,452 V480 H-20Z" fill={u('luce')} />
      <path d="M236,84 L254,112 268,124 282,160 304,184 312,218 334,248 346,290 370,322 410,392 410,480 270,480 270,452 250,380 262,318 244,262 256,208 238,168 246,128Z" fill={u('ombra')} />
      <path d="M124,270 L150,238 160,204 168,246 150,292Z M84,330 L104,314 112,352 88,384Z M184,172 L196,136 204,176 192,206Z M216,300 L232,330 214,372 200,336Z" fill="#7d8bd0" opacity=".22" />
      <path d="M282,160 L304,184 312,218 290,206Z M334,248 L346,290 326,286Z M280,300 L306,344 292,398 274,352Z" fill="#0a1030" opacity=".28" />
      {/* neve in cima */}
      <path d="M236,84 L216,116 196,136 190,154 204,146 210,158 222,142 230,160 240,146 246,128Z" fill={u('neve')} />
      <path d="M236,84 L254,112 268,124 276,144 264,138 256,152 248,138 240,146 246,128Z" fill="#b9bfe6" />
      {/* sentiero */}
      <path d={linea(CURVA)} fill="none" stroke="#0a1030" strokeOpacity=".4" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d={linea(CURVA)} fill="none" stroke="#dfe3ff" strokeOpacity=".75" strokeWidth="2.4" strokeLinecap="round" strokeDasharray=".1 7" />
      <path d={linea(fatto)} fill="none" stroke="#ff8a4c" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity=".55" filter={u('alone')} />
      <path d={linea(fatto)} fill="none" stroke="#ffb070" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="disegna" />
      {/* bandiere delle tappe */}
      {TAPPE.map((t, i) => {
        const [x, y] = puntoA(BANDIERE[i])
        const presa = km >= t.km
        const destra = i !== 1
        const lx = destra ? x + 32 : x - 32
        return (
          <g key={t.km}>
            <ellipse cx={x} cy={y + 1} rx="6" ry="2.4" fill="#0a1030" opacity=".5" />
            <path d={`M${x},${y} V${y - 34}`} stroke="#f4f5ff" strokeWidth="2.2" strokeLinecap="round" />
            <path d={`M${x},${y - 34} q8,-4 13,0 t12,0 v13 q-6,4 -12,0 t-13,0Z`} fill={presa ? '#ffb070' : '#f4f5ff'} className="bandiera" style={{ transformOrigin: `${x}px ${y - 28}px` }} />
            {!mini && <g transform={`translate(${destra ? lx : lx - 78},${y - 38})`}>
              <rect width="78" height="36" rx="11" fill="#0a1030" fillOpacity=".72" />
              <text x="11" y="15.5" fontSize="13.5" fontWeight="800" fill="#fff" fontFamily="var(--font-titolo)">
                {t.nome}
              </text>
              <text x="11" y="28.5" fontSize="10" fill="#d5d9f5">
                {presa ? 'fatto ✓' : t.entro}
              </text>
            </g>}
          </g>
        )
      })}
      {/* valle e abeti */}
      <path d="M0,440 Q60,424 128,444 T262,440 T390,428 V480 H0Z" fill={u('valle')} />
      {ABETI.map(([x, y, s], i) => (
        <path key={i} transform={`translate(${x},${y}) scale(${s})`} d="M0,-40 L8,-24 4.5,-24 12,-11 7,-11 15,3 -15,3 -7,-11 -12,-11 -4.5,-24 -8,-24Z M-2,3 h4 v7 h-4Z" fill={i % 2 ? '#0b1129' : '#0f1736'} />
      ))}
      {/* tu */}
      <circle cx={mx} cy={my} r="9" fill="#ff8a4c" className="impulso" style={{ transformOrigin: `${mx}px ${my}px` }} />
      <circle cx={mx} cy={my} r="8.5" fill="#fff" />
      <circle cx={mx} cy={my} r="5.5" fill="#ff7a35" />
    </svg>
  )
}
