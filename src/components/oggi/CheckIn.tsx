import clsx from 'clsx'
import { Moon, Pencil } from 'lucide-react'
import { useState } from 'react'
import { db, type Benessere } from '../../db/db'
import { UMORI } from '../../lib/diario/diario'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppio } from '../ui/Festa'


// l'emoji che vola quando salvi, una per umore (Triste … Felice)
const UMORI_EMOJI = ['😢', '😕', '🙂', '😊', '😄']

/** «Come stai oggi?»: solo umore e ore di sonno. È un diario: non cambia l'allenamento né la corsa. */
export function CheckIn({ data, attuale }: { data: string; attuale?: Benessere }) {
  const [aperto, setAperto] = useState(!attuale)
  // sonno e fatica restano a «normale» (3): non si chiedono più
  const [b, setB] = useState<Benessere>(attuale ?? { id: data, sonnoOre: 7, sonno: 3, fatica: 3, umore: 3, dolori: [] })
  const imposta = (x: Partial<Benessere>) => setB((v) => ({ ...v, ...x }))
  const ore = b.sonnoOre ?? 7

  if (!aperto && attuale)
    return (
      <Card className="flex flex-wrap items-center gap-3 py-4">
        <Moon className="size-5 text-acct" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[15px]">
          {attuale.sonnoOre ? `Dormito ${attuale.sonnoOre.toLocaleString('it-IT')} ore · ` : ''}
          {UMORI[attuale.umore - 1]}
        </p>
        <Bottone piccolo variante="trasparente" onClick={() => setAperto(true)}>
          <Pencil aria-hidden="true" /> Cambia
        </Bottone>
      </Card>
    )

  return (
    <Card>
      <h2 className="text-xl font-bold">Come stai oggi?</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:items-end md:gap-6">
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold" id="ore-sonno">
            Quanto hai dormito
          </span>
          <span className="flex items-center gap-2" role="group" aria-labelledby="ore-sonno">
            <Bottone aria-label="Mezz’ora in meno" onClick={() => imposta({ sonnoOre: Math.max(0, ore - 0.5) })}>
              −
            </Bottone>
            <span className="min-w-20 text-center font-titolo text-2xl font-bold tabular-nums">{ore.toLocaleString('it-IT')} h</span>
            <Bottone aria-label="Mezz’ora in più" onClick={() => imposta({ sonnoOre: Math.min(14, ore + 0.5) })}>
              +
            </Bottone>
          </span>
        </div>
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-sm font-semibold">Umore</legend>
          <div className="grid grid-cols-5 gap-1">
            {UMORI.map((v, i) => (
              <button
                key={v}
                type="button"
                aria-pressed={b.umore === i + 1}
                onClick={() => imposta({ umore: i + 1 })}
                className={clsx('min-h-11 rounded-xl px-1 text-[13px] leading-tight font-medium', b.umore === i + 1 ? 'bg-acc text-acc-ink' : 'bg-s2 text-mut hover:text-ink')}
              >
                {v}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        {attuale && <Bottone onClick={() => setAperto(false)}>Annulla</Bottone>}
        <Bottone
          variante="primario"
          onClick={async (ev) => {
            scoppio(UMORI_EMOJI[b.umore - 1] ?? '✨', ev.currentTarget)
            await db.benessere.put({ ...b, id: data })
            setAperto(false)
          }}
        >
          Salva
        </Bottone>
      </div>
    </Card>
  )
}
