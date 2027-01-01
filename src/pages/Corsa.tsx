import { ROSA } from '../app/versione'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, FileUp, PersonStanding } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Colonne } from '../components/grafici/Colonne'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { Testata, Dato } from '../components/scene/Testata'
import { db, type Corsa as TCorsa, type TipoCorsa } from '../db/db'
import { dataBreve, dataLunga, daGiorno, giorno, leggiPiano, lunediDi, numero, piuGiorni, salvaPiano } from '../lib/allenamento/piano'
import { scambioPerCorsa } from '../lib/allenamento/scambi'
import { coloreVoto, Medaglietta } from '../components/oggi/Alba'
import { SchedaCorsa } from '../components/oggi/VotoCorsa'
import { Finestra } from '../components/ui/Finestra'
import { prossimaCorsa, type Prossima } from '../lib/corsa/prossima'
import { AlbumUscite } from '../components/oggi/Ricordi'
import { rifCorsa } from '../lib/diario/ricordi'
import { ErroreImport, formatoDurata, formatoRitmo, leggiDurata, leggiFileCorsa, NOMI_CORSA, ritmiDa5k, ritmo, ritmoTranquillo, stima5k, zoneCardiache } from '../lib/corsa/corsa'
import { useImpostazioni } from '../store/impostazioni'

const campo = 'min-h-11 w-full rounded-xl border border-line bg-s1 px-3'

export default function Corsa() {
  const [parametri, setParametri] = useSearchParams()
  const [segna, setSegna] = useState<Iniziale | null>(() => (parametri.get('data') ? { data: parametri.get('data')!, tipo: (parametri.get('tipo') as TipoCorsa | null) ?? 'facile', km: numero(Number(parametri.get('km'))) } : null))
  const [aperta, setAperta] = useState<{ id: string; nuova: boolean; spostata?: boolean } | null>(null)
  const [quante, setQuante] = useState(6)
  const chiudiScheda = useCallback(() => setAperta(null), [])
  const chiudiSegna = useCallback(() => {
    setSegna(null)
    setParametri({}, { replace: true })
  }, [setParametri])
  const foto = useLiveQuery(() => db.foto.where('tipo').equals('uscita').toArray(), [])
  const piano = useLiveQuery(() => prossimaCorsa(), [])
  const corse = useLiveQuery(() => db.corse.orderBy('data').reverse().toArray(), [])
  const { eta, fcRiposo, fcMassima, livelloMobilita } = useImpostazioni()
  const [messaggio, setMessaggio] = useState('')
  if (!corse || !piano) return null
  const { prossima, testi } = piano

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
  // il tempo sui 5 km si ricava solo da corse tirate: da quelle tranquille verrebbero ritmi troppo lenti
  const t5 = stima5k(recenti.filter((c) => c.tipo === 'gara' || c.tipo === 'tempo'))
  const calmo = ritmoTranquillo(testi, recenti)
  const zone = zoneCardiache(eta, fcRiposo, fcMassima || undefined)

  return (
    <>
      <Testata scena="corsa" titolo="Corsa">
        <div className="flex gap-8">
          <Dato valore={`${numero(Math.round(settimane[7].valore * 10) / 10)} km`} nome="questa settimana" />
          <Dato valore={`${numero(Math.round(corse.reduce((t, c) => t + c.km, 0) * 10) / 10)} km`} nome={`in tutto, ${corse.length} ${corse.length === 1 ? 'corsa' : 'corse'}`} />
        </div>
      </Testata>
      <div className="grid grid-cols-1 content-start gap-4 lg:grid-cols-2">
        <ProssimaCorsa p={prossima} onSegna={() => setSegna(prossima && prossima.data <= giorno() ? { data: prossima.data, tipo: prossima.g.corsa?.tipo ?? 'facile', km: numero(prossima.km) } : { data: giorno(), tipo: 'facile', km: '' })} />
        <Card>
          <h2 className="text-lg font-bold">Chilometri per settimana</h2>
          <div className="mt-3">
            <Colonne colore="var(--g-corsa)" barre={settimane} descrizione="Chilometri corsi nelle ultime 8 settimane" />
          </div>
        </Card>
      </div>

      <AlbumUscite />

      <h2 className="mt-8 mb-3 text-2xl font-bold">Le tue corse</h2>
      {corse.length === 0 ? (
        <p className="text-mut">Ancora nessuna corsa.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {corse.slice(0, quante).map((c) => (
            <CartaCorsa key={c.id} c={c} foto={foto?.find((f) => f.rif === rifCorsa(c.id))?.immagine} onApri={() => setAperta({ id: c.id, nuova: false })} />
          ))}
        </ul>
      )}
      {corse.length > quante && (
        <Bottone className="mt-4" onClick={() => setQuante(quante + 10)}>
          Vedi le altre {corse.length - quante}
        </Bottone>
      )}

      <div className="mt-8 grid gap-2">
        <Apri titolo="Stretching">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { a: 'dinamico', quando: 'Prima di correre', nome: 'Riscaldamento dinamico' },
              { a: 'statico', quando: 'Dopo la corsa', nome: 'Allungamenti' },
              ...(ROSA ? [] : [{ a: 'ginocchia', quando: 'Nei giorni di riposo', nome: 'Ginocchia forti' }]),
            ].map((x) => (
              <Link key={x.a} to={`/mobilita/${x.a}-${livelloMobilita}`} className="flex items-center gap-3 rounded-xl bg-s2 p-3">
                <PersonStanding className="size-6 text-acct" aria-hidden="true" />
                <span>
                  <span className="block text-[13px] text-mut">{x.quando}</span>
                  <span className="font-semibold">{x.nome}</span>
                </span>
              </Link>
            ))}
          </div>
        </Apri>
        <Apri titolo="I tuoi ritmi">
          {!calmo && !t5 ? (
            <p className="text-[15px] text-mut">Segna la prima corsa e ti dico i ritmi giusti.</p>
          ) : (
            <>
              <table className="w-full text-[15px]">
                <tbody>
                  {[...(calmo ? [{ nome: 'Facile e lunga', ritmo: calmo, uso: 'Riesci a parlare mentre corri' }] : []), ...(t5 ? ritmiDa5k(t5).slice(2) : [])].map((r) => (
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
              <p className="mt-2 text-[14px] text-mut">{t5 ? `Tirando, sui 5 km potresti fare circa ${formatoDurata(t5)}.` : 'I ritmi veloci arrivano dopo la prima gara o corsa a ritmo medio: dalle corse tranquille non si possono ricavare bene.'}</p>
            </>
          )}
        </Apri>
        <Apri titolo="Zone del battito">
          <p className="text-[13px] text-mut">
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
        </Apri>
        <Apri titolo="Importa da Strava, Garmin o Apple Watch">
          <p className="text-[15px] text-mut">
            Esporta la corsa come file <b>GPX</b> o <b>TCX</b> (su Strava: dal computer, «…» sull’attività → Esporta GPX; da Apple Watch con app come HealthFit) e aprilo qui.
          </p>
          <label className={clsx(classiBottone('normale'), 'relative mt-3 cursor-pointer')}>
            <FileUp aria-hidden="true" /> Scegli il file
            <input type="file" accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" className="sr-only" onChange={(e) => void importa(e.target.files?.[0])} />
          </label>
          {messaggio && (
            <p role="status" className="mt-2 text-[15px] font-semibold">
              {messaggio}
            </p>
          )}
        </Apri>
      </div>

      {segna && (
        <Finestra titolo="Segna la corsa" onChiudi={chiudiSegna}>
          <NuovaCorsa
            iniziale={segna}
            onSalvata={(id, spostata) => {
              chiudiSegna()
              setAperta({ id, nuova: true, spostata })
            }}
          />
        </Finestra>
      )}
      {aperta && <SchedaCorsa id={aperta.id} nuova={aperta.nuova} spostata={aperta.spostata} onChiudi={chiudiScheda} />}
    </>
  )
}

/** La prossima corsa del piano, in grande, col tasto per segnarla. */
function ProssimaCorsa({ p, onSegna }: { p: Prossima | null; onSegna: () => void }) {
  const oggi = giorno()
  const quando = !p ? '' : p.data === oggi ? 'Oggi' : p.data === giorno(piuGiorni(new Date(), 1)) ? 'Domani' : dataLunga(p.data)
  return (
    <Card className="border-corsa/50">
      {p ? (
        <>
          <p className="text-[15px] font-semibold text-corsa first-letter:uppercase">{quando}</p>
          <h2 className="font-titolo text-[52px] leading-none font-extrabold tracking-tight">
            {numero(p.km)} <span className="text-2xl">km</span>
          </h2>
          <p className="mt-1 text-lg font-bold">{p.g.nome}</p>
          {p.testo && <p className="mt-1 text-[15px] text-mut">{p.testo}</p>}
        </>
      ) : (
        <h2 className="text-lg font-bold">Hai corso?</h2>
      )}
      <Bottone variante="primario" onClick={onSegna} className="mt-4 w-full bg-corsa text-corsa-ink">
        {p?.data === oggi ? 'Segna la corsa' : 'Segna una corsa'}
      </Bottone>
    </Card>
  )
}

/** Una voce chiusa: si apre solo quando serve. */
const Apri = ({ titolo, children }: { titolo: string; children: ReactNode }) => (
  <details className="group rounded-2xl border border-line bg-s1">
    <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2 px-5 py-3 font-semibold [&::-webkit-details-marker]:hidden">
      <span className="flex-1">{titolo}</span>
      <ChevronDown className="size-5 text-mut transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="px-5 pb-5">{children}</div>
  </details>
)

/** Il paesaggio di una corsa senza foto: più il voto è alto, più il sole è su. */
const CieloCorsa = ({ voto = 5 }: { voto?: number }) => (
  <svg viewBox="0 0 390 144" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
    <circle cx="236" cy={112 - voto * 8} r="46" fill="#ffd9a0" opacity=".16" />
    <circle cx="236" cy={112 - voto * 8} r="25" fill="#ffe2b0" opacity=".9" />
    <path d="M90,118 L150,66 184,92 232,48 282,96 326,62 390,104 V144 H90Z" fill="#4a2358" opacity=".75" />
    <path d="M40,132 L120,100 180,120 250,88 310,118 390,92 V144 H40Z" fill="#2c1440" />
    <path d="M150,144 Q250,128 268,117 T300,106" fill="none" stroke="#ffc58a" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" opacity=".8" />
  </svg>
)

/** Una corsa fatta: la tua foto (o il cielo del suo voto) a tutta scheda, coi numeri sopra. */
function CartaCorsa({ c, foto, onApri }: { c: TCorsa; foto?: string; onApri: () => void }) {
  return (
    <li>
      <button type="button" onClick={onApri} className="relative block h-36 w-full overflow-hidden rounded-3xl text-left shadow-card transition-transform active:scale-[.98]" style={{ background: `linear-gradient(120deg, #2a1440, #6b2f63 55%, ${c.voto ? coloreVoto(c.voto) : '#d9704a'})` }}>
        {!foto && <CieloCorsa voto={c.voto} />}
        {foto && <img src={foto} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
        <span className="absolute inset-0" style={{ background: 'linear-gradient(75deg, rgb(12 8 26 / .82), rgb(12 8 26 / .3) 62%, rgb(12 8 26 / .05))' }} />
        <span className="absolute inset-0 flex items-end gap-3 p-4" style={{ color: '#fff' }}>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold opacity-85">
              {dataBreve(c.data)}, {NOMI_CORSA[c.tipo].toLowerCase()}
            </span>
            <span className="block font-titolo text-4xl leading-tight font-extrabold tracking-tight">
              {numero(c.km)} <span className="text-xl">km</span>
            </span>
            <span className="block text-[14px] tabular-nums">
              {formatoDurata(c.minuti)}, {formatoRitmo(ritmo(c))} al km
            </span>
          </span>
          {c.voto ? <Medaglietta voto={c.voto} className="size-16 shrink-0" /> : null}
        </span>
      </button>
    </li>
  )
}

interface Iniziale {
  data: string
  tipo: TipoCorsa
  km: string
}

function NuovaCorsa({ iniziale, onSalvata }: { iniziale: Iniziale; onSalvata: (id: string, spostata: boolean) => void }) {
  const [data, setData] = useState(iniziale.data)
  const [km, setKm] = useState(iniziale.km === '0' ? '' : iniziale.km)
  const [durata, setDurata] = useState('')
  const [tipo, setTipo] = useState<TipoCorsa>(iniziale.tipo in NOMI_CORSA ? iniziale.tipo : 'facile')
  const [fc, setFc] = useState('')
  const [note, setNote] = useState('')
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
    await db.corse.put({ id, data, km: kmN, minuti: min, tipo, fcMedia: Number(fc) || undefined, fonte: 'manuale', note: note.trim() || undefined })
    onSalvata(id, !!scambiato)
  }

  return (
    <form
      className="grid grid-cols-2 gap-3"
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
      <label className="col-span-2 grid gap-1">
        <span className="text-sm text-mut">Note</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="es. gambe pesanti, caldo" className={campo} />
      </label>
      <Bottone type="submit" variante="primario" disabled={!valida} className="col-span-2 bg-corsa text-corsa-ink">
        Salva la corsa
      </Bottone>
    </form>
  )
}
