import type { ReactNode } from 'react'
import { Card } from './Card'

/** Messaggio per le sezioni ancora vuote, con disegno, spiegazione e azione. */
export function StatoVuoto({
  titolo,
  testo,
  azione,
  icona,
}: {
  titolo: string
  testo: string
  azione?: ReactNode
  icona?: ReactNode
}) {
  return (
    <Card className="grid justify-items-center gap-3 px-5 py-14 text-center">
      <div aria-hidden="true" className="mb-1">
        {icona ?? <DisegnoVuoto />}
      </div>
      <h3 className="text-[17px] font-bold">{titolo}</h3>
      <p className="max-w-md text-mut">{testo}</p>
      {azione && <div className="mt-2 flex flex-wrap justify-center gap-2">{azione}</div>}
    </Card>
  )
}

function DisegnoVuoto() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="44" fill="var(--s2)" />
      <path d="M38 44v32M82 44v32M28 52v16M92 52v16M38 60h44" stroke="var(--acc)" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}
