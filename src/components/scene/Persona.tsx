type P = [number, number]

/** Il personaggio dell'app: ossa e articolazioni, così lo metto in qualsiasi posa. Le coordinate partono dai piedi (0,0). */
export interface Posa {
  testa: P
  collo: P
  bacino: P
  /** gomito e mano; il primo è il braccio più lontano */
  braccia: [[P, P], [P, P]]
  /** ginocchio, caviglia e punta del piede; la prima è la gamba più lontana */
  gambe: [[P, P, P], [P, P, P]]
}

export const CORRE: Posa = { testa: [10, -72], collo: [5, -58], bacino: [-1, -34], braccia: [[[17, -48], [25, -59]], [[-9, -47], [0, -38]]], gambe: [[[-7, -18], [-23, -7], [-20, 0]], [[18, -35], [19, -14], [27, -13]]] }
export const GUERRIERO: Posa = { testa: [0, -73], collo: [0, -60], bacino: [0, -33], braccia: [[[-20, -57], [-39, -57]], [[20, -57], [39, -57]]], gambe: [[[18, -18], [36, -3], [43, -2]], [[-23, -29], [-25, -3], [-33, -2]]] }
export const SDRAIATO: Posa = { testa: [-38, -16], collo: [-25, -12], bacino: [2, -6], braccia: [[[-34, -4], [-44, -10]], [[-36, -3], [-46, -11]]], gambe: [[[20, -20], [31, -4], [38, -5]], [[22, -10], [42, -7], [48, -12]]] }

const l = (...p: P[]) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('')
const meta = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

export function Persona({ posa, x, y, scala = 1, specchio = false }: { posa: Posa; x: number; y: number; scala?: number; specchio?: boolean }) {
  const { testa, collo, bacino, braccia, gambe } = posa
  const spalla = meta(collo, bacino, 0.12)
  const gamba = ([g, c, p]: [P, P, P], lontana: boolean) => (
    <>
      <path d={l(bacino, g, c)} stroke={lontana ? '#cf8c6a' : '#f0b08c'} strokeWidth="7.6" />
      <path d={l(bacino, meta(bacino, g, 0.72))} stroke={lontana ? '#16233a' : '#22334f'} strokeWidth="10.5" />
      <path d={l(c, p)} stroke={lontana ? '#d96a2c' : '#ff8a4c'} strokeWidth="7" />
    </>
  )
  const braccio = ([g, m]: [P, P], lontano: boolean) => (
    <>
      <path d={l(spalla, g, m)} stroke={lontano ? '#cf8c6a' : '#f6bd9a'} strokeWidth="6" />
      <path d={l(spalla, meta(spalla, g, 0.45))} stroke={lontano ? '#2f8fd8' : '#7ad6ff'} strokeWidth="7.6" />
    </>
  )
  return (
    <g transform={`translate(${x},${y}) scale(${specchio ? -scala : scala},${scala})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {braccio(braccia[0], true)}
      {gamba(gambe[0], true)}
      {gamba(gambe[1], false)}
      <path d={l(meta(collo, testa, 0.2), testa)} stroke="#e0a080" strokeWidth="6" />
      <path d={l(meta(collo, bacino, 0.17), meta(collo, bacino, 0.84))} stroke="#4fb8f2" strokeWidth="14.5" />
      <path d={l(meta(collo, bacino, 0.17), meta(collo, bacino, 0.5))} stroke="#62c6fa" strokeWidth="14.5" />
      <circle cx={testa[0]} cy={testa[1]} r="8.6" fill="#f6bd9a" />
      <path d={`M${testa[0] - 8.8},${testa[1] + 1} a8.8,8.8 0 0 1 16.8,-4.4 q-5,1.6 -9.6,.2 q-2,4.4 -7.2,4.2Z`} fill="#3f2a20" />
      {braccio(braccia[1], false)}
    </g>
  )
}
