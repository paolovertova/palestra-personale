import { ROSA } from '../../app/versione'
import clsx from 'clsx'
import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { db, type Benessere } from '../../db/db'
import { UMORI } from '../../lib/diario/diario'
import { Faccia, Luna } from '../scene/Icone'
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
        <Faccia viva umore={attuale.umore} className="size-12 shrink-0" />
        <p className="min-w-0 flex-1">
          <span className="block font-titolo text-lg leading-tight font-bold">{UMORI[attuale.umore - 1]}</span>
          {!!attuale.sonnoOre && <span className="block text-[14px] text-mut">Dormito {attuale.sonnoOre.toLocaleString('it-IT')} ore</span>}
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
        <div className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 rounded-2xl bg-linear-to-br p-4 text-white ${ROSA ? 'from-[#2c0f2a] to-[#86306b]' : 'from-[#0c1233] to-[#3a357c]'}`}>
          <Luna ore={ore} className="row-span-2 size-20" />
          <span className="text-sm font-semibold" id="ore-sonno">
            Quanto hai dormito
          </span>
          <span className="flex items-center gap-2 [&>button]:border-white/20 [&>button]:bg-white/12 [&>button]:px-4 [&>button]:text-white" role="group" aria-labelledby="ore-sonno">
            <Bottone aria-label="Mezz’ora in meno" onClick={() => imposta({ sonnoOre: Math.max(0, ore - 0.5) })}>
              −
            </Bottone>
            <span className="min-w-16 flex-1 text-center font-titolo text-2xl font-bold tabular-nums">{ore.toLocaleString('it-IT')} h</span>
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
                className={clsx('grid justify-items-center gap-1 rounded-2xl py-2 text-[12px] leading-tight font-medium transition-[background-color,color]', b.umore === i + 1 ? 'bg-s2 font-semibold text-ink' : 'text-mut hover:text-ink')}
              >
                <Faccia viva={b.umore === i + 1} umore={i + 1} className={clsx('size-11 transition-[scale,opacity,filter] duration-200', b.umore === i + 1 ? 'scale-112' : 'opacity-55 saturate-50')} />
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
