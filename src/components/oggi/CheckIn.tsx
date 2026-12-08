import clsx from 'clsx'
import { HeartPulse, Pencil } from 'lucide-react'
import { useState } from 'react'
import { db, type Benessere } from '../../db/db'
import { DOLORI } from '../../lib/allenamento/oggi'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'

const SCALE = {
  sonno: ['Pessimo', 'Scarso', 'Normale', 'Buono', 'Ottimo'],
  fatica: ['Riposato', 'Fresco', 'Normale', 'Stanco', 'Distrutto'],
  umore: ['A terra', 'Giù', 'Normale', 'Bene', 'Carico'],
}

function Scala({ etichetta, valori, valore, onCambia }: { etichetta: string; valori: string[]; valore: number; onCambia: (v: number) => void }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold">{etichetta}</legend>
      <div className="grid grid-cols-5 gap-1">
        {valori.map((v, i) => (
          <button
            key={v}
            type="button"
            aria-pressed={valore === i + 1}
            onClick={() => onCambia(i + 1)}
            className={clsx('min-h-11 rounded-xl px-1 text-[12px] leading-tight font-medium', valore === i + 1 ? 'bg-acc text-acc-ink' : 'bg-s2 text-mut hover:text-ink')}
          >
            {v}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** «Come stai oggi?»: sonno, fatica, umore e dolori. Il coach adatta l'allenamento. */
export function CheckIn({ data, attuale }: { data: string; attuale?: Benessere }) {
  const [aperto, setAperto] = useState(!attuale)
  const [b, setB] = useState<Benessere>(attuale ?? { id: data, sonnoOre: 7, sonno: 3, fatica: 3, umore: 3, dolori: [] })
  const imposta = (x: Partial<Benessere>) => setB((v) => ({ ...v, ...x }))

  if (!aperto && attuale)
    return (
      <Card className="flex flex-wrap items-center gap-3 py-4">
        <HeartPulse className="size-5 text-acct" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[15px]">
          Sonno {attuale.sonnoOre ? `${attuale.sonnoOre.toLocaleString('it-IT')} h` : ''} ({SCALE.sonno[attuale.sonno - 1].toLowerCase()}) · {SCALE.fatica[attuale.fatica - 1].toLowerCase()} · umore{' '}
          {SCALE.umore[attuale.umore - 1].toLowerCase()}
          {attuale.dolori.length ? ` · dolore: ${attuale.dolori.join(', ')}` : ''}
        </p>
        <Bottone piccolo variante="trasparente" onClick={() => setAperto(true)}>
          <Pencil aria-hidden="true" /> Cambia
        </Bottone>
      </Card>
    )

  return (
    <Card>
      <h2 className="text-xl font-bold">Come stai oggi?</h2>
      <p className="mt-1 text-[15px] text-mut">Dieci secondi: il coach adatta l’allenamento a come ti senti.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Ore di sonno</span>
          <span className="flex items-center gap-2">
            <Bottone aria-label="Mezz’ora in meno" onClick={() => imposta({ sonnoOre: Math.max(0, (b.sonnoOre ?? 7) - 0.5) })}>
              −
            </Bottone>
            <span className="min-w-16 text-center font-titolo text-2xl font-bold tabular-nums">{(b.sonnoOre ?? 7).toLocaleString('it-IT')}</span>
            <Bottone aria-label="Mezz’ora in più" onClick={() => imposta({ sonnoOre: Math.min(14, (b.sonnoOre ?? 7) + 0.5) })}>
              +
            </Bottone>
          </span>
        </label>
        <Scala etichetta="Come hai dormito" valori={SCALE.sonno} valore={b.sonno} onCambia={(v) => imposta({ sonno: v })} />
        <Scala etichetta="Quanto sei stanco" valori={SCALE.fatica} valore={b.fatica} onCambia={(v) => imposta({ fatica: v })} />
        <Scala etichetta="Umore" valori={SCALE.umore} valore={b.umore} onCambia={(v) => imposta({ umore: v })} />
      </div>
      <fieldset className="mt-4">
        <legend className="mb-1.5 text-sm font-semibold">Dolori (se ne hai)</legend>
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(DOLORI).map((d) => {
            const on = b.dolori.includes(d)
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                onClick={() => imposta({ dolori: on ? b.dolori.filter((x) => x !== d) : [...b.dolori, d] })}
                className={clsx('min-h-10 rounded-full border px-3.5 text-sm capitalize', on ? 'border-rosso bg-rosso/15 font-semibold text-rosso' : 'border-line bg-s1 text-mut')}
              >
                {d}
              </button>
            )
          })}
        </div>
      </fieldset>
      <div className="mt-4 flex justify-end gap-2">
        {attuale && <Bottone onClick={() => setAperto(false)}>Annulla</Bottone>}
        <Bottone
          variante="primario"
          onClick={async () => {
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
