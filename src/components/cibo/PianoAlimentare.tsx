import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeftRight, ChevronLeft, ChevronRight, FileUp, Pencil, RotateCcw, Sparkles, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { daGiorno, dataLunga, giorno, giornoSettimana, NOMI_GIORNI, piuGiorni } from '../../lib/allenamento/piano'
import { chiediGemini, ErroreGemini } from '../../lib/assistente/gemini'
import { PASTI, type IdPasto, type Pasti } from '../../lib/diario/diario'
import { festaDi } from '../../lib/diario/feste'
import {
  cambiaPasto,
  daJsonGemini,
  etichettaDi,
  ISTRUZIONI_PIANO_CIBO,
  leggiPianoCibo,
  leggiPianoTesto,
  lunediDi,
  pastiDelPiano,
  prossimoLunedi,
  rimettiGiorno,
  salvaPianoCibo,
  scambiaGiorni,
  scambiaPasto,
  segnaPasto,
  togliPianoCibo,
  type PianoCibo,
} from '../../lib/diario/pianoCibo'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppio } from '../ui/Festa'
import { IconaPasto } from '../scene/Icone'
import { Finestra } from '../ui/Finestra'

const nomeData = (d: string) => `${NOMI_GIORNI[giornoSettimana(daGiorno(d))]} ${daGiorno(d).getDate()}`
const vuoto = (p: Pasti | null) => !p || !Object.values(p).some((v) => v?.length)

/** Prima di ogni cambio si tiene da parte il piano com'era: un tocco sbagliato si annulla. */
let prima: PianoCibo | null = null
async function salvaConAnnulla(vecchio: PianoCibo, nuovo: PianoCibo) {
  prima = vecchio
  await salvaPianoCibo(nuovo)
}

/** La scheda «Piano» della pagina Cibo: la settimana del piano alimentare, da cambiare e scambiare. */
export function PianoAlimentare() {
  const piano = useLiveQuery(async () => ({ p: await leggiPianoCibo() }), [])
  const [rifai, setRifai] = useState(false)
  if (!piano) return null
  if (!piano.p || rifai) return <ImportaPiano esistente={piano.p} onFatto={() => setRifai(false)} />
  return <Settimana piano={piano.p} onRifai={() => setRifai(true)} />
}

function Settimana({ piano, onRifai }: { piano: PianoCibo; onRifai: () => void }) {
  const oggi = giorno()
  const [lunedi, setLunedi] = useState(() => (oggi < piano.inizio ? piano.inizio : lunediDi(oggi)))
  const [pasto, setPasto] = useState<{ data: string; id: IdPasto } | null>(null)
  const [scambioGiorno, setScambioGiorno] = useState<string | null>(null)
  const [, aggiorna] = useState(0)
  const giorni = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(daGiorno(lunedi), i)))
  const sposta = (n: number) => setLunedi(giorno(piuGiorni(daGiorno(lunedi), 7 * n)))
  return (
    <div className="grid gap-3">
      {oggi < piano.inizio && (
        <Card className="bg-acc/10">
          <p className="font-semibold">Il piano parte {dataLunga(piano.inizio)}.</p>
          <p className="mt-1 text-[15px] text-mut">Fino ad allora segna nel Diario quello che mangi come sempre.</p>
        </Card>
      )}
      <div className="flex items-center justify-between gap-2">
        <Bottone aria-label="Settimana prima" disabled={lunedi <= lunediDi(piano.inizio)} onClick={() => sposta(-1)}>
          <ChevronLeft aria-hidden="true" />
        </Bottone>
        <p className="text-center font-semibold" aria-live="polite">
          Settimana dal {daGiorno(lunedi).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}
        </p>
        <Bottone aria-label="Settimana dopo" onClick={() => sposta(1)}>
          <ChevronRight aria-hidden="true" />
        </Bottone>
      </div>
      {prima && (
        <button
          type="button"
          onClick={() => {
            const p = prima
            prima = null
            aggiorna((n) => n + 1)
            if (p) void salvaPianoCibo(p)
          }}
          className="inline-flex min-h-11 items-center gap-1.5 justify-self-start rounded-full border border-line bg-s1 px-3 text-sm font-semibold text-acct hover:bg-s2"
        >
          <Undo2 className="size-4" aria-hidden="true" /> Annulla l’ultimo cambio
        </button>
      )}
      <p className="text-[13px] text-mut">Tocca un pasto per cambiarlo o scambiarlo con quello di un altro giorno.</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {giorni.map((d) => {
          const p = pastiDelPiano(piano, d)
          const festa = festaDi(d)
          const cambiato = !!piano.cambi?.[d]
          return (
            <Card key={d} className={clsx('grid gap-2', d === oggi && 'ring-2 ring-acc')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {nomeData(d)}
                  {festa && <span aria-hidden="true"> {festa.emoji}</span>}
                  {!vuoto(p) && etichettaDi(piano, d) && <span className="ml-1.5 text-sm font-medium text-mut">· {etichettaDi(piano, d)}</span>}
                  {d === oggi && <span className="ml-2 rounded-full bg-acc px-2 py-0.5 align-middle text-xs font-bold text-acc-ink">Oggi</span>}
                </h2>
                {p && (
                  <button type="button" onClick={() => setScambioGiorno(d)} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-acct">
                    <ArrowLeftRight className="size-4" aria-hidden="true" /> Scambia giorno
                  </button>
                )}
              </div>
              {!p ? (
                <p className="text-[15px] text-mut">Prima dell’inizio del piano.</p>
              ) : vuoto(p) ? (
                <p className="text-[15px] text-mut">{festa ? `${festa.nome}: giorno libero, mangia quello che vuoi.` : 'Niente nel piano per questo giorno.'}</p>
              ) : null}
              {p && (
                <ul className="grid gap-1.5">
                  {PASTI.map((m) => (
                    <li key={m.id}>
                      <button type="button" onClick={() => setPasto({ data: d, id: m.id })} className="flex w-full min-w-0 items-center gap-3 rounded-2xl bg-s2 p-2 pr-3 text-left hover:bg-s3">
                        <IconaPasto id={m.id} className={clsx('size-10 shrink-0', !p[m.id]?.length && 'opacity-40')} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{m.nome}</span>
                          <span className="block text-[14px] text-mut">{p[m.id]?.length ? p[m.id]!.join(' · ') : '—'}</span>
                        </span>
                        <Pencil className="mt-0.5 size-4 shrink-0 text-mut" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {cambiato && (
                <p className="text-sm text-mut">
                  Cambiato solo per questa data.{' '}
                  <button type="button" className="font-semibold text-acct underline" onClick={() => void salvaConAnnulla(piano, rimettiGiorno(piano, d))}>
                    Rimetti come da piano
                  </button>
                </p>
              )}
            </Card>
          )
        })}
      </div>
      {!!piano.note?.length && (
        <Card>
          <h2 className="text-lg font-bold">Regole del piano</h2>
          <ul className="mt-2 grid gap-1.5 text-[15px]">
            {piano.note.map((n) => (
              <li key={n} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-acc" aria-hidden="true" />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Bottone onClick={onRifai}>
          <FileUp aria-hidden="true" /> Sostituisci il piano
        </Bottone>
        <Bottone
          variante="trasparente"
          className="text-rosso"
          onClick={() => {
            if (confirm('Togliere il piano alimentare? Il diario di quello che hai mangiato resta.')) void togliPianoCibo()
          }}
        >
          <Trash2 aria-hidden="true" /> Togli il piano
        </Bottone>
      </div>
      {pasto && <FinestraPasto piano={piano} data={pasto.data} id={pasto.id} giorni={giorni} onChiudi={() => setPasto(null)} />}
      {scambioGiorno && (
        <Finestra titolo={`Scambia ${nomeData(scambioGiorno).toLowerCase()}`} onChiudi={() => setScambioGiorno(null)}>
          <p className="mb-3 text-[15px] text-mut">Tutti i pasti si scambiano, solo per queste due date.</p>
          <ul className="grid gap-2">
            {giorni
              .filter((d) => d !== scambioGiorno && pastiDelPiano(piano, d))
              .map((d) => (
                <li key={d}>
                  <button
                    type="button"
                    className="flex w-full min-w-0 items-center gap-3 rounded-xl bg-s2 p-3 text-left hover:bg-s3"
                    onClick={(ev) => {
                      scoppio('🔄', ev.currentTarget)
                      void salvaConAnnulla(piano, scambiaGiorni(piano, scambioGiorno, d))
                      setScambioGiorno(null)
                    }}
                  >
                    <span className="w-[110px] shrink-0 font-semibold">{nomeData(d)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-mut">{(pastiDelPiano(piano, d)?.pranzo ?? []).join(', ') || '—'}</span>
                  </button>
                </li>
              ))}
          </ul>
        </Finestra>
      )}
    </div>
  )
}

/** Cambia un pasto; con «mangiato» si può anche correggere quello che hai mangiato davvero e spuntarlo subito. */
export function FinestraPasto({ piano, data, id, giorni, mangiato, onChiudi }: { piano: PianoCibo; data: string; id: IdPasto; giorni: string[]; mangiato?: boolean; onChiudi: () => void }) {
  const nome = PASTI.find((m) => m.id === id)!.nome
  const voci = pastiDelPiano(piano, data)?.[id] ?? []
  const [testo, setTesto] = useState(voci.join('\n'))
  const nuove = testo.split('\n')
  const salva = (sempre: boolean) => {
    void salvaConAnnulla(piano, cambiaPasto(piano, data, id, nuove, sempre))
    onChiudi()
  }
  return (
    <Finestra titolo={`${nome} di ${nomeData(data).toLowerCase()}`} onChiudi={onChiudi}>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold">Cosa mangi (una cosa per riga)</span>
        <textarea value={testo} onChange={(e) => setTesto(e.target.value)} rows={4} className="rounded-xl border border-line bg-s1 p-3" />
      </label>
      {!!piano.idee?.[id]?.length && (
        <div className="mt-3">
          <p className="mb-1.5 text-[13px] font-semibold text-mut">Altre idee dal tuo piano (tocca per usarla):</p>
          <div className="flex flex-wrap gap-1.5">
            {piano.idee[id]!.map((x) => (
              <button key={x} type="button" onClick={() => setTesto(x)} aria-pressed={testo === x} className={clsx('rounded-full border px-3 py-1.5 text-left text-sm', testo === x ? 'border-acc bg-acc/15' : 'border-line bg-s1 hover:bg-s2')}>
                {x}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {mangiato && (
          <Bottone
            variante="primario"
            disabled={!testo.trim()}
            onClick={() => {
              void segnaPasto(data, id, true)
              salva(false)
            }}
          >
            Ho mangiato questo
          </Bottone>
        )}
        <Bottone variante={mangiato ? 'normale' : 'primario'} onClick={() => salva(false)}>
          Solo questa volta
        </Bottone>
        <Bottone onClick={() => salva(true)}>Tutti i {NOMI_GIORNI[giornoSettimana(daGiorno(data))].toLowerCase()}</Bottone>
      </div>
      <h3 className="mt-5 mb-2 font-semibold">Oppure scambia con {nome.toLowerCase()} di…</h3>
      <ul className="grid gap-2">
        {giorni
          .filter((d) => d !== data && pastiDelPiano(piano, d))
          .map((d) => (
            <li key={d}>
              <button
                type="button"
                className="flex w-full min-w-0 items-start gap-3 rounded-xl bg-s2 p-3 text-left hover:bg-s3"
                onClick={(ev) => {
                  scoppio('🔄', ev.currentTarget)
                  void salvaConAnnulla(piano, scambiaPasto(piano, data, d, id))
                  onChiudi()
                }}
              >
                <span className="w-[110px] shrink-0 font-semibold">{nomeData(d)}</span>
                <span className="min-w-0 flex-1 text-sm text-mut">{(pastiDelPiano(piano, d)?.[id] ?? []).join(' · ') || '—'}</span>
              </button>
            </li>
          ))}
      </ul>
      {piano.cambi?.[data] && (
        <Bottone
          className="mt-4"
          onClick={() => {
            void salvaConAnnulla(piano, rimettiGiorno(piano, data))
            onChiudi()
          }}
        >
          <RotateCcw aria-hidden="true" /> Rimetti il giorno come da piano
        </Bottone>
      )}
    </Finestra>
  )
}

/** Incolla il piano (o carica foto/PDF con Gemini), controlla cosa ho letto e salva. */
function ImportaPiano({ esistente, onFatto }: { esistente: PianoCibo | null; onFatto: () => void }) {
  const imp = useImpostazioni()
  const [testo, setTesto] = useState('')
  const [letto, setLetto] = useState<Pasti[] | null>(null)
  const [inizio, setInizio] = useState(esistente && giorno() < esistente.inizio ? esistente.inizio : prossimoLunedi())
  const [stato, setStato] = useState('')
  const [occupato, setOccupato] = useState(false)
  const gemini = imp.chiaveGemini ? { chiave: imp.chiaveGemini, modello: imp.modelloGemini } : null

  const conGemini = async (domanda: string, allegato?: { mime: string; dati: string }) => {
    if (!gemini) return null
    const r = await chiediGemini({ ...gemini, domanda, storia: [], istruzioni: ISTRUZIONI_PIANO_CIBO, json: true, maxToken: 8192, allegato })
    return daJsonGemini(r)
  }
  const leggi = async () => {
    setOccupato(true)
    setStato('')
    try {
      // prima con Gemini (capisce anche i piani disordinati), se non c'è con le regole dell'app
      let g: Pasti[] | null = null
      try {
        g = await conGemini(testo)
      } catch (e) {
        setStato(e instanceof ErroreGemini ? `${e.message} Provo con le mie regole.` : 'Gemini non ha risposto: provo con le mie regole.')
      }
      g ??= leggiPianoTesto(testo)
      if (g) setLetto(g)
      else setStato('Non trovo i pasti: scrivi i titoli come «Colazione:», «Pranzo:», «Cena:» (e i giorni, se cambiano).')
    } finally {
      setOccupato(false)
    }
  }
  const daFile = async (f: File) => {
    setOccupato(true)
    setStato('Sto leggendo il file con Gemini… può volerci un minuto.')
    try {
      const dati = await new Promise<string>((ok, no) => {
        const r = new FileReader()
        r.onload = () => ok(String(r.result).split(',')[1] ?? '')
        r.onerror = () => no(r.error)
        r.readAsDataURL(f)
      })
      const g = await conGemini('Leggi questo piano alimentare.', { mime: f.type || 'application/pdf', dati })
      if (g) {
        setLetto(g)
        setStato('')
      } else setStato('Non sono riuscito a leggerlo: prova a incollare il testo.')
    } catch (e) {
      setStato(e instanceof ErroreGemini ? e.message : 'Non sono riuscito a leggere il file.')
    } finally {
      setOccupato(false)
    }
  }

  if (letto)
    return (
      <div className="grid gap-3">
        <Card>
          <h2 className="text-lg font-bold">Ecco cosa ho letto</h2>
          <p className="mt-1 text-[15px] text-mut">Controlla: dopo potrai cambiare e scambiare ogni pasto.</p>
          <label className="mt-3 grid gap-1.5">
            <span className="text-sm font-semibold">Parte da</span>
            <input type="date" value={inizio} onChange={(e) => e.target.value && setInizio(e.target.value)} className="min-h-11 rounded-xl border border-line bg-s1 px-3" />
          </label>
        </Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {letto.map((g, i) => (
            <Card key={i}>
              <h3 className="font-bold">{NOMI_GIORNI[i]}</h3>
              <ul className="mt-1.5 grid gap-1 text-[15px]">
                {PASTI.filter((m) => g[m.id]?.length).map((m) => (
                  <li key={m.id}>
                    <b className="font-semibold">{m.nome}:</b> {g[m.id]!.join(' · ')}
                  </li>
                ))}
                {vuoto(g) && <li className="text-mut">Niente</li>}
              </ul>
            </Card>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Bottone
            variante="primario"
            onClick={async (ev) => {
              scoppio('🥗', ev.currentTarget)
              await salvaPianoCibo({ inizio, giorni: letto })
              onFatto()
            }}
          >
            Salva il piano
          </Bottone>
          <Bottone onClick={() => setLetto(null)}>Indietro</Bottone>
        </div>
      </div>
    )

  return (
    <Card className="grid gap-3">
      <div>
        <h2 className="text-lg font-bold">{esistente ? 'Sostituisci il piano alimentare' : 'Il tuo piano alimentare'}</h2>
        <p className="mt-1 text-[15px] text-mut">Incolla qui il piano che ti sei fatto fare. Parte da lunedì {daGiorno(prossimoLunedi()).getDate()} (puoi cambiare la data dopo).</p>
      </div>
      <label className="grid gap-1.5">
        <span className="sr-only">Il piano alimentare</span>
        <textarea
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          rows={10}
          placeholder={'Lunedì\nColazione: yogurt greco 150 g, avena 40 g\nSpuntino: una mela\nPranzo: riso 80 g, pollo 150 g, verdure\nMerenda: 20 g di mandorle\nCena: salmone 150 g, patate, insalata\n\nMartedì\n…'}
          className="rounded-xl border border-line bg-s1 p-3 text-[15px]"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Bottone variante="primario" disabled={!testo.trim() || occupato} onClick={() => void leggi()}>
          {occupato ? 'Sto leggendo…' : 'Leggi il piano'}
        </Bottone>
        {gemini && (
          <label className={clsx('inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-s1 px-4 font-medium hover:bg-s2', occupato && 'pointer-events-none opacity-50')}>
            <FileUp className="size-5" aria-hidden="true" /> Foto o PDF
            <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && void daFile(e.target.files[0])} />
          </label>
        )}
        {esistente && <Bottone onClick={onFatto}>Annulla</Bottone>}
      </div>
      {!gemini && (
        <p className="flex items-start gap-2 text-sm text-mut">
          <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Con la chiave di Gemini (in Impostazioni) puoi caricare anche una foto o un PDF del piano.
        </p>
      )}
      {stato && (
        <p className="text-sm text-mut" role="status">
          {stato}
        </p>
      )}
    </Card>
  )
}
