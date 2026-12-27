import clsx from 'clsx'
import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { daGiorno, giornoSettimana, NOMI_GIORNI } from '../../lib/allenamento/piano'
import { PASTI, type IdPasto } from '../../lib/diario/diario'
import { nomeData, salvaConAnnulla } from '../../lib/diario/annullaCibo'
import { cambiaPasto, pastiDelPiano, rimettiGiorno, scambiaPasto, segnaPasto, type PianoCibo } from '../../lib/diario/pianoCibo'
import { Bottone } from '../ui/Bottone'
import { scoppio } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'

/** Cambia un pasto; con «mangiato» si può anche correggere quello che hai mangiato davvero e spuntarlo subito. */
export function FinestraPasto({ piano, data, id, giorni, mangiato, onChiudi }: { piano: PianoCibo; data: string; id: IdPasto; giorni: string[]; mangiato?: boolean; onChiudi: () => void }) {
  const nome = PASTI.find((m) => m.id === id)!.nome
  const voci = pastiDelPiano(piano, data)?.[id] ?? []
  const [testo, setTesto] = useState(voci.join('\n'))
  const nuove = testo.split('\n')
  const salva = (sempre: boolean) => {
    void salvaConAnnulla(piano, cambiaPasto(piano, data, id, nuove, sempre))
    onChiudi()
  }
  return (
    <Finestra titolo={`${nome} di ${nomeData(data).toLowerCase()}`} onChiudi={onChiudi}>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold">Cosa mangi (una cosa per riga)</span>
        <textarea value={testo} onChange={(e) => setTesto(e.target.value)} rows={4} className="rounded-xl border border-line bg-s1 p-3" />
      </label>
      {!!piano.idee?.[id]?.length && (
        <div className="mt-3">
          <p className="mb-1.5 text-[13px] font-semibold text-mut">Altre idee dal tuo piano (tocca per usarla):</p>
          <div className="flex flex-wrap gap-1.5">
            {piano.idee[id]!.map((x) => (
              <button key={x} type="button" onClick={() => setTesto(x)} aria-pressed={testo === x} className={clsx('rounded-full border px-3 py-1.5 text-left text-sm', testo === x ? 'border-acc bg-acc/15' : 'border-line bg-s1 hover:bg-s2')}>
                {x}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {mangiato && (
          <Bottone
            variante="primario"
            disabled={!testo.trim()}
            onClick={() => {
              void segnaPasto(data, id, true)
              salva(false)
            }}
          >
            Ho mangiato questo
          </Bottone>
        )}
        <Bottone variante={mangiato ? 'normale' : 'primario'} onClick={() => salva(false)}>
          Solo questa volta
        </Bottone>
        <Bottone onClick={() => salva(true)}>Tutti i {NOMI_GIORNI[giornoSettimana(daGiorno(data))].toLowerCase()}</Bottone>
      </div>
      <h3 className="mt-5 mb-2 font-semibold">Oppure scambia con {nome.toLowerCase()} di…</h3>
      <ul className="grid gap-2">
        {giorni
          .filter((d) => d !== data && pastiDelPiano(piano, d))
          .map((d) => (
            <li key={d}>
              <button
                type="button"
                className="flex w-full min-w-0 items-start gap-3 rounded-xl bg-s2 p-3 text-left hover:bg-s3"
                onClick={(ev) => {
                  scoppio('🔄', ev.currentTarget)
                  void salvaConAnnulla(piano, scambiaPasto(piano, data, d, id))
                  onChiudi()
                }}
              >
                <span className="w-[110px] shrink-0 font-semibold">{nomeData(d)}</span>
                <span className="min-w-0 flex-1 text-sm text-mut">{(pastiDelPiano(piano, d)?.[id] ?? []).join(' · ') || '—'}</span>
              </button>
            </li>
          ))}
      </ul>
      {piano.cambi?.[data] && (
        <Bottone
          className="mt-4"
          onClick={() => {
            void salvaConAnnulla(piano, rimettiGiorno(piano, data))
            onChiudi()
          }}
        >
          <RotateCcw aria-hidden="true" /> Rimetti il giorno come da piano
        </Bottone>
      )}
    </Finestra>
  )
}
