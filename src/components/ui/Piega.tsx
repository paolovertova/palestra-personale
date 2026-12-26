import clsx from 'clsx'
import { Check, ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Card } from './Card'

/** Una scheda che, quando è tutto fatto, si chiude da sola in una riga. Un tocco la riapre (o la chiude prima). */
export function Piega({ titolo, icona, stato, fatto, children }: { titolo: string; icona: ReactNode; stato: string; fatto: boolean; children: ReactNode }) {
  // la scelta fatta a mano vale finché non cambia «fatto»
  const [scelta, setScelta] = useState<{ aperta: boolean; fatto: boolean } | null>(null)
  const aperta = scelta?.fatto === fatto ? scelta.aperta : !fatto
  return (
    <Card className="p-0!">
      <h2>
        <button type="button" aria-expanded={aperta} onClick={() => setScelta({ aperta: !aperta, fatto })} className="flex min-h-15 w-full items-center gap-2.5 px-5 py-3 text-left text-lg font-bold">
          {icona}
          <span className="min-w-0 flex-1">{titolo}</span>
          <span className={clsx('flex shrink-0 items-center gap-1 font-sans text-[14px] font-semibold tabular-nums', fatto ? 'text-acct' : 'text-mut')}>
            {fatto && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
            {stato}
          </span>
          <ChevronDown className={clsx('size-5 shrink-0 text-mut transition-transform duration-300', aperta && 'rotate-180')} aria-hidden="true" />
        </button>
      </h2>
      <div className={clsx('grid transition-[grid-template-rows] duration-400 ease-out motion-reduce:transition-none', aperta ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="min-h-0 overflow-hidden" inert={!aperta}>
          <div className="px-5 pt-1 pb-5">{children}</div>
        </div>
      </div>
    </Card>
  )
}
