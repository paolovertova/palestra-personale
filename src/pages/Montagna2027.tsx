import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Box, ChevronLeft, Map as Mappa, Trophy } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Paesaggio, postoCampo } from '../components/obiettivi/Paesaggio'
import type { Props as Props3D } from '../components/obiettivi/Montagna3D'
import type { Comandi } from '../components/obiettivi/scena3d'
import { Medaglietta } from '../components/oggi/Alba'
import { Guarda } from '../components/oggi/Ricordi'
import { Corridore } from '../components/scene/Corridore'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { festeggia } from '../components/ui/Festa'
import { db, type Foto } from '../db/db'
import { dataLunga } from '../lib/allenamento/piano'
import { caricaDati } from '../lib/coach/dati'
import { cassetto } from '../app/versione'
import { LUOGHI } from '../lib/obiettivi/cervino'
import { ALTA, campoRaggiunto, CAMPI, LARGA, lineaFino, PASSI, passiFatti, PRIMO_PASSO, prossimoCampo, puntoDelPasso } from '../lib/obiettivi/montagna'

const px = (n: number) => `${(n / LARGA) * 100}%`
const py = (n: number) => `${(n / ALTA) * 100}%`
/** Fin dove eri salito l'ultima volta che hai guardato: da lì il corridore riparte. */
const VISTO = 'montagna-vista'
const leggiVisto = () => {
  try {
    return Number(localStorage.getItem(VISTO) ?? 0) || 0
  } catch {
    return 0
  }
}
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const segnaVisto = (n: number) => {
  try {
    localStorage.setItem(VISTO, String(n))
  } catch {
    /* spazio finito o navigazione privata: pazienza */
  }
}
const festaCampo = (da: number, n: number, nome = campoRaggiunto(n).nome) => {
  const campo = campoRaggiunto(n)
  if (campo.a > da) festeggia(campo.a === PASSI ? 'Sei in cima alla montagna!' : `${nome}: ci sei arrivato!`)
}

/** La scena in 3D pesa: si scarica solo aprendo questa pagina. Se non arriva (senza rete) si torna al disegno. */
const Montagna3D = lazy<ComponentType<Props3D>>(() =>
  import('../components/obiettivi/Montagna3D').catch(() => ({
    default: ({ onErrore }: Props3D) => {
      useEffect(onErrore, [onErrore])
      return null
    },
  })),
)
const VISTA = cassetto('montagna-disegno')
const leggiDisegno = () => {
  try {
    return localStorage.getItem(VISTA) === 'si'
  } catch {
    return false
  }
}

/** Il posto vero sul Cervino che corrisponde a un campo. */
const luogo = (a: number) => LUOGHI[CAMPI.findIndex((c) => c.a === a)].split(',')[0]

type Passi = ReturnType<typeof passiFatti>
interface Comune {
  passi: Passi
  /** Le foto raccolte per passo: accanto a quello del loro giorno, o all'ultimo prima. */
  appese: [number, Foto[]][]
  scelto: number | null
  setScelto: (i: number | null) => void
  setAperta: (id: string) => void
  barra: ReactNode
  cartello: (doveSono: () => void, vera?: ReactNode) => ReactNode
}

/** La montagna del 2027: si sale di un passo a ogni allenamento, con le foto delle uscite lungo la strada. In 3D o disegnata. */
export default function Montagna2027() {
  const info = useLiveQuery(async () => {
    const [d, foto] = await Promise.all([caricaDati(), db.foto.where('tipo').equals('uscita').toArray()])
    return { passi: passiFatti(d), foto }
  }, [])
  if (!info) return null
  return <Montagna passi={info.passi} foto={info.foto} />
}

function Montagna({ passi, foto }: { passi: Passi; foto: Foto[] }) {
  const [disegno, setDisegno] = useState(leggiDisegno)
  const [guasto, setGuasto] = useState(false)
  const [scelto, setScelto] = useState<number | null>(null)
  const [aperta, setAperta] = useState('')
  const n = Math.min(PASSI, passi.length)
  const appese = useMemo(() => {
    const m = new Map<number, Foto[]>()
    for (const f of foto.filter((x) => x.data >= PRIMO_PASSO)) {
      const i = Math.min(PASSI, passi.filter((p) => p.data <= f.data).length)
      m.set(i, [...(m.get(i) ?? []), f])
    }
    return [...m]
  }, [foto, passi])
  const prossimo = prossimoCampo(n)
  const p = scelto === null ? null : passi[scelto]
  const piatta = disegno || guasto
  const cambia = () => {
    setDisegno(!disegno)
    setScelto(null)
    try {
      localStorage.setItem(VISTA, disegno ? 'no' : 'si')
    } catch {
      /* pazienza: vale fino a che non chiudi */
    }
  }
  const barra = (
    <nav aria-label="Montagna" className="sticky top-0 flex justify-between gap-1 px-3 pt-[calc(var(--barra)+6px)] lg:pt-3 [&>*]:pointer-events-auto [&>*]:inline-flex [&>*]:min-h-11 [&>*]:items-center [&>*]:gap-1.5 [&>*]:rounded-full [&>*]:bg-[#0b1030]/70 [&>*]:px-3.5 [&>*]:text-[15px] [&>*]:font-semibold">
      <Link to="/">
        <ChevronLeft className="size-5" aria-hidden="true" /> Oggi
      </Link>
      {!guasto && (
        <button type="button" onClick={cambia}>
          {disegno ? <Box className="size-5 text-[#8fd0ff]" aria-hidden="true" /> : <Mappa className="size-5 text-[#8fd0ff]" aria-hidden="true" />} {disegno ? 'In 3D' : 'Disegnata'}
        </button>
      )}
      <Link to="/obiettivi">
        <Trophy className="size-5 text-[#ffb35c]" aria-hidden="true" /> Obiettivi
      </Link>
    </nav>
  )
  const cartello = (doveSono: () => void, vera?: ReactNode) => (
    <div className="pointer-events-none absolute inset-0 flex items-end">
      <div className="pointer-events-auto sticky bottom-[calc(96px+env(safe-area-inset-bottom))] mx-3 mb-[calc(96px+env(safe-area-inset-bottom))] w-full rounded-3xl border border-white/15 bg-[#0b1030]/82 p-4 backdrop-blur-md lg:bottom-4 lg:mb-4">
        {p ? (
          <div className="flex items-center gap-3">
            {p.voto && <Medaglietta voto={p.voto} className="size-14 shrink-0" />}
            <p className="min-w-0 flex-1" aria-live="polite">
              <span className="block text-[14px] text-white/75 first-letter:uppercase">{dataLunga(p.data)}</span>
              <b className="block font-titolo text-lg leading-tight">{p.testo}</b>
            </p>
            <Bottone piccolo onClick={() => setScelto(null)}>
              Chiudi
            </Bottone>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-3">
            <p>
              <span className="block font-titolo text-[34px] leading-none font-extrabold tracking-tight tabular-nums">
                {passi.length}
                <span className="text-base font-semibold tracking-normal text-white/70"> passi su {PASSI}</span>
              </span>
              <span className="mt-1.5 block text-[15px] text-white/85">
                {!n ? 'Ogni corsa e ogni palestra è un passo in su.' : prossimo ? `${prossimo.a - n === 1 ? 'Manca 1 passo' : `Mancano ${prossimo.a - n} passi`}${vera ? `, poi ${luogo(prossimo.a)}` : ` per ${prossimo.nome.toLowerCase()}`}` : 'Sei in cima. Che anno!'}
              </span>
            </p>
            <span className="flex shrink-0 flex-col gap-1.5">
              {vera}
              <button type="button" onClick={doveSono} className={classiBottone('normale', true)}>
                Dove sono
              </button>
            </span>
          </div>
        )}
      </div>
    </div>
  )
  const comune = { passi, appese, scelto, setScelto, setAperta, barra, cartello }
  return (
    <>
      <h1 className="sr-only">La tua montagna del 2027</h1>
      {piatta ? <Salita {...comune} /> : <InTreD {...comune} onErrore={() => setGuasto(true)} />}
      {aperta && <Guarda id={aperta} onChiudi={() => setAperta('')} />}
    </>
  )
}

function InTreD({ passi, appese, scelto, setScelto, setAperta, barra, cartello, onErrore }: Comune & { onErrore: () => void }) {
  const n = Math.min(PASSI, passi.length)
  const [da] = useState(() => Math.min(n, leggiVisto()))
  const comandi = useRef<Comandi | null>(null)
  const foto = useMemo(() => appese.map(([passo, l]) => ({ passo, id: l[0].id, immagine: l[0].immagine, altre: l.length - 1 })), [appese])
  return (
    <div className="montagna relative -mx-[clamp(16px,3vw,40px)] -mt-[calc(20px+var(--barra))] -mb-36 h-dvh overflow-clip bg-[#1a2354] text-white select-none lg:mx-0 lg:my-0 lg:h-[calc(100dvh-7rem)] lg:rounded-[28px]">
      <Suspense fallback={<p className="absolute inset-0 grid place-items-center text-[15px] text-white/80">Preparo la montagna…</p>}>
        <Montagna3D
          passi={passi}
          foto={foto}
          da={da}
          calmo={calmo()}
          scelto={scelto}
          comandi={comandi}
          onPasso={setScelto}
          onFoto={setAperta}
          onArrivato={() => {
            festaCampo(leggiVisto(), n, luogo(campoRaggiunto(n).a))
            segnaVisto(n)
          }}
          onErrore={onErrore}
        />
      </Suspense>
      <div aria-hidden="true" className="testata-velo pointer-events-none absolute inset-x-0 top-0 h-[calc(var(--barra)+26px)] lg:hidden" />
      <div className="pointer-events-none absolute inset-0">{barra}</div>
      {cartello(
        () => comandi.current?.doveSono(),
        <button type="button" onClick={() => comandi.current?.intera()} className={classiBottone('normale', true)}>
          Tutta
        </button>,
      )}
    </div>
  )
}

/** La versione disegnata: una strada lunga da scorrere. */
function Salita({ passi, appese, scelto, setScelto, setAperta, barra, cartello }: Comune) {
  const n = Math.min(PASSI, passi.length)
  const [qui, setQui] = useState(() => (calmo() ? n : Math.min(n, leggiVisto())))
  const corridore = useRef<HTMLDivElement>(null)
  const vai = (dolce: boolean) => corridore.current?.scrollIntoView({ block: 'center', behavior: dolce && !calmo() ? 'smooth' : 'auto' })

  // si apre dove sei, dopo che la pagina ha finito di rimettersi in cima
  useEffect(() => {
    const t = setTimeout(() => vai(false), 80)
    return () => clearTimeout(t)
  }, [])

  // ci sono passi nuovi: il corridore li sale davanti a te
  useEffect(() => {
    const da = Math.min(n, leggiVisto())
    if (calmo() || da === n) {
      segnaVisto(n)
      const t = setTimeout(() => setQui(n), 0)
      return () => clearTimeout(t)
    }
    const dura = Math.min(5000, 1100 + (n - da) * 350)
    let giro = 0
    let inizio = 0
    const passo = (t: number) => {
      inizio ||= t
      const k = Math.min(1, (t - inizio) / dura)
      setQui(da + (n - da) * (1 - (1 - k) ** 2))
      vai(false)
      if (k < 1) giro = requestAnimationFrame(passo)
      else {
        segnaVisto(n)
        festaCampo(da, n)
      }
    }
    const via = setTimeout(() => (giro = requestAnimationFrame(passo)), 900)
    return () => {
      clearTimeout(via)
      cancelAnimationFrame(giro)
    }
  }, [n])

  const [x, y] = puntoDelPasso(qui)
  const prossimo = prossimoCampo(n)
  return (
    <div className="montagna relative -mx-[clamp(16px,3vw,40px)] -mt-[calc(20px+var(--barra))] -mb-36 overflow-clip text-white lg:mx-auto lg:my-0 lg:max-w-[520px] lg:rounded-[28px]" style={{ aspectRatio: `${LARGA}/${ALTA}` }}>
      <Paesaggio fatti={n} className="absolute inset-0 size-full" />
      <svg viewBox={`0 0 ${LARGA} ${ALTA}`} className="absolute inset-0 size-full" aria-hidden="true">
        {qui > 0 && (
          <>
            <path d={lineaFino(qui)} fill="none" stroke="#ff7a35" strokeOpacity=".4" strokeWidth="20" strokeLinecap="round" />
            <path d={lineaFino(qui)} fill="none" stroke="#ffb35c" strokeWidth="9" strokeLinecap="round" />
          </>
        )}
        <circle cx={x} cy={y} r="13" fill="#ff8a4c" className="impulso" style={{ transformOrigin: `${x}px ${y}px` }} />
        <ellipse cx={x} cy={y + 2} rx="15" ry="4.5" fill="#0b1030" opacity=".45" />
        <Corridore x={x} y={y} scala={0.82} />
      </svg>

      {CAMPI.slice(1).map((c) => {
        const preso = n >= c.a
        const visibile = preso || c === prossimo || c.a === PASSI
        const [cx, cy] = c.a === PASSI ? [195, puntoDelPasso(PASSI)[1] - 126] : postoCampo(c.a)
        return (
          <p key={c.a} className="absolute w-32 -translate-x-1/2 text-center" style={{ left: px(cx), top: py(cy + (c.a === PASSI ? 0 : 10)) }}>
            <span className={clsx('inline-block rounded-2xl px-3 py-1.5 leading-tight', preso ? 'bg-[#ffb35c] text-[#3a1a05]' : 'bg-[#0b1030]/70')}>
              <b className="block font-titolo text-[15px]">{visibile ? c.nome : 'Tra le nuvole'}</b>
              <span className="block text-[12px]">{preso ? 'raggiunto' : `passo ${c.a}`}</span>
            </span>
          </p>
        )
      })}

      {passi.slice(0, Math.floor(qui)).map((s, i) => {
        const [sx, sy] = puntoDelPasso(i + 1)
        return (
          <button
            key={`${s.data}${s.tipo}`}
            type="button"
            aria-label={`Passo ${i + 1}: ${dataLunga(s.data)}, ${s.testo}`}
            aria-pressed={scelto === i}
            onClick={() => setScelto(scelto === i ? null : i)}
            className="absolute grid size-6 -translate-1/2 place-items-center"
            style={{ left: px(sx), top: py(sy) }}
          >
            <span className={clsx('size-3.5 rounded-full border-2 border-white transition-transform', s.tipo === 'corsa' ? 'bg-[#ff6a2c]' : 'bg-[#3a8bff]', scelto === i && 'scale-150')} />
          </button>
        )
      })}

      {appese.map(([i, l]) => {
        const [fx, fy] = puntoDelPasso(i)
        return (
          <button key={i} type="button" aria-label={`Apri la foto del ${dataLunga(l[0].data)}`} onClick={() => setAperta(l[0].id)} className="absolute size-14 -translate-1/2 rounded-full border-[3px] border-white shadow-[0_6px_16px_rgb(0_0_0/0.45)] transition-transform active:scale-95" style={{ left: px(fx), top: py(fy) }}>
            <img src={l[0].immagine} alt="" loading="lazy" className="size-full rounded-full object-cover" />
            {l.length > 1 && <span className="absolute -right-1.5 -bottom-1 rounded-full bg-white px-1.5 text-[12px] font-bold text-[#1b2140]">+{l.length - 1}</span>}
          </button>
        )
      })}

      {/* le due strade che restano in vista: indietro e gli obiettivi */}
      <div className="pointer-events-none absolute inset-0">
        {barra}
      </div>
      {/* il cartello che resta in vista mentre scorri */}
      {cartello(() => vai(true))}
      {/* serve solo per scorrere fin qui */}
      <div ref={corridore} aria-hidden="true" className="pointer-events-none absolute size-px" style={{ left: '50%', top: py(y) }} />
    </div>
  )
}
