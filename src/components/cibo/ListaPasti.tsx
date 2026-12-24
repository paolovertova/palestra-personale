import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Pencil } from 'lucide-react'
import { useState } from 'react'
import { settimanaDi } from '../../lib/allenamento/scambi'
import { dataLunga } from '../../lib/allenamento/piano'
import { PASTI, type IdPasto } from '../../lib/diario/diario'
import { festaDi } from '../../lib/diario/feste'
import { leggiFatti, leggiPianoCibo, pastiDaSpuntare, pastiDelPiano, segnaPasto } from '../../lib/diario/pianoCibo'
import { festeggia, scoppio } from '../ui/Festa'
import { FinestraPasto } from './PianoAlimentare'

/** Un'emoji per pasto, per l'animazione quando lo spunti. */
export const EMOJI_PASTO: Record<IdPasto, string> = { colazione: '☕', spuntino: '🍎', pranzo: '🍝', merenda: '🍪', cena: '🍽️' }

/** I pasti del piano di un giorno: tocchi e lo segni come rispettato (ritocchi e lo togli). */
export function ListaPasti({ data, compatta = false }: { data: string; compatta?: boolean }) {
  const [appena, setAppena] = useState<IdPasto | null>(null)
  const [correggi, setCorreggi] = useState<IdPasto | null>(null)
  const info = useLiveQuery(async () => {
    const piano = await leggiPianoCibo()
    return { piano, fatti: await leggiFatti(data) }
  }, [data])
  if (!info) return null
  const da = pastiDaSpuntare(info.piano, data)
  if (!da.length)
    return (
      <p className="text-[15px] text-mut">
        {info.piano && data < info.piano.inizio ? `Il piano alimentare parte ${dataLunga(info.piano.inizio)}: da lì spunti qui i pasti.` : info.piano ? (festaDi(data) ? `${festaDi(data)!.emoji} ${festaDi(data)!.nome}: niente piano alimentare, mangia quello che vuoi.` : 'Niente nel piano per questo giorno.') : 'Nessun piano alimentare: mettilo nella pagina Cibo.'}
      </p>
    )
  const pasti = pastiDelPiano(info.piano, data) ?? {}
  return (
    <>
    <ul className={clsx('grid gap-2', !compatta && 'md:grid-cols-2')}>
      {da.map((id) => {
        const fatto = info.fatti.includes(id)
        const nome = PASTI.find((m) => m.id === id)!.nome
        return (
          <li key={id} className="flex items-stretch gap-1.5">
            <button
              type="button"
              aria-pressed={fatto}
              onClick={(ev) => {
                void segnaPasto(data, id, !fatto)
                if (fatto) return
                setAppena(id)
                scoppio(EMOJI_PASTO[id], ev.currentTarget.firstElementChild)
                // l'ultimo che mancava: piano rispettato
                if (da.every((m) => m === id || info.fatti.includes(m))) festeggia('Piano alimentare rispettato! 🥗')
              }}
              className={clsx('flex min-w-0 flex-1 items-center gap-3 rounded-xl border p-3 text-left transition-colors', fatto ? clsx('border-acc bg-acc/10', appena === id && 'riga-presa') : 'border-line bg-s1 hover:bg-s2', compatta && 'py-2.5')}
            >
              <span key={String(fatto)} className={clsx('grid size-7 shrink-0 place-items-center rounded-full border-2', fatto ? clsx('border-acc bg-acc text-acc-ink', appena === id && 'spunta') : 'border-line')}>
                {fatto && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{nome}</span>
                <span className={clsx('block text-[13px] text-mut', compatta && 'line-clamp-2')}>{pasti[id]!.join(' · ')}</span>
              </span>
              {fatto && <span className="text-sm font-semibold text-acct">Fatto</span>}
            </button>
            <button type="button" aria-label={`Correggi ${nome.toLowerCase()}`} onClick={() => setCorreggi(id)} className="grid w-11 shrink-0 place-items-center rounded-xl border border-line bg-s1 text-mut hover:bg-s2">
              <Pencil className="size-4" aria-hidden="true" />
            </button>
          </li>
        )
      })}
    </ul>
    {correggi && info.piano && <FinestraPasto piano={info.piano} data={data} id={correggi} giorni={settimanaDi(data)} mangiato onChiudi={() => setCorreggi(null)} />}
    </>
  )
}

