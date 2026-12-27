import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Share2 } from 'lucide-react'
import { useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { dataBreve, daGiorno, NOMI_GIORNI, numero } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { cartolina, cartolinaPronta, settimanaPrima, type CartolinaDati } from '../../lib/diario/cartolina'
import { primoGiorno } from '../../lib/diario/mese'
import { tutteLeStelle } from '../../lib/diario/stelle'
import { IconaCamminata, IconaGiorno, IconaMedicina } from '../scene/Icone'
import { Disegno, FONDO } from '../scene/Scene'
import { StellaOro } from '../scene/Stella'
import { Bottone } from '../ui/Bottone'
import { Conta } from '../ui/Conta'
import { Finestra } from '../ui/Finestra'
import { condividi, immagineDi } from './immagine'

const ritardo = (n: number): CSSProperties => ({ animationDelay: `${0.15 + n * 0.09}s` })

function Dato({ n, valore, nome }: { n: number; valore: string; nome: string }) {
  return (
    <div className="carta-su min-w-0" style={ritardo(n)}>
      <span data-testo="" className="block w-fit font-titolo text-[34px] leading-none font-extrabold tracking-tight whitespace-nowrap tabular-nums">
        <Conta testo={valore} />
      </span>
      <span data-testo="" className="mt-1 block w-fit text-[13px] whitespace-nowrap text-white/75">{nome}</span>
    </div>
  )
}

const Riga = ({ n, children }: { n: number; children: ReactNode }) => (
  <li className="carta-su flex min-w-0 items-center gap-2.5" style={ritardo(n)}>
    {children}
  </li>
)

/** La cartolina di una settimana: il paesaggio cambia con com'è andata. */
function Carta({ c, rif }: { c: CartolinaDati; rif: RefObject<HTMLElement | null> }) {
  const fondo = FONDO[c.scena]
  return (
    <article ref={rif} data-fondo={fondo} className="sotto-scena relative mx-auto w-full max-w-[420px] overflow-hidden rounded-3xl text-white" style={{ background: fondo }}>
      <div className="relative">
        <Disegno scena={c.scena} momento="tramonto" mese={Number(c.a.slice(5, 7)) - 1} giorno={Number(c.a.slice(8))} className="block aspect-[390/230] w-full" />
        <div data-sfuma="" className="absolute inset-x-0 -bottom-px h-20" style={{ background: `linear-gradient(0deg, ${fondo}, transparent)` }} />
      </div>
      <div className="relative px-5 pb-5">
        <p data-testo="" className="w-fit text-[14px] font-semibold whitespace-nowrap text-white/80">
          {`${dataBreve(c.da)} – ${dataBreve(c.a)}${c.inCorso ? ' · finora' : ''}`}
        </p>
        <h3 data-testo="" className="w-fit font-titolo text-[clamp(24px,7.4vw,31px)] leading-tight font-extrabold whitespace-nowrap">{c.titolo}</h3>
        <div className="mt-4 grid grid-cols-[1fr_1fr_1.25fr] gap-3">
          <Dato n={0} valore={String(c.allenamenti)} nome={c.previsti ? `su ${c.previsti} allenam.` : c.allenamenti === 1 ? 'allenamento' : 'allenamenti'} />
          <Dato n={1} valore={numero(c.km)} nome="km corsi" />
          <Dato n={2} valore={c.kg.toLocaleString('it-IT', { useGrouping: 'always' })} nome="kg sollevati" />
        </div>
        <ul className="mt-5 grid grid-cols-7 gap-1.5" aria-label="I sette giorni">
          {c.giorni.map((x, i) => (
            <li key={x.data} data-riquadro="" className={clsx('carta-su relative grid h-[62px] content-between justify-items-center rounded-2xl py-2', x.fatto ? 'bg-white/25' : 'bg-white/8')} style={ritardo(3 + i)}>
              <span data-testo="" className="w-fit text-[12px] leading-none font-semibold text-white/85">{NOMI_GIORNI[i].slice(0, 1)}</span>
              {x.malato ? <IconaMedicina className="h-7 w-7.5" /> : <IconaGiorno tipo={x.tipo} className={clsx('h-6 w-8', !x.fatto && x.tipo !== 'riposo' && 'opacity-40')} />}
              <span className="sr-only">{x.malato ? 'malattia' : x.fatto ? 'fatto' : x.tipo === 'riposo' ? 'riposo' : 'non fatto'}</span>
              {x.stelle > 0 && <StellaOro className="absolute -top-2 -right-1 size-5" />}
            </li>
          ))}
        </ul>
        {(c.record.length > 0 || c.stelle > 0 || c.aPiedi > 0) && (
          <ul className="mt-4 grid gap-2">
            {c.record.slice(0, 3).map((r, i) => (
              <Riga key={r} n={10 + i}>
                <Coppa />
                <span data-testo="" className="min-w-0 truncate text-[15px] font-semibold">{`Record: ${r}`}</span>
              </Riga>
            ))}
            {c.aPiedi > 0 && (
              <Riga n={13}>
                <IconaCamminata className="h-6 w-7 shrink-0" />
                <span data-testo="" className="text-[15px] font-semibold">{`${numero(c.aPiedi)} km camminati`}</span>
              </Riga>
            )}
            {c.stelle > 0 && (
              <Riga n={13}>
                <StellaOro className="size-7 shrink-0" />
                <span data-testo="" className="text-[15px] font-semibold">{`${c.stelle} ${c.stelle === 1 ? 'stella bonus' : 'stelle bonus'}`}</span>
              </Riga>
            )}
          </ul>
        )}
      </div>
    </article>
  )
}

const Coppa = () => (
  <svg viewBox="0 0 36 30" className="h-6 w-7 shrink-0" aria-hidden="true">
    <path d="M11,5 q-7,0 -6,5 q1,5 8,5 M25,5 q7,0 6,5 q-1,5 -8,5" fill="none" stroke="#f0a52a" strokeWidth="2.6" />
    <path d="M10,2 h16 q0,14 -6,16 v4 h-4 v-4 q-6,-2 -6,-16Z" fill="#ffcf5a" />
    <path d="M11.5,22 h13 v4 h-13Z" fill="#b8702a" />
  </svg>
)

/** La cartolina con le frecce per le settimane passate e il tasto per salvarla o mandarla. */
export function CartolinaSettimana({ d, quando }: { d: Dati; quando?: Date }) {
  const [n, setN] = useState(0)
  const [stato, setStato] = useState<'' | 'preparo' | 'errore'>('')
  const rif = useRef<HTMLElement>(null)
  const stelle = useLiveQuery(tutteLeStelle, [])
  if (!stelle) return null
  const partenza = cartolina(d, stelle, quando ?? d.oggi)
  const c = n ? cartolina(d, stelle, settimanaPrima(partenza.da, n)) : partenza
  const freccia = 'grid size-11 shrink-0 place-items-center rounded-full bg-s2 disabled:opacity-35'
  const salva = async () => {
    if (!rif.current) return
    setStato('preparo')
    try {
      await condividi(await immagineDi(rif.current), `settimana-${c.da}.png`)
      setStato('')
    } catch {
      setStato('errore')
    }
  }
  return (
    <div className="grid gap-3">
      <Carta key={c.da} c={c} rif={rif} />
      <div className="mx-auto flex w-full max-w-[420px] items-center gap-2">
        <button type="button" aria-label="Settimana prima" className={freccia} disabled={c.da <= primoGiorno(d)} onClick={() => setN(n - 1)}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <Bottone variante="primario" className="flex-1" disabled={stato === 'preparo'} onClick={() => void salva()}>
          <Share2 aria-hidden="true" /> {stato === 'preparo' ? 'Preparo…' : 'Salva o manda'}
        </Bottone>
        <button type="button" aria-label="Settimana dopo" className={freccia} disabled={n >= 0} onClick={() => setN(n + 1)}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
      {stato === 'errore' && <p role="alert" className="text-center text-[15px] text-mut">Non sono riuscito a creare l’immagine: fai uno screenshot della cartolina.</p>}
    </div>
  )
}

/** In Oggi, la domenica sera e il lunedì: un tocco e la cartolina si apre. */
export function CartolinaPronta({ d }: { d: Dati }) {
  const [aperta, setAperta] = useState(false)
  const stelle = useLiveQuery(tutteLeStelle, [])
  const quando = cartolinaPronta(d.oggi)
  if (!quando || !stelle || daGiorno(primoGiorno(d)) > quando) return null
  const c = cartolina(d, stelle, quando)
  const fondo = FONDO[c.scena]
  return (
    <>
      <button type="button" onClick={() => setAperta(true)} className="sotto-scena relative block h-32 w-full overflow-hidden rounded-3xl text-left text-white shadow-card transition-transform active:scale-[.985]" style={{ background: fondo }}>
        <span className="absolute inset-y-0 right-0 w-[62%]">
          <Disegno scena={c.scena} momento="tramonto" mese={Number(c.a.slice(5, 7)) - 1} giorno={Number(c.a.slice(8))} className="size-full" />
        </span>
        <span className="absolute inset-y-0 right-0 w-[63%]" style={{ background: `linear-gradient(90deg, ${fondo}, transparent 60%)` }} />
        <span className="relative grid h-full max-w-[58%] content-center gap-1 p-5">
          <span className="font-titolo text-xl leading-tight font-extrabold">La tua settimana è pronta</span>
          <span className="flex items-center gap-1 text-[14px] font-semibold text-white/80">
            Guardala <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        </span>
      </button>
      {aperta && (
        <Finestra titolo="La tua settimana" onChiudi={() => setAperta(false)}>
          <CartolinaSettimana d={d} quando={quando} />
        </Finestra>
      )}
    </>
  )
}
