import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { numero } from '../../lib/allenamento/piano'
import { leggiKm, salvaCamminata, tutteLeCamminate } from '../../lib/diario/camminate'
import { fotoDi, rifCamminata, togliFotoDi } from '../../lib/diario/ricordi'
import { Oggetto } from '../tre/Oggetto'
import { IconaCamminata } from '../scene/Icone'
import { Bottone } from '../ui/Bottone'
import { scoppio } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'
import { FotoUscita } from './Ricordi'

/** Il tasto per segnare i km di una camminata; una volta segnata li mostra, e ritoccandolo li cambi. */
export function TastoCamminata({ data }: { data: string }) {
  const [apri, setApri] = useState(false)
  const tutte = useLiveQuery(tutteLeCamminate, [])
  if (!tutte) return null
  const km = tutte[data]
  return (
    <>
      <Bottone onClick={() => setApri(true)}>
        <Oggetto nome="cartello" fermo className="w-11" />
        <span className="min-w-0 text-left leading-tight">
          Camminata{!!km && <span className="block text-[15px] whitespace-nowrap text-acct tabular-nums max-[359px]:text-[13px]">{numero(km)} km</span>}
        </span>
      </Bottone>
      {!!km && <FotoUscita rif={rifCamminata(data)} data={data} className="order-last col-span-2 [&>label]:flex-1" />}
      {apri && <Scrivi data={data} km={km} onChiudi={() => setApri(false)} />}
    </>
  )
}

function Scrivi({ data, km, onChiudi }: { data: string; km?: number; onChiudi: () => void }) {
  const [testo, setTesto] = useState(km ? numero(km) : '')
  const n = leggiKm(testo)
  const muovi = (x: number) => setTesto(numero(Math.min(100, Math.max(0.5, Math.round(((n ?? 0) + x) * 100) / 100))))
  return (
    <Finestra titolo="La tua camminata" onChiudi={onChiudi}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!n) return
          scoppio('🚶', (e.nativeEvent as SubmitEvent).submitter ?? undefined)
          void salvaCamminata(data, n)
          onChiudi()
        }}
      >
        <IconaCamminata className="mx-auto h-24" />
        <div className="flex items-center gap-2">
          <Bottone type="button" aria-label="Mezzo chilometro in meno" onClick={() => muovi(-0.5)}>
            −
          </Bottone>
          <label className="flex min-w-0 flex-1 items-baseline justify-center gap-2 rounded-2xl bg-s2 px-3 py-2">
            <span className="sr-only">Chilometri</span>
            <input value={testo} onChange={(e) => setTesto(e.target.value)} inputMode="decimal" placeholder="0" aria-label="Chilometri" className="w-24 min-w-0 bg-transparent text-right font-titolo text-4xl font-extrabold tabular-nums outline-none" />
            <span className="text-lg font-semibold text-mut">km</span>
          </label>
          <Bottone type="button" aria-label="Mezzo chilometro in più" onClick={() => muovi(0.5)}>
            +
          </Bottone>
        </div>
        <Bottone type="submit" variante="primario" disabled={!n}>
          Salva
        </Bottone>
        {!!km && (
          <Bottone
            type="button"
            onClick={async () => {
              const rif = rifCamminata(data)
              if ((await fotoDi(rif)).length && !confirm('Togliere la camminata e le sue foto?')) return
              await Promise.all([salvaCamminata(data, 0), togliFotoDi(rif)])
              onChiudi()
            }}
          >
            <Trash2 aria-hidden="true" /> Togli la camminata
          </Bottone>
        )}
      </form>
    </Finestra>
  )
}
