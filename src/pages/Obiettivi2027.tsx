import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronLeft, Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Bilancia, Cronometro, DisegnoDip, DisegnoMuscleUp, DisegnoTrazioni, DisegnoZavorra } from '../components/obiettivi/Disegni'
import { Montagna } from '../components/obiettivi/Montagna'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { festeggia } from '../components/ui/Festa'
import { Finestra } from '../components/ui/Finestra'
import { dataBreve, numero } from '../lib/allenamento/piano'
import { caricaDati } from '../lib/coach/dati'
import { formatoRitmo } from '../lib/corsa/corsa'
import { COSTANZA, FORZA, leggiCorrezioni, PESO, salvaCorrezioni, statoObiettivi, TAPPE, type Correzioni, type IdForza, type Stato } from '../lib/obiettivi/anno'

const cent = (n: number) => numero(Math.round(n * 100) / 100)

/** Gli obiettivi del 2027: la montagna della corsa e un disegno per ogni traguardo, che cresce con quello che segni. */
export default function Obiettivi2027() {
  const info = useLiveQuery(async () => {
    const [d, c] = await Promise.all([caricaDati(), leggiCorrezioni()])
    return { c, s: statoObiettivi(d, c) }
  }, [])
  const [modifica, setModifica] = useState<IdForza | null>(null)
  if (!info) return null
  const { s, c } = info
  const prossima = TAPPE.find((t) => s.km < t.km)
  return (
    <>
      <Link to="/montagna" className="mb-3 inline-flex min-h-11 items-center gap-1 font-semibold text-acct">
        <ChevronLeft className="size-5" aria-hidden="true" /> La tua montagna
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <section className="relative -mx-1 overflow-hidden rounded-[28px] shadow-card lg:sticky lg:top-6 lg:mx-0">
          <Montagna km={s.km} />
          <h1 className="absolute top-5 left-5 text-white">
            <span className="block text-lg leading-tight font-semibold">Obiettivi</span>
            <span className="block text-[56px] leading-[0.95] font-extrabold tracking-tight">2027</span>
          </h1>
          <div className="relative -mt-0.5 bg-[#080c1e] px-5 pt-1 pb-5 text-white">
            <p className="font-titolo text-2xl font-bold tracking-tight">{prossima ? `Mancano ${cent(prossima.km - s.km)} km ai ${prossima.nome}` : 'Sei in cima!'}</p>
            <p className="mt-1 text-[15px] text-[#b9c0e6]">
              {s.km ? `La tua corsa più lunga è di ${cent(s.km)} km. ` : 'Segna la prima corsa e parti dalla valle. '}
              {prossima?.km === 21.1 && 'La mezza solo quando i 10 km ti vengono comodi.'}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-4">
          <Card className="col-span-2 grid grid-cols-[minmax(0,150px)_minmax(0,1fr)] items-center gap-5">
            <Cronometro quota={s.ritmo.quota} ora={s.ritmo.ora} />
            <div>
              <h2 className="text-xl font-bold">10 km in un’ora</h2>
              <p className="mt-1.5 text-[15px] text-mut">
                {s.ritmo.fatto ? 'Fatto: 10 km sotto l’ora!' : s.ritmo.ora ? `Serve 6:00 al km. ${s.ritmo.ora > 6 ? `Ti mancano ${formatoRitmo(s.ritmo.ora - 6)} al km.` : 'Il ritmo c’è: ora tienilo per 10 km.'}` : 'Serve 6:00 al km. Il tuo ritmo compare con la prima corsa da 3 km.'}
              </p>
              {!s.ritmo.fatto && <p className="mt-2 text-[14px] text-mut">È il più ambizioso: prima i 10 km senza fermarti, poi la velocità.</p>}
            </div>
          </Card>

          <Forza id="muscle-up" s={s} largo onApri={setModifica}>
            <DisegnoMuscleUp fatti={s.forza['muscle-up'].valore} traguardo={s.forza['muscle-up'].traguardo} />
          </Forza>
          <Forza id="trazioni" s={s} onApri={setModifica}>
            <DisegnoTrazioni quota={s.forza.trazioni.quota} fatte={s.forza.trazioni.valore} traguardo={s.forza.trazioni.traguardo} />
          </Forza>
          <Forza id="dip" s={s} onApri={setModifica}>
            <DisegnoDip quota={s.forza.dip.quota} fatte={s.forza.dip.valore} traguardo={s.forza.dip.traguardo} />
          </Forza>
          <Forza id="trazioni-kg" s={s} onApri={setModifica}>
            <DisegnoZavorra kg={s.forza['trazioni-kg'].valore} traguardo={s.forza['trazioni-kg'].traguardo} />
          </Forza>
          <Forza id="dip-kg" s={s} onApri={setModifica}>
            <DisegnoZavorra kg={s.forza['dip-kg'].valore} traguardo={s.forza['dip-kg'].traguardo} />
          </Forza>

          <Card className="col-span-2">
            <div className="mx-auto max-w-xs">
              <Bilancia peso={s.peso.ora} da={PESO.da} a={PESO.a} partenza={s.peso.partenza} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  {PESO.da}-{PESO.a} kg, con calma
                </h2>
                <p className="mt-0.5 text-[15px] text-mut">
                  {s.peso.dentro ? 'Ci sei: ora si tratta di restarci.' : s.peso.ora === null ? 'Segna il peso e la lancetta si muove.' : s.peso.ora < PESO.da ? `Mancano ${numero(Math.round((PESO.da - s.peso.ora) * 10) / 10)} kg.` : 'Sei sopra la fascia.'}
                </p>
              </div>
              <Link to="/corpo" className={classiBottone('normale', true)}>
                Segna
              </Link>
            </div>
          </Card>

          <Costanza s={s} />
        </div>
      </div>
      {modifica && <Modifica id={modifica} s={s} c={c} onChiudi={() => setModifica(null)} />}
    </>
  )
}

function Forza({ id, s, largo, onApri, children }: { id: IdForza; s: Stato; largo?: boolean; onApri: (id: IdForza) => void; children: ReactNode }) {
  const f = FORZA[id]
  const x = s.forza[id]
  const fatto = x.valore >= x.traguardo
  const segno = f.unita ? '+' : ''
  return (
    <button type="button" onClick={() => onApri(id)} className={clsx('relative grid content-between rounded-2xl border bg-s1 p-4 text-left shadow-card transition-transform active:scale-[.98]', largo ? 'col-span-2' : 'min-w-0', fatto ? 'border-acc' : 'border-line')}>
      {fatto ? <Check className="absolute top-3 right-3 size-6 rounded-full bg-acc p-1 text-acc-ink" strokeWidth={3} aria-label="Raggiunto" /> : <Pencil className="absolute top-3.5 right-3.5 size-4 text-mut" aria-hidden="true" />}
      <span className={clsx('block', largo ? 'mb-3 pt-1' : 'mx-auto mb-2 w-full max-w-44 pt-3')}>{children}</span>
      <span className={clsx(largo && 'flex items-end justify-between gap-3')}>
        <span className="block font-titolo leading-tight font-bold">
          {f.nome}
          <span className="block font-sans text-[13px] font-normal text-mut">entro {f.entro}</span>
        </span>
        <span className="mt-1 block font-titolo text-[28px] leading-none font-extrabold tracking-tight whitespace-nowrap">
          {segno}
          {numero(x.valore)}
          <span className="text-base font-semibold tracking-normal text-mut">
            {' '}
            / {segno}
            {numero(x.traguardo)} {f.unita}
          </span>
        </span>
      </span>
    </button>
  )
}

/** Correggere il record (se l'hai fatto fuori dall'app) o il traguardo. */
function Modifica({ id, s, c, onChiudi }: { id: IdForza; s: Stato; c: Correzioni; onChiudi: () => void }) {
  const f = FORZA[id]
  const x = s.forza[id]
  const [valore, setValore] = useState(String(x.valore).replace('.', ','))
  const [traguardo, setTraguardo] = useState(String(x.traguardo).replace('.', ','))
  const n = (t: string) => Math.max(0, Number(t.replace(',', '.')) || 0)
  const salva = async () => {
    await salvaCorrezioni({ valori: { ...c.valori, [id]: n(valore) }, traguardi: { ...c.traguardi, [id]: n(traguardo) || f.traguardo } })
    onChiudi()
    if (x.valore < x.traguardo && n(valore) >= (n(traguardo) || f.traguardo)) festeggia(`${f.nome}: fatto!`)
  }
  const campo = 'min-h-14 w-full rounded-xl border border-line bg-s1 px-3 font-titolo text-2xl font-bold'
  return (
    <Finestra titolo={f.nome} onChiudi={onChiudi}>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1.5">
          <span className="text-sm text-mut">Il tuo record{f.unita && ` (${f.unita})`}</span>
          <input inputMode="decimal" value={valore} onChange={(e) => setValore(e.target.value)} className={campo} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm text-mut">Traguardo{f.unita && ` (${f.unita})`}</span>
          <input inputMode="decimal" value={traguardo} onChange={(e) => setTraguardo(e.target.value)} className={campo} />
        </label>
      </div>
      <p className="mt-3 text-[14px] text-mut">{id === 'muscle-up' ? 'I muscle up li segni qui a mano, quando ti escono.' : `Dagli allenamenti segnati risulta ${numero(x.daApp)}: se fai di meglio si aggiorna da solo.`}</p>
      <Bottone variante="primario" className="mt-4 w-full" onClick={() => void salva()}>
        Salva
      </Bottone>
    </Finestra>
  )
}

/** Le 52 settimane dell'anno: una casella accesa per ogni settimana con almeno 4 allenamenti. */
function Costanza({ s }: { s: Stato }) {
  return (
    <Card className="col-span-2">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Costanza</h2>
          <p className="mt-0.5 text-[15px] text-mut">
            {COSTANZA.giorni} allenamenti a settimana, per {COSTANZA.settimane} settimane
          </p>
        </div>
        <p className="font-titolo text-[28px] leading-none font-extrabold tracking-tight whitespace-nowrap">
          {s.buone}
          <span className="text-base font-semibold tracking-normal text-mut"> / {COSTANZA.settimane}</span>
        </p>
      </div>
      <ul className="mt-4 grid grid-cols-13 gap-1.5">
        {s.settimane.map((w) => {
          const testo = `Settimana dal ${dataBreve(w.da)}: ${w.giorni === null ? 'deve arrivare' : `${w.giorni} allenamenti`}`
          const g = w.giorni ?? 0
          return (
            <li key={w.da} title={testo} className={clsx('relative aspect-square overflow-hidden rounded-[30%]', w.giorni === null ? 'border-[1.5px] border-line' : 'bg-s3')}>
              <span className="absolute inset-x-0 bottom-0 bg-[var(--g-costanza)]" style={{ height: `${Math.min(1, g / COSTANZA.giorni) * 100}%`, opacity: g >= COSTANZA.giorni ? 1 : 0.45 }} />
              <span className="sr-only">{testo}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-[13px] text-mut">Ogni casella è una settimana dal 4 gennaio: si riempie a ogni allenamento.</p>
    </Card>
  )
}
