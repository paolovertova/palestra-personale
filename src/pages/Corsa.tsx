import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { FileUp, PersonStanding, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Colonne } from '../components/grafici/Colonne'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Testata, Dato } from '../components/scene/Testata'
import { db, type Corsa as TCorsa, type TipoCorsa } from '../db/db'
import { dataBreve, daGiorno, giorno, leggiPiano, lunediDi, numero, piuGiorni, salvaPiano } from '../lib/allenamento/piano'
import { scambioPerCorsa } from '../lib/allenamento/scambi'
import { AlbumUscite, FotoUscita } from '../components/oggi/Ricordi'
import { fotoDi, rifCorsa, togliFotoDi } from '../lib/diario/ricordi'
import { festeggia } from '../components/ui/Festa'
import { ErroreImport, formatoDurata, formatoRitmo, leggiDurata, leggiFileCorsa, NOMI_CORSA, ritmiDa5k, ritmo, stima5k, zoneCardiache } from '../lib/corsa/corsa'
import { Voto } from '../components/ui/Voto'
import { conVoto } from '../lib/corsa/adattiva'
import { useImpostazioni } from '../store/impostazioni'

const campo = 'min-h-11 w-full rounded-xl border border-line bg-s1 px-3'

export default function Corsa() {
  const [parametri] = useSearchParams()
  const corse = useLiveQuery(() => db.corse.orderBy('data').reverse().toArray(), [])
  const { eta, fcRiposo, fcMassima, livelloMobilita } = useImpostazioni()
  const [messaggio, setMessaggio] = useState('')
  if (!corse) return null

  const importa = async (file: File | undefined) => {
    if (!file) return
    try {
      const c = leggiFileCorsa(await file.text())
      await db.corse.put({ id: `${c.data}-${Date.now().toString(36)}`, ...c, tipo: c.km >= 12 ? 'lunga' : 'facile', fonte: 'file' })
      setMessaggio(`Importata: ${numero(c.km)} km del ${dataBreve(c.data)}.`)
    } catch (e) {
      setMessaggio(e instanceof ErroreImport ? e.message : 'Non sono riuscito a leggere il file.')
    }
  }

  // km per settimana: le ultime 8
  const lun = lunediDi(new Date())
  const settimane = Array.from({ length: 8 }, (_, k) => {
    const da = giorno(piuGiorni(lun, -7 * (7 - k)))
    const a = giorno(piuGiorni(lun, -7 * (7 - k) + 6))
    const km = corse.filter((c) => c.data >= da && c.data <= a).reduce((t, c) => t + c.km, 0)
    return { chiave: da, breve: k === 7 ? 'ora' : `${daGiorno(da).getDate()}/${daGiorno(da).getMonth() + 1}`, etichetta: k === 7 ? 'Questa settimana' : `Dal ${dataBreve(da)}`, valore: km, testo: `${numero(Math.round(km * 10) / 10)} km`, colore: 'var(--corsa)' }
  })
  const recenti = corse.filter((c) => c.data >= giorno(piuGiorni(new Date(), -90)))
  const t5 = stima5k(recenti)
  const zone = zoneCardiache(eta, fcRiposo, fcMassima || undefined)

  return (
    <>
      <Testata scena="corsa" titolo="Corsa">
        <div className="flex gap-8">
          <Dato valore={`${numero(Math.round(settimane[7].valore * 10) / 10)} km`} nome="questa settimana" />
          <Dato valore={`${numero(Math.round(corse.reduce((t, c) => t + c.km, 0) * 10) / 10)} km`} nome={`in tutto, ${corse.length} ${corse.length === 1 ? 'corsa' : 'corse'}`} />
        </div>
      </Testata>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <NuovaCorsa dataIniziale={parametri.get('data') ?? giorno()} tipoIniziale={(parametri.get('tipo') as TipoCorsa | null) ?? 'facile'} />
          <Card>
            <h2 className="text-lg font-bold">Importa da Strava, Garmin o Apple Watch</h2>
            <p className="mt-1 text-[15px] text-mut">
              Esporta la corsa come file <b>GPX</b> o <b>TCX</b> (su Strava: dal computer, «…» sull’attività → Esporta GPX; da Apple Watch con app come HealthFit) e aprilo qui.
            </p>
            <label className={clsx(classiBottone('normale'), 'mt-3 cursor-pointer')}>
              <FileUp aria-hidden="true" /> Scegli il file
              <input type="file" accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" className="sr-only" onChange={(e) => void importa(e.target.files?.[0])} />
            </label>
            {messaggio && (
              <p role="status" className="mt-2 text-[15px] font-semibold">
                {messaggio}
              </p>
            )}
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Stretching</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Link to={`/mobilita/dinamico-${livelloMobilita}`} className="flex items-center gap-3 rounded-xl bg-s2 p-3">
                <PersonStanding className="size-6 text-acct" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] text-mut">Prima di correre</span>
                  <span className="font-semibold">Riscaldamento dinamico</span>
                </span>
              </Link>
              <Link to={`/mobilita/statico-${livelloMobilita}`} className="flex items-center gap-3 rounded-xl bg-s2 p-3">
                <PersonStanding className="size-6 text-acct" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] text-mut">Dopo la corsa</span>
                  <span className="font-semibold">Allungamenti</span>
                </span>
              </Link>
            </div>
          </Card>
        </div>

        <div className="grid content-start gap-4">
          <Card>
            <h2 className="text-lg font-bold">Chilometri per settimana</h2>
            <div className="mt-3">
              <Colonne colore="var(--g-corsa)" barre={settimane} descrizione="Chilometri corsi nelle ultime 8 settimane" />
            </div>
            <p className="mt-3 text-[13px] text-mut">Regola d’oro: aumenta i km di non più del 10% a settimana.</p>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">I tuoi ritmi</h2>
            {t5 ? (
              <>
                <p className="mt-1 text-[15px]">
                  Sui 5 km oggi potresti fare circa <b>{formatoDurata(t5)}</b> ({formatoRitmo(t5 / 5)} /km). Da qui i ritmi per allenarti:
                </p>
                <table className="mt-3 w-full text-[15px]">
                  <tbody>
                    {ritmiDa5k(t5).map((r) => (
                      <tr key={r.nome} className="border-b border-line last:border-0">
                        <th scope="row" className="py-2 text-left font-semibold">
                          {r.nome}
                          <span className="block text-[13px] font-normal text-mut">{r.uso}</span>
                        </th>
                        <td className="py-2 pl-2 text-right whitespace-nowrap tabular-nums">
                          {formatoRitmo(r.ritmo[0])}–{formatoRitmo(r.ritmo[1])} /km
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <p className="mt-1 text-[15px] text-mut">Segna almeno una corsa di 3 km o più: calcolo il tuo tempo sui 5 km e i ritmi giusti per ogni allenamento.</p>
            )}
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Zone del battito</h2>
            <p className="mt-1 text-[13px] text-mut">
              Massimo {zone.massima} battiti{fcMassima ? '' : ' (stimato dall’età)'}.
            </p>
            <table className="mt-2 w-full text-[15px]">
              <tbody>
                {zone.zone.map((z) => (
                  <tr key={z.n} className="border-b border-line last:border-0">
                    <th scope="row" className="relative py-2 pl-4 text-left font-semibold">
                      <span className="absolute inset-y-2.5 left-0 w-1.5 rounded-full" style={{ background: ['#5cc8ff', '#22a97a', '#f5b02e', '#ff8a4c', '#f0564a'][z.n - 1] }} aria-hidden="true" />
                      Z{z.n} {z.nome}
                      <span className="block text-[13px] font-normal text-mut">{z.uso}</span>
                    </th>
                    <td className="py-2 pl-2 text-right whitespace-nowrap tabular-nums">
                      {z.da}–{z.a}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>

      <AlbumUscite />

      <h2 className="mt-8 mb-3 text-2xl font-bold">Le tue corse</h2>
      {corse.length === 0 ? (
        <p className="text-mut">Ancora nessuna corsa.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {corse.map((c) => (
            <RigaCorsa key={c.id} c={c} />
          ))}
        </ul>
      )}
    </>
  )
}

function RigaCorsa({ c }: { c: TCorsa }) {
  const elimina = async () => {
    const foto = (await fotoDi(rifCorsa(c.id))).length
    if (!confirm(foto ? 'Eliminare questa corsa e le sue foto?' : 'Eliminare questa corsa?')) return
    await Promise.all([db.corse.delete(c.id), togliFotoDi(rifCorsa(c.id))])
  }
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-s1 p-3">
      <span className="grid size-14 shrink-0 content-center justify-items-center rounded-2xl bg-corsa-bg text-corsa">
        <b className="font-titolo text-2xl leading-none">{daGiorno(c.data).getDate()}</b>
        <span className="text-[11px]">{daGiorno(c.data).toLocaleDateString('it-IT', { month: 'short' })}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          <span className="font-titolo text-xl font-extrabold">{numero(c.km)} km</span> <span className="text-mut">in {formatoDurata(c.minuti)}</span>
        </span>
        <span className="block text-[13px] text-mut">
          {NOMI_CORSA[c.tipo]} · {formatoRitmo(ritmo(c))} /km{c.fcMedia ? ` · ${c.fcMedia} bpm` : ''}
          {c.voto ? ` · ti sentivi ${c.voto} su 10` : c.sensazione ? ` · ${c.sensazione}` : c.fatica ? ` · fatica ${c.fatica}/10` : ''}
          {c.fonte === 'file' ? ' · da file' : ''}
        </span>
        {c.note && <span className="mt-1 block text-[13px]">📌 {c.note}</span>}
        <FotoUscita rif={rifCorsa(c.id)} data={c.data} className="mt-2" />
      </span>
      <button type="button" aria-label={`Elimina la corsa del ${dataBreve(c.data)}`} onClick={() => void elimina()} className="grid size-11 place-items-center rounded-xl text-mut hover:text-rosso">
        <Trash2 className="size-5" aria-hidden="true" />
      </button>
    </li>
  )
}

function NuovaCorsa({ dataIniziale, tipoIniziale }: { dataIniziale: string; tipoIniziale: TipoCorsa }) {
  const [data, setData] = useState(dataIniziale)
  const [km, setKm] = useState('')
  const [durata, setDurata] = useState('')
  const [tipo, setTipo] = useState<TipoCorsa>(tipoIniziale in NOMI_CORSA ? tipoIniziale : 'facile')
  const [fc, setFc] = useState('')
  const [voto, setVoto] = useState<number | undefined>()
  const [note, setNote] = useState('')
  const [fatto, setFatto] = useState('')
  const [salvata, setSalvata] = useState<{ id: string; data: string } | null>(null)
  const kmN = Number(km.replace(',', '.'))
  const min = leggiDurata(durata)
  const valida = kmN > 0 && kmN < 300 && !!min && min > 0

  const salva = async () => {
    if (!valida || !min) return
    // corsa in un giorno che non era di corsa: l'app scambia da sola con la corsa della settimana non ancora fatta
    const [piano, corse] = await Promise.all([leggiPiano(), db.corse.toArray()])
    const scambiato = scambioPerCorsa(piano, data, corse)
    if (scambiato) await salvaPiano(scambiato)
    const id = `${data}-${Date.now().toString(36)}`
    await db.corse.put({ id, data, km: kmN, minuti: min, tipo, fcMedia: Number(fc) || undefined, ...conVoto(voto), fonte: 'manuale', note: note.trim() || undefined })
    setSalvata({ id, data })
    festeggia(`Corsa fatta! ${numero(kmN)} km 🏃`)
    setFatto(`Salvata: ${numero(kmN)} km a ${formatoRitmo(min / kmN)} /km.${scambiato ? ' Ho spostato la corsa del piano a questo giorno.' : ''} Ora lo stretching!`)
    setKm('')
    setDurata('')
    setFc('')
    setNote('')
    setVoto(undefined)
  }

  return (
    <Card className="border-corsa/50">
      <h2 className="text-lg font-bold">Segna una corsa</h2>
      <form
        className="mt-3 grid grid-cols-2 gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void salva()
        }}
      >
        <label className="grid gap-1">
          <span className="text-sm text-mut">Giorno</span>
          <input type="date" value={data} max={giorno()} onChange={(e) => setData(e.target.value || giorno())} className={campo} />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-mut">Tipo</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoCorsa)} className={campo}>
            {Object.entries(NOMI_CORSA).map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-mut">Chilometri</span>
          <input inputMode="decimal" required value={km} onChange={(e) => setKm(e.target.value)} placeholder="5,2" className={campo} />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-mut">Tempo (min:sec)</span>
          <input inputMode="numeric" required value={durata} onChange={(e) => setDurata(e.target.value)} placeholder="31:40" className={campo} />
        </label>
        <label className="grid gap-1">
          <span className="text-sm text-mut">Battito medio</span>
          <input inputMode="numeric" value={fc} onChange={(e) => setFc(e.target.value.replace(/\D/g, ''))} placeholder="facoltativo" className={campo} />
        </label>
        <div className="grid content-end">
          <p className="text-sm text-mut">Ritmo</p>
          <p className="font-titolo text-2xl font-extrabold tabular-nums">{valida && min ? `${formatoRitmo(min / kmN)} /km` : '–'}</p>
        </div>
        <div className="col-span-2">
          <Voto voto={voto} onVoto={setVoto} nota="Se è da 4 in giù, la prossima corsa lunga non si allunga." />
        </div>
        <label className="col-span-2 grid gap-1">
          <span className="text-sm text-mut">Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="es. gambe pesanti, caldo" className={campo} />
        </label>
        <Bottone type="submit" variante="primario" disabled={!valida} className="col-span-2 bg-corsa text-corsa-ink">
          Salva la corsa
        </Bottone>
        {fatto && (
          <p role="status" className="col-span-2 font-semibold text-corsa">
            {fatto}
          </p>
        )}
        {salvata && <FotoUscita rif={rifCorsa(salvata.id)} data={salvata.data} className="col-span-2" />}
      </form>
    </Card>
  )
}
