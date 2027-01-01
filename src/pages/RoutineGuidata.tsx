import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronLeft, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Figura } from '../components/figure/Figura'
import { Disegno } from '../components/scene/Scene'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { festeggia } from '../components/ui/Festa'
import { parla, stopVoce } from '../lib/assistente/voce'
import { segnaMobilita } from '../lib/coach/dati'
import { haDuePosizioni } from '../lib/esercizi/figure'
import { descriviDose, dose, SCHEDE, trovaMovimento, type Movimento } from '../lib/mobilita/movimenti'
import { tutteLeRoutine } from '../lib/mobilita/routine'
import { segnaleConto, segnaleFine } from '../lib/strumenti/suoni'
import { useImpostazioni } from '../store/impostazioni'
import NonTrovata from './NonTrovata'

interface Passo {
  m: Movimento
  lato?: 'destro' | 'sinistro'
  secondi?: number
  ripetizioni?: number
  giro: number
}

/** La routine guidata: un movimento alla volta, con figura che si muove, conto alla rovescia e voce. */
export default function RoutineGuidata() {
  const { id = '' } = useParams()
  const routine = useLiveQuery(async () => (await tutteLeRoutine()).find((r) => r.id === id) ?? null, [id])
  const { voce, suoni } = useImpostazioni()
  const [indice, setIndice] = useState(-1) // -1 = non ancora iniziata
  const [resto, setResto] = useState(0)
  const [pausa, setPausa] = useState(false)
  const [finita, setFinita] = useState(false)
  const [fotogramma, setFotogramma] = useState(false)
  const salvata = useRef(false)

  const giri = routine?.giri ?? 1
  const passi: Passo[] = Array.from({ length: giri }, (_, giro) => giro).flatMap((giro) => (routine?.movimenti ?? []).flatMap((mid) => {
    const m = trovaMovimento(mid)
    if (!m || !routine) return []
    const d = dose(m, routine.livello)
    return m.perLato ? [{ m, giro, lato: 'destro' as const, ...d }, { m, giro, lato: 'sinistro' as const, ...d }] : [{ m, giro, ...d }]
  }))
  const passo = indice >= 0 ? passi[indice] : undefined

  // la figura alterna partenza e arrivo: sembra che si muova
  useEffect(() => {
    const t = setInterval(() => setFotogramma((f) => !f), 1400)
    return () => clearInterval(t)
  }, [])

  // annuncio a voce di ogni movimento
  useEffect(() => {
    if (!passo || !voce) return
    const quanto = passo.secondi ? `${passo.secondi} secondi` : `${passo.ripetizioni} volte`
    parla(`${passo.m.nome}${passo.lato ? `, lato ${passo.lato}` : ''}. ${quanto}. ${passo.m.passi[0] ?? ''}`)
  }, [indice]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopVoce(), [])

  // conto alla rovescia per i movimenti a tempo
  useEffect(() => {
    if (!passo?.secondi || pausa || finita) return
    const t = setInterval(() => {
      setResto((r) => {
        if (r <= 1) {
          clearInterval(t)
          if (suoni) segnaleFine()
          setTimeout(avanti, 600)
          return 0
        }
        if (r <= 4 && suoni) segnaleConto()
        return r - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [indice, pausa, finita]) // eslint-disable-line react-hooks/exhaustive-deps

  function vaiA(i: number) {
    if (i >= passi.length) {
      setFinita(true)
      if (!salvata.current && routine) {
        salvata.current = true
        festeggia('Routine fatta! 🧘')
        void segnaMobilita(routine.id)
      }
      if (voce) parla('Finito, ottimo lavoro!')
      return
    }
    const p = passi[Math.max(0, i)]
    setIndice(Math.max(0, i))
    setResto(p.secondi ?? 0)
    setPausa(false)
  }
  const indiceAttuale = useRef(indice)
  indiceAttuale.current = indice
  const avanti = () => vaiA(indiceAttuale.current + 1)

  if (routine === undefined) return null
  if (routine === null) return <NonTrovata />

  if (finita)
    return (
      <Card className="grid justify-items-center gap-3 overflow-hidden p-0! pb-10! text-center">
        <Disegno scena="mobilita" className="block aspect-[390/200] w-full" />
        <span className="spunta relative -mt-11 grid size-16 place-items-center rounded-full bg-acc text-acc-ink ring-6 ring-s1">
          <Check className="size-9" aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-extrabold">Fatto!</h1>
        <p className="max-w-md px-5 text-mut">
          {routine.nome}: {routine.movimenti.length} movimenti completati. È segnata nei tuoi progressi.
        </p>
        <Link to="/" className={classiBottone('primario')}>
          Torna a Oggi
        </Link>
      </Card>
    )

  if (!passo)
    return (
      <>
        <Indietro />
        <h1 className="mb-1 text-[clamp(26px,4vw,36px)] leading-[1.1] font-extrabold">{routine.nome}</h1>
        <p className="mb-2 text-mut">{routine.descrizione}</p>
        {routine.momento && <p className="mb-4 rounded-xl bg-s2 p-3 text-[15px]">{SCHEDE[routine.momento].perche}</p>}
        {giri > 1 && <p className="mb-2 font-semibold">{giri} giri: finisci la fila, riposa un minuto e ricomincia.</p>}
        <ol className="mb-5 grid gap-2 md:grid-cols-2">
          {routine.movimenti.map((mid, i) => {
            const m = trovaMovimento(mid)
            return m ? (
              <li key={`${mid}-${i}`} className="flex items-center gap-3 rounded-2xl border border-line bg-s1 p-2.5">
                <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-fig-sfondo">
                  <Figura modello={m.modello} muscoli={{ principali: m.principali, secondari: [] }} etichetta={m.nome} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {i + 1}. {m.nome}
                  </span>
                  <span className="block text-[13px] text-mut">{descriviDose(m, routine.livello)}</span>
                </span>
              </li>
            ) : null
          })}
        </ol>
        <Bottone variante="primario" className="w-full sm:w-auto" onClick={() => vaiA(0)}>
          <Play aria-hidden="true" /> Inizia la routine
        </Bottone>
      </>
    )

  const posa = haDuePosizioni(passo.m.modello) && fotogramma ? 'A' : 'B'
  const prossimo = passi[indice + 1]
  return (
    <>
      <Indietro />
      <div className="mb-3 flex items-center gap-2" aria-label={`Movimento ${indice + 1} di ${passi.length}`}>
        {passi.map((_, k) => (
          <span key={k} className={clsx('h-1.5 flex-1 rounded-full', k < indice ? 'bg-acc' : k === indice ? 'bg-acct' : 'bg-s3')} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="overflow-hidden p-0!">
          <Figura modello={passo.m.modello} posizione={posa} muscoli={{ principali: passo.m.principali, secondari: [] }} etichetta={passo.m.nome} className="aspect-[200/170]" />
        </Card>
        <div className="grid content-start gap-3">
          <div>
            <p className="text-mut">
              {giri > 1 && `Giro ${passo.giro + 1} di ${giri} · `}
              {indice + 1} di {passi.length} · {passo.m.zona}
            </p>
            <h1 className="text-[clamp(26px,4vw,36px)] leading-[1.1] font-extrabold">{passo.m.nome}</h1>
            {passo.lato && <p className="mt-1 text-lg font-semibold text-acct">Lato {passo.lato}</p>}
          </div>
          <div className="relative mx-auto grid size-48 place-content-center text-center" role="timer" aria-live="off">
            <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="53" fill="none" stroke="var(--s3)" strokeWidth="8" />
              <circle cx="60" cy="60" r="53" fill="none" stroke="#6ee7b7" strokeWidth="8" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={passo.secondi ? 1 - resto / passo.secondi : 0} style={{ transition: 'stroke-dashoffset 1s linear' }} />
            </svg>
            {passo.secondi ? (
              <>
                <p className="font-titolo text-6xl font-extrabold tabular-nums">{resto}</p>
                <p className="text-mut">secondi</p>
              </>
            ) : (
              <>
                <p className="font-titolo text-6xl font-extrabold tabular-nums">{passo.ripetizioni}</p>
                <p className="text-mut">volte, con calma</p>
              </>
            )}
          </div>
          <ol className="grid list-decimal gap-1 pl-5 text-[15px]">
            {passo.m.passi.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          {passo.m.attenzione && <p className="text-[15px] text-mut">{passo.m.attenzione}</p>}
          <div className="flex flex-wrap gap-2">
            <Bottone aria-label="Movimento precedente" disabled={indice === 0} onClick={() => vaiA(indice - 1)}>
              <SkipBack aria-hidden="true" />
            </Bottone>
            {passo.secondi ? (
              <Bottone className="flex-1" onClick={() => setPausa((p) => !p)}>
                {pausa ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />} {pausa ? 'Riprendi' : 'Pausa'}
              </Bottone>
            ) : (
              <Bottone variante="primario" className="flex-1" onClick={() => vaiA(indice + 1)}>
                <Check aria-hidden="true" /> Fatto
              </Bottone>
            )}
            <Bottone aria-label="Salta al prossimo" onClick={() => vaiA(indice + 1)}>
              <SkipForward aria-hidden="true" />
            </Bottone>
          </div>
          {prossimo && (
            <p className="text-sm text-mut">
              Poi: {prossimo.m.nome}
              {prossimo.lato ? ` (lato ${prossimo.lato})` : ''}
            </p>
          )}
        </div>
      </div>
    </>
  )
}

function Indietro() {
  return (
    <Link to="/mobilita" className="mb-3 inline-flex min-h-11 items-center gap-1 font-semibold text-acct">
      <ChevronLeft className="size-5" aria-hidden="true" /> Mobilità
    </Link>
  )
}
