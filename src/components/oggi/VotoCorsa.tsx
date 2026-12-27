import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { db, type Corsa } from '../../db/db'
import { dataLunga, numero } from '../../lib/allenamento/piano'
import { formatoDurata, formatoRitmo, NOMI_CORSA, ritmo } from '../../lib/corsa/corsa'
import { conVoto } from '../../lib/corsa/adattiva'
import { fotoDi, rifCorsa, togliFotoDi } from '../../lib/diario/ricordi'
import { Bottone } from '../ui/Bottone'
import { festeggia } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'
import { NOMI_VOTO } from '../ui/Voto'
import { CerchioVoto, Medaglietta } from './Alba'
import { FotoUscita } from './Ricordi'

/** Una corsa in grande: il cerchio per dire com'è andata, le foto e i numeri. `nuova` = appena segnata: si chiude con la festa. */
export function SchedaCorsa({ id, nuova = false, spostata = false, onChiudi }: { id: string; nuova?: boolean; spostata?: boolean; onChiudi: () => void }) {
  const c = useLiveQuery(() => db.corse.get(id), [id])
  if (!c) return null
  const elimina = async () => {
    const foto = (await fotoDi(rifCorsa(id))).length
    if (!confirm(foto ? 'Eliminare questa corsa e le sue foto?' : 'Eliminare questa corsa?')) return
    onChiudi()
    await Promise.all([db.corse.delete(id), togliFotoDi(rifCorsa(id))])
  }
  return (
    <Finestra titolo={nuova ? 'Corsa fatta!' : `${NOMI_CORSA[c.tipo]}, ${numero(c.km)} km`} onChiudi={onChiudi}>
      <div className="grid gap-4">
        <p className="-mt-3 text-[15px] text-mut">
          {nuova ? `${numero(c.km)} km in ` : <><span className="inline-block first-letter:uppercase">{dataLunga(c.data)}</span>: </>}{formatoDurata(c.minuti)}, {formatoRitmo(ritmo(c))} al km{c.fcMedia ? `, ${c.fcMedia} battiti` : ''}
        </p>
        {spostata && <p className="text-[15px] font-semibold">Ho spostato la corsa del piano a questo giorno.</p>}
        <p className="text-center text-lg font-bold">Come ti sentivi?</p>
        <CerchioVoto voto={c.voto} onVoto={(v) => void db.corse.update(id, conVoto(v))} />
        {c.note && <p className="text-[15px]">📌 {c.note}</p>}
        <FotoUscita rif={rifCorsa(id)} data={c.data} className="justify-center" />
        {nuova ? (
          <Bottone
            variante="primario"
            className="bg-corsa text-corsa-ink"
            onClick={() => {
              onChiudi()
              festeggia(`${numero(c.km)} km nelle gambe! 🏃`)
            }}
          >
            Fatto
          </Bottone>
        ) : (
          <Bottone variante="trasparente" piccolo className="justify-self-center text-mut" onClick={() => void elimina()}>
            <Trash2 aria-hidden="true" /> Elimina la corsa
          </Bottone>
        )}
      </div>
    </Finestra>
  )
}

/** In Oggi, a corsa fatta: la medaglietta del voto, oppure l'invito a darlo. */
export function TastoVoto({ corsa }: { corsa: Corsa }) {
  const [apri, setApri] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setApri(true)} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-s2 p-3 text-left">
        <Medaglietta voto={corsa.voto ?? 1} className={corsa.voto ? 'size-14 shrink-0' : 'size-14 shrink-0 opacity-50 grayscale [&_text]:hidden'} />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-mut">Come ti sentivi?</span>
          <span className="block font-titolo text-lg font-bold">{corsa.voto ? NOMI_VOTO[corsa.voto] : 'Fai sorgere il sole'}</span>
        </span>
      </button>
      {apri && <SchedaCorsa id={corsa.id} onChiudi={() => setApri(false)} />}
    </>
  )
}
