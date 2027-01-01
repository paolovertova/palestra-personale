import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, ChevronRight, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { NuovoEsercizio } from '../components/esercizi/NuovoEsercizio'
import { Figura } from '../components/figure/Figura'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Finestra } from '../components/ui/Finestra'
import { Testata } from '../components/scene/Testata'
import { Segmentato } from '../components/ui/Segmentato'
import { db, type EsercizioPersonale } from '../db/db'
import { daGiorno, giorno, giornoDelPiano, giornoSettimana, leggiPiano, lunediDi, NOMI_GIORNI, pianoVuoto, piuGiorni } from '../lib/allenamento/piano'
import { leggiMobilita } from '../lib/coach/dati'
import { curaDelGiorno } from '../lib/mobilita/cura'
import { descriviDose, durataRoutine, NOMI_LIVELLO, NOMI_TIPO, SCHEDE, trovaMovimento, tuttiIMovimenti, type Livello, type Momento, type Movimento, type Routine } from '../lib/mobilita/movimenti'
import { leggiRoutinePersonali, salvaRoutinePersonali, tutteLeRoutine } from '../lib/mobilita/routine'
import { useImpostazioni } from '../store/impostazioni'

const TIPI = Object.keys(NOMI_TIPO) as Movimento['tipo'][]
/** Le routine pronte raccolte per occasione. */
const GRUPPI: { nome: string; momenti: Momento[] }[] = [
  { nome: 'Ogni giorno', momenti: ['mobilita'] },
  { nome: 'Quando corri', momenti: ['dinamico', 'statico'] },
  { nome: 'Quando vai in palestra', momenti: ['primapesi', 'palestra'] },
  { nome: 'Per ginocchia e spalle', momenti: ['ginocchia', 'postura'] },
  { nome: 'La sera', momenti: ['sera'] },
]

export default function Mobilita() {
  const { livelloMobilita: livello, imposta } = useImpostazioni()
  const routine = useLiveQuery(tutteLeRoutine, [])
  const personali = useLiveQuery(() => db.esercizi.where('categoria').equals('mobilita').toArray(), [])
  const fatte = useLiveQuery(leggiMobilita, [])
  const piano = useLiveQuery(leggiPiano, [])
  const [nuovoMov, setNuovoMov] = useState<EsercizioPersonale | 'nuovo' | null>(null)
  const [editor, setEditor] = useState<Routine | 'nuova' | null>(null)
  const [aperto, setAperto] = useState<string | null>(null)
  if (!routine || !personali || !fatte) return null

  const lun = giorno(lunediDi(new Date()))
  const settimana = fatte.filter((f) => f.data >= lun).length
  const mie = routine.filter((r) => r.personale)
  const oggi = giorno()
  const settimanaDelPiano = piano && !pianoVuoto(piano) && Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(lunediDi(new Date()), i))).map((data) => ({ data, g: giornoDelPiano(piano, data) }))

  return (
    <>
      <Testata scena="mobilita" titolo="Mobilità e stretching" sottotitolo={`Questa settimana: ${settimana} ${settimana === 1 ? 'routine fatta' : 'routine fatte'}.`} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Il tuo livello</h2>
            <p className="text-[15px] text-mut">Sali quando le routine ti sembrano facili per due settimane di fila: arrivano movimenti nuovi e tempi più lunghi.</p>
          </div>
          <Segmentato etichetta="Livello" valore={String(livello) as '1' | '2' | '3'} onCambia={(v) => imposta('livelloMobilita', Number(v) as Livello)} opzioni={([1, 2, 3] as Livello[]).map((l) => ({ valore: String(l) as '1' | '2' | '3', etichetta: NOMI_LIVELLO[l] }))} />
        </div>
      </Card>

      {settimanaDelPiano && (
        <Card className="mb-4">
          <h2 className="text-lg font-bold">La tua settimana</h2>
          <p className="mt-1 text-[15px] text-mut">Segue il tuo piano: se sposti un allenamento si sposta anche questa. Ogni giorno la trovi in Oggi.</p>
          <ul className="mt-3 grid">
            {settimanaDelPiano.map(({ data, g }) => (
              <li key={data} className={clsx('grid grid-cols-[44px_minmax(0,1fr)] items-baseline gap-2 border-t border-line py-2 text-[15px] first:border-0', data === oggi && 'font-semibold text-acct')}>
                <span>{NOMI_GIORNI[giornoSettimana(daGiorno(data))].slice(0, 3)}</span>
                <span className="leading-snug">{curaDelGiorno(g).map((v) => SCHEDE[v.momento].nome).join(' · ')}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="mb-6">
        <h2 className="text-lg font-bold">La regola del fastidio</h2>
        <p className="mt-1 text-[15px] text-mut">
          Un fastidio leggero, fino a 3 su 10, che il mattino dopo è sparito va bene. Se è di più o resta, accorcia il movimento o salta quell’esercizio. Se un ginocchio si gonfia, si blocca o cede, o una spalla fa male di notte, fermati e fatti vedere.
        </p>
      </Card>

      {GRUPPI.map((gr) => (
        <section key={gr.nome} className="mb-6">
          <h2 className="mb-3 text-2xl font-bold">{gr.nome}</h2>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {gr.momenti.map((momento) => {
              const r = routine.find((x) => x.id === `${momento}-${livello}`)!
              const sc = SCHEDE[momento]
              return (
                <Card key={momento} className="grid grid-cols-[minmax(0,1fr)] content-start gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-acct">{sc.quando}</p>
                    <h3 className="font-titolo text-xl font-bold">{sc.nome}</h3>
                    <p className="mt-1 text-[15px] text-mut">{sc.descrizione}</p>
                  </div>
                  <ul aria-label={`Movimenti di ${sc.nome}`} className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
                    {r.movimenti.map((id) => {
                      const m = trovaMovimento(id)
                      return m ? (
                        <li key={id} className="w-27 shrink-0 snap-start">
                          <span className="block aspect-[4/3] overflow-hidden rounded-xl bg-fig-sfondo">
                            <Figura modello={m.modello} muscoli={{ principali: m.principali, secondari: [] }} etichetta={m.nome} />
                          </span>
                          <span className="mt-1.5 block text-[13px] leading-tight font-medium">{m.nome}</span>
                          <span className="block text-[12px] text-mut">{descriviDose(m, livello)}</span>
                        </li>
                      ) : null
                    })}
                  </ul>
                  <details className="text-[15px] text-mut">
                    <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-acct">Perché così?</summary>
                    <p>{sc.perche}</p>
                  </details>
                  <Link to={`/mobilita/${r.id}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-acc font-semibold text-acc-ink">
                    <Play className="size-5" aria-hidden="true" /> Inizia · {r.giri ? `${r.giri} giri, ` : ''}circa {durataRoutine(r, trovaMovimento)} min
                  </Link>
                </Card>
              )
            })}
          </div>
        </section>
      ))}

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold">Le tue routine</h2>
          <Bottone onClick={() => setEditor('nuova')}>
            <Plus aria-hidden="true" /> Crea una routine
          </Bottone>
        </div>
        {mie.length === 0 ? (
          <p className="text-mut">Componi la tua routine con i movimenti che preferisci, anche quelli che aggiungi tu.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {mie.map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-2xl border border-line bg-s1 p-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.nome}</span>
                  <span className="block text-[13px] text-mut">
                    {NOMI_TIPO[r.tipo]} · {r.movimenti.length} movimenti · circa {durataRoutine(r, trovaMovimento)} min
                  </span>
                </span>
                <button type="button" aria-label={`Modifica ${r.nome}`} onClick={() => setEditor(r)} className="grid size-11 place-items-center rounded-xl text-mut">
                  <Pencil className="size-5" aria-hidden="true" />
                </button>
                <Link to={`/mobilita/${r.id}`} aria-label={`Inizia ${r.nome}`} className="grid size-11 place-items-center rounded-xl bg-acc text-acc-ink">
                  <Play className="size-5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold">Tutti i movimenti</h2>
          <Bottone onClick={() => setNuovoMov('nuovo')}>
            <Plus aria-hidden="true" /> Aggiungi il tuo
          </Bottone>
        </div>
        {TIPI.map((tipo) => (
          <details key={tipo} className="mb-2">
            <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{NOMI_TIPO[tipo]}</summary>
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {tuttiIMovimenti()
                .filter((m) => m.tipo === tipo)
                .sort((a, b) => a.livello - b.livello)
                .map((m) => (
                  <li key={m.id} className="rounded-2xl border border-line bg-s1">
                    <button type="button" aria-expanded={aperto === m.id} onClick={() => setAperto(aperto === m.id ? null : m.id)} className="flex w-full items-center gap-3 p-2.5 text-left">
                      <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-fig-sfondo">
                        <Figura modello={m.modello} muscoli={{ principali: m.principali, secondari: [] }} etichetta={m.nome} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{m.nome}</span>
                        <span className="block text-[13px] text-mut">
                          {m.zona} · {m.personale ? 'tuo' : NOMI_LIVELLO[m.livello]}
                        </span>
                      </span>
                      <ChevronRight className={clsx('size-5 text-mut transition-transform', aperto === m.id && 'rotate-90')} aria-hidden="true" />
                    </button>
                    {aperto === m.id && (
                      <div className="border-t border-line p-3 text-[15px]">
                        <p className="font-semibold">{descriviDose(m, livello)}</p>
                        <ol className="mt-1 grid list-decimal gap-1 pl-5">
                          {m.passi.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ol>
                        {m.attenzione && <p className="mt-2 text-mut">{m.attenzione}</p>}
                        {m.personale && (
                          <Bottone piccolo className="mt-2" onClick={() => setNuovoMov(personali.find((p) => p.id === m.id) ?? null)}>
                            <Pencil aria-hidden="true" /> Modifica
                          </Bottone>
                        )}
                      </div>
                    )}
                  </li>
                ))}
            </ul>
          </details>
        ))}
      </section>

      {nuovoMov && <NuovoEsercizio categoria="mobilita" attuale={nuovoMov === 'nuovo' ? undefined : nuovoMov} onChiudi={() => setNuovoMov(null)} />}
      {editor && <EditorRoutine attuale={editor === 'nuova' ? undefined : editor} onChiudi={() => setEditor(null)} />}
    </>
  )
}

function EditorRoutine({ attuale, onChiudi }: { attuale?: Routine; onChiudi: () => void }) {
  const [r, setR] = useState<Routine>(attuale ?? { id: `mia-${Date.now().toString(36)}`, nome: '', descrizione: 'La tua routine.', tipo: 'mobilita', livello: 1, movimenti: [], personale: true })
  const [aggiungi, setAggiungi] = useState('')
  const imposta = (x: Partial<Routine>) => setR((v) => ({ ...v, ...x }))
  const sposta = (i: number, d: number) => {
    const m = [...r.movimenti]
    ;[m[i], m[i + d]] = [m[i + d], m[i]]
    imposta({ movimenti: m })
  }
  const salva = async () => {
    const tutte = await leggiRoutinePersonali()
    const pulita = { ...r, nome: r.nome.trim() }
    await salvaRoutinePersonali(attuale ? tutte.map((x) => (x.id === r.id ? pulita : x)) : [...tutte, pulita])
    onChiudi()
  }
  const elimina = async () => {
    if (!confirm(`Eliminare la routine «${r.nome}»?`)) return
    await salvaRoutinePersonali((await leggiRoutinePersonali()).filter((x) => x.id !== r.id))
    onChiudi()
  }
  const campo = 'min-h-11 w-full rounded-xl border border-line bg-s1 px-3'

  return (
    <Finestra titolo={attuale ? 'Modifica la routine' : 'Nuova routine'} onChiudi={onChiudi}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <label className="grid gap-1">
          <span className="text-sm text-mut">Nome</span>
          <input value={r.nome} onChange={(e) => imposta({ nome: e.target.value })} placeholder="es. Sera, schiena e anche" className={campo} />
        </label>
        <Segmentato etichetta="Tipo" valore={r.tipo} onCambia={(tipo) => imposta({ tipo })} opzioni={TIPI.map((t) => ({ valore: t, etichetta: NOMI_TIPO[t] }))} />
        <Segmentato
          etichetta="Durata dei movimenti"
          valore={String(r.livello) as '1' | '2' | '3'}
          onCambia={(v) => imposta({ livello: Number(v) as Livello })}
          opzioni={([1, 2, 3] as Livello[]).map((l) => ({ valore: String(l) as '1' | '2' | '3', etichetta: NOMI_LIVELLO[l] }))}
        />
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
          {r.movimenti.map((id, i) => {
            const m = trovaMovimento(id)
            return (
              <li key={`${id}-${i}`} className="flex items-center gap-1 rounded-xl bg-s2 py-1 pl-3">
                <span className="min-w-0 flex-1 truncate">
                  {i + 1}. {m?.nome ?? id}
                </span>
                <button type="button" aria-label="Sposta su" disabled={i === 0} onClick={() => sposta(i, -1)} className="grid size-10 place-items-center text-mut disabled:opacity-30">
                  <ArrowUp className="size-4" aria-hidden="true" />
                </button>
                <button type="button" aria-label="Sposta giù" disabled={i === r.movimenti.length - 1} onClick={() => sposta(i, 1)} className="grid size-10 place-items-center text-mut disabled:opacity-30">
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Togli ${m?.nome ?? ''}`} onClick={() => imposta({ movimenti: r.movimenti.filter((_, j) => j !== i) })} className="grid size-10 place-items-center text-rosso">
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ol>
        <div className="flex gap-2">
          <select value={aggiungi} onChange={(e) => setAggiungi(e.target.value)} className={campo} aria-label="Movimento da aggiungere">
            <option value="">Aggiungi un movimento…</option>
            {TIPI.map((t) => (
              <optgroup key={t} label={NOMI_TIPO[t]}>
                {tuttiIMovimenti()
                  .filter((m) => m.tipo === t)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <Bottone
            disabled={!aggiungi}
            onClick={() => {
              imposta({ movimenti: [...r.movimenti, aggiungi] })
              setAggiungi('')
            }}
          >
            <Plus aria-hidden="true" />
          </Bottone>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {attuale && (
            <Bottone className="text-rosso" onClick={() => void elimina()}>
              Elimina
            </Bottone>
          )}
          <Bottone variante="primario" disabled={!r.nome.trim() || r.movimenti.length === 0} onClick={() => void salva()}>
            Salva
          </Bottone>
        </div>
      </div>
    </Finestra>
  )
}
