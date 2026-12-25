import { useLiveQuery } from 'dexie-react-hooks'
import { Bell, CalendarPlus, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Giornata } from '../components/calendario/Giornata'
import { Mese } from '../components/calendario/Mese'
import { RigaAppuntamento } from '../components/calendario/RigaAppuntamento'
import { chiediPermessoNotifiche, notificheConcesse } from '../components/oggi/Promemoria'
import { IconaGiorno } from '../components/scene/Icone'
import { Testata } from '../components/scene/Testata'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Conta } from '../components/ui/Conta'
import { scoppio } from '../components/ui/Festa'
import { Finestra } from '../components/ui/Finestra'
import { daGiorno, dataLunga, giorno, piuGiorni } from '../lib/allenamento/piano'
import { caricaDati } from '../lib/coach/dati'
import {
  cadeIl,
  delGiorno,
  eliminaAppuntamento,
  fileIcs,
  leggiAppuntamenti,
  NOMI_RIPETI,
  nuovoIdAppuntamento,
  PROMEMORIA,
  prossimi,
  salvaAppuntamento,
  type Appuntamento,
  type Ripeti,
} from '../lib/diario/calendario'
import { tutteLeStelle } from '../lib/diario/stelle'
import { contaMese, giorniDelMese, giornoMese, primoGiorno } from '../lib/diario/mese'

const campo = 'min-h-11 w-full min-w-0 rounded-xl border border-line bg-s2 px-3'
const primoDel = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)

/** Il calendario: ogni giorno col disegno del suo allenamento, e gli appuntamenti. */
export default function Calendario() {
  const oggi = giorno()
  const [scelto, setScelto] = useState(oggi)
  const [mese, setMese] = useState(() => primoDel(new Date()))
  const [verso, setVerso] = useState(0)
  const [modifica, setModifica] = useState<Appuntamento | null>(null)
  const [notifiche, setNotifiche] = useState(notificheConcesse())
  const tutti = useLiveQuery(leggiAppuntamenti, [])
  const stelle = useLiveQuery(tutteLeStelle, [])
  const d = useLiveQuery(() => caricaDati(), [])
  if (!d || !tutti) return null

  const { vuoti, giorni } = giorniDelMese(d, mese.getFullYear(), mese.getMonth())
  const conto = contaMese(giorni, primoGiorno(d))
  const quiOggi = giorni.some((x) => x.data === oggi)
  const vaiA = (nuovo: Date) => {
    setVerso(nuovo > mese ? 1 : -1)
    setMese(nuovo)
    // il giorno aperto sotto è sempre nel mese che guardi
    setScelto(giorno(nuovo).slice(0, 7) === oggi.slice(0, 7) ? oggi : giorno(nuovo))
  }
  const cambiaMese = (n: number) => vaiA(new Date(mese.getFullYear(), mese.getMonth() + n, 1))
  const nuovo = () => setModifica({ id: nuovoIdAppuntamento(), data: scelto, titolo: '', promemoria: 60, ripeti: 'no', ora: '' })
  const inArrivo = prossimi(tutti, giorno(piuGiorni(daGiorno(oggi), 1)), 30).slice(0, 4)
  const nome = mese.toLocaleDateString('it-IT', { month: 'long' })
  const freccia = 'grid size-11 place-items-center rounded-full bg-white/14 text-white transition-[scale,background-color] active:scale-90 hover:bg-white/22'

  return (
    <>
      <Testata scena="stagione" mese={mese.getMonth()} titolo={nome.charAt(0).toUpperCase() + nome.slice(1)} sottotitolo={String(mese.getFullYear())}>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Mese prima" className={freccia} onClick={() => cambiaMese(-1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button type="button" aria-label="Mese dopo" className={freccia} onClick={() => cambiaMese(1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
          {!quiOggi && (
            <button type="button" className="min-h-11 rounded-full bg-white/14 px-4 font-semibold text-white" onClick={() => vaiA(primoDel(new Date()))}>
              Torna a oggi
            </button>
          )}
          <Bottone variante="primario" className="ml-auto rounded-full! sm:ml-0" onClick={nuovo}>
            <Plus aria-hidden="true" /> Nuovo
          </Bottone>
        </div>
      </Testata>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* sul telefono: mese, giorno scelto, avvisi, in arrivo. Su schermi larghi: due colonne */}
        <div className="contents gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)]">
          <Card className="px-3 pt-4 pb-4 sm:px-5">
            <Mese giorni={giorni} vuoti={vuoti} oggi={oggi} scelto={scelto} verso={verso} impegni={(x) => tutti.filter((a) => cadeIl(a, x)).length} stelle={(x) => stelle?.[x]?.length ?? 0} onScegli={setScelto} onMese={cambiaMese} />
            <div className="mt-4 flex items-end justify-between gap-3 px-1.5">
              <p>
                <span className="block font-titolo text-4xl leading-none font-extrabold tracking-tight tabular-nums">
                  <Conta testo={String(conto.fatti)} />
                  <span className="text-lg font-semibold text-mut"> di {conto.previsti}</span>
                </span>
                <span className="mt-1.5 block text-[14px] text-mut">allenamenti fatti</span>
              </p>
              <ul className="flex gap-4">
                {(['palestra', 'corsa', 'mobilita'] as const).map((t) => (
                  <li key={t} className="grid justify-items-center gap-1.5">
                    <IconaGiorno tipo={t} className="h-6" />
                    <span className="font-titolo text-lg leading-none font-bold tabular-nums">
                      <span className="sr-only">{{ palestra: 'Palestra', corsa: 'Corsa', mobilita: 'Mobilità' }[t]}: </span>
                      {conto[t]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-1.5 mt-3 h-2 overflow-hidden rounded-full bg-s3" aria-hidden="true">
              <div className="h-full rounded-full bg-[var(--g-costanza)] transition-[width] duration-700" style={{ width: `${Math.min(100, (conto.fatti / Math.max(1, conto.previsti)) * 100)}%` }} />
            </div>
          </Card>
          {inArrivo.length > 0 && (
            <Card className="order-last lg:order-none">
              <h2 className="mb-3 text-lg font-bold">In arrivo</h2>
              <ul className="grid gap-2">
                {inArrivo.map(([x, a]) => (
                  <RigaAppuntamento key={`${a.id}@${x}`} a={a} quando={dataLunga(x)} onModifica={() => setModifica(a)} />
                ))}
              </ul>
            </Card>
          )}
        </div>
        <div className="contents gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)]">
          <Giornata key={scelto} x={giornoMese(d, scelto)} d={d} oggi={oggi} impegni={delGiorno(tutti, scelto)} onNuovo={nuovo} onModifica={setModifica} />
          {!notifiche && 'Notification' in window && (
            <Card className="flex flex-wrap items-center gap-3 py-4">
              <Bell className="size-5 text-acct" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-[15px]">Vuoi gli avvisi dei promemoria mentre l’app è aperta?</p>
              <Bottone piccolo onClick={() => void chiediPermessoNotifiche().then(setNotifiche)}>
                Attiva gli avvisi
              </Bottone>
            </Card>
          )}
        </div>
      </div>
      {modifica && <Modulo iniziale={modifica} nuovo={!tutti.some((a) => a.id === modifica.id)} onChiudi={() => setModifica(null)} />}
    </>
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
        <p className="text-[13px] text-mut">Quando l’hai fatto tocca la stella: diventa una stella di quel giorno. I promemoria arrivano mentre l’app è aperta. Per l’avviso anche ad app chiusa, mettilo nel calendario del telefono.</p>
      </form>
    </Finestra>
  )
}
