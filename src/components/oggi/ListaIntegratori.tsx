import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { leggiIntegratori, leggiPresi, segnaPreso } from '../../lib/diario/diario'

/** Gli integratori di un giorno: tocchi e lo segni come preso (ritocchi e lo togli). */
export function ListaIntegratori({ data, compatta = false }: { data: string; compatta?: boolean }) {
  const info = useLiveQuery(async () => ({ lista: await leggiIntegratori(), presi: await leggiPresi(data) }), [data])
  if (!info) return null
  if (!info.lista.length) return <p className="text-mut">Nessun integratore nella lista.</p>
  return (
    <ul className={clsx('grid gap-2', !compatta && 'md:grid-cols-2')}>
      {info.lista.map((x) => {
        const preso = info.presi.includes(x.id)
        return (
          <li key={x.id}>
            <button
              type="button"
              aria-pressed={preso}
              onClick={() => void segnaPreso(data, x.id, !preso)}
              className={clsx('flex w-full items-center gap-3 rounded-xl border p-3 text-left', preso ? 'border-acc bg-acc/10' : 'border-line bg-s1 hover:bg-s2', compatta && 'py-2.5')}
            >
              <span className={clsx('grid size-7 shrink-0 place-items-center rounded-full border-2', preso ? 'border-acc bg-acc text-acc-ink' : 'border-line')}>
                {preso && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{x.nome}</span>
                <span className="block text-[13px] text-mut">{x.quando}</span>
              </span>
              {preso && <span className="text-sm font-semibold text-acct">Preso</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
