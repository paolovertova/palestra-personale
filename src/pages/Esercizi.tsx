import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { NuovoEsercizio } from '../components/esercizi/NuovoEsercizio'
import { FotoOFigura } from '../components/figure/Figura'
import { Bottone } from '../components/ui/Bottone'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { db } from '../db/db'
import { cercaEsercizi, GRUPPI, tuttiGliEsercizi } from '../lib/esercizi/catalogo'

/** La libreria degli esercizi: ricerca per nome o muscolo, filtro per gruppo, esercizi tuoi. */
export default function Esercizi() {
  const [testo, setTesto] = useState('')
  const [gruppo, setGruppo] = useState('')
  const [nuovo, setNuovo] = useState(false)
  const foto = useLiveQuery(() => db.foto.where('tipo').equals('esercizio').toArray(), [])
  useLiveQuery(() => db.esercizi.count(), []) // ridisegna quando aggiungi un esercizio
  const lista = cercaEsercizi(testo, tuttiGliEsercizi()).filter((e) => !gruppo || e.gruppo === gruppo || (gruppo === 'Miei' && e.personale))
  const fotoDi = (id: string) => foto?.filter((f) => f.rif === id).sort((a, b) => b.data.localeCompare(a.data))[0]?.immagine

  return (
    <>
      <IntestazionePagina
        titolo="Esercizi"
        sottotitolo="Cerca per nome o per muscolo, guarda come si fanno."
        azioni={
          <Bottone variante="primario" onClick={() => setNuovo(true)}>
            <Plus aria-hidden="true" /> Aggiungi il tuo
          </Bottone>
        }
      />
      <label className="relative mb-3 block">
        <span className="sr-only">Cerca un esercizio</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-mut" aria-hidden="true" />
        <input type="search" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="es. glutei, panca, spalle" className="min-h-12 w-full rounded-xl border border-line bg-s1 pr-3 pl-10" />
      </label>
      <div role="group" aria-label="Gruppo muscolare" className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {['', ...GRUPPI, 'Miei'].map((g) => (
          <button key={g || 'tutti'} type="button" aria-pressed={gruppo === g} onClick={() => setGruppo(g)} className={clsx('min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium', gruppo === g ? 'border-ink bg-ink text-bg' : 'border-line bg-s1')}>
            {g || 'Tutti'}
          </button>
        ))}
      </div>
      {lista.length === 0 && <p className="py-8 text-center text-mut">Nessun esercizio trovato. Puoi aggiungerlo tu.</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {lista.map((e) => (
          <li key={e.id}>
            <Link to={`/esercizi/${e.id}`} className="block overflow-hidden rounded-2xl border border-line bg-s1 shadow-card">
              <span className="block aspect-[200/170] bg-fig-sfondo">
                <FotoOFigura id={e.id} foto={fotoDi(e.id)} modello={e.modello} muscoli={e} etichetta={e.nome} className="size-full" />
              </span>
              <span className="block p-3">
                <span className="block font-semibold leading-tight">{e.nome}</span>
                <span className="mt-0.5 block text-[13px] text-mut">
                  {e.gruppo}
                  {e.personale && ' · tuo'}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {nuovo && <NuovoEsercizio categoria="palestra" onChiudi={() => setNuovo(false)} />}
    </>
  )
}
