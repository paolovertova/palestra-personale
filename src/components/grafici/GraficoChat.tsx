import { calcolaGrafico } from '../../lib/coach/grafici'
import type { Dati } from '../../lib/coach/analisi'
import { Barre } from './Barre'
import { GraficoLinea } from './Linea'

/** Un grafico dentro la chat del Coach, calcolato dai dati veri dell'app. */
export function GraficoChat({ d, id }: { d: Dati; id: string }) {
  const g = calcolaGrafico(d, id)
  if (!g) return <p className="mt-2 text-[14px] text-mut whitespace-normal">Per questo grafico non ci sono ancora abbastanza dati.</p>
  return (
    <figure className="mt-3 rounded-xl bg-s1 p-3 whitespace-normal">
      <figcaption className="mb-2 text-[14px] font-semibold">{g.titolo}</figcaption>
      {g.tipo === 'linea' ? (
        <GraficoLinea conPunti punti={g.punti} formattaY={g.formatta} min={g.min} max={g.max} colore={g.colore} descrizione={g.titolo} altezza={160} />
      ) : (
        <Barre barre={g.barre} massimo={g.massimo} descrizione={g.titolo} />
      )}
    </figure>
  )
}
