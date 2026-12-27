import clsx from 'clsx'
import type { CSSProperties } from 'react'
import { Link, useLocation } from 'react-router'
import { nellEsercizio, percorsoOggi } from '../esercizioAperto'
import { VOCI_TELEFONO } from '../navigazione'
import { ROSA } from '../versione'

/** Barra delle schede in basso su telefono e iPad verticale: sospesa sul paesaggio, col colore della sezione. */
export function BarraSchede() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label="Sezioni"
      className="vetro backdrop-blur-lg backdrop-saturate-150 fixed inset-x-2.5 bottom-[max(10px,calc(env(safe-area-inset-bottom)-8px))] z-20 mx-auto grid max-w-xl grid-cols-7 rounded-[26px] border px-1 shadow-[0_14px_34px_-8px_rgb(0_0_0/0.55)] lg:hidden"
    >
      {VOCI_TELEFONO.map(({ percorso, nome, icona: Icona, colore }) => {
        const attiva = percorso === '/' ? pathname === '/' || nellEsercizio(pathname) : pathname === percorso || pathname.startsWith(`${percorso}/`)
        return (
        <Link
          key={percorso}
          to={percorso === '/' ? percorsoOggi(pathname) : percorso}
          aria-current={attiva ? 'page' : undefined}
          style={{ '--voce': ROSA ? 'var(--acct)' : colore } as CSSProperties}
          className={clsx('grid min-h-[58px] min-w-0 justify-items-center gap-0.5 pt-2 pb-1.5 text-[10px] font-medium tracking-tight sm:text-[11px]', attiva ? 'text-(--voce)' : 'text-mut')}
        >
          <span className="grid h-7 w-11 place-items-center rounded-full transition-colors [[aria-current=page]_&]:animate-[scheda_.42s_cubic-bezier(.3,1.6,.5,1)] [[aria-current=page]_&]:bg-(--voce)/20 [[aria-current=page]_&]:[&_svg]:fill-current/25">
            <Icona className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          {nome}
        </Link>
        )
      })}
    </nav>
  )
}
