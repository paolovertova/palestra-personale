import { Bell, BellOff, Pencil, Repeat } from 'lucide-react'
import { giorno } from '../../lib/allenamento/piano'
import { NOMI_RIPETI, PROMEMORIA, type Appuntamento } from '../../lib/diario/calendario'
import { Bottone } from '../ui/Bottone'
import { StellaAppuntamento } from './StellaAppuntamento'

/** Un appuntamento nell'elenco (anche nella pagina Oggi). Con `data`, da quel giorno in poi si può segnare come fatto. */
export function RigaAppuntamento({ a, onModifica, quando, data }: { a: Appuntamento; onModifica?: () => void; quando?: string; data?: string }) {
  const promemoria = PROMEMORIA.find((p) => p.minuti === a.promemoria)
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-s2 p-3">
      <span className="w-14 shrink-0 pt-0.5 font-titolo font-bold tabular-nums">{a.ora || <span className="block text-[13px] leading-tight">Tutto il giorno</span>}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{a.titolo}</span>
        {quando && <span className="block text-[13px] text-mut">{quando}</span>}
        {a.nota && <span className="block text-[14px] whitespace-pre-line text-mut">{a.nota}</span>}
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-mut">
          <span className="inline-flex items-center gap-1">
            {a.promemoria === null ? <BellOff className="size-3.5" aria-hidden="true" /> : <Bell className="size-3.5" aria-hidden="true" />}
            {promemoria?.nome ?? 'Nessun promemoria'}
          </span>
          {a.ripeti !== 'no' && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3.5" aria-hidden="true" /> {NOMI_RIPETI[a.ripeti]}
            </span>
          )}
        </span>
      </span>
      {data && data <= giorno() && <StellaAppuntamento a={a} data={data} />}
      {onModifica && (
        <Bottone piccolo variante="trasparente" aria-label={`Modifica ${a.titolo}`} onClick={onModifica}>
          <Pencil aria-hidden="true" />
        </Bottone>
      )}
    </li>
  )
}
