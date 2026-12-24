import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ListaIntegratori } from '../components/oggi/ListaIntegratori'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Testata } from '../components/scene/Testata'
import { daGiorno, giorno, NOMI_GIORNI, giornoSettimana, piuGiorni } from '../lib/allenamento/piano'
import { leggiIntegratori, nuovoId, salvaIntegratori, tuttiIPresi } from '../lib/diario/diario'

const campo = 'min-h-11 min-w-0 rounded-xl border border-line bg-s1 px-3'

export default function Integratori() {
  const oggi = giorno()
  const giorni = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(daGiorno(oggi), i - 6)))
  const info = useLiveQuery(async () => ({ lista: await leggiIntegratori(), presi: await tuttiIPresi() }), [])
  const [nome, setNome] = useState('')
  const [quando, setQuando] = useState('')

  return (
    <>
      <Testata scena="integratori" titolo="Integratori" sottotitolo="Tocca quando lo prendi." />
      <div className="grid gap-4">
        <Card>
          <h2 className="mb-3 text-xl font-bold">Oggi</h2>
          <ListaIntegratori data={oggi} />
        </Card>

        {info && info.lista.length > 0 && (
          <Card>
            <h2 className="mb-3 text-xl font-bold">Ultimi 7 giorni</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-[14px]">
                <thead>
                  <tr>
                    <th className="pb-2 text-left font-medium text-mut">
                      <span className="sr-only">Integratore</span>
                    </th>
                    {giorni.map((d) => (
                      <th key={d} className="pb-2 text-center font-medium text-mut">
                        <abbr title={NOMI_GIORNI[giornoSettimana(daGiorno(d))]} className="no-underline">
                          {NOMI_GIORNI[giornoSettimana(daGiorno(d))].slice(0, 1)}
                        </abbr>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {info.lista.map((x) => (
                    <tr key={x.id} className="border-t border-line">
                      <th scope="row" className="py-2 pr-2 text-left font-medium">
                        {x.nome}
                        <span className="block text-[12px] font-normal text-mut">{x.quando}</span>
                      </th>
                      {giorni.map((d) => {
                        const preso = info.presi[d]?.includes(x.id)
                        return (
                          <td key={d} className="text-center">
                            <span className={clsx('inline-block h-6 w-3 rotate-20 rounded-full', preso ? 'bg-linear-to-b from-[#8b6cf5] from-50% to-[#ddd2ff] to-50%' : 'bg-s3')} aria-label={preso ? 'preso' : 'non preso'} />
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {info && (
          <Card>
            <h2 className="mb-3 text-xl font-bold">I miei integratori</h2>
            <ul className="mb-3 divide-y divide-line">
              {info.lista.map((x) => (
                <li key={x.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{x.nome}</span>
                    <span className="block text-[13px] text-mut">{x.quando}</span>
                  </span>
                  <Bottone piccolo variante="trasparente" aria-label={`Togli ${x.nome} (${x.quando})`} onClick={() => confirm(`Togliere ${x.nome} dalla lista?`) && void salvaIntegratori(info.lista.filter((y) => y.id !== x.id))}>
                    <Trash2 aria-hidden="true" />
                  </Bottone>
                </li>
              ))}
            </ul>
            <form
              className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
              onSubmit={(e) => {
                e.preventDefault()
                if (!nome.trim()) return
                const n = nome.trim()
                void salvaIntegratori([...info.lista, { id: nuovoId(n, info.lista.map((y) => y.id)), nome: n, quando: quando.trim() || 'Quando vuoi' }])
                setNome('')
                setQuando('')
              }}
            >
              <label className="sr-only" htmlFor="int-nome">
                Nome
              </label>
              <input id="int-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome, es. Omega 3" className={campo} />
              <label className="sr-only" htmlFor="int-quando">
                Quando
              </label>
              <input id="int-quando" value={quando} onChange={(e) => setQuando(e.target.value)} placeholder="Quando, es. A pranzo" className={campo} />
              <Bottone type="submit" disabled={!nome.trim()}>
                <Plus aria-hidden="true" /> Aggiungi
              </Bottone>
            </form>
          </Card>
        )}
      </div>
    </>
  )
}
