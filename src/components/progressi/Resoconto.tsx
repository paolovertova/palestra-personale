import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Droplets, Dumbbell, Eye, Footprints, Lightbulb, MoonStar, PersonStanding, Salad, Sparkles, Target, ThumbsUp, TrendingUp, Volume2, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/db'
import { dataBreve, daGiorno, numero } from '../../lib/allenamento/piano'
import { parla } from '../../lib/assistente/voce'
import type { Dati, Punto } from '../../lib/coach/analisi'
import { resoconto, resocontoDi, spostaPeriodo, type Area, type IdArea, type Periodo, type Tono } from '../../lib/coach/resoconto'
import { primoGiorno } from '../../lib/diario/mese'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone, classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { Segmentato } from '../ui/Segmentato'

const ICONE: Record<IdArea, LucideIcon> = { allenamenti: Target, corsa: Footprints, forza: Dumbbell, cura: PersonStanding, sonno: MoonStar, passi: TrendingUp, acqua: Droplets, cibo: Salad }
const TONI: Record<Tono, { nome: string; colore: string }> = {
  bene: { nome: 'Bene', colore: 'var(--g-costanza)' },
  medio: { nome: 'Così così', colore: '#f5b02e' },
  poco: { nome: 'Da curare', colore: 'var(--rosso)' },
}

function Voce({ a }: { a: Area }) {
  const Icona = ICONE[a.id]
  const t = TONI[a.tono]
  return (
    <li className="grid content-start gap-2 rounded-2xl bg-s2 p-3.5 last:odd:col-span-2 lg:last:odd:col-span-1">
      <span className="flex items-center gap-1.5 text-[13px] leading-tight text-mut">
        <Icona className="size-4 shrink-0" aria-hidden="true" /> {a.nome}
      </span>
      <b className="font-titolo text-[25px] leading-none font-extrabold tracking-tight tabular-nums max-[359px]:text-[21px]">{a.valore}</b>
      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-s3">
        <span className="cresce-dx block h-full origin-left rounded-full" style={{ width: `${Math.max(4, a.quota * 100)}%`, background: t.colore }} />
      </span>
      <span className="flex flex-wrap items-center gap-x-2 text-[13px] font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full" style={{ background: t.colore }} /> {t.nome}
        </span>
        {a.confronto && <span className="font-medium whitespace-nowrap text-mut tabular-nums">{a.confronto.testo}</span>}
      </span>
      <span className="text-[13px] leading-snug text-mut">{a.nota}</span>
    </li>
  )
}

const Vai = ({ p }: { p: Punto }) =>
  p.link ? (
    <Link to={p.link.percorso} className="mt-1 inline-flex min-h-11 items-center gap-1 font-semibold text-acct">
      {p.link.nome} <ChevronRight className="size-4" aria-hidden="true" />
    </Link>
  ) : null

/** Il resoconto ragionato: com'è andata, perché, e una cosa sola da fare adesso. */
export function ResocontoRagionato({ d }: { d: Dati }) {
  const voce = useImpostazioni((s) => s.voce)
  const [periodo, setPeriodo] = useState<Periodo>('settimana')
  // il lunedì la settimana è appena nata: si parte da quella finita
  const [n, setN] = useState(d.oggi.getDay() === 1 ? -1 : 0)
  const quando = spostaPeriodo(periodo, d.oggi, n)
  const r = resocontoDi(d, periodo, quando)
  const primo = primoGiorno(d)
  const nome = periodo === 'mese' ? daGiorno(r.da).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }) : `${dataBreve(r.da)} – ${dataBreve(r.a)}`
  const freccia = 'grid size-11 shrink-0 place-items-center rounded-full bg-s2 disabled:opacity-35'
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid justify-items-center gap-3">
        <Segmentato
          etichetta="Periodo"
          valore={periodo}
          onCambia={(v) => {
            setPeriodo(v)
            setN(0)
          }}
          opzioni={[
            { valore: 'settimana', etichetta: 'Settimana' },
            { valore: 'mese', etichetta: 'Mese' },
          ]}
        />
        <div className="flex w-full max-w-md items-center justify-between gap-2">
          <button type="button" aria-label="Periodo prima" className={freccia} disabled={r.da <= primo} onClick={() => setN(n - 1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <span className="text-center font-semibold first-letter:uppercase">
            {nome}
            {r.inCorso && <span className="block text-[13px] font-normal text-mut">in corso</span>}
          </span>
          <button type="button" aria-label="Periodo dopo" className={freccia} disabled={n >= 0} onClick={() => setN(n + 1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <Card key={`${periodo}${r.da}`}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[30px] leading-[1.05] font-extrabold">{r.titolo}</h2>
          {voce && (
            <Bottone piccolo onClick={() => parla(resoconto(d, quando, periodo))}>
              <Volume2 aria-hidden="true" /> Ascolta
            </Bottone>
          )}
        </div>
        <p className="mt-2 text-[16px] text-mut">{r.sintesi}</p>
        {r.aree.length > 0 && (
          <ul aria-label="La pagella" className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {r.aree.map((a) => (
              <Voce key={a.id} a={a} />
            ))}
          </ul>
        )}
        {r.aree.some((a) => a.confronto) && (
          <p className="mt-3 text-[13px] text-mut">
            + e − rispetto {periodo === 'settimana' ? 'alla settimana' : 'al mese'} prima{r.inCorso ? ', negli stessi giorni' : ''}.
          </p>
        )}
      </Card>

      <section className="rounded-3xl bg-acc p-5 text-acc-ink shadow-card">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Sparkles className="size-5" aria-hidden="true" /> La prossima mossa
        </h2>
        <p className="mt-2 text-[17px] leading-snug font-medium">{r.mossa.testo}</p>
        {r.mossa.link && (
          <Link to={r.mossa.link.percorso} className="mt-4 inline-flex min-h-11 items-center gap-1 rounded-xl bg-acc-ink px-4 font-semibold text-acc">
            {r.mossa.link.nome} <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {r.bene.length > 0 && (
          <Elenco titolo="Cosa è andato bene" icona={ThumbsUp}>
            {r.bene.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </Elenco>
        )}
        {r.occhio.length > 0 && (
          <Elenco titolo="Da tenere d’occhio" icona={Eye}>
            {r.occhio.map((p) => (
              <li key={p.testo}>
                {p.testo}
                <span className="block">
                  <Vai p={p} />
                </span>
              </li>
            ))}
          </Elenco>
        )}
        {r.scoperte.length > 0 && (
          <Elenco titolo="Cosa ho notato su di te" icona={Lightbulb}>
            {r.scoperte.map((x) => (
              <li key={x}>{x}</li>
            ))}
            <li className="text-[13px] text-mut">Dagli ultimi 60 giorni. È un legame nei tuoi dati, non una prova.</li>
          </Elenco>
        )}
        {periodo === 'mese' && <CorpoDelMese da={r.da} a={r.a} />}
      </div>
      {r.mancano.length > 0 && <p className="text-[14px] text-mut">Non segnati in questo periodo: {r.mancano.join(', ')}. Più cose segni, più il resoconto è preciso.</p>}
    </div>
  )
}

function Elenco({ titolo, icona: Icona, children }: { titolo: string; icona: LucideIcon; children: React.ReactNode }) {
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Icona className="size-5 text-acct" aria-hidden="true" /> {titolo}
      </h2>
      <ul className="mt-3 grid gap-2.5 text-[15px] leading-snug">{children}</ul>
    </Card>
  )
}

/** Peso e foto: la prima di sempre accanto all'ultima del mese (valgono anche i primi 5 giorni di quello dopo). */
function CorpoDelMese({ da, a }: { da: string; a: string }) {
  const dati = useLiveQuery(async () => {
    const fine = daGiorno(a)
    fine.setDate(fine.getDate() + 5)
    const limite = fine.toLocaleDateString('sv-SE')
    const pesi = (await db.misure.toArray()).filter((m) => m.peso && m.id <= limite).sort((x, y) => x.id.localeCompare(y.id))
    const foto = (await db.foto.where('tipo').equals('fisico').toArray()).filter((f) => f.data <= limite).sort((x, y) => x.data.localeCompare(y.data))
    return { pesi, foto }
  }, [a])
  if (!dati) return null
  const [p0, p1] = [dati.pesi[0], dati.pesi[dati.pesi.length - 1]]
  const diff = p0 && p1 && p0 !== p1 ? Math.round((p1.peso! - p0.peso!) * 10) / 10 : 0
  const [f0, f1] = [dati.foto[0], dati.foto[dati.foto.length - 1]]
  return (
    <Card>
      <h2 className="text-lg font-bold">Il tuo corpo</h2>
      {p1 ? (
        <p className="mt-2">
          <b className="font-titolo text-3xl font-extrabold tabular-nums">{numero(p1.peso!)} kg</b>
          <span className="ml-2 text-[15px] text-mut">{p0 === p1 ? `il ${dataBreve(p1.id)}: si parte da qui` : `${diff ? `${diff > 0 ? '+' : '−'}${numero(Math.abs(diff))} kg` : 'uguale'} dal ${dataBreve(p0.id)}`}</span>
        </p>
      ) : (
        <p className="mt-2 text-[15px] text-mut">A fine mese segna il peso: qui vedi la differenza.</p>
      )}
      {f0 && f1 && f0 !== f1 && f1.data >= da ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[f0, f1].map((f) => (
            <figure key={f.id}>
              <img src={f.immagine} alt={`Foto del ${dataBreve(f.data)}`} className="aspect-[3/4] w-full rounded-xl object-cover" />
              <figcaption className="mt-1 text-center text-[13px] text-mut">{dataBreve(f.data)}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[15px] text-mut">{f0 ? 'La prima foto c’è: a fine mese vedi qui il confronto.' : 'Con due foto qui vedi il prima e il dopo.'}</p>
      )}
      <Link to="/corpo" className={clsx(classiBottone(), 'mt-4')}>
        Peso, misure e foto
      </Link>
    </Card>
  )
}
