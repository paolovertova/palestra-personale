import clsx from 'clsx'
import { svgFigura, svgMappa, type MuscoliFigura } from '../../lib/esercizi/figure'
import { haCorpo, svgCorpo } from '../../lib/esercizi/corpo'
import { haDisegno, urlDisegno } from '../../lib/esercizi/disegni'

/** La figura disegnata di un esercizio (posizione di partenza A o finale B). */
export function Figura({
  id,
  modello,
  posizione = 'B',
  muscoli,
  etichetta,
  sfondo,
  className,
}: {
  /** Id dell'esercizio: se ha un disegno vero si mostra quello al posto dell'omino */
  id?: string
  modello?: string
  posizione?: 'A' | 'B'
  muscoli: MuscoliFigura
  etichetta: string
  sfondo?: string
  className?: string
}) {
  if (haDisegno(id)) {
    return (
      // riquadro sempre della stessa forma, così partenza e arrivo sono alti uguali
      <span className={clsx('figura figura-sfondo block overflow-hidden p-1.5', !className?.includes('aspect-') && 'aspect-[4/5]', className)}>
        <img src={urlDisegno(id!, posizione)} alt={etichetta} loading="lazy" className="disegno-scuro block size-full object-contain" />
      </span>
    )
  }
  // SVG generati dal codice dell'app: le uniche parti variabili (le etichette) sono già protette
  if (haCorpo(modello)) return <span className={clsx('figura figura-sfondo corpo block size-full overflow-hidden', className)} dangerouslySetInnerHTML={{ __html: svgCorpo(modello, posizione, muscoli, etichetta) }} />
  return <span className={clsx('figura block overflow-hidden', className)} dangerouslySetInnerHTML={{ __html: svgFigura(modello, posizione, muscoli, etichetta, sfondo) }} />
}

/** La foto personale, se c'è, altrimenti la figura. */
export function FotoOFigura({ foto, ...resto }: Parameters<typeof Figura>[0] & { foto?: string }) {
  if (foto) return <img src={foto} alt={resto.etichetta} className={clsx('block size-full object-cover', resto.className)} />
  return <Figura {...resto} />
}

export function MappaMuscoli({ muscoli, className }: { muscoli: MuscoliFigura; className?: string }) {
  return <span className={clsx('mappa block', className)} dangerouslySetInnerHTML={{ __html: svgMappa(muscoli) }} />
}

/** Legenda dei muscoli in parole (il colore da solo non basta). */
export function LegendaMuscoli({ muscoli }: { muscoli: MuscoliFigura }) {
  return (
    <div className="grid gap-1.5 text-[15px]">
      <p>
        <span className="mr-2 inline-block size-3 rounded-[3px] bg-[#e5484d] align-[-1px]" aria-hidden="true" />
        Principali: <b>{muscoli.principali.join(', ') || '—'}</b>
      </p>
      {muscoli.secondari.length > 0 && (
        <p>
          <span className="mr-2 inline-block size-3 rounded-[3px] bg-[#f59ea1] align-[-1px]" aria-hidden="true" />
          Aiutano: {muscoli.secondari.join(', ')}
        </p>
      )}
    </div>
  )
}
