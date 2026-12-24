import type { Barra } from './Barre'

/** Una colonna per settimana: l'ultima (questa) è accesa, le altre più quiete. */
export function Colonne({ barre, descrizione, colore = 'var(--g-forza)', massimo }: { barre: (Barra & { breve: string })[]; descrizione: string; colore?: string; massimo?: number }) {
  const top = massimo ?? Math.max(1, ...barre.map((b) => b.valore))
  const max = Math.max(...barre.map((b) => b.valore))
  return (
    <ul className="flex h-44 items-end gap-2" aria-label={descrizione}>
      {barre.map((b, i) => {
        const ultima = i === barre.length - 1
        return (
          <li key={b.chiave} title={`${b.etichetta}: ${b.testo}${b.dettaglio ? ` (${b.dettaglio})` : ''}`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <span className="sr-only">
              {b.etichetta}: {b.testo}
            </span>
            <span aria-hidden="true" className={`text-[12px] font-semibold whitespace-nowrap tabular-nums ${ultima || b.valore === max ? '' : 'opacity-0 group-hover:opacity-100'}`}>
              {b.valore > 0 ? b.testo.replace(/ (km|kg)$/, '') : ''}
            </span>
            <span aria-hidden="true" className="cresce-su w-full max-w-6 rounded-t-md" style={{ animationDelay: `${i * 60}ms`, height: `${Math.max(1.5, (b.valore / top) * 74)}%`, background: b.valore ? colore : 'var(--s3)', opacity: ultima || !b.valore ? 1 : 0.5 }} />
            <span aria-hidden="true" className="text-[11px] whitespace-nowrap text-mut">
              {b.breve}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
