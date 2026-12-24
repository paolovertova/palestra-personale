import { useLiveQuery } from 'dexie-react-hooks'
import { dataBreve, daGiorno, giorno, piuGiorni } from '../../lib/allenamento/piano'
import { CICLO, INIZIO_CICLO, inScarico, leggiScarichiSaltati, lunediDellaData, saltaScarico, settimanaCiclo } from '../../lib/allenamento/scarico'
import { DisegnoCiclo } from '../obiettivi/Disegni'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

/** A che punto sei del ciclo: quattro settimane si sale, la quinta si scarica. */
export function Scarico({ data }: { data: string }) {
  const saltati = useLiveQuery(leggiScarichiSaltati, [])
  if (!saltati) return null
  const n = settimanaCiclo(data)
  const prossimo = giorno(piuGiorni(daGiorno(n ? lunediDellaData(data) : INIZIO_CICLO), (CICLO - (n ?? 1)) * 7))
  const saltato = n === CICLO && !inScarico(data, saltati)
  const titolo = n === null ? `Il ciclo parte il ${dataBreve(INIZIO_CICLO)}` : saltato ? 'Scarico saltato' : n === CICLO ? 'Settimana di scarico' : n === CICLO - 1 ? 'Ultima settimana a pieno carico' : `Settimana ${n} di ${CICLO}: si sale`
  const testo = saltato
    ? 'Questa settimana pesi e corse restano normali.'
    : n === CICLO
      ? 'Pesi più leggeri, una serie in meno e corse più corte. Il corpo recupera adesso, e da lunedì riparti dai tuoi carichi.'
      : `Quattro settimane si cresce, la quinta si recupera. Il prossimo scarico è dal ${dataBreve(prossimo)}, ci pensa l’app.`
  return (
    <Card className="grid items-center gap-4 sm:grid-cols-[minmax(0,320px)_minmax(0,1fr)] sm:gap-6">
      <DisegnoCiclo settimana={n} saltato={saltato} />
      <div>
        <h2 className="text-lg font-bold">{titolo}</h2>
        <p className="mt-1 text-[15px] text-mut">{testo}</p>
        {n === CICLO && (
          <Bottone piccolo className="mt-3" onClick={() => void saltaScarico(data, !saltato)}>
            {saltato ? 'Rimetti lo scarico' : 'Mi sento bene, salta lo scarico'}
          </Bottone>
        )}
      </div>
    </Card>
  )
}
