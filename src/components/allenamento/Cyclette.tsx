import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bike } from 'lucide-react'
import { leggiCyclette, minutiCyclette, segnaCyclette } from '../../lib/allenamento/cyclette'
import { classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppio } from '../ui/Festa'

/** Cyclette tranquilla dopo i pesi, per il fiato: senza correre, così i polpacci riposano. */
export function Cyclette({ data, className }: { data: string; className?: string }) {
  const fatte = useLiveQuery(leggiCyclette, [])
  if (!fatte) return null
  const fatto = fatte[data]
  const minuti = fatto ?? minutiCyclette(fatte, data)
  return (
    <Card className={clsx('flex items-center gap-3 py-4', className)}>
      <Bike className="size-6 shrink-0 text-corsa" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-mut">Dopo i pesi, tranquilla</span>
        <span className="block font-semibold">Cyclette {minuti} min</span>
      </span>
      <button
        type="button"
        aria-pressed={!!fatto}
        onClick={(e) => {
          if (!fatto) scoppio('🚴', e.currentTarget)
          void segnaCyclette(data, fatto ? 0 : minuti)
        }}
        className={classiBottone(fatto ? 'primario' : 'normale', true)}
      >
        {fatto ? 'Fatta ✓' : 'Fatta'}
      </button>
    </Card>
  )
}
