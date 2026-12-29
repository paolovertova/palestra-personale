import { nomeUmore } from '../../lib/diario/diario'
import { Quadrante } from './Quadrante'

/* La faccina 3D di «Come stai»: 49 foto da triste a felice (strumenti/oggetti, `facce`), in una griglia 7×7. */
const LATO = 7
const COLORI = ['', '#6f86ff', '#6497ff', '#5aa9ff', '#5cc3d8', '#5fdcb0', '#e8d650', '#ffc936', '#ffb52e', '#ffa234', '#ff8f3a']

function Faccina({ v }: { v: number }) {
  const i = Math.round(((v - 1) / 9) * (LATO * LATO - 1))
  return (
    <div
      aria-hidden="true"
      className="faccina size-full"
      style={{ backgroundImage: `url(${import.meta.env.BASE_URL}oggetti/facce.webp)`, backgroundSize: `${LATO * 100}%`, backgroundPosition: `${((i % LATO) / (LATO - 1)) * 100}% ${(Math.floor(i / LATO) / (LATO - 1)) * 100}%` }}
    />
  )
}

/** «Come stai» da 1 a 10: girando il pallino la faccina cambia espressione. */
export const CerchioUmore = ({ voto, onVoto }: { voto?: number; onVoto: (v: number) => void }) => (
  <Quadrante voto={voto} onVoto={onVoto} colore={(v) => COLORI[Math.round(v)]} nome={(n) => `${n} · ${nomeUmore(n)}`} domanda="Come stai, da 1 a 10" invito="Gira il pallino e dimmi come stai" premio="😄" figura={(v, scelto) => <Faccina v={scelto ? v : 6.2} />} />
)
