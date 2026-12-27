import { memo } from 'react'
import { ALTA, CAMPI, CIMA, LARGA, lineaFino, PASSI, puntoDelPasso, sentieroA, VALLE, type P } from '../../lib/obiettivi/montagna'

/* La montagna intera, dalla valle alle stelle: crinali uno davanti all'altro, che cambiano colore salendo. */

const caso = (n: number) => {
  const x = Math.sin(n * 91.7 + 13.3) * 43758.5453
  return x - Math.floor(x)
}
type C = [number, number, number]
const rgb = (h: string): C => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as C
const misto = (a: C, b: C, k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k)) as C
const css = (c: C) => `rgb(${c.join(' ')})`
/** Il colore della montagna dalla cima (0) alla valle (1). */
const FASCE = (['#dfe8ff', '#a9bdf0', '#7d7fc4', '#5d5596', '#2f6a8c', '#1f7a78', '#1c6b52', '#34854f', '#6fae52'] as const).map(rgb)
const colore = (y: number) => {
  const t = Math.min(0.9999, Math.max(0, (y - 620) / (ALTA - 620))) * (FASCE.length - 1)
  return misto(FASCE[Math.floor(t)], FASCE[Math.floor(t) + 1], t % 1)
}
const NOTTE = rgb('#0b1030')

const CRINALI = Array.from({ length: 23 }, (_, i) => {
  const y = 905 + i * 108
  const p: P[] = [-30, 45, 120, 195, 270, 345, 420].map((x, k) => [x, y + (caso(i * 7 + k) - 0.5) * (y < 1700 ? 120 : 74)])
  // in alto punte di roccia, in basso colline morbide
  const d = y < 1750 ? p.flatMap(([x, b], k) => (k ? [`L${((x + p[k - 1][0]) / 2 + 8).toFixed(0)},${((b + p[k - 1][1]) / 2 + 20).toFixed(0)}`, `L${x},${b.toFixed(0)}`] : [`M${x},${b.toFixed(0)}`])).join('') : p.map(([x, b], k) => (k ? `S${x - 30},${b.toFixed(0)} ${x},${b.toFixed(0)}` : `M${x},${b.toFixed(0)}`)).join('')
  const c = colore(y)
  return { y, d: `${d}V${y + 230}H-30Z`, bordo: d, sopra: css(misto(c, [255, 255, 255], 0.1)), sotto: css(misto(c, NOTTE, 0.42)) }
})

const LAGHI = [1790, 1905].map((y) => ({ y, x: sentieroA(y) > 195 ? 82 : 308 }))

type Cosa = { x: number; y: number; s: number; tipo: 'albero' | 'pino' | 'sasso' | 'neve' | 'fiore' | 'ghiaccio'; n: number }
const COSE: Cosa[] = Array.from({ length: 350 }, (_, n): Cosa => {
  const y = 940 + caso(n) * (ALTA - 960)
  const t = (y - 620) / (ALTA - 620)
  const r = caso(n + 900)
  const tipo = t > 0.86 ? (r < 0.45 ? 'fiore' : r < 0.8 ? 'albero' : 'pino') : t > 0.58 ? (r < 0.88 ? 'pino' : 'sasso') : t > 0.42 ? (r < 0.5 ? 'pino' : 'sasso') : t > 0.26 ? (r < 0.75 ? 'sasso' : 'neve') : r < 0.55 ? 'ghiaccio' : 'neve'
  return { x: caso(n + 400) * 400 - 5, y, s: 0.75 + caso(n + 700) * 0.6, tipo, n }
})
  // il sentiero resta libero, anche dove curva
  .filter((c) => [-46, -28, -12, 0, 10].every((d) => Math.abs(sentieroA(Math.min(VALLE, c.y + d)) - c.x) > (c.tipo === 'fiore' ? 16 : 30)))
  .filter((c) => !(Math.abs(c.x - 92) < 62 && c.y > VALLE - 30 && c.y < VALLE + 78))
  .filter((c) => !LAGHI.some((l) => Math.abs(c.x - l.x) < 88 && c.y > l.y - 34 && c.y < l.y + 66))
  .sort((a, b) => a.y - b.y)

function Cosa({ c }: { c: Cosa }) {
  const base = colore(c.y)
  const scuro = css(misto(base, NOTTE, 0.55))
  const chiaro = css(misto(base, NOTTE, 0.22))
  const g = (x: React.ReactNode) => <g transform={`translate(${c.x.toFixed(0)} ${c.y.toFixed(0)}) scale(${c.s.toFixed(2)})`}>{x}</g>
  switch (c.tipo) {
    case 'pino':
      return g(<><path d="M0,-44 L9,-27 5,-27 13,-13 8,-13 16,2 -16,2 -8,-13 -13,-13 -5,-27 -9,-27Z" fill={scuro} /><path d="M0,-44 L9,-27 5,-27 13,-13 8,-13 16,2 0,2Z" fill={chiaro} opacity=".55" /><path d="M-2.5,2 h5 v6 h-5Z" fill="#3a2a2a" /></>)
    case 'albero':
      return g(<><path d="M-2.5,-8 h5 v14 h-5Z" fill="#6a4632" /><circle cy="-22" r="16" fill={scuro} /><circle cx="4" cy="-26" r="11" fill={chiaro} /></>)
    case 'fiore':
      return g(<><path d="M0,6 V-3" stroke="#2f7a45" strokeWidth="1.6" /><circle cy="-5" r="3.6" fill={['#ffd36a', '#ff9ac0', '#fff', '#ff8a5c'][c.n % 4]} /><circle cy="-5" r="1.3" fill="#a8541f" /></>)
    case 'sasso':
      return g(<><path d="M-17,5 L-11,-8 -2,-13 8,-9 15,5Z" fill={scuro} /><path d="M-11,-8 L-2,-13 8,-9 -1,-3Z" fill="#fff" opacity=".22" /></>)
    case 'ghiaccio':
      return g(<><path d="M-9,5 L-5,-16 0,5Z M-1,5 L6,-24 12,5Z" fill="#bfe6ff" /><path d="M6,-24 L12,5 6,5Z M-5,-16 L0,5 -4,5Z" fill="#7db4ee" /></>)
    default:
      return g(<path d="M-20,5 q4,-11 13,-8 q8,-8 16,0 q9,-1 11,8Z" fill="#fff" opacity=".85" />)
  }
}

const Tenda = ({ x, y, viva }: { x: number; y: number; viva: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cy="3" rx="34" ry="6" fill="#0b1030" opacity=".3" />
    <path d="M-28,2 L-2,-32 26,2Z" fill={viva ? '#ff8a4c' : '#6a70a0'} />
    <path d="M-2,-32 L26,2 34,-4 5,-33Z" fill={viva ? '#d8602c' : '#4c5285'} />
    <path d="M-11,2 L-2,-20 8,2Z" fill={viva ? '#ffe08a' : '#2b3060'} className={viva ? 'impulso-lieve' : undefined} />
    <path d="M-2,-32 V-46" stroke="#f4f5ff" strokeWidth="2" />
    <path d="M-2,-46 h15 l-4,4.5 4,4.5 h-15Z" fill={viva ? '#ffd36a' : '#8a90ba'} />
    {viva && (
      <g transform="translate(-42 2)">
        <path d="M-7,1 L7,-3 M-7,-3 L7,1" stroke="#6a4632" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M0,-18 q8,8 5,14 q-5,5 -10,0 q-3,-6 5,-14Z" fill="#ff9a3c" className="impulso-lieve" />
        <path d="M0,-10 q4,4 2,8 q-2,2 -4,0 q-2,-4 2,-8Z" fill="#ffe27a" />
      </g>
    )}
  </g>
)
/** Da che parte del sentiero c'è posto per la tenda. */
export const postoCampo = (a: number): P => {
  const [x, y] = puntoDelPasso(a)
  return [x > 195 ? x - 118 : x + 118, y + 6]
}

const Nuvola = ({ x, y, s, o, i }: { x: number; y: number; s: number; o: number; i: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <path className="nuvola-va" style={{ animationDelay: `${-i * 5}s` }} d="M-70,14 q-22,0 -22,-17 q0,-17 20,-17 q6,-23 31,-20 q17,-22 41,-6 q27,-9 33,13 q24,0 24,24 q0,23 -26,23Z" fill="#eef2ff" />
  </g>
)

/** Il disegno tra `da` e `a` (così in Oggi se ne disegna solo un pezzo). */
export const Paesaggio = memo(function Paesaggio({ fatti, da = 0, a = ALTA, className }: { fatti: number; da?: number; a?: number; className?: string }) {
  const dentro = (y: number, m = 60) => y > da - m && y < a + m
  return (
    <svg viewBox={`0 ${da} ${LARGA} ${a - da}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="mt-cielo" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="1000">
          <stop offset="0" stopColor="#060919" />
          <stop offset=".35" stopColor="#161f58" />
          <stop offset=".65" stopColor="#5a3f95" />
          <stop offset=".88" stopColor="#d8708f" />
          <stop offset="1" stopColor="#ffb487" />
        </linearGradient>
        <linearGradient id="mt-aurora" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5affc8" stopOpacity="0" />
          <stop offset=".6" stopColor="#5affc8" stopOpacity=".55" />
          <stop offset="1" stopColor="#7a6bff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="mt-luce" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={CIMA} y2="1000">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".45" stopColor="#c9d6ff" />
          <stop offset="1" stopColor="#7f93dc" />
        </linearGradient>
        <linearGradient id="mt-ombra" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={CIMA} y2="1000">
          <stop offset="0" stopColor="#b4c2f5" />
          <stop offset="1" stopColor="#4d589f" />
        </linearGradient>
        <linearGradient id="mt-acqua" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8fe6f5" />
          <stop offset="1" stopColor="#2b7fc4" />
        </linearGradient>
        {CRINALI.filter((c) => c.y > da - 260 && c.y < a + 80).map((c, i) => (
          <linearGradient key={c.y} id={`mt-c${c.y}`} data-i={i} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={c.sopra} />
            <stop offset="1" stopColor={c.sotto} />
          </linearGradient>
        ))}
      </defs>
      {da < 1100 && (
        <>
          <rect width={LARGA} height="1100" fill="url(#mt-cielo)" />
          {Array.from({ length: 70 }, (_, i) => (
            <circle key={i} cx={caso(i + 50) * LARGA} cy={caso(i + 150) ** 1.3 * 620} r={0.6 + caso(i + 250) * 1.3} fill="#fff" opacity=".85" className={i % 4 ? undefined : 'stella'} style={i % 4 ? undefined : { animationDelay: `${(i % 7) * 0.6}s` }} />
          ))}
          <path d="M-20,250 C60,120 120,230 200,140 S340,110 420,60 V230 C340,250 300,270 210,280 S60,300 -20,360Z" fill="url(#mt-aurora)" className="impulso-lieve" style={{ animationDuration: '9s' }} />
          <circle cx="316" cy="236" r="24" fill="#fff4cf" />
          <circle cx="306" cy="229" r="22" fill="#1b2360" opacity=".9" />
          <path d="M-10,880 L60,700 104,770 150,660 214,800 276,690 320,760 372,650 400,720 V1100 H-10Z" fill="#8a5aa8" opacity=".55" />
          {/* la cima: un versante al sole e uno in ombra */}
          <path d={`M195,${CIMA - 6} L150,520 126,560 78,700 44,760 -20,930 V1120 H240 V760Z`} fill="url(#mt-luce)" />
          <path d={`M195,${CIMA - 6} L214,470 246,540 268,570 316,710 350,770 410,920 V1120 H195 L226,900 180,780 214,660 184,560Z`} fill="url(#mt-ombra)" />
          <path d="M126,560 L150,520 158,600 120,690Z M44,760 L78,700 96,800 40,880Z M150,700 L172,760 140,860Z" fill="#fff" opacity=".5" />
          <path d="M268,570 L316,710 280,680Z M240,760 L300,860 262,900Z" fill="#2c3475" opacity=".3" />
        </>
      )}
      {CRINALI.filter((c) => c.y > da - 260 && c.y < a + 80).map((c) => (
        <g key={c.y}>
          <path d={c.d} fill={`url(#mt-c${c.y})`} />
          <path d={c.bordo} fill="none" stroke="#fff" strokeOpacity={c.y < 1500 ? 0.55 : 0.14} strokeWidth={c.y < 1500 ? 5 : 2} strokeLinejoin="round" />
        </g>
      ))}
      <rect y={ALTA - 60} width={LARGA} height="80" fill="#3f7d3f" />
      {LAGHI.filter((l) => dentro(l.y, 100)).map((l) => (
        <g key={l.y} transform={`translate(${l.x} ${l.y})`}>
          <path d="M-70,0 q8,-26 50,-24 q52,-10 82,12 q20,20 -18,30 q-60,16 -96,2 q-20,-6 -18,-20Z" fill="#0b1030" opacity=".25" transform="translate(0 4)" />
          <path d="M-70,0 q8,-26 50,-24 q52,-10 82,12 q20,20 -18,30 q-60,16 -96,2 q-20,-6 -18,-20Z" fill="url(#mt-acqua)" />
          <path d="M-40,-8 h34 M0,2 h40 M-30,10 h22" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
        </g>
      ))}
      {/* il sentiero: chiaro quello che manca, acceso quello fatto */}
      <path d={lineaFino(PASSI)} fill="none" stroke="#0b1030" strokeOpacity=".28" strokeWidth="19" strokeLinecap="round" transform="translate(0 3)" />
      <path d={lineaFino(PASSI)} fill="none" stroke="#f3e3c3" strokeOpacity=".5" strokeWidth="15" strokeLinecap="round" />
      <path d={lineaFino(PASSI)} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" strokeLinecap="round" strokeDasharray=".1 9" />
      {COSE.filter((c) => dentro(c.y)).map((c) => (
        <Cosa key={c.n} c={c} />
      ))}
      {/* la baita da cui si parte */}
      {a > VALLE - 40 && (
        <g transform={`translate(92 ${VALLE + 34})`}>
          <ellipse cy="4" rx="46" ry="7" fill="#0b1030" opacity=".25" />
          <path d="M-32,-30 h64 v34 h-64Z" fill="#9a5f3c" />
          <path d="M-32,-20 h64 M-32,-10 h64" stroke="#7d4a2d" strokeWidth="2" />
          <path d="M-42,-26 L0,-60 42,-26Z" fill="#c9463a" />
          <path d="M-8,4 v-20 h16 v20Z" fill="#5a3422" />
          <path d="M-26,-22 h12 v11 h-12Z M14,-22 h12 v11 h-12Z" fill="#ffe08a" className="impulso-lieve" />
          <path d="M18,-44 v-16 h8 v22Z" fill="#7d4a2d" />
        </g>
      )}
      {CAMPI.slice(1, -1).map((c) => {
        const [x, y] = postoCampo(c.a)
        return dentro(y) && <Tenda key={c.a} x={x} y={y} viva={fatti >= c.a} />
      })}
      {/* la bandiera in cima */}
      {da < CIMA && (
        <g transform={`translate(195 ${CIMA - 4})`}>
          <path d="M0,0 V-62" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M1,-62 q14,-7 24,0 t22,0 v24 q-10,7 -22,0 t-24,0Z" fill={fatti >= PASSI ? '#ffb02e' : '#ff5d6c'} className="bandiera" style={{ transformOrigin: '0 -50px' }} />
        </g>
      )}
      {/* dove non sei ancora arrivato ci sono le nuvole: si alzano quando ci arrivi */}
      {CAMPI.slice(1).map((c, i) => {
        const y = puntoDelPasso(c.a - 14)[1]
        return fatti < c.a - 20 && dentro(y, 120) && (
          <g key={c.a}>
            <Nuvola i={i} x={70} y={y - 20} s={1.25} o={0.8} />
            <Nuvola i={i + 2} x={310} y={y + 14} s={1.35} o={0.72} />
            <Nuvola i={i + 4} x={190} y={y - 6} s={1} o={0.62} />
          </g>
        )
      })}
    </svg>
  )
})
