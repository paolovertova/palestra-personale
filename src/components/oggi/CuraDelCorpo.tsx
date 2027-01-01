import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronRight, Dumbbell, Footprints, Moon, Sun, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import type { GiornoPiano } from '../../lib/allenamento/piano'
import { leggiMobilita } from '../../lib/coach/dati'
import { curaDelGiorno, fattaNelGiorno, spuntaCura, vociContate, type Quando } from '../../lib/mobilita/cura'
import { durataRoutine, routinePronte, SCHEDE, trovaMovimento } from '../../lib/mobilita/movimenti'
import { useImpostazioni } from '../../store/impostazioni'
import { Figura } from '../figure/Figura'
import { Card } from '../ui/Card'
import { scoppio } from '../ui/Festa'

const QUANDO: Record<Quando, { nome: string; icona: LucideIcon; colore: string }> = {
  mattina: { nome: 'Mattina', icona: Sun, colore: '#ffc857' },
  prima: { nome: 'Prima', icona: Footprints, colore: '#ff8a4c' },
  dopo: { nome: 'Dopo', icona: Dumbbell, colore: '#5cc8ff' },
  sera: { nome: 'Sera', icona: Moon, colore: '#a78bfa' },
}

/** Mobilità, stretching e postura del giorno, in ordine: dalla mattina alla sera. */
export function CuraDelCorpo({ data, g, oggi }: { data: string; g: GiornoPiano; oggi: string }) {
  const livello = useImpostazioni((s) => s.livelloMobilita)
  const fatte = useLiveQuery(async () => (await leggiMobilita()).filter((m) => m.data === data).map((m) => m.routine), [data])
  if (!fatte) return null
  const pronte = routinePronte()
  const voci = curaDelGiorno(g).map((v) => ({ ...v, r: pronte.find((r) => r.id === `${v.momento}-${livello}`)!, fatta: fattaNelGiorno(fatte, v.momento) }))
  const quante = voci.filter((v) => v.fatta).length
  const futuro = data > oggi
  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold">Per il tuo corpo</h2>
        <span className="shrink-0 text-[14px] text-mut tabular-nums">
          {quante} di {vociContate(voci, fatte).length}
        </span>
      </div>
      <ol className="relative grid gap-1">
        <span aria-hidden="true" className="absolute top-8 bottom-8 left-[21px] w-0.5 rounded-full bg-s3" />
        {voci.map((v) => {
          const q = QUANDO[v.quando]
          const prima = trovaMovimento(v.r.movimenti[0])
          const nome = v.quando === 'dopo' && g.tipo === 'riposo' ? 'Nella giornata' : q.nome
          return (
            <li key={v.momento} className="relative flex items-center gap-3">
              <button
                type="button"
                aria-pressed={v.fatta}
                aria-label={`${v.r.nome}: ${v.fatta ? 'fatta, tocca per togliere' : 'segna come fatta'}`}
                disabled={futuro}
                onClick={(e) => {
                  if (!v.fatta) scoppio('✨', e.currentTarget)
                  void spuntaCura(data, v.momento, livello)
                }}
                className="grid size-11 shrink-0 place-items-center rounded-full border-2 bg-s1 transition-transform active:scale-90 disabled:active:scale-100"
                style={v.fatta ? { borderColor: 'var(--g-costanza)', background: 'var(--g-costanza)', color: '#fff' } : { borderColor: q.colore, color: q.colore }}
              >
                {v.fatta ? <Check className="size-5" strokeWidth={4} aria-hidden="true" /> : <q.icona className="size-5" aria-hidden="true" />}
              </button>
              <Link to={`/mobilita/${v.r.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-mut">
                    {v.extra ? `${nome}, se hai voglia` : nome} · {durataRoutine(v.r, trovaMovimento)} min
                  </span>
                  <span className={clsx('block leading-tight font-semibold', v.fatta && 'text-mut')}>{SCHEDE[v.momento].nome}</span>
                </span>
                {prima && (
                  <span className={clsx('h-13 w-17 shrink-0 overflow-hidden rounded-xl max-[359px]:hidden', v.fatta && 'opacity-50')}>
                    <Figura modello={prima.modello} muscoli={{ principali: prima.principali, secondari: [] }} etichetta="" />
                  </span>
                )}
                <ChevronRight className="size-5 shrink-0 text-mut" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-[13px] text-mut">Poco tempo? Fai solo la prima: è quella che conta di più.</p>
    </Card>
  )
}
