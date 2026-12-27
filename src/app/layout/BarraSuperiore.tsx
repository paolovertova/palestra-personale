import clsx from 'clsx'
import { Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Logo } from '../../components/ui/Logo'
import { PulsanteAggiorna } from './PulsanteAggiorna'

/** Barra in alto su telefono e iPad verticale: trasparente sul disegno, di vetro appena scorri. */
export function BarraSuperiore() {
  const [sceso, setSceso] = useState(false)
  useEffect(() => {
    const guarda = () => setSceso(window.scrollY > 24)
    guarda()
    window.addEventListener('scroll', guarda, { passive: true })
    return () => window.removeEventListener('scroll', guarda)
  }, [])
  return (
    <header className="sticky top-0 z-20 flex h-(--barra) items-center justify-between px-4 pt-[env(safe-area-inset-top)] lg:hidden">
      <span aria-hidden="true" className={clsx('vetro backdrop-blur-lg backdrop-saturate-150 absolute inset-0 border-b transition-opacity duration-300', !sceso && 'opacity-0')} />
      <Link to="/" className="relative flex items-center gap-2.5 font-titolo text-[17px] font-bold">
        <Logo dimensione={32} />
        Palestra
      </Link>
      <div className="relative flex items-center gap-1">
        <PulsanteAggiorna />
        <Link to="/impostazioni" aria-label="Impostazioni" className="grid size-11 place-items-center rounded-xl text-ink/85 hover:bg-s2 hover:text-ink">
          <Settings className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
        </Link>
      </div>
    </header>
  )
}
