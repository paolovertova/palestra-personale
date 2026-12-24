import { Settings } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '../../components/ui/Logo'
import { PulsanteAggiorna } from './PulsanteAggiorna'
import { usaPressioneLunga } from './pressioneLunga'

/** Barra in alto su telefono e iPad verticale. */
export function BarraSuperiore() {
  const premi = usaPressioneLunga()
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-bg px-4 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 lg:hidden">
      <Link to="/" {...premi} className="flex items-center gap-2.5 font-titolo text-[17px] font-bold">
        <Logo dimensione={28} />
        Palestra
      </Link>
      <div className="flex items-center gap-1">
      <PulsanteAggiorna />
      <Link
        to="/impostazioni"
        aria-label="Impostazioni"
        className="grid size-11 place-items-center rounded-xl text-mut hover:bg-s2 hover:text-ink"
      >
        <Settings className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </Link>
      </div>
    </header>
  )
}
