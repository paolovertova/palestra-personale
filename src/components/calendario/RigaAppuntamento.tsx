import { Bell, Repeat } from 'lucide-react'
import { daGiorno, giorno } from '../../lib/allenamento/piano'
import { NOMI_RIPETI, PROMEMORIA, type Appuntamento } from '../../lib/diario/calendario'
import { TIPI_IMPEGNO, tipoDi } from '../../lib/diario/tipiImpegno'
import { IconaImpegno } from './IconaImpegno'
import { StellaAppuntamento } from './StellaAppuntamento'

const traQuanto = (data: string) => {
  const n = Math.round((daGiorno(data).getTime() - daGiorno(giorno()).getTime()) / 86_400_000)
  return n === 1 ? 'domani' : n > 1 ? `tra ${n} giorni` : ''
}

/** Un appuntamento come un biglietto colorato (anche in Oggi). Un tocco lo apre; con `data`, da quel giorno in poi si segna fatto con la stella. */
export function RigaAppuntamento({ a, onModifica, quando, arrivo, data }: { a: Appuntamento; onModifica?: () => void; quando?: string; /** La data di uno in arrivo: dice tra quanto. */ arrivo?: string; data?: string }) {
  const tipo = tipoDi(a)
  const [chiaro, scuro] = TIPI_IMPEGNO[tipo].colori
  const promemoria = PROMEMORIA.find((p) => p.minuti === a.promemoria)
  const dentro = (
    <>
      <span className="grid w-[72px] shrink-0 place-items-center self-stretch" style={{ background: `linear-gradient(160deg, ${chiaro}, ${scuro})` }}>
        <IconaImpegno tipo={tipo} className="size-11 drop-shadow-[0_3px_5px_rgb(0_0_0/0.3)]" />
      </span>
      <span className="min-w-0 flex-1 py-3 pl-4 text-left">
        <span className="block text-[13px] font-semibold text-mut">
          {[quando, a.ora || 'tutto il giorno'].filter(Boolean).join(', ')}
        </span>
        <span className="block font-titolo text-[17px] leading-tight font-bold break-words">{a.titolo}</span>
        {a.nota && <span className="mt-0.5 line-clamp-2 block text-[14px] text-mut">{a.nota}</span>}
        <span className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-mut">
          {arrivo && traQuanto(arrivo) && <b className="text-ink">{traQuanto(arrivo)}</b>}
          {a.promemoria !== null && (
            <span className="inline-flex items-center gap-1">
              <Bell className="size-3.5" aria-hidden="true" /> {promemoria?.nome}
            </span>
          )}
          {a.ripeti !== 'no' && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3.5" aria-hidden="true" /> {NOMI_RIPETI[a.ripeti]}
            </span>
          )}
        </span>
      </span>
    </>
  )
  return (
    <li className="biglietto flex items-center overflow-hidden rounded-2xl bg-s2 pr-2">
      {onModifica ? (
        <button type="button" aria-label={`Apri ${a.titolo}`} onClick={onModifica} className="flex min-w-0 flex-1 items-center self-stretch">
          {dentro}
        </button>
      ) : (
        <span className="flex min-w-0 flex-1 items-center self-stretch">{dentro}</span>
      )}
      {data && data <= giorno() && <StellaAppuntamento a={a} data={data} />}
    </li>
  )
}
