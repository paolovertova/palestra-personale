import { cassetto } from '../../app/versione'
import clsx from 'clsx'
import { Check, Trophy } from 'lucide-react'
import { useEffect } from 'react'
import { eMalato, giorno } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { obiettiviDelGiorno, obiettiviDellaSettimana } from '../../lib/diario/obiettivi'
import { GiornataMalato } from './Malato'
import { Anello } from '../scene/Icone'
import { Piega } from '../ui/Piega'
import { festeggia } from '../ui/Festa'

const FESTA = cassetto('festa-giornata')

/** Gli obiettivi di oggi e della settimana, con la festa quando li completi tutti. */
export function Obiettivi({ d }: { d: Dati }) {
  const oggi = giorno(d.oggi)
  const lista = obiettiviDelGiorno(d, oggi)
  const sett = obiettiviDellaSettimana(d)
  const fatti = lista.filter((o) => o.fatto).length
  const malato = eMalato(d.piano, oggi)
  const tutti = !malato && fatti === lista.length

  // la festa una volta sola al giorno, quando l'ultimo obiettivo si completa
  useEffect(() => {
    if (!tutti || localStorage.getItem(FESTA) === oggi) return
    localStorage.setItem(FESTA, oggi)
    festeggia('Giornata perfetta! 🏆')
  }, [tutti, oggi])

  if (malato) return <GiornataMalato data={oggi} oggi />
  return (
    <Piega titolo="Obiettivi di oggi" icona={<Trophy className={clsx('size-5', tutti ? 'text-[#facc15]' : 'text-acct')} aria-hidden="true" />} stato={tutti ? 'Tutti fatti' : `${fatti} di ${lista.length}`} fatto={tutti}>
      <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-8 sm:[&>p]:col-span-2">
      <Anello fatti={lista.map((o) => o.fatto)} className="mx-auto w-40 sm:mx-0" />
      <ul className="grid gap-2">
        {lista.map((o) => (
          <li key={o.id} className="flex items-center gap-2.5 text-[15px]">
            <span key={String(o.fatto)} className={clsx('grid size-6 shrink-0 place-items-center rounded-full border-2', o.fatto ? 'spunta border-acc bg-acc text-acc-ink' : 'border-line')}>
              {o.fatto && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
            </span>
            <span className={clsx('min-w-0 flex-1', o.fatto && 'text-mut line-through decoration-1')}>{o.testo}</span>
            {!o.fatto && o.dettaglio && <span className="text-[13px] text-mut tabular-nums">{o.dettaglio}</span>}
            <span className="sr-only">{o.fatto ? 'fatto' : 'da fare'}</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-line pt-2.5 text-[14px] text-mut">
        Settimana: <b className="text-ink">{sett.allenamenti.fatti} {sett.allenamenti.fatti === 1 ? 'allenamento' : 'allenamenti'} su {sett.allenamenti.previsti}</b>
        {sett.cibo.passati > 0 && (
          <>
            {' '}
            · piano alimentare <b className="text-ink">{sett.cibo.giorni} {sett.cibo.giorni === 1 ? 'giorno' : 'giorni'} su {sett.cibo.passati}</b>
          </>
        )}
        {sett.integratori.passati > 0 && (
          <>
            {' '}
            · integratori completi <b className="text-ink">{sett.integratori.giorni} {sett.integratori.giorni === 1 ? 'giorno' : 'giorni'} su {sett.integratori.passati}</b>
          </>
        )}
      </p>
      </div>
    </Piega>
  )
}
