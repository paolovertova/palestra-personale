import clsx from 'clsx'
import { CalendarDays, CalendarPlus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { daGiorno, giorno, piuGiorni } from '../../lib/allenamento/piano'
import { eliminaAppuntamento, fileIcs, NOMI_RIPETI, PROMEMORIA, salvaAppuntamento, type Appuntamento, type Ripeti } from '../../lib/diario/calendario'
import { TIPI_IMPEGNO, tipoDalTitolo, tipoDi, type TipoImpegno } from '../../lib/diario/tipiImpegno'
import { Bottone } from '../ui/Bottone'
import { scoppio } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'
import { IconaImpegno } from './IconaImpegno'

const ORE = [
  { ora: '', nome: 'Tutto il giorno' },
  { ora: '09:00', nome: '9:00' },
  { ora: '11:00', nome: '11:00' },
  { ora: '15:00', nome: '15:00' },
  { ora: '18:00', nome: '18:00' },
  { ora: '20:30', nome: '20:30' },
]
/** Il nome corto per i gettoni del promemoria. */
const CORTI: Record<string, string> = { null: 'Niente', 0: 'All’ora giusta', 15: '15 min prima', 60: '1 ora prima', 1440: 'Il giorno prima' }

/** Una fila di gettoni da scorrere: quello scelto prende il colore dell'appuntamento. */
function Fila({ titolo, children }: { titolo: string; children: ReactNode }) {
  const fila = useRef<HTMLDivElement>(null)
  // si apre già sulla scelta attiva, anche se è in fondo
  useEffect(() => {
    const f = fila.current
    const x = f?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (f && x) f.scrollLeft = x.offsetLeft - f.offsetLeft - (f.clientWidth - x.offsetWidth) / 2
  }, [])
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[15px] font-bold">{titolo}</legend>
      <div ref={fila} className="senza-barra -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">{children}</div>
    </fieldset>
  )
}

/** Nuovo appuntamento (o modifica): scrivi sul biglietto e tocca i gettoni, il disegno e il colore arrivano da soli. */
export function Modulo({ iniziale, nuovo, onChiudi }: { iniziale: Appuntamento; nuovo: boolean; onChiudi: () => void }) {
  const [a, setA] = useState(iniziale)
  const [altri, setAltri] = useState(false)
  const imposta = (x: Partial<Appuntamento>) => setA((v) => ({ ...v, ...x }))
  const tipo = tipoDi(a)
  const [chiaro, scuro] = TIPI_IMPEGNO[tipo].colori
  const oggi = giorno()
  // due settimane da oggi; se la data è fuori, si parte da lei
  const inizio = a.data >= oggi && a.data <= giorno(piuGiorni(daGiorno(oggi), 13)) ? oggi : a.data
  const giorni = Array.from({ length: 14 }, (_, i) => giorno(piuGiorni(daGiorno(inizio), i)))
  const pulito = (): Appuntamento => ({ ...a, titolo: a.titolo.trim(), nota: a.nota?.trim() || undefined, ora: a.ora || undefined, tipo: a.tipo && a.tipo !== tipoDalTitolo(a.titolo) ? a.tipo : undefined })
  const salva = async (el?: Element) => {
    await salvaAppuntamento(pulito())
    scoppio('📅', el)
    onChiudi()
  }
  // scarica il file .ics: il telefono lo apre nel suo calendario, con l'avviso anche ad app chiusa
  const alTelefono = () => {
    const url = URL.createObjectURL(new Blob([fileIcs(pulito())], { type: 'text/calendar' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${a.titolo.trim().replace(/[^\p{L}\p{N} -]/gu, '') || 'appuntamento'}.ics`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  const gettone = (attivo: boolean) => ({
    'aria-pressed': attivo,
    className: clsx('min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-[scale,background-color] active:scale-95', attivo ? 'text-white' : 'bg-s2 text-ink'),
    style: attivo ? { background: `linear-gradient(150deg, ${chiaro}, ${scuro})` } : undefined,
  })
  return (
    <Finestra titolo={nuovo ? 'Nuovo appuntamento' : 'Il tuo appuntamento'} onChiudi={onChiudi}>
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (a.titolo.trim()) void salva((e.nativeEvent as SubmitEvent).submitter ?? undefined)
        }}
      >
        <div className="relative overflow-hidden rounded-3xl p-5" style={{ background: `linear-gradient(150deg, ${chiaro}, ${scuro})`, color: '#fff' }}>
          <span aria-hidden="true" className="absolute -top-16 -right-14 size-52 rounded-full bg-white/12" />
          <span aria-hidden="true" className="absolute -right-24 -bottom-24 size-56 rounded-full bg-white/8" />
          <div className="relative flex items-start justify-between gap-3">
            <p className="text-[15px] leading-snug font-semibold">
              <span className="block first-letter:uppercase">{a.data === oggi ? 'Oggi' : daGiorno(a.data).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              <span className="block opacity-85">{a.ora || 'tutto il giorno'}</span>
            </p>
            <button type="button" aria-expanded={altri} aria-label={`Disegno: ${TIPI_IMPEGNO[tipo].nome}. Cambia`} onClick={() => setAltri(!altri)} className="-mt-1 shrink-0 transition-transform active:scale-90">
              <IconaImpegno key={tipo} tipo={tipo} className="biglietto-icona size-20 drop-shadow-[0_6px_10px_rgb(0_0_0/0.3)]" />
            </button>
          </div>
          <input
            value={a.titolo}
            onChange={(e) => imposta({ titolo: e.target.value })}
            aria-label="Cosa devi fare"
            placeholder="Cosa devi fare?"
            maxLength={80}
            className="relative mt-3 w-full border-b-2 border-white/40 bg-transparent pb-1.5 font-titolo text-[26px] font-extrabold tracking-tight outline-none placeholder:text-white/65 focus:border-white"
          />
        </div>

        {altri && (
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(TIPI_IMPEGNO) as TipoImpegno[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={t === tipo}
                onClick={() => {
                  imposta({ tipo: t })
                  setAltri(false)
                }}
                className={clsx('grid justify-items-center gap-1 rounded-2xl p-2 text-[12px] leading-tight font-semibold text-white transition-transform active:scale-95', t === tipo && 'outline-2 outline-ink')}
                style={{ background: `linear-gradient(150deg, ${TIPI_IMPEGNO[t].colori[0]}, ${TIPI_IMPEGNO[t].colori[1]})` }}
              >
                <IconaImpegno tipo={t} className="size-10" />
                {TIPI_IMPEGNO[t].nome}
              </button>
            ))}
          </div>
        )}

        <Fila titolo="Quando">
          {giorni.map((d) => {
            const x = daGiorno(d)
            const g = gettone(d === a.data)
            return (
              <button key={d} type="button" {...g} onClick={() => imposta({ data: d })} aria-label={x.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} className={clsx(g.className, 'grid min-w-14 justify-items-center rounded-2xl! px-2! py-2')}>
                <span className="text-[12px] opacity-80">{d === oggi ? 'oggi' : x.toLocaleDateString('it-IT', { weekday: 'short' })}</span>
                <span className="font-titolo text-xl leading-tight font-extrabold">{x.getDate()}</span>
                <span className="text-[11px] opacity-80">{x.toLocaleDateString('it-IT', { month: 'short' })}</span>
              </button>
            )
          })}
        </Fila>
        <label className="relative -mt-2 inline-flex min-h-11 items-center gap-2 justify-self-start text-[15px] font-semibold text-acct">
          <CalendarDays className="size-5" aria-hidden="true" /> Un’altra data
          <input type="date" value={a.data} onClick={(e) => e.currentTarget.showPicker?.()} onChange={(e) => e.target.value && imposta({ data: e.target.value })} className="absolute inset-0 size-full opacity-0" />
        </label>

        <Fila titolo="A che ora">
          {ORE.map((o) => (
            <button key={o.nome} type="button" {...gettone((a.ora ?? '') === o.ora)} onClick={() => imposta({ ora: o.ora })}>
              {o.nome}
            </button>
          ))}
          <label {...gettone(!ORE.some((o) => o.ora === (a.ora ?? '')))} aria-pressed={undefined} className={clsx(gettone(!ORE.some((o) => o.ora === (a.ora ?? ''))).className, 'relative inline-flex items-center')}>
            {ORE.some((o) => o.ora === (a.ora ?? '')) ? 'Altra ora' : a.ora}
            <input type="time" aria-label="Altra ora" value={a.ora ?? ''} onClick={(e) => e.currentTarget.showPicker?.()} onChange={(e) => imposta({ ora: e.target.value })} className="absolute inset-0 size-full opacity-0" />
          </label>
        </Fila>

        <Fila titolo="Avvisami">
          {PROMEMORIA.map((p) => (
            <button key={p.nome} type="button" {...gettone(a.promemoria === p.minuti)} onClick={() => imposta({ promemoria: p.minuti })}>
              {CORTI[String(p.minuti)] ?? p.nome}
            </button>
          ))}
        </Fila>

        <Fila titolo="Si ripete">
          {(Object.keys(NOMI_RIPETI) as Ripeti[]).map((r) => (
            <button key={r} type="button" {...gettone(a.ripeti === r)} onClick={() => imposta({ ripeti: r })}>
              {NOMI_RIPETI[r]}
            </button>
          ))}
        </Fila>

        <textarea value={a.nota ?? ''} onChange={(e) => imposta({ nota: e.target.value })} rows={2} aria-label="Note" placeholder="Note, indirizzo, cosa portare…" className="w-full rounded-2xl bg-s2 px-4 py-3" />

        <button type="submit" disabled={!a.titolo.trim()} className="min-h-13 rounded-2xl text-[17px] font-bold text-white transition-[scale,opacity] active:scale-[.98] disabled:opacity-40" style={{ background: `linear-gradient(150deg, ${chiaro}, ${scuro})` }}>
          {nuovo ? 'Aggiungi al calendario' : 'Salva'}
        </button>
        <div className="-mt-2 flex flex-wrap justify-center gap-1">
          <Bottone piccolo variante="trasparente" disabled={!a.titolo.trim()} onClick={alTelefono}>
            <CalendarPlus aria-hidden="true" /> Anche nel calendario del telefono
          </Bottone>
          {!nuovo && (
            <Bottone
              piccolo
              variante="trasparente"
              onClick={async () => {
                if (!confirm(`Eliminare «${a.titolo}»?`)) return
                await eliminaAppuntamento(a.id)
                onChiudi()
              }}
            >
              <Trash2 aria-hidden="true" /> Elimina
            </Bottone>
          )}
        </div>
        <p className="-mt-3 text-center text-[13px] text-mut">Con l’app chiusa l’avviso arriva solo dal calendario del telefono.</p>
      </form>
    </Finestra>
  )
}
