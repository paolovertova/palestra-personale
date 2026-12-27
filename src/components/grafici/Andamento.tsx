import { ROSA } from '../../app/versione'
import { ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { Dati } from '../../lib/coach/analisi'
import { leggiCorrezioni, type Correzioni } from '../../lib/obiettivi/anno'
import { classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { Segmentato } from '../ui/Segmentato'
import { GraficoArea } from './Area'
import { ComeStai } from './ComeStai'
import { serieAndamento, type IdSerie, type Serie } from './serie'

/** I grafici che dicono se stai migliorando: distanza, ritmo di corsa, zavorra, peso. */
export function Andamento({ d, correzioni }: { d: Dati; correzioni: Correzioni }) {
  const [quale, setQuale] = useState<'trazioni-kg' | 'dip-kg'>('trazioni-kg')
  const s = serieAndamento(d, correzioni)
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ComeStai d={d} />
      <Riquadro s={s.distanza} />
      <Riquadro s={s.ritmo} />
      {!ROSA && <Riquadro
        s={s[quale]}
        titolo="Zavorra"
        scelta={
          <Segmentato
            etichetta="Esercizio"
            valore={quale}
            onCambia={setQuale}
            opzioni={[
              { valore: 'trazioni-kg', etichetta: 'Trazioni' },
              { valore: 'dip-kg', etichetta: 'Dip' },
            ]}
          />
        }
      />}
      <Riquadro s={s.peso} />
    </div>
  )
}

/** In Oggi: gli stessi grafici, uno alla volta. */
export function MieiProgressi({ d }: { d: Dati }) {
  const [quale, setQuale] = useState<IdSerie>('distanza')
  const c = useLiveQuery(leggiCorrezioni, [])
  if (!c) return null
  const s = serieAndamento(d, c)
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">I tuoi progressi</h2>
        <Link to="/progressi" className="inline-flex min-h-11 items-center gap-0.5 text-sm font-semibold text-acct">
          Vedi tutto <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="-mx-5 mb-4 overflow-x-auto px-5 [scrollbar-width:none] [&>div]:flex-nowrap [&_button]:shrink-0 [&_button]:px-2! sm:[&_button]:px-4!">
        <Segmentato etichetta="Cosa guardare" valore={quale} onCambia={setQuale} opzioni={Object.values(s).filter((x) => !ROSA || !x.id.endsWith('-kg')).map((x) => ({ valore: x.id, etichetta: x.breve }))} />
      </div>
      <Contenuto key={quale} s={s[quale]} />
    </Card>
  )
}

function Riquadro({ s, titolo = s.titolo, scelta }: { s: Serie; titolo?: string; scelta?: ReactNode }) {
  return (
    <Card>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{titolo}</h2>
        {scelta}
      </div>
      <Contenuto key={s.id} s={s} />
    </Card>
  )
}

function Contenuto({ s }: { s: Serie }) {
  const Freccia = s.cambio?.su ? TrendingUp : TrendingDown
  if (!s.punti.length)
    return (
      <div className="relative overflow-hidden rounded-2xl bg-s2 p-5">
        <svg viewBox="0 0 320 110" className="absolute inset-x-0 bottom-0 w-full" aria-hidden="true">
          <path d="M0,96 C50,92 70,70 110,74 S180,54 210,46 S280,28 320,10 V110 H0Z" fill="var(--s3)" opacity=".55" />
          <path d="M0,96 C50,92 70,70 110,74 S180,54 210,46 S280,28 320,10" fill="none" stroke="var(--mut)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        </svg>
        <div className="relative grid min-h-36 content-between justify-items-start gap-4">
          <p className="max-w-56 text-[15px]">{s.vuoto.testo}</p>
          <Link to={s.vuoto.link} className={classiBottone('normale', true)}>
            {s.vuoto.nome}
          </Link>
        </div>
      </div>
    )
  return (
    <>
      <p className="font-titolo text-5xl leading-none font-extrabold tracking-tight">
        {s.valore} <span className="text-lg font-semibold tracking-normal text-mut">{s.unita}</span>
      </p>
      <p className="mt-2 mb-4 flex min-h-5 items-center gap-1.5 text-[14px] text-mut">
        {s.cambio && <Freccia className="size-4 text-ink" aria-hidden="true" />}
        {s.cambio?.testo ?? (s.punti.length === 1 ? ROSA ? 'Sei partita da qui.' : 'Sei partito da qui: la riga tratteggiata è la strada da fare.' : 'Stabile dall’inizio')}
      </p>
      <GraficoArea punti={s.punti} colore={s.colore} formatta={s.formatta} descrizione={s.descrizione} meta={s.meta} fascia={s.fascia} alContrario={s.alContrario} />
    </>
  )
}
