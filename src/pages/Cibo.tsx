import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ListaPasti } from '../components/cibo/ListaPasti'
import { PianoAlimentare } from '../components/cibo/PianoAlimentare'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { IntestazionePagina } from '../components/ui/IntestazionePagina'
import { daGiorno, dataLunga, giorno, piuGiorni } from '../lib/allenamento/piano'

/** Cibo: spunti i pasti del piano alimentare di oggi e sotto c'è la settimana del piano, da cambiare e scambiare. */
export default function Cibo() {
  const oggi = giorno()
  const [data, setData] = useState(oggi)
  const sposta = (n: number) => setData(giorno(piuGiorni(daGiorno(data), n)))
  return (
    <>
      <IntestazionePagina titolo="Cibo" sottotitolo="Spunta i pasti quando li mangi come da piano." />
      <Card className="mb-4 grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <Bottone aria-label="Giorno prima" onClick={() => sposta(-1)}>
            <ChevronLeft aria-hidden="true" />
          </Bottone>
          <h2 className="text-center text-lg font-bold first-letter:uppercase" aria-live="polite">
            {data === oggi ? 'Oggi, ' : ''}
            {dataLunga(data)}
          </h2>
          <Bottone aria-label="Giorno dopo" disabled={data >= oggi} onClick={() => sposta(1)}>
            <ChevronRight aria-hidden="true" />
          </Bottone>
        </div>
        <ListaPasti data={data} />
      </Card>
      <PianoAlimentare />
      <Link to="/coach" className={`${classiBottone('normale')} mt-4`}>
        <MessageCircle aria-hidden="true" /> Chiedi consiglio al Coach
      </Link>
    </>
  )
}
