import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { leggiIntegratori, leggiPresi, segnaPreso } from '../../lib/diario/diario'
import { Capsula } from '../scene/Icone'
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
                // l'ultimo che mancava: festa (quelli «quando serve» non contano)
                if (x.extra) return
                const mancano = info.lista.filter((y) => !y.extra && y.id !== x.id && !info.presi.includes(y.id)).length
                if (!mancano) festeggia('Tutti gli integratori presi! 💊✨')
              }}
              className={clsx('flex w-full items-center gap-3 rounded-2xl border p-2.5 pr-3.5 text-left transition-colors', preso ? clsx('border-acc/50 bg-acc/10', appena === x.id && 'riga-presa') : 'border-line bg-s1 hover:bg-s2', compatta && 'py-2')}
            >
              <Capsula nome={x.id} presa={preso} className="size-11 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 font-semibold">
                  {x.nome}
                  {x.extra && <span className="rounded-full bg-s3 px-2 text-[12px] font-medium text-mut">quando serve</span>}
                </span>
                <span className="block text-[13px] text-mut">{x.quando}</span>
              </span>
              <span key={String(preso)} className={clsx('grid size-8 shrink-0 place-items-center rounded-full border-2', preso ? clsx('border-acc bg-acc text-acc-ink', appena === x.id && 'spunta') : 'border-s3')}>
                {preso && <Check className="size-4.5" strokeWidth={3} aria-hidden="true" />}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
