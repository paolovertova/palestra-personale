import clsx from 'clsx'
import { Check, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { giorno } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { obiettiviDelGiorno, obiettiviDellaSettimana } from '../../lib/diario/obiettivi'
import { FinestraPassi } from './Passi'
import { Card } from '../ui/Card'
import { festeggia } from '../ui/Festa'

const FESTA = 'festa-giornata'

/** Gli obiettivi di oggi e della settimana, con la festa quando li completi tutti. */
export function Obiettivi({ d }: { d: Dati }) {
  const [passi, setPassi] = useState(false)
  const oggi = giorno(d.oggi)
  const lista = obiettiviDelGiorno(d, oggi)
  const sett = obiettiviDellaSettimana(d)
  const fatti = lista.filter((o) => o.fatto).length
  const tutti = fatti === lista.length

  // la festa una volta sola al giorno, quando l'ultimo obiettivo si completa
  useEffect(() => {
    if (!tutti || localStorage.getItem(FESTA) === oggi) return
    localStorage.setItem(FESTA, oggi)
    festeggia('Giornata perfetta! 🏆')
  }, [tutti, oggi])

  return (
    <Card className={clsx('grid gap-3', tutti && 'border-acc')}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Trophy className={clsx('size-5', tutti ? 'text-[#facc15]' : 'text-acct')} aria-hidden="true" /> Obiettivi di oggi
        </h2>
        <span className="font-titolo text-xl font-extrabold tabular-nums">
          {fatti}/{lista.length}
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-s2" aria-hidden="true">
        <div className="h-full rounded-full bg-acc transition-[width] duration-500" style={{ width: `${(fatti / lista.length) * 100}%` }} />
      </div>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {lista.map((o) => (
          <li key={o.id} className="flex items-center gap-2.5 text-[15px]">
            <span key={String(o.fatto)} className={clsx('grid size-6 shrink-0 place-items-center rounded-full border-2', o.fatto ? 'spunta border-acc bg-acc text-acc-ink' : 'border-line')}>
              {o.fatto && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
            </span>
            <span className={clsx('min-w-0 flex-1', o.fatto && 'text-mut line-through decoration-1')}>{o.testo}</span>
            {!o.fatto && o.dettaglio && <span className="text-[13px] text-mut tabular-nums">{o.dettaglio}</span>}
            {o.id === 'passi' && (
              <button type="button" onClick={() => setPassi(true)} className="-my-2 min-h-11 px-1 text-sm font-semibold text-acct">
                {d.passi?.[oggi] ? 'Modifica' : 'Segna'}<span className="sr-only"> i passi</span>
              </button>
            )}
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
      {passi && <FinestraPassi data={oggi} passi={d.passi?.[oggi] ?? 0} obiettivo={d.obiettivoPassi ?? 0} onChiudi={() => setPassi(false)} />}
    </Card>
  )
}
