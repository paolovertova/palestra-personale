import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import { PianoAlimentare } from '../components/cibo/PianoAlimentare'
import { classiBottone } from '../components/ui/Bottone'
import { Testata } from '../components/scene/Testata'

/** Cibo: tocchi un giorno e vedi i suoi pasti, da spuntare, cambiare e scambiare. */
export default function Cibo() {
  return (
    <>
      <Testata scena="cibo" titolo="Cibo" sottotitolo="Spunta i pasti quando li mangi come da piano." />
      <PianoAlimentare />
      <Link to="/coach" className={`${classiBottone('normale')} mt-4`}>
        <MessageCircle aria-hidden="true" /> Chiedi consiglio al Coach
      </Link>
    </>
  )
}
