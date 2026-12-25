import { ClipboardPaste, PencilLine } from 'lucide-react'
import { Link } from 'react-router'
import { useImpostazioni } from '../../store/impostazioni'
import { classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

/** La prima volta nella versione rosa: come ti chiami e dov'è la tua scheda. Sparisce quando nel piano c'è qualcosa. */
export function Benvenuto() {
  const { nome, imposta } = useImpostazioni()
  return (
    <Card>
      <h2 className="text-xl font-bold">Benvenuta! Partiamo da te</h2>
      <label className="mt-4 grid gap-1.5">
        <span className="font-medium">Come ti chiami?</span>
        <input value={nome} onChange={(e) => imposta('nome', e.target.value)} maxLength={24} autoComplete="given-name" placeholder="Il tuo nome" className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-s2 px-3" />
      </label>
      <p className="mt-5 font-medium">La tua scheda</p>
      <p className="mt-0.5 mb-3 text-[15px] text-mut">Incolla il testo o carica il file, e gli esercizi vanno nei giorni giusti. Oppure scrivila tu, un giorno alla volta.</p>
      <div className="flex flex-wrap gap-2">
        <Link to="/piano/importa" className={classiBottone('primario')}>
          <ClipboardPaste aria-hidden="true" /> Metti la scheda
        </Link>
        <Link to="/piano" className={classiBottone()}>
          <PencilLine aria-hidden="true" /> Scrivila tu
        </Link>
      </div>
    </Card>
  )
}
