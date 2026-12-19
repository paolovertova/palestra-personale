import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, ChevronLeft, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { GraficoLinea } from '../components/grafici/Linea'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { scoppio } from '../components/ui/Festa'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { Segmentato } from '../components/ui/Segmentato'
import { db, type Misure } from '../db/db'
import { dataBreve, daGiorno, giorno, numero } from '../lib/allenamento/piano'
import { comprimiFoto } from '../lib/strumenti/foto'

const CAMPI: { k: Exclude<keyof Misure, 'id' | 'aggiornato'>; nome: string; unita: string }[] = [
  { k: 'peso', nome: 'Peso', unita: 'kg' },
  { k: 'vita', nome: 'Vita', unita: 'cm' },
  { k: 'petto', nome: 'Petto', unita: 'cm' },
  { k: 'braccio', nome: 'Braccio', unita: 'cm' },
  { k: 'coscia', nome: 'Coscia', unita: 'cm' },
  { k: 'fianchi', nome: 'Fianchi', unita: 'cm' },
]
const campo = 'min-h-11 w-full rounded-xl border border-line bg-s1 px-3'

/** Peso, misure e foto del fisico da confrontare. */
export default function Corpo() {
  const misure = useLiveQuery(() => db.misure.toArray(), [])
  const foto = useLiveQuery(() => db.foto.where('tipo').equals('fisico').toArray(), [])
  const [grafico, setGrafico] = useState<(typeof CAMPI)[number]['k']>('peso')
  if (!misure || !foto) return null
  const ord = [...misure].sort((a, b) => a.id.localeCompare(b.id))
  const punti = ord.filter((m) => m[grafico]).map((m) => ({ x: daGiorno(m.id).getTime(), y: m[grafico]!, etichetta: `${dataBreve(m.id)}: ${numero(m[grafico]!)} ${CAMPI.find((c) => c.k === grafico)!.unita}` }))
  const primo = ord.find((m) => m[grafico])
  const ultimo = [...ord].reverse().find((m) => m[grafico])
  const diff = primo && ultimo && primo !== ultimo ? ultimo[grafico]! - primo[grafico]! : 0

  return (
    <>
      <Link to="/impostazioni" className="mb-3 inline-flex min-h-11 items-center gap-1 font-semibold text-acct">
        <ChevronLeft className="size-5" aria-hidden="true" /> Impostazioni
      </Link>
      <IntestazionePagina titolo="Il mio corpo" sottotitolo="Pesati una volta a settimana, sempre alla stessa ora: conta la tendenza, non il singolo giorno." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <NuoveMisure ultime={ultimo ?? ord[ord.length - 1]} />
        <Card>
          <div className="overflow-x-auto">
            <Segmentato etichetta="Misura nel grafico" valore={grafico} onCambia={setGrafico} opzioni={CAMPI.map((c) => ({ valore: c.k, etichetta: c.nome }))} />
          </div>
          {punti.length >= 2 ? (
            <>
              <div className="mt-3">
                <GraficoLinea punti={punti} conPunti formattaY={(v) => numero(Math.round(v * 10) / 10)} descrizione={`Andamento: ${grafico}`} />
              </div>
              {diff !== 0 && (
                <p className="mt-2 text-[15px]">
                  Dal {dataBreve(primo!.id)}: <b>{diff > 0 ? '+' : '−'}{numero(Math.abs(Math.round(diff * 10) / 10))} {CAMPI.find((c) => c.k === grafico)!.unita}</b>
                </p>
              )}
            </>
          ) : (
            <p className="mt-3 text-mut">Il grafico compare dopo due misurazioni.</p>
          )}
          {ord.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-[14px] tabular-nums">
                <thead>
                  <tr className="text-left text-[12px] text-mut">
                    <th className="py-1 font-medium">Giorno</th>
                    {CAMPI.map((c) => (
                      <th key={c.k} className="py-1 text-right font-medium">
                        {c.nome}
                      </th>
                    ))}
                    <th>
                      <span className="sr-only">Elimina</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...ord].reverse().slice(0, 12).map((m) => (
                    <tr key={m.id} className="border-t border-line">
                      <td className="py-1.5">{dataBreve(m.id)}</td>
                      {CAMPI.map((c) => (
                        <td key={c.k} className="py-1.5 text-right">
                          {m[c.k] ? numero(m[c.k]!) : '–'}
                        </td>
                      ))}
                      <td className="text-right">
                        <button type="button" aria-label={`Elimina le misure del ${dataBreve(m.id)}`} onClick={() => confirm('Eliminare queste misure?') && void db.misure.delete(m.id)} className="grid size-9 place-items-center text-mut">
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
      <FotoFisico foto={foto.sort((a, b) => a.data.localeCompare(b.data))} />
    </>
  )
}

function NuoveMisure({ ultime }: { ultime?: Misure }) {
  const [data, setData] = useState(giorno())
  const [valori, setValori] = useState<Record<string, string>>({})
  const [fatto, setFatto] = useState(false)
  const salva = async () => {
    const m: Misure = { id: data }
    for (const c of CAMPI) {
      const v = Number((valori[c.k] ?? '').replace(',', '.'))
      if (v > 0) m[c.k] = v
    }
    const prima = await db.misure.get(data)
    await db.misure.put({ ...prima, ...m })
    setValori({})
    setFatto(true)
    scoppio('📏')
  }
  const vuoto = !CAMPI.some((c) => Number((valori[c.k] ?? '').replace(',', '.')) > 0)
  return (
    <Card>
      <h2 className="text-lg font-bold">Nuova misurazione</h2>
      <form
        className="mt-3 grid grid-cols-2 gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void salva()
        }}
      >
        <label className="col-span-2 grid gap-1">
          <span className="text-sm text-mut">Giorno</span>
          <input type="date" value={data} max={giorno()} onChange={(e) => setData(e.target.value || giorno())} className={campo} />
        </label>
        {CAMPI.map((c) => (
          <label key={c.k} className="grid gap-1">
            <span className="text-sm text-mut">
              {c.nome} ({c.unita})
            </span>
            <input
              inputMode="decimal"
              value={valori[c.k] ?? ''}
              onChange={(e) => {
                setFatto(false)
                setValori((v) => ({ ...v, [c.k]: e.target.value }))
              }}
              placeholder={ultime?.[c.k] ? numero(ultime[c.k]!) : ''}
              className={campo}
            />
          </label>
        ))}
        <p className="col-span-2 text-[13px] text-mut">Vita all’altezza dell’ombelico, braccio e coscia nel punto più largo. Bastano anche solo alcune.</p>
        <Bottone type="submit" variante="primario" disabled={vuoto} className="col-span-2">
          Salva
        </Bottone>
        {fatto && (
          <p role="status" className="col-span-2 font-semibold text-acct">
            Salvato.
          </p>
        )}
      </form>
    </Card>
  )
}

function FotoFisico({ foto }: { foto: { id: string; data: string; immagine: string; nota?: string }[] }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const prima = foto.find((f) => f.id === a) ?? foto[0]
  const dopo = foto.find((f) => f.id === b) ?? foto[foto.length - 1]
  const aggiungi = async (file: File | undefined) => {
    if (!file) return
    await db.foto.put({ id: `fisico-${Date.now()}`, tipo: 'fisico', data: giorno(), immagine: await comprimiFoto(file, 1000, 0.8) })
  }
  const scelta = (valore: string, onCambia: (v: string) => void, etichetta: string) => (
    <select value={valore} onChange={(e) => onCambia(e.target.value)} aria-label={etichetta} className={campo}>
      <option value="">{etichetta}</option>
      {foto.map((f) => (
        <option key={f.id} value={f.id}>
          {dataBreve(f.data)}
        </option>
      ))}
    </select>
  )

  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">Foto dei progressi</h2>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-acc px-4 font-semibold text-acc-ink">
          <Camera className="size-5" aria-hidden="true" /> Scatta o scegli
          <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => void aggiungi(e.target.files?.[0])} />
        </label>
      </div>
      <p className="mb-3 text-[15px] text-mut">Stessa luce, stessa posa, una volta al mese: il confronto ti mostra quello che lo specchio non vede. Le foto restano tue (sul telefono e nel tuo cloud).</p>
      {foto.length >= 2 && prima && dopo && (
        <Card className="mb-4">
          <h3 className="font-semibold">Confronto</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              { f: prima, v: a, set: setA, et: 'Prima' },
              { f: dopo, v: b, set: setB, et: 'Dopo' },
            ].map((x) => (
              <div key={x.et} className="grid gap-2">
                {scelta(x.v, x.set, x.et)}
                <img src={x.f.immagine} alt={`${x.et}: ${dataBreve(x.f.data)}`} className="aspect-[3/4] w-full rounded-xl object-cover" />
                <p className="text-center text-sm text-mut">
                  {x.et} · {dataBreve(x.f.data)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
      {foto.length === 0 ? (
        <p className="text-mut">Nessuna foto ancora.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {[...foto].reverse().map((f) => (
            <li key={f.id} className="relative">
              <img src={f.immagine} alt={`Foto del ${dataBreve(f.data)}`} className="aspect-[3/4] w-full rounded-xl object-cover" />
              <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 text-[12px] text-white">{dataBreve(f.data)}</span>
              <button type="button" aria-label={`Elimina la foto del ${dataBreve(f.data)}`} onClick={() => confirm('Eliminare questa foto?') && void db.foto.delete(f.id)} className="absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-full bg-black/60 text-white">
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
