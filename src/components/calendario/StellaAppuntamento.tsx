import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import type { Appuntamento } from '../../lib/diario/calendario'
import { cambiaStella, idStellaAppuntamento, leggiStelle, stellaDiAppuntamento } from '../../lib/diario/stelle'
import { StellaOro } from '../scene/Stella'
import { scoppioStella } from '../ui/Festa'

/** La stella di un appuntamento: un tocco quando l'hai fatto e diventa una stella di quel giorno. */
export function StellaAppuntamento({ a, data }: { a: Appuntamento; data: string }) {
  const fatte = useLiveQuery(() => leggiStelle(data), [data])
  const [appena, setAppena] = useState(false)
  if (!fatte) return <span className="size-11 shrink-0" />
  const gia = stellaDiAppuntamento(fatte, a)
  return (
    <button
      type="button"
      aria-pressed={!!gia}
      aria-label={`Fatto: ${a.titolo}`}
      onClick={(e) => {
        if (!gia) scoppioStella(e.currentTarget)
        setAppena(!gia)
        void cambiaStella(data, gia ?? idStellaAppuntamento(a))
      }}
      className={clsx('grid size-11 shrink-0 place-items-center rounded-xl transition-[scale] duration-150 active:scale-90', gia ? 'stella-accesa' : 'bg-s3')}
    >
      <StellaOro className={clsx('size-7', gia ? appena && 'stella-arriva' : 'opacity-35 grayscale')} />
    </button>
  )
}
