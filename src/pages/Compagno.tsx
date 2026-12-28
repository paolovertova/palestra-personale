import clsx from 'clsx'
import { ChevronLeft, Dumbbell, Footprints, Heart, Pencil, PersonStanding, Route, Sparkles, Star, UtensilsCrossed } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { Drago3D } from '../components/tre/Drago3D'
import type { ScenaDrago } from '../components/tre/scenaDrago'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { useCompagno } from '../hooks/useCompagno'
import { etaDi, FORME, PUNTI, salvaNome } from '../lib/diario/compagno'

const COME = [
  { icona: Dumbbell, colore: '#7ad6ff', testo: 'Palestra', punti: `+${PUNTI.palestra}` },
  { icona: Footprints, colore: '#ff9a5c', testo: 'Corsa', punti: `+${PUNTI.corsa}, più ${PUNTI.km} al km` },
  { icona: Sparkles, colore: '#ffd23f', testo: 'Tutti gli obiettivi del giorno', punti: `+${PUNTI.perfetta}` },
  { icona: UtensilsCrossed, colore: '#8fe08a', testo: 'Piano alimentare rispettato', punti: `+${PUNTI.cibo}` },
  { icona: PersonStanding, colore: '#b9a5ff', testo: 'Mobilità', punti: `+${PUNTI.mobilita}` },
  { icona: Route, colore: '#5fe0c5', testo: 'Camminata', punti: `+${PUNTI.kmCammino} al km` },
  { icona: Star, colore: '#ffcf5a', testo: 'Attività stella e integratori', punti: `+${PUNTI.stella}` },
]

/** La pagina del drago: lo giri, gli fai le coccole, vedi quanto manca alla prossima trasformazione e come diventerà. */
export default function Compagno() {
  const c = useCompagno()
  const scena = useRef<ScenaDrago | null>(null)
  const presa = useRef<{ x: number; mosso: number } | null>(null)
  const [vista, setVista] = useState<number | null>(null)
  const [cuori, setCuori] = useState<{ n: number; x: number }[]>([])
  const [scrivo, setScrivo] = useState<string | null>(null)
  const [guasto, setGuasto] = useState(false)
  if (!c) return null
  const mostrata = vista ?? c.forma
  const futura = vista !== null && vista !== c.forma
  const livello = futura ? FORME[mostrata].da : c.livello
  const nome = c.nome || 'Il tuo drago'
  const prossima = FORME[c.forma + 1]

  const coccola = () => {
    scena.current?.gioia()
    navigator.vibrate?.(15)
    const n = Date.now()
    setCuori((l) => [...l.slice(-8), ...[0, 1, 2].map((i) => ({ n: n + i, x: 34 + Math.random() * 32 }))])
    setTimeout(() => setCuori((l) => l.filter((x) => x.n > n + 2 || x.n < n)), 1500)
  }
  const giu = (e: PointerEvent) => (presa.current = { x: e.clientX, mosso: 0 })
  const muove = (e: PointerEvent) => {
    if (!presa.current) return
    const dx = e.clientX - presa.current.x
    presa.current = { x: e.clientX, mosso: presa.current.mosso + Math.abs(dx) }
    scena.current?.gira(dx)
  }
  const salva = async () => {
    await salvaNome(scrivo ?? '')
    setScrivo(null)
  }
  return (
    <>
      <section className="relative -mx-[clamp(16px,3vw,40px)] -mt-[calc(20px+var(--barra))] h-[min(60dvh,520px)] overflow-clip bg-[linear-gradient(180deg,#1d2f6e,#4a78bd_62%,#9fc3e6)] text-white lg:mx-0 lg:mt-0 lg:rounded-[28px]">
        {guasto ? (
          <p className="absolute inset-0 grid place-items-center px-10 text-center text-[15px]">Questo telefono non riesce a disegnarlo in 3D, ma sta crescendo lo stesso.</p>
        ) : (
          <button type="button" aria-label={`Fai una coccola a ${nome}`} onClick={() => (presa.current?.mosso ?? 0) < 9 && coccola()} onPointerDown={giu} onPointerMove={muove} onPointerLeave={() => (presa.current = null)} className="absolute inset-x-0 top-[var(--barra)] bottom-0 touch-pan-y select-none [-webkit-touch-callout:none]">
            <Drago3D scena={scena} eta={etaDi(livello)} forza={Math.round(c.forza * 4) / 4} forma={mostrata} dorme={c.dorme && !futura} onErrore={() => setGuasto(true)} className="size-full" />
          </button>
        )}
        {cuori.map((x) => (
          <Heart key={x.n} aria-hidden="true" className="cuore pointer-events-none absolute bottom-1/2 size-8 fill-[#ff6f91] text-[#ff6f91]" style={{ left: `${x.x}%`, animationDelay: `${(x.n % 3) * 0.12}s` }} />
        ))}
        <Link to="/" className="absolute top-[calc(var(--barra)+6px)] left-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#0b1030]/60 px-3.5 text-[15px] font-semibold lg:top-3">
          <ChevronLeft className="size-5" aria-hidden="true" /> Oggi
        </Link>
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[13px] font-medium text-[#13264f]">{futura ? `Così ${mostrata < c.forma ? 'era' : 'sarà'} da ${FORME[mostrata].nome.toLowerCase()}` : c.dorme ? 'Sta dormendo' : 'Toccalo per una coccola, trascina per girarlo'}</p>
      </section>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4">
        <Card>
          {scrivo === null ? (
            <div className="flex items-center justify-between gap-3">
              <h1 className="min-w-0 truncate font-titolo text-[28px] leading-tight font-extrabold">{nome}</h1>
              <Bottone piccolo onClick={() => setScrivo(c.nome)}>
                <Pencil className="size-4" aria-hidden="true" /> {c.nome ? 'Cambia nome' : 'Dagli un nome'}
              </Bottone>
            </div>
          ) : (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void salva()
              }}
            >
              <input autoFocus aria-label="Nome del drago" value={scrivo} maxLength={16} onChange={(e) => setScrivo(e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-s2 px-3 text-lg font-semibold" />
              <Bottone type="submit">Salva</Bottone>
            </form>
          )}
          <p className="mt-2 flex items-baseline justify-between gap-3 text-[15px]">
            <b>
              Livello {c.livello}, {FORME[c.forma].nome.toLowerCase()}
            </b>
            <span className="text-mut tabular-nums">
              {c.fatti} di {c.servono} punti
            </span>
          </p>
          <div role="progressbar" aria-label="Verso il prossimo livello" aria-valuenow={c.fatti} aria-valuemin={0} aria-valuemax={c.servono} className="mt-2 h-3 overflow-hidden rounded-full bg-s2">
            <span className="block h-full rounded-full bg-[linear-gradient(90deg,#45b39a,#ffd26a)] transition-[width] duration-700" style={{ width: `${(c.fatti / c.servono) * 100}%` }} />
          </div>
          <p className="mt-2.5 text-[15px] text-mut">
            {c.oggi ? `Oggi gli hai dato ${c.oggi} punti. ` : 'Oggi aspetta ancora te. '}
            {prossima ? `Diventa ${prossima.nome.toLowerCase()} al livello ${prossima.da}.` : 'È arrivato alla forma più grande.'}
          </p>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">Come diventerà</h2>
          <div role="group" aria-label="Trasformazioni" className="mt-3 grid gap-1.5">
            {FORME.map((f, i) => (
              <button
                key={f.nome}
                type="button"
                aria-pressed={mostrata === i}
                onClick={() => {
                  setVista(i === c.forma ? null : i)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className={clsx('flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2 text-left', mostrata === i ? 'bg-[#45b39a]/22' : 'bg-s2')}
              >
                <span className="size-10 shrink-0 rounded-full border-[5px]" style={{ background: f.colori[0], borderColor: f.colori[1] }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <b className="block">{f.nome}</b>
                  <span className="block text-[14px] text-mut">{f.porta}</span>
                </span>
                <span className="shrink-0 text-[14px] text-mut tabular-nums">{i === c.forma ? 'adesso' : c.forma > i ? 'fatto' : `livello ${f.da}`}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">Cosa lo fa crescere</h2>
          <ul className="mt-2 divide-y divide-line">
            {COME.map(({ icona: Icona, colore, testo, punti }) => (
              <li key={testo} className="flex min-h-12 items-center gap-3 py-2 text-[15px]">
                <Icona className="size-5 shrink-0" style={{ color: colore }} aria-hidden="true" />
                <span className="min-w-0 flex-1">{testo}</span>
                <b className="text-right tabular-nums">{punti}</b>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[14px] text-mut">Conta anche quello che hai già segnato, e i punti non si perdono se salti un giorno.</p>
        </Card>
      </div>
    </>
  )
}
