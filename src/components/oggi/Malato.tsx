import { Oggetto } from '../tre/Oggetto'
import { Undo2 } from 'lucide-react'
import { segnaMalato } from '../../lib/allenamento/piano'
import { IconaMedicina } from '../scene/Icone'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

/** «Oggi sto male»: la giornata esce da tutti i conteggi, e un tocco la rimette com'era. */
export function TastoMalato({ data, malato, passato = false, className }: { data: string; malato: boolean; passato?: boolean; className?: string }) {
  return (
    <Bottone className={className} onClick={() => void segnaMalato(data, !malato)}>
      {malato ? <Undo2 aria-hidden="true" /> : <Oggetto nome="termometro" fermo className="w-11" />}
      {malato ? 'Rimetti nei conteggi' : passato ? 'Quel giorno stavo male' : 'Oggi sto male'}
    </Bottone>
  )
}

/** Al posto dell'allenamento e degli obiettivi, quando il giorno non conta. */
export function GiornataMalato({ data, oggi = false }: { data: string; oggi?: boolean }) {
  return (
    <Card className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <IconaMedicina className="h-16 shrink-0" />
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="text-lg font-bold">{oggi ? 'Oggi non conta' : 'Questo giorno non conta'}</h2>
        <p className="mt-1 text-[15px] text-mut">L’allenamento non conta e i giorni di fila non si azzerano. Cibo e integratori contano solo se li segni tutti: se no, non pesano.{oggi && ' Riposa e bevi.'}</p>
      </div>
      <TastoMalato data={data} malato className="w-full" />
    </Card>
  )
}
