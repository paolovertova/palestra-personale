import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeftRight, ChevronLeft, ChevronRight, FileUp, Sparkles, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { daGiorno, dataLunga, giorno, giornoDelPiano, leggiPiano, NOMI_GIORNI, NOMI_TIPO_GIORNO, pianoDel, piuGiorni } from '../../lib/allenamento/piano'
import { chiediGemini, ErroreGemini } from '../../lib/assistente/gemini'
import { annullaCibo, nomeData, salvaConAnnulla, siPuoAnnullare } from '../../lib/diario/annullaCibo'
import { PASTI, type IdPasto, type Pasti } from '../../lib/diario/diario'
import { festaDi } from '../../lib/diario/feste'
import {
  daJsonGemini,
  etichettaDi,
  ISTRUZIONI_PIANO_CIBO,
  leggiPianoCibo,
  leggiPianoTesto,
  lunediDi,
  pastiDaSpuntare,
  pastiDelPiano,
  prossimoLunedi,
  rimettiGiorno,
  salvaPianoCibo,
  scambiaGiorni,
  togliPianoCibo,
  tuttiIFatti,
  type PianoCibo,
} from '../../lib/diario/pianoCibo'
import { useImpostazioni } from '../../store/impostazioni'
import { Bottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { scoppio } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'
import { ListaPasti } from './ListaPasti'

const vuoto = (p: Pasti | null) => !p || !Object.values(p).some((v) => v?.length)

/** Il piano alimentare: i sette giorni in fila, e sotto i pasti di quello scelto da spuntare, cambiare e scambiare. */
export function PianoAlimentare() {
  const piano = useLiveQuery(async () => ({ p: await leggiPianoCibo() }), [])
  const [rifai, setRifai] = useState(false)
  if (!piano) return null
  if (!piano.p || rifai) return <ImportaPiano esistente={piano.p} onFatto={() => setRifai(false)} />
  return <Settimana piano={piano.p} onRifai={() => setRifai(true)} />
}

function Settimana({ piano, onRifai }: { piano: PianoCibo; onRifai: () => void }) {
  const oggi = giorno()
  const [scelto, setScelto] = useState(oggi)
  const [scambia, setScambia] = useState(false)
  const fatti = useLiveQuery(tuttiIFatti, [])
  const allenamenti = useLiveQuery(leggiPiano, [])
  const lunedi = lunediDi(scelto)
  const giorni = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(daGiorno(lunedi), i)))
  const sposta = (n: number) => setScelto(giorno(piuGiorni(daGiorno(scelto), 7 * n)))
  const p = pastiDelPiano(piano, scelto)
  const festa = festaDi(scelto)
  // cosa si fa davvero quel giorno: se l'allenamento è stato spostato, l'etichetta del piano alimentare non vale più
  const scritta = etichettaDi(piano, scelto)
  const vera = allenamenti && NOMI_TIPO_GIORNO[giornoDelPiano(pianoDel(allenamenti, scelto), scelto).tipo].toLowerCase()
  const etichetta = scritta && vera && !scritta.startsWith(vera) ? vera : scritta
  const freccia = 'grid size-11 shrink-0 place-items-center rounded-full text-ink transition-transform active:scale-90'
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <button type="button" aria-label="Settimana prima" className={freccia} onClick={() => sposta(-1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <p className="text-center font-semibold" aria-live="polite">
            {lunedi === lunediDi(oggi) ? 'Questa settimana' : `Settimana dal ${daGiorno(lunedi).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`}
          </p>
          <button type="button" aria-label="Settimana dopo" className={freccia} onClick={() => sposta(1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div role="group" aria-label="Giorni della settimana" className="grid grid-cols-7 gap-1.5 pt-1">
          {giorni.map((d) => (
            <GiornoCibo key={d} data={d} scelto={d === scelto} oggi={d === oggi} da={pastiDaSpuntare(piano, d)} fatti={fatti?.[d] ?? []} onScegli={() => setScelto(d)} />
          ))}
        </div>
      </div>

      <Card className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold first-letter:uppercase">{scelto === oggi ? 'Oggi' : nomeData(scelto)}</h2>
            <p className="text-[14px] text-mut">{(!vuoto(p) && etichetta) || dataLunga(scelto)}</p>
          </div>
          {p && (
            <Bottone piccolo variante="trasparente" onClick={() => setScambia(true)}>
              <ArrowLeftRight aria-hidden="true" /> Scambia
            </Bottone>
          )}
        </div>
        <ListaPasti key={scelto} data={scelto} completa />
        {piano.cambi?.[scelto] && (
          <p className="text-sm text-mut">
            Cambiato solo per questa data.{' '}
            <button type="button" className="min-h-10 font-semibold text-acct underline" onClick={() => void salvaConAnnulla(piano, rimettiGiorno(piano, scelto))}>
              Rimetti come da piano
            </button>
          </p>
        )}
        {siPuoAnnullare() && (
          <button type="button" onClick={() => void annullaCibo()} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start text-sm font-semibold text-acct">
            <Undo2 className="size-4" aria-hidden="true" /> Annulla l’ultimo cambio
          </button>
        )}
      </Card>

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
      <div className="flex flex-wrap gap-2">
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
      {scambia && (
        <Finestra titolo={`Scambia ${nomeData(scelto).toLowerCase()}${festa ? ` (${festa.nome})` : ''}`} onChiudi={() => setScambia(false)}>
          <p className="mb-3 text-[15px] text-mut">Tutti i pasti si scambiano, solo per queste due date.</p>
          <ul className="grid gap-2">
            {giorni
              .filter((d) => d !== scelto && pastiDelPiano(piano, d))
              .map((d) => (
                <li key={d}>
                  <button
                    type="button"
                    className="flex w-full min-w-0 items-center gap-3 rounded-xl bg-s2 p-3 text-left hover:bg-s3"
                    onClick={(ev) => {
                      scoppio('🔄', ev.currentTarget)
                      void salvaConAnnulla(piano, scambiaGiorni(piano, scelto, d))
                      setScambia(false)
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

/** Un giorno nella fila: l'anello si riempie uno spicchio per ogni pasto mangiato. */
function GiornoCibo({ data, scelto, oggi, da, fatti, onScegli }: { data: string; scelto: boolean; oggi: boolean; da: IdPasto[]; fatti: IdPasto[]; onScegli: () => void }) {
  const festa = festaDi(data)
  const n = da.filter((x) => fatti.includes(x)).length
  const giro = 2 * Math.PI * 16
  const passo = giro / Math.max(1, da.length)
  const pieno = da.length > 0 && n === da.length
  return (
    <button
      type="button"
      aria-pressed={scelto}
      aria-label={`${nomeData(data)}${festa ? `, ${festa.nome}` : ''}${da.length ? `: ${n} pasti su ${da.length}` : ''}`}
      onClick={onScegli}
      className={clsx('relative grid justify-items-center gap-1 rounded-2xl border px-0.5 py-2 text-[12px] transition-[scale] active:scale-95', scelto ? 'border-acc bg-s2' : 'border-line bg-s1')}
    >
      {festa && (
        <span className="absolute -top-2 -right-1 text-base leading-none" aria-hidden="true">
          {festa.emoji}
        </span>
      )}
      <span className={oggi ? 'font-bold text-acct' : 'text-mut'}>{oggi ? 'oggi' : nomeData(data).slice(0, 3)}</span>
      <span className="relative grid size-10 place-items-center">
        <svg viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
          {pieno && <circle cx="20" cy="20" r="16" fill="#4fd06a" opacity=".25" />}
          {da.map((m, i) => (
            <circle key={m} cx="20" cy="20" r="16" fill="none" stroke={i < n ? '#4fd06a' : 'var(--s3)'} strokeWidth="4" strokeDasharray={`${passo - (da.length > 1 ? 3 : 0)} ${giro}`} strokeDashoffset={-i * passo} className="transition-[stroke] duration-500" />
          ))}
        </svg>
        <b className="font-titolo text-[15px] leading-none tabular-nums">{daGiorno(data).getDate()}</b>
      </span>
    </button>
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
