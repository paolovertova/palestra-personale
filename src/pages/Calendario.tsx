import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Bell, BellOff, CalendarPlus, ChevronLeft, ChevronRight, Pencil, Plus, Repeat, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { scoppio } from '../components/ui/Festa'
import { Finestra } from '../components/ui/Finestra'
import { Testata } from '../components/scene/Testata'
import { daGiorno, dataLunga, giorno, giornoSettimana, NOMI_GIORNI } from '../lib/allenamento/piano'
import {
  cadeIl,
  delGiorno,
  eliminaAppuntamento,
  fileIcs,
  leggiAppuntamenti,
  NOMI_RIPETI,
  nuovoIdAppuntamento,
  PROMEMORIA,
  salvaAppuntamento,
  type Appuntamento,
  type Ripeti,
} from '../lib/diario/calendario'
import { festaDi } from '../lib/diario/feste'
import { chiediPermessoNotifiche, notificheConcesse } from '../components/oggi/Promemoria'

const campo = 'min-h-11 w-full min-w-0 rounded-xl border border-line bg-s2 px-3'

/** Calendario con appuntamenti e promemoria. */
export default function Calendario() {
  const oggi = giorno()
  const [scelto, setScelto] = useState(oggi)
  const [mese, setMese] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [modifica, setModifica] = useState<Appuntamento | null>(null)
  const [notifiche, setNotifiche] = useState(notificheConcesse())
  const tutti = useLiveQuery(leggiAppuntamenti, [])

  // la griglia del mese: parte dal lunedì
  const primo = new Date(mese)
  const vuoti = giornoSettimana(primo)
  const nGiorni = new Date(mese.getFullYear(), mese.getMonth() + 1, 0).getDate()
  const celle = [...Array.from({ length: vuoti }, () => null), ...Array.from({ length: nGiorni }, (_, i) => giorno(new Date(mese.getFullYear(), mese.getMonth(), i + 1)))]
  const delScelto = tutti ? delGiorno(tutti, scelto) : []
  const cambiaMese = (n: number) => setMese(new Date(mese.getFullYear(), mese.getMonth() + n, 1))

  return (
    <>
      <Testata
        scena="stagione"
        mese={mese.getMonth()}
        titolo="Calendario"
        sottotitolo="Appuntamenti e promemoria."
        azioni={
          <Bottone variante="primario" onClick={() => setModifica({ id: nuovoIdAppuntamento(), data: scelto, titolo: '', promemoria: 60, ripeti: 'no', ora: '' })}>
            <Plus aria-hidden="true" /> Nuovo
          </Bottone>
        }
      />
      {!notifiche && 'Notification' in window && (
        <Card className="mb-4 flex flex-wrap items-center gap-3 py-4">
          <Bell className="size-5 text-acct" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-[15px]">Vuoi gli avvisi dei promemoria mentre l’app è aperta?</p>
          <Bottone piccolo onClick={() => void chiediPermessoNotifiche().then(setNotifiche)}>
            Attiva gli avvisi
          </Bottone>
        </Card>
      )}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <Bottone piccolo variante="trasparente" aria-label="Mese prima" onClick={() => cambiaMese(-1)}>
              <ChevronLeft aria-hidden="true" />
            </Bottone>
            <h2 className="text-lg font-bold first-letter:uppercase" aria-live="polite">
              {mese.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}
            </h2>
            <Bottone piccolo variante="trasparente" aria-label="Mese dopo" onClick={() => cambiaMese(1)}>
              <ChevronRight aria-hidden="true" />
            </Bottone>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {NOMI_GIORNI.map((g) => (
              <span key={g} className="pb-1 text-[12px] text-mut" aria-hidden="true">
                {g.slice(0, 3)}
              </span>
            ))}
            {celle.map((d, i) =>
              d === null ? (
                <span key={`v${i}`} />
              ) : (
                <button
                  key={d}
                  type="button"
                  aria-pressed={scelto === d}
                  aria-label={`${dataLunga(d)}${festaDi(d) ? `, ${festaDi(d)!.nome}` : ''}${tutti?.some((a) => cadeIl(a, d)) ? ', con appuntamenti' : ''}`}
                  onClick={() => setScelto(d)}
                  className={clsx(
                    'relative grid min-h-11 place-items-center rounded-xl text-[15px] tabular-nums',
                    scelto === d ? 'bg-acc font-bold text-acc-ink' : d === oggi ? 'bg-s2 font-bold ring-2 ring-acc/50' : 'hover:bg-s2',
                  )}
                >
                  {festaDi(d) && <span className="absolute -top-1 -right-0.5 text-sm leading-none" aria-hidden="true">{festaDi(d)!.emoji}</span>}
                  <span>{daGiorno(d).getDate()}</span>
                  <span className={clsx('-mt-1.5 size-1.5 rounded-full', tutti?.some((a) => cadeIl(a, d)) ? (scelto === d ? 'bg-acc-ink' : 'bg-acct') : 'bg-transparent')} aria-hidden="true" />
                </button>
              ),
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-bold first-letter:uppercase">{scelto === oggi ? 'Oggi' : dataLunga(scelto)}{festaDi(scelto) && ` · ${festaDi(scelto)!.nome} ${festaDi(scelto)!.emoji}`}</h2>
          {delScelto.length === 0 ? (
            <p className="text-mut">Niente in programma.</p>
          ) : (
            <ul className="grid gap-2">
              {delScelto.map((a) => (
                <RigaAppuntamento key={a.id} a={a} onModifica={() => setModifica(a)} />
              ))}
            </ul>
          )}
          <Bottone className="mt-3" onClick={() => setModifica({ id: nuovoIdAppuntamento(), data: scelto, titolo: '', promemoria: 60, ripeti: 'no', ora: '' })}>
            <Plus aria-hidden="true" /> Aggiungi in questo giorno
          </Bottone>
        </Card>
      </div>
      {modifica && <Modulo iniziale={modifica} nuovo={!tutti?.some((a) => a.id === modifica.id)} onChiudi={() => setModifica(null)} />}
    </>
  )
}

/** Un appuntamento nell'elenco (anche nella pagina Oggi). */
export function RigaAppuntamento({ a, onModifica, quando }: { a: Appuntamento; onModifica?: () => void; quando?: string }) {
  const promemoria = PROMEMORIA.find((p) => p.minuti === a.promemoria)
  return (
    <li className="flex items-start gap-3 rounded-xl bg-s2 p-3">
      <span className="w-14 shrink-0 pt-0.5 font-titolo font-bold tabular-nums">{a.ora || 'Tutto il giorno'}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{a.titolo}</span>
        {quando && <span className="block text-[13px] text-mut">{quando}</span>}
        {a.nota && <span className="block text-[14px] whitespace-pre-line text-mut">{a.nota}</span>}
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-mut">
          <span className="inline-flex items-center gap-1">
            {a.promemoria === null ? <BellOff className="size-3.5" aria-hidden="true" /> : <Bell className="size-3.5" aria-hidden="true" />}
            {promemoria?.nome ?? 'Nessun promemoria'}
          </span>
          {a.ripeti !== 'no' && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3.5" aria-hidden="true" /> {NOMI_RIPETI[a.ripeti]}
            </span>
          )}
        </span>
      </span>
      {onModifica && (
        <Bottone piccolo variante="trasparente" aria-label={`Modifica ${a.titolo}`} onClick={onModifica}>
          <Pencil aria-hidden="true" />
        </Bottone>
      )}
    </li>
  )
}

function Modulo({ iniziale, nuovo, onChiudi }: { iniziale: Appuntamento; nuovo: boolean; onChiudi: () => void }) {
  const [a, setA] = useState(iniziale)
  const imposta = (x: Partial<Appuntamento>) => setA((v) => ({ ...v, ...x }))
  const pulito = (): Appuntamento => ({ ...a, titolo: a.titolo.trim(), nota: a.nota?.trim() || undefined, ora: a.ora || undefined })
  const salva = async () => {
    await salvaAppuntamento(pulito())
    scoppio('📅')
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
  return (
    <Finestra titolo={nuovo ? 'Nuovo appuntamento' : 'Modifica appuntamento'} onChiudi={onChiudi}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (a.titolo.trim()) void salva()
        }}
      >
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Cosa</span>
          <input value={a.titolo} onChange={(e) => imposta({ titolo: e.target.value })} placeholder="es. Visita dal medico" className={campo} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Giorno</span>
            <input type="date" value={a.data} onChange={(e) => e.target.value && imposta({ data: e.target.value })} className={campo} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold">Ora (se c’è)</span>
            <input type="time" value={a.ora ?? ''} onChange={(e) => imposta({ ora: e.target.value })} className={campo} />
          </label>
        </div>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Promemoria</span>
          <select value={a.promemoria === null ? 'no' : String(a.promemoria)} onChange={(e) => imposta({ promemoria: e.target.value === 'no' ? null : Number(e.target.value) })} className={campo}>
            {PROMEMORIA.map((p) => (
              <option key={p.nome} value={p.minuti === null ? 'no' : String(p.minuti)}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Si ripete</span>
          <select value={a.ripeti} onChange={(e) => imposta({ ripeti: e.target.value as Ripeti })} className={campo}>
            {(Object.keys(NOMI_RIPETI) as Ripeti[]).map((r) => (
              <option key={r} value={r}>
                {NOMI_RIPETI[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold">Note</span>
          <textarea value={a.nota ?? ''} onChange={(e) => imposta({ nota: e.target.value })} rows={2} className={`${campo} py-2`} />
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          <Bottone type="submit" variante="primario" disabled={!a.titolo.trim()}>
            Salva
          </Bottone>
          <Bottone disabled={!a.titolo.trim()} onClick={alTelefono}>
            <CalendarPlus aria-hidden="true" /> Metti nel calendario del telefono
          </Bottone>
          {!nuovo && (
            <Bottone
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
        <p className="text-[13px] text-mut">I promemoria arrivano mentre l’app è aperta. Per l’avviso anche ad app chiusa, mettilo nel calendario del telefono.</p>
      </form>
    </Finestra>
  )
}
