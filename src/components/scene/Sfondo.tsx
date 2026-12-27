import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { ROSA } from '../../app/versione'
import { momentoDi } from './Scene'

/* Il cielo dietro a tutta l'app: aurora, stelle e monti. Cambia con l'ora e prende il colore della pagina. */

/** Cielo in alto, a metà e all'orizzonte, e i due colori dell'aurora quando la pagina non ne ha di suoi. */
const ORE = {
  alba: ['#0d1030', '#2a1846', '#5b2a48', '#ff9a76', '#a06bff'],
  giorno: ['#081430', '#0d2347', '#154058', '#3fb4ff', '#38e0b8'],
  tramonto: ['#120c2c', '#2f1440', '#5e2438', '#ff7a4c', '#e0489a'],
  notte: ['#070a1c', '#10133a', '#1f1c52', '#5a6bff', '#3fd6c0'],
}
const ORE_ROSA = {
  alba: ['#ffd9e4', '#ffd0dc', '#ffc9c2', '#ffb27d', '#ff8fc0'],
  giorno: ['#ffd6e8', '#ffcfe2', '#ffd9ea', '#ff9cc8', '#c9a4ff'],
  tramonto: ['#ffd0de', '#ffc3d3', '#ffc0b0', '#ff9b6a', '#ff7bb0'],
  notte: ['#f8cdea', '#f6c4e4', '#efbdee', '#b98cff', '#ff8cc4'],
}
/** I colori dell'aurora nelle pagine che hanno un loro paesaggio. */
const PAGINE: [string, string, string][] = [
  ['/corsa', '#ff7a45', '#c13d9a'],
  ['/mobilita', '#2fd0a5', '#3a9bd8'],
  ['/progressi', '#a45cff', '#ffb13d'],
  ['/obiettivi', '#5a7bff', '#ffb13d'],
  ['/cibo', '#4fd06a', '#d8c23a'],
  ['/integratori', '#7c6bff', '#3fd6c0'],
  ['/coach', '#3a8bff', '#ff8a45'],
]

/** Numeri sempre uguali: le stelle non si spostano cambiando pagina. */
const caso = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}
const STELLE = Array.from({ length: 70 }, (_, i) => ({ x: caso(i + 1) * 400, y: caso(i + 101) ** 1.4 * 620, r: 0.5 + caso(i + 201) * 1.1, viva: i % 6 === 0, dopo: caso(i + 301) * 5 }))

export function Sfondo() {
  const { pathname } = useLocation()
  const ora = momentoDi(new Date().getHours())
  const [alto, meta, basso, a0, b0] = (ROSA ? ORE_ROSA : ORE)[ora]
  // nel rosa verdi e blu diventerebbero grigi: lì resta il colore dell'ora
  const pagina = !ROSA && PAGINE.find(([p]) => pathname.startsWith(p))
  const [a, b] = pagina ? [pagina[1], pagina[2]] : [a0, b0]
  const cielo = useMemo(
    () => (
      <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <g fill="#fff">
          {STELLE.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={ROSA ? s.r * 1.5 : s.r} opacity={ROSA ? 0.8 : 0.35 + s.r * 0.35} className={s.viva ? 'brilla' : undefined} style={s.viva ? { animationDelay: `${s.dopo}s` } : undefined} />
          ))}
        </g>
      </svg>
    ),
    [],
  )
  return (
    <div aria-hidden="true" className={`sfondo-app pointer-events-none fixed inset-0 -z-10 overflow-hidden ${ora}`} style={{ '--cielo-a': alto, '--cielo-b': meta, '--cielo-c': basso, '--aurora-a': a, '--aurora-b': b } as React.CSSProperties}>
      {cielo}
      <span className="aurora aurora-1" />
      <span className="aurora aurora-2" />
      <span className="aurora aurora-3" />
      {!ROSA && <span className="cadente" />}
      <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[30vh] w-full">
        <path d="M0,120 L48,74 L82,104 L136,42 L186,98 L226,66 L282,116 L330,58 L400,112 V200 H0Z" fill="var(--monti-1)" />
        <path d="M0,152 L40,122 L92,150 L150,108 L214,152 L268,126 L322,156 L372,118 L400,136 V200 H0Z" fill="var(--monti-2)" />
        <path d="M0,176 Q100,150 200,172 T400,166 V200 H0Z" fill="var(--monti-3)" />
      </svg>
    </div>
  )
}
