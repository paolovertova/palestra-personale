import clsx from 'clsx'
import { Link, useLocation } from 'react-router'
import { nellEsercizio, percorsoOggi } from '../esercizioAperto'
import { VOCI_TELEFONO } from '../navigazione'

/** Barra delle schede in basso su telefono e iPad verticale. */
export function BarraSchede() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label="Sezioni"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-7 border-t border-line bg-s1/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      {VOCI_TELEFONO.map(({ percorso, nome, icona: Icona }) => {
        const attiva = percorso === '/' ? pathname === '/' || nellEsercizio(pathname) : pathname === percorso || pathname.startsWith(`${percorso}/`)
        return (
        <Link
          key={percorso}
          to={percorso === '/' ? percorsoOggi(pathname) : percorso}
          aria-current={attiva ? 'page' : undefined}
          className={clsx('grid min-h-14 min-w-0 justify-items-center gap-0.5 pt-1.5 pb-1.5 text-[10px] font-medium tracking-tight sm:text-[11px]', attiva ? 'text-acct' : 'text-mut')}
        >
          <span className="grid h-7 w-11 place-items-center rounded-full transition-colors [[aria-current=page]_&]:animate-[scheda_.42s_cubic-bezier(.3,1.6,.5,1)] [[aria-current=page]_&]:bg-acc/18">
            <Icona className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          {nome}
        </Link>
        )
      })}
    </nav>
  )
}
