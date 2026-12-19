import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { leggiIntegratori, leggiPresi, segnaPreso } from '../../lib/diario/diario'
import { festeggia, scoppio } from '../ui/Festa'

/** Gli integratori di un giorno: tocchi e lo segni come preso (ritocchi e lo togli). */
export function ListaIntegratori({ data, compatta = false }: { data: string; compatta?: boolean }) {
  // solo quello appena toccato si anima (non tutti quelli già presi quando apri la pagina)
  const [appena, setAppena] = useState<string | null>(null)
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
              onClick={(ev) => {
                void segnaPreso(data, x.id, !preso)
                if (preso) return
                setAppena(x.id)
                scoppio('💊', ev.currentTarget.firstElementChild)
                // l'ultimo che mancava: festa
                const mancano = info.lista.filter((y) => y.id !== x.id && !info.presi.includes(y.id)).length
                if (!mancano) festeggia('Tutti gli integratori presi! 💊✨')
              }}
              className={clsx('flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors', preso ? clsx('border-acc bg-acc/10', appena === x.id && 'riga-presa') : 'border-line bg-s1 hover:bg-s2', compatta && 'py-2.5')}
            >
              <span key={String(preso)} className={clsx('grid size-7 shrink-0 place-items-center rounded-full border-2', preso ? clsx('border-acc bg-acc text-acc-ink', appena === x.id && 'spunta') : 'border-line')}>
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
