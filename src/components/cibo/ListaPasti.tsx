import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Pencil } from 'lucide-react'
import { useState } from 'react'
import { settimanaDi } from '../../lib/allenamento/scambi'
import { dataLunga } from '../../lib/allenamento/piano'
import { PASTI, type IdPasto } from '../../lib/diario/diario'
import { festaDi } from '../../lib/diario/feste'
import { leggiFatti, leggiPianoCibo, pastiDaSpuntare, pastiDelPiano, segnaPasto } from '../../lib/diario/pianoCibo'
import { IconaPasto } from '../scene/Icone'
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
              className={clsx('flex min-w-0 flex-1 items-center gap-3 rounded-2xl border p-2.5 pr-3 text-left transition-colors', fatto ? clsx('border-acc/50 bg-acc/10', appena === id && 'riga-presa') : 'border-line bg-s1 hover:bg-s2', compatta && 'py-2')}
            >
              <IconaPasto id={id} fatto={appena === id && fatto} className="size-12 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{nome}</span>
                <span className={clsx('text-[13px] leading-snug text-mut', compatta ? 'line-clamp-3' : 'block')}>{pasti[id]!.join(' · ')}</span>
              </span>
              <span key={String(fatto)} className={clsx('grid size-8 shrink-0 place-items-center rounded-full border-2', fatto ? clsx('border-acc bg-acc text-acc-ink', appena === id && 'spunta') : 'border-s3')}>
                {fatto && <Check className="size-4.5" strokeWidth={3} aria-hidden="true" />}
              </span>
            </button>
            <button type="button" aria-label={`Correggi ${nome.toLowerCase()}`} onClick={() => setCorreggi(id)} className="grid w-9 shrink-0 place-items-center rounded-2xl text-mut hover:bg-s2">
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

