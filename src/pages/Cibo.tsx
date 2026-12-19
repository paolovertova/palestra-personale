import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, MessageCircle, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { scoppio } from '../components/ui/Festa'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { daGiorno, dataLunga, giorno, piuGiorni } from '../lib/allenamento/piano'
import { aggiungiCibo, leggiPasti, PASTI, salvaPasti, togliCibo, type IdPasto, type Pasti } from '../lib/diario/diario'

/** Cosa ho mangiato, pasto per pasto. Da qui il Coach può preparare un piano alimentare. */
export default function Cibo() {
  const oggi = giorno()
  const [data, setData] = useState(oggi)
  const pasti = useLiveQuery(() => leggiPasti(data), [data])
  const sposta = (n: number) => setData(giorno(piuGiorni(daGiorno(data), n)))

  return (
    <>
      <IntestazionePagina titolo="Cibo" sottotitolo="Segna cosa mangi: poi il Coach ti prepara un piano alimentare." />
      <div className="mb-4 flex items-center justify-between gap-2">
        <Bottone aria-label="Giorno prima" onClick={() => sposta(-1)}>
          <ChevronLeft aria-hidden="true" />
        </Bottone>
        <p className="text-center font-semibold first-letter:uppercase" aria-live="polite">
          {data === oggi ? 'Oggi, ' : ''}
          {dataLunga(data)}
        </p>
        <Bottone aria-label="Giorno dopo" disabled={data >= oggi} onClick={() => sposta(1)}>
          <ChevronRight aria-hidden="true" />
        </Bottone>
      </div>
      {pasti && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {PASTI.map((p) => (
            <Pasto key={`${data}-${p.id}`} emoji={EMOJI[p.id]} nome={p.nome} voci={pasti[p.id] ?? []} onCambia={(fn) => void salvaPasti(data, fn(pasti, p.id))} />
          ))}
        </div>
      )}
      <Link to="/coach" className={`${classiBottone('normale')} mt-4`}>
        <MessageCircle aria-hidden="true" /> Chiedi al Coach un piano alimentare
      </Link>
    </>
  )
}

// un'emoji per pasto, per l'animazione quando aggiungi qualcosa
const EMOJI: Record<IdPasto, string> = { colazione: '☕', spuntino: '🍎', pranzo: '🍝', merenda: '🍪', cena: '🍽️' }

function Pasto({ emoji, nome, voci, onCambia }: { emoji: string; nome: string; voci: string[]; onCambia: (fn: (p: Pasti, id: IdPasto) => Pasti) => void }) {
  const [testo, setTesto] = useState('')
  const id = `cibo-${nome}`
  return (
    <Card className="grid gap-2.5">
      <h2 className="text-lg font-bold">{nome}</h2>
      {voci.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {voci.map((v, i) => (
            <li key={`${v}-${i}`} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-s2 py-1 pr-1 pl-3 text-[15px]">
              {v}
              <button type="button" aria-label={`Togli ${v}`} onClick={() => onCambia((p, pasto) => togliCibo(p, pasto, i))} className="grid size-7 place-items-center rounded-full text-mut hover:bg-s3 hover:text-ink">
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!testo.trim()) return
          onCambia((p, pasto) => aggiungiCibo(p, pasto, testo))
          scoppio(emoji, e.currentTarget.querySelector('button[type=submit]'))
          setTesto('')
        }}
      >
        <label htmlFor={id} className="sr-only">
          Aggiungi a {nome.toLowerCase()}
        </label>
        <input id={id} value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="es. yogurt greco con granola" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-s1 px-3" />
        <Bottone type="submit" aria-label={`Aggiungi a ${nome.toLowerCase()}`} disabled={!testo.trim()}>
          <Plus aria-hidden="true" />
        </Bottone>
      </form>
    </Card>
  )
}
