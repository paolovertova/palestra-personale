import type { CSSProperties, ReactNode } from 'react'

/** Durata di un passo completo (due appoggi), la stessa dei keyframes in index.css. */
const PASSO = 0.74
/** Posa ferma per chi ha chiesto meno movimento: la stessa di metà falcata. */
const gradi = (r: number, fase: number): CSSProperties => ({ transform: `rotate(${r}deg)`, animationDelay: `${-fase * PASSO}s` })

function Gamba({ fase, anca, ginocchio, colori: [pelle, corto, scarpa] }: { fase: number; anca: number; ginocchio: number; colori: string[] }) {
  return (
    <g className="corre-anca" style={gradi(anca, fase)}>
      <g transform="translate(0,17)">
        <g className="corre-ginocchio" style={gradi(ginocchio, fase)}>
          <path d="M0,0 V17" stroke={pelle} strokeWidth="7" />
          <path d="M0,17.6 L8,18.4" stroke={scarpa} strokeWidth="7" />
        </g>
      </g>
      <path d="M0,0 V17" stroke={pelle} strokeWidth="8" />
      <path d="M0,0 V12" stroke={corto} strokeWidth="10.5" />
    </g>
  )
}

function Braccio({ fase, spalla, colori: [pelle, manica] }: { fase: number; spalla: number; colori: string[] }) {
  return (
    <g className="corre-spalla" style={gradi(spalla, fase)}>
      <path d="M0,0 V12 L11.5,9" stroke={pelle} strokeWidth="5.8" />
      <path d="M0,0 V6" stroke={manica} strokeWidth="7.6" />
    </g>
  )
}

const Busto = ({ children }: { children: ReactNode }) => <g transform="rotate(9)">{children}</g>

/** Il corridore: anche, ginocchia e braccia girano davvero, sfalsate di mezzo passo. Le coordinate partono dai piedi. */
export function Corridore({ x, y, scala = 1 }: { x: number; y: number; scala?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scala})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="corre-corpo">
        <g transform="translate(0,-38)">
          <Busto>
            <g transform="translate(0,-21)">
              <Braccio fase={0} spalla={-40} colori={['#cf8c6a', '#2f8fd8']} />
            </g>
          </Busto>
          <Gamba fase={0.5} anca={22} ginocchio={70} colori={['#cf8c6a', '#16233a', '#d96a2c']} />
          <Gamba fase={0} anca={-34} ginocchio={40} colori={['#f0b08c', '#22334f', '#ff8a4c']} />
          <Busto>
            <path d="M0,-24 V-34" stroke="#e0a080" strokeWidth="6" />
            <path d="M0,-3 V-19" stroke="#4fb8f2" strokeWidth="14.5" />
            <path d="M0,-12 V-19" stroke="#62c6fa" strokeWidth="14.5" />
            <g transform="translate(2,-38) rotate(-7)">
              <circle r="8.6" fill="#f6bd9a" />
              <path d="M-8.8,1 a8.8,8.8 0 0 1 16.8,-4.4 q-5,1.6 -9.6,.2 q-2,4.4 -7.2,4.2Z" fill="#3f2a20" />
            </g>
            <g transform="translate(0,-21)">
              <Braccio fase={0.5} spalla={45} colori={['#f6bd9a', '#7ad6ff']} />
            </g>
          </Busto>
        </g>
      </g>
    </g>
  )
}
