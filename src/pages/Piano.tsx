import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, CalendarPlus, FileUp, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { IconaGiorno } from '../components/scene/Icone'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Testata } from '../components/scene/Testata'
import { Segmentato } from '../components/ui/Segmentato'
import type { TipoCorsa } from '../db/db'
import { leggiProgramma, salvaProgramma } from '../lib/allenamento/oggi'
import { dataBreve, giorno, haMiniScheda, leggiPiano, lunediDi, numero, piuGiorni, NOMI_GIORNI, NOMI_TIPO_GIORNO, PIANO_INIZIALE, salvaPiano, type GiornoPiano, type Piano as TPiano, type TipoGiorno, type VocePiano } from '../lib/allenamento/piano'
import { NOMI_CORSA, PROGRAMMI, programmaDi, settimanaProgramma } from '../lib/corsa/corsa'
import { GRUPPI, trovaEsercizio, tuttiGliEsercizi } from '../lib/esercizi/catalogo'
import { tutteLeRoutine } from '../lib/mobilita/routine'
import { daGiorno } from '../lib/allenamento/piano'
import { promemoriaIcs } from '../lib/strumenti/calendario'
import { useImpostazioni } from '../store/impostazioni'

const campo = 'min-h-11 rounded-xl border border-line bg-s1 px-3'
const SUPERSERIE = ['', 'A', 'B', 'C', 'D', 'E']

export default function Piano() {
  const piano = useLiveQuery(leggiPiano, [])
  const programma = useLiveQuery(leggiProgramma, [])
  const routine = useLiveQuery(tutteLeRoutine, [])
  const { oraPromemoria, imposta } = useImpostazioni()
  const [aperto, setAperto] = useState<number | null>(null)
  if (!piano || programma === undefined || !routine) return null

  const salvaGiorno = (i: number, g: GiornoPiano) => void salvaPiano({ ...piano, giorni: piano.giorni.map((x, j) => (j === i ? g : x)) } satisfies TPiano)

  const scaricaIcs = () => {
    const testo = promemoriaIcs(piano, oraPromemoria)
    const url = URL.createObjectURL(new Blob([testo], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'promemoria-palestra.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  const attivo = programmaDi(programma)
  const settimanaAttiva = attivo && programma ? settimanaProgramma(attivo, daGiorno(programma.inizio), new Date()) : null

  return (
    <>
      <Testata scena="palestra" titolo="Il mio piano" sottotitolo="La tua settimana tipo: tocca un giorno per cambiarlo." />

      <Card className="mb-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <p className="font-titolo text-lg font-bold">Hai già un piano?</p>
          <p className="text-[15px] text-mut">Importalo da Excel, PDF, testo o dalla chat dove l'hai fatto, con tutto quello che hai segnato finora.</p>
        </div>
        <Link to="/piano/importa" className={clsx(classiBottone('primario'), 'justify-self-start')}>
          <FileUp aria-hidden="true" /> Importa il tuo piano
        </Link>
      </Card>

      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {piano.giorni.map((g, i) => (
          <li key={i}>
            <Card className={clsx('p-0!', aperto === i && 'md:col-span-2')}>
              <button type="button" aria-expanded={aperto === i} onClick={() => setAperto(aperto === i ? null : i)} className="flex w-full items-center gap-3 p-4 text-left">
                <span className="grid w-[72px] shrink-0 justify-items-center gap-1.5 text-[13px] font-semibold text-mut">
                  <IconaGiorno tipo={g.tipo} className="h-8" />
                  {NOMI_GIORNI[i]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block font-titolo text-lg leading-snug font-bold">{g.nome}</span>
                  <span className="block truncate text-sm text-mut">{riassunto(g, routine.find((r) => r.id === g.routine)?.nome)}</span>
                </span>
                <span className="text-sm font-semibold text-acct">{aperto === i ? 'Chiudi' : 'Modifica'}</span>
              </button>
              {aperto === i && <EditorGiorno g={g} onCambia={(x) => salvaGiorno(i, x)} routine={routine} />}
            </Card>
          </li>
        ))}
      </ol>

      {piano.prossimo && (
        <Card className="mt-4 grid gap-2 border-acct/40">
          <p className="font-titolo text-lg font-bold">
            Dal {dataBreve(piano.prossimo.dal)}: {piano.prossimo.nome}
          </p>
          <p className="text-[15px] text-mut">Quel giorno il piano cambia da solo:</p>
          <ul className="grid gap-1 text-[15px]">
            {piano.prossimo.giorni.map((g, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-[86px] shrink-0 font-semibold">{NOMI_GIORNI[i]}</span>
                <span className="min-w-0 flex-1 truncate">{g.nome}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Bottone piccolo onClick={() => void salvaPiano({ giorni: piano.prossimo!.giorni })}>
              Passa adesso
            </Bottone>
            <Bottone piccolo variante="trasparente" onClick={() => void salvaPiano({ giorni: piano.giorni })}>
              Non cambiare
            </Bottone>
          </div>
        </Card>
      )}

      <h2 className="mt-8 mb-3 text-2xl font-bold">Programmi di corsa</h2>
      <p className="mb-3 text-mut">Un programma guidato riempie i giorni di corsa del piano, settimana dopo settimana.</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[...(programma?.programma ? [programma.programma] : []), ...PROGRAMMI].map((p) => {
          const questo = programma?.id === p.id
          return (
            <Card key={p.id} className={clsx(questo && 'border-corsa')}>
              <p className="text-[13px] text-mut">
                {p.livello} · {p.settimane.length} settimane
              </p>
              <p className="font-titolo text-xl font-bold">{p.nome}</p>
              <p className="mt-1 text-[15px] text-mut">{p.obiettivo}</p>
              {questo ? (
                <>
                  <p className="mt-3 font-semibold text-corsa">{settimanaAttiva !== null ? `In corso: settimana ${settimanaAttiva + 1}` : 'Finito o non ancora iniziato'}</p>
                  {programma?.programma && (
                    <details className="mt-2 text-[15px]">
                      <summary className="cursor-pointer font-semibold text-acct">Settimana per settimana</summary>
                      <ol className="mt-2 grid gap-2">
                        {p.settimane.map((sett, n) => (
                          <li key={n} className={clsx('rounded-lg p-2', n === settimanaAttiva ? 'bg-corsa-bg' : 'bg-s2')}>
                            <span className="text-[13px] text-mut">Settimana {n + 1}{programma ? ` · dal ${dataBreve(giorno(piuGiorni(daGiorno(programma.inizio), n * 7)))}` : ''}</span>
                            <span className="block">{sett.map((x) => x.testo).join(' · ') || 'Nessuna corsa'}</span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                  <Bottone piccolo className="mt-2" onClick={() => void salvaProgramma(null)}>
                    Ferma il programma
                  </Bottone>
                </>
              ) : (
                <Bottone piccolo variante="primario" className="mt-3" onClick={() => void salvaProgramma({ id: p.id, inizio: giorno(lunediDi(new Date())) })}>
                  Inizia da questa settimana
                </Bottone>
              )}
            </Card>
          )
        })}
      </div>

      <h2 className="mt-8 mb-3 text-2xl font-bold">Promemoria</h2>
      <Card className="grid gap-3">
        <p className="text-[15px]">
          Scarica un file per il calendario del telefono: ogni giorno di allenamento avrai un avviso 15 minuti prima. Su iPhone aprilo e tocca «Aggiungi tutto».
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            Ora
            <input type="time" value={oraPromemoria} onChange={(e) => imposta('oraPromemoria', e.target.value || '18:30')} className={campo} />
          </label>
          <Bottone variante="primario" onClick={scaricaIcs}>
            <CalendarPlus aria-hidden="true" /> Scarica i promemoria
          </Bottone>
        </div>
      </Card>

      <div className="mt-8">
        <Bottone
          onClick={() => {
            if (confirm('Rimettere il piano di partenza? Le tue modifiche al piano andranno perse (gli allenamenti fatti restano).')) void salvaPiano(PIANO_INIZIALE)
          }}
        >
          <RotateCcw aria-hidden="true" /> Ripristina il piano di partenza
        </Bottone>
      </div>
    </>
  )
}

function riassunto(g: GiornoPiano, nomeRoutine?: string): string {
  if (g.tipo === 'palestra') return g.esercizi.map((v) => trovaEsercizio(v.esercizio)?.nome ?? v.esercizio).join(' · ') || 'Nessun esercizio'
  if (g.tipo === 'corsa') return `${NOMI_CORSA[g.corsa?.tipo ?? 'facile']}, ${numero(g.corsa?.km ?? 5)} km${haMiniScheda(g) ? ' · poi gambe a corpo libero' : ''} · stretching prima e dopo`
  if (g.tipo === 'mobilita') return nomeRoutine ?? 'Mobilità'
  return 'Recupero'
}

function EditorGiorno({ g, onCambia, routine }: { g: GiornoPiano; onCambia: (g: GiornoPiano) => void; routine: { id: string; nome: string }[] }) {
  const [scelto, setScelto] = useState('')
  const voce = (i: number, x: Partial<VocePiano>) => onCambia({ ...g, esercizi: g.esercizi.map((v, j) => (j === i ? { ...v, ...x } : v)) })
  const sposta = (i: number, d: number) => {
    const e = [...g.esercizi]
    ;[e[i], e[i + d]] = [e[i + d], e[i]]
    onCambia({ ...g, esercizi: e })
  }
  const cambiaTipo = (tipo: TipoGiorno) =>
    onCambia({
      ...g,
      tipo,
      nome: g.nome === NOMI_TIPO_GIORNO[g.tipo] || !g.nome ? NOMI_TIPO_GIORNO[tipo] : g.nome,
      corsa: tipo === 'corsa' ? (g.corsa ?? { tipo: 'facile', km: 5 }) : g.corsa,
      // gli esercizi della palestra non diventano la mini scheda della corsa, e viceversa
      ...(g.mini && tipo !== 'corsa' ? { mini: undefined, esercizi: [] } : {}),
      routine: tipo === 'mobilita' ? (g.routine ?? 'mobilita-1') : g.routine,
    })
  const tutti = tuttiGliEsercizi()

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-line p-4">
      <Segmentato etichetta="Tipo di giorno" valore={g.tipo} onCambia={cambiaTipo} opzioni={(Object.keys(NOMI_TIPO_GIORNO) as TipoGiorno[]).map((t) => ({ valore: t, etichetta: NOMI_TIPO_GIORNO[t] }))} />
      <label className="grid gap-1">
        <span className="text-sm text-mut">Nome</span>
        <input value={g.nome} onChange={(e) => onCambia({ ...g, nome: e.target.value })} className={campo} />
      </label>

      {(g.tipo === 'palestra' || (g.tipo === 'corsa' && g.mini)) && (
        <>
          {g.tipo === 'corsa' && <p className="font-semibold">Gambe dopo la corsa</p>}
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
            {g.esercizi.map((v, i) => {
              const e = trovaEsercizio(v.esercizio)
              return (
                <li key={`${v.esercizio}-${i}`} className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-xl bg-s2 p-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 font-semibold">{e?.nome ?? v.esercizio}</span>
                    <button type="button" aria-label="Sposta su" disabled={i === 0} onClick={() => sposta(i, -1)} className="grid size-10 place-items-center rounded-lg text-mut disabled:opacity-30">
                      <ArrowUp className="size-5" aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="Sposta giù" disabled={i === g.esercizi.length - 1} onClick={() => sposta(i, 1)} className="grid size-10 place-items-center rounded-lg text-mut disabled:opacity-30">
                      <ArrowDown className="size-5" aria-hidden="true" />
                    </button>
                    <button type="button" aria-label={`Togli ${e?.nome ?? ''}`} onClick={() => onCambia({ ...g, esercizi: g.esercizi.filter((_, j) => j !== i) })} className="grid size-10 place-items-center rounded-lg text-rosso">
                      <Trash2 className="size-5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 [&_input]:min-w-0 [&_select]:min-w-0">
                    <CampoNumero etichetta="Serie" valore={v.serie} min={1} max={10} onCambia={(serie) => voce(i, { serie })} />
                    <CampoNumero etichetta={e?.aTempo ? 'Secondi' : 'Ripetizioni'} valore={v.rip} min={1} max={300} onCambia={(rip) => voce(i, { rip })} />
                    <CampoNumero etichetta="Recupero (s)" valore={v.recupero} min={0} max={600} onCambia={(recupero) => voce(i, { recupero })} />
                    {e && !e.aTempo && e.attrezzo !== 'corpo libero' && (
                      <CampoNumero etichetta="Kg di partenza" valore={v.kg ?? 0} min={0} max={500} onCambia={(kg) => voce(i, { kg: kg || undefined })} />
                    )}
                    <label className="grid gap-1">
                      <span className="text-[13px] text-mut">Superserie</span>
                      <select value={v.superserie ?? ''} onChange={(ev) => voce(i, { superserie: ev.target.value || undefined })} className={campo}>
                        {SUPERSERIE.map((s) => (
                          <option key={s} value={s}>
                            {s ? `Gruppo ${s}` : 'No'}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="text-[13px] text-mut">Superserie: dai la stessa lettera a due esercizi vicini. Li fai di fila e recuperi solo dopo il secondo.</p>
          <div className="flex flex-wrap gap-2">
            <select value={scelto} onChange={(e) => setScelto(e.target.value)} className={clsx(campo, 'min-w-0 flex-1')} aria-label="Esercizio da aggiungere">
              <option value="">Scegli un esercizio…</option>
              {[...GRUPPI, 'Altro'].map((gr) => {
                const lista = tutti.filter((e) => (GRUPPI.includes(e.gruppo) ? e.gruppo === gr : gr === 'Altro'))
                return lista.length ? (
                  <optgroup key={gr} label={gr}>
                    {lista.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome}
                      </option>
                    ))}
                  </optgroup>
                ) : null
              })}
            </select>
            <Bottone
              disabled={!scelto}
              onClick={() => {
                const e = trovaEsercizio(scelto)
                onCambia({ ...g, esercizi: [...g.esercizi, { esercizio: scelto, serie: 3, rip: e?.aTempo ? 30 : 10, recupero: 90 }] })
                setScelto('')
              }}
            >
              <Plus aria-hidden="true" /> Aggiungi
            </Bottone>
          </div>
        </>
      )}

      {g.tipo === 'corsa' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1">
            <span className="text-sm text-mut">Tipo di corsa</span>
            <select value={g.corsa?.tipo ?? 'facile'} onChange={(e) => onCambia({ ...g, corsa: { km: g.corsa?.km ?? 5, tipo: e.target.value as TipoCorsa } })} className={campo}>
              {Object.entries(NOMI_CORSA).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <CampoNumero etichetta="Chilometri" valore={g.corsa?.km ?? 5} min={1} max={50} onCambia={(km) => onCambia({ ...g, corsa: { ...g.corsa, tipo: g.corsa?.tipo ?? 'facile', km } })} />
          <p className="text-[13px] text-mut sm:col-span-2">Se hai un programma di corsa attivo, la seduta del programma prende il posto di questa.</p>
        </div>
      )}

      {g.tipo === 'mobilita' && (
        <label className="grid gap-1">
          <span className="text-sm text-mut">Routine</span>
          <select value={g.routine ?? ''} onChange={(e) => onCambia({ ...g, routine: e.target.value })} className={campo}>
            {routine.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

function CampoNumero({ etichetta, valore, min, max, onCambia }: { etichetta: string; valore: number; min: number; max: number; onCambia: (v: number) => void }) {
  return (
    <label className="grid gap-1">
      <span className="text-[13px] text-mut">{etichetta}</span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        value={valore}
        onChange={(e) => {
          const v = Number(e.target.value)
          if (Number.isFinite(v)) onCambia(Math.min(max, Math.max(min, v)))
        }}
        className={campo}
      />
    </label>
  )
}
