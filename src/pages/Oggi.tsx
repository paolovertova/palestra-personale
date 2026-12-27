import { cassetto, ROSA } from '../app/versione'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeftRight, Bike, CalendarDays, Check, ChevronRight, Flame, Moon, PersonStanding, Pill, Play, TriangleAlert, Plus, Undo2, Utensils, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Bilanciere, IconaGiorno, IconaMedicina } from '../components/scene/Icone'
import { Disegno, momentoDi } from '../components/scene/Scene'
import { Testata } from '../components/scene/Testata'
import { FotoOFigura } from '../components/figure/Figura'
import { CheckIn } from '../components/oggi/CheckIn'
import { TastoCamminata } from '../components/oggi/Camminata'
import { GiornataMalato, TastoMalato } from '../components/oggi/Malato'
import { Obiettivi } from '../components/oggi/Obiettivi'
import { leggiAppuntamenti, prossimi } from '../lib/diario/calendario'
import { festaDi } from '../lib/diario/feste'
import { fraseDelGiorno } from '../lib/diario/frasi'
import { RigaAppuntamento } from '../components/calendario/RigaAppuntamento'
import { PannelloBackup } from '../components/cloud/PannelloBackup'
import { MieiProgressi } from '../components/grafici/Andamento'
import { ListaIntegratori } from '../components/oggi/ListaIntegratori'
import { ListaPasti } from '../components/cibo/ListaPasti'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Finestra } from '../components/ui/Finestra'
import { Card } from '../components/ui/Card'
import { Piega } from '../components/ui/Piega'
import { CartolinaPronta } from '../components/cartolina/Cartolina'
import { Rientro } from '../components/oggi/Rientro'
import { integratoriCompleti } from '../lib/diario/obiettivi'
import { pianoRispettato } from '../lib/diario/pianoCibo'
import { scoppio } from '../components/ui/Festa'
import { db, type Sensazione } from '../db/db'
import { consiglioCarico, serieLavoro } from '../lib/allenamento/calcoli'
import { avvisoDolore, corsaDelProgramma, impostaLeggera, leggiProgramma } from '../lib/allenamento/oggi'
import {
  conAggiunta,
  conCambio,
  daGiorno,
  eMalato,
  dataLunga,
  fonteDelGiorno,
  giorno,
  giornoDelPiano,
  giornoSettimana,
  leggiPiano,
  lunediDi,
  NOMI_GIORNI,
  numero,
  pausaDi,
  pianoVuoto,
  piuGiorni,
  RIPOSO,
  salvaPiano,
  scambia,
  type GiornoPiano,
  type Piano,
  type VocePiano,
} from '../lib/allenamento/piano'
import { fattoIl, serieDiGiorni } from '../lib/coach/analisi'
import { caricaDati, leggiMobilita } from '../lib/coach/dati'
import { formatoRitmo, NOMI_CORSA, ritmo } from '../lib/corsa/corsa'
import { leggiAlleggerito, leggiLeggeri, senzaLeggeri } from '../lib/allenamento/scarico'
import { Invito } from '../components/obiettivi/Invito'
import { Stelle } from '../components/oggi/Stelle'
import { Benvenuto } from '../components/oggi/Benvenuto'
import { Scarico } from '../components/oggi/Scarico'
import { FATICA_DI, kmDiOggi, leggiKmScelti, MINIMO, PASSO, salvaKmScelti, sensazioneDi } from '../lib/corsa/adattiva'
import { cercaEsercizi, trovaEsercizio } from '../lib/esercizi/catalogo'
import { dopoStessoGruppo } from '../lib/allenamento/aggiunte'
import { leggiCyclette, minutiCyclette, segnaCyclette } from '../lib/allenamento/cyclette'
import { durataRoutine, routinePronte, trovaMovimento } from '../lib/mobilita/movimenti'
import { tutteLeRoutine } from '../lib/mobilita/routine'
import { useImpostazioni } from '../store/impostazioni'

const maiuscola = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

const COLORE_TIPO = {
  palestra: 'bg-acc',
  corsa: 'bg-corsa',
  mobilita: 'bg-[#a78bfa]',
  riposo: 'bg-s3',
}

export default function Oggi() {
  const nome = useImpostazioni((s) => s.nome)
  const oggi = giorno()
  const [scelto, setScelto] = useState(oggi)
  const lun = lunediDi(new Date())
  const settimana = Array.from({ length: 7 }, (_, i) => giorno(piuGiorni(lun, i)))

  const dati = useLiveQuery(async () => {
    const d = await caricaDati()
    return {
      d,
      serie: serieDiGiorni(d),
    }
  }, [])
  const impegni = useLiveQuery(async () => prossimi(await leggiAppuntamenti(), oggi, 2), [oggi])
  const caricato = useLiveQuery(async () => ({ b: await db.benessere.get(oggi) }), [oggi])
  const malato = !!dati && eMalato(dati.d.piano, oggi)
  const integratori = dati ? integratoriCompleti(dati.d, oggi) : { presi: 0, totale: 0 }
  const integratoriFatti = integratori.totale > 0 && integratori.presi >= integratori.totale
  const cibo = dati ? pianoRispettato(dati.d.pianoCibo, dati.d.ciboFatti, oggi) : null
  const ciboFatto = !!cibo && cibo.fatti >= cibo.totale
  const ora = new Date().getHours()
  const saluto = ora < 12 ? 'Buongiorno' : ora < 18 ? 'Buon pomeriggio' : 'Buonasera'

  return (
    <>
      <Testata scena="cielo" momento={momentoDi(ora)} mese={new Date().getMonth()} titolo={`${saluto}${nome || !ROSA ? `, ${nome || 'atleta'}` : ''}`} sottotitolo={maiuscola(dataLunga(oggi))}>
        <p className="max-w-xl text-[16px] font-medium">«{fraseDelGiorno(oggi)}»</p>
        {!!dati?.serie && (
          <p className="inline-flex min-h-10 items-center gap-2 self-start rounded-full bg-white/12 px-3.5 font-semibold">
            <Flame className="size-5 fill-[#ff8a4c] text-[#ffb070]" aria-hidden="true" />
            {dati.serie} {dati.serie === 1 ? 'giorno' : 'giorni'} di fila
          </p>
        )}
      </Testata>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        {ROSA && dati && pianoVuoto(dati.d.piano) && <Benvenuto />}
        {!ROSA && dati && dati.d.sedute.length === 0 && (
          <Card className="border-[#ffcf5a]/50!">
            <h2 className="text-lg font-bold">Qui mancano i tuoi allenamenti</h2>
            <p className="mt-1.5 mb-4 text-[15px] text-mut">
              Questa app è come nuova. Se hai ancora l’icona vecchia non cancellarla: aprila, vai in Impostazioni, Dati, premi Esporta e salva il file. Poi torna qui e importalo.
            </p>
            <PannelloBackup soloImporta />
          </Card>
        )}
        {dati && <CartolinaPronta d={dati.d} />}
        {malato && dati && <Obiettivi d={dati.d} />}
        {dati && (
          <div role="group" aria-label="Giorni della settimana" className="grid grid-cols-7 gap-1.5 pt-1 pb-2">
            {settimana.map((data, i) => {
              const g = giornoDelPiano(dati.d.piano, data)
              const f = fattoIl(dati.d, data)
              const festa = festaDi(data)
              return (
                <button
                  key={data}
                  type="button"
                  aria-pressed={scelto === data}
                  aria-label={`${NOMI_GIORNI[i]} ${daGiorno(data).getDate()}: ${g.nome}${festa ? `, ${festa.nome}` : ''}${f.fatto ? ', fatto' : ''}`}
                  onClick={() => setScelto(data)}
                  className={clsx(
                    'relative grid min-h-16 justify-items-center gap-0.5 rounded-2xl border px-0.5 py-2 text-[12px]',
                    scelto === data ? 'border-acc bg-s2' : 'border-line bg-s1',
                  )}
                >
                  {festa && <span className="absolute -top-2 -right-1 text-base leading-none" aria-hidden="true">{festa.emoji}</span>}
                  <span className={data === oggi ? 'font-bold text-acct' : 'text-mut'}>{data === oggi ? 'oggi' : NOMI_GIORNI[i].slice(0, 3)}</span>
                  <b className="font-titolo text-lg leading-none">{daGiorno(data).getDate()}</b>
                  {eMalato(dati.d.piano, data) ? <IconaMedicina className="mt-1 h-5" /> : <IconaGiorno tipo={g.tipo} viva={data === oggi} className="mt-1 h-5" />}
                  {f.fatto && g.tipo !== 'riposo' && (
                    <span className="absolute -bottom-1.5 grid size-4.5 place-items-center rounded-full bg-[var(--g-costanza)] text-white ring-2 ring-bg" aria-hidden="true">
                      <Check className="size-3" strokeWidth={4} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {dati && <Giorno data={scelto} g={giornoDelPiano(dati.d.piano, scelto)} piano={dati.d.piano} settimana={settimana} />}
        {impegni && impegni.length > 0 && (
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <CalendarDays className="size-5 text-acct" aria-hidden="true" /> Oggi e domani
              </h2>
              <Link to="/calendario" className="text-sm font-semibold text-acct">
                Calendario
              </Link>
            </div>
            <ul className="grid gap-2">
              {impegni.map(([d, a]) => (
                <RigaAppuntamento key={`${a.id}@${d}`} a={a} data={d} quando={d === oggi ? 'Oggi' : 'Domani'} />
              ))}
            </ul>
          </Card>
        )}
        {caricato && <CheckIn key={caricato.b ? 'salvato' : 'nuovo'} data={oggi} attuale={caricato.b} />}
        <div className="flex flex-wrap gap-2">
          <TastoCamminata data={oggi} />
          {dati && !malato && <TastoMalato data={oggi} malato={false} />}
        </div>
        {dati && (
          <Piega titolo="Integratori di oggi" icona={<Pill className="size-5 text-acct" aria-hidden="true" />} stato={integratori.totale ? (integratoriFatti ? 'Tutti presi' : `${integratori.presi} di ${integratori.totale}`) : ''} fatto={integratoriFatti}>
            <ListaIntegratori data={oggi} compatta />
            <Link to="/integratori" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-acct">
              Tutti gli integratori
            </Link>
          </Piega>
        )}
        {dati && (
          <Piega titolo="Piano alimentare" icona={<Utensils className="size-5 text-acct" aria-hidden="true" />} stato={cibo ? (ciboFatto ? 'Rispettato' : `${cibo.fatti} di ${cibo.totale}`) : ''} fatto={ciboFatto}>
            <ListaPasti data={oggi} compatta />
          </Piega>
        )}
        <Stelle data={oggi} />
        {dati && !malato && <Obiettivi d={dati.d} />}
        {dati && <MieiProgressi d={dati.d} />}
        {!ROSA && dati && <Invito d={dati.d} />}
        <Scarico data={scelto} />
      </div>
    </>
  )
}

function Giorno({ data, g, piano, settimana }: { data: string; g: GiornoPiano; piano: Piano; settimana: string[] }) {
  const [cambia, setCambia] = useState(false)
  const titolo = data === giorno() ? 'Oggi' : NOMI_GIORNI[giornoSettimana(daGiorno(data))]
  const fonte = fonteDelGiorno(piano, data)
  const pausa = pausaDi(piano, data)
  const festa = festaDi(data)
  const spostato = fonte !== giornoSettimana(daGiorno(data))
  if (eMalato(piano, data))
    return (
      <section aria-labelledby="titolo-giorno" className="min-w-0">
        <h2 id="titolo-giorno" className={clsx('text-2xl font-bold', data === giorno() ? 'sr-only' : 'mb-3')}>
          {titolo}: {g.nome}
        </h2>
        {data !== giorno() && <GiornataMalato data={data} />}
      </section>
    )
  return (
    <section aria-labelledby="titolo-giorno" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="titolo-giorno" className="text-2xl font-bold">
          {titolo}: {g.nome}
          {festa && <span aria-hidden="true"> {festa.emoji}</span>}
        </h2>
        <button type="button" onClick={() => setCambia(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-acct">
          <ArrowLeftRight className="size-4" aria-hidden="true" /> Altre scelte
        </button>
      </div>
      {spostato && (
        <p className="-mt-1 mb-3 text-sm text-mut">
          {pausa ? 'Pausa' : 'Spostato'} solo per questa data
          {fonte !== RIPOSO ? ` (nel piano è di ${NOMI_GIORNI[fonte].toLowerCase()})` : ''}.{' '}
          <button type="button" className="font-semibold text-acct underline" onClick={() => void salvaConAnnulla(piano, conCambio(piano, { [data]: null }))}>
            Rimetti come da piano
          </button>
        </p>
      )}
      <Annulla piano={piano} />
      {cambia && <CambiaGiorno data={data} piano={piano} settimana={settimana} onChiudi={() => setCambia(false)} />}
      {g.tipo === 'palestra' && <Riserva data={data} piano={piano} />}
      {g.tipo === 'palestra' && <GiornoPalestra data={data} g={g} />}
      {g.tipo === 'palestra' && <AggiuntaDelGiorno data={data} piano={piano} />}
      {g.tipo === 'corsa' && <GiornoCorsa data={data} g={g} />}
      {g.tipo === 'mobilita' && <GiornoMobilita g={g} />}
      {g.tipo === 'riposo' && (
        <Card className="overflow-hidden p-0!">
          <Disegno scena="riposo" className="block aspect-[390/190] w-full sm:aspect-[390/120]" />
          <div className="flex items-start gap-3 p-5">
          {pausa ? <span className="shrink-0 text-4xl leading-none" aria-hidden="true">{festa?.emoji ?? '🎉'}</span> : <Moon className="mt-0.5 size-6 shrink-0 text-acct" aria-hidden="true" />}
          <div>
            <p className="font-semibold">{pausa ? `${pausa}${festa ? ` · ${festa.nome}` : ''}` : 'Giorno di riposo'}</p>
            <p className="mt-1 text-[15px] text-mut">{pausa ? 'Niente allenamento oggi: goditi le feste, non conta come giorno saltato.' : 'Recuperare fa parte dell’allenamento. Se ti va: una camminata di 20 minuti o 10 minuti di mobilità.'}</p>
            <Link to="/mobilita" className={clsx(classiBottone('normale', true), 'mt-3')}>
              <PersonStanding aria-hidden="true" /> Mobilità leggera
            </Link>
          </div>
          </div>
        </Card>
      )}
      <ScambioVeloce data={data} piano={piano} settimana={settimana} />
    </section>
  )
}

/** «Aggiungi un esercizio solo per oggi»: in fondo al giorno, senza toccare il piano delle altre settimane. */
function AggiuntaDelGiorno({ data, piano }: { data: string; piano: Piano }) {
  const [aperta, setAperta] = useState(false)
  const [cerca, setCerca] = useState('')
  const [scelto, setScelto] = useState<string | null>(null)
  const [voce, setVoce] = useState({ serie: 3, rip: 10, kg: 0 })
  const aggiunte = piano.aggiunte?.[data] ?? []
  const trovati = cercaEsercizi(cerca).slice(0, 8)
  const es = scelto ? trovaEsercizio(scelto) : undefined
  const chiudi = () => {
    setAperta(false)
    setScelto(null)
    setCerca('')
  }
  return (
    <>
      <button type="button" onClick={() => setAperta(true)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-line px-4 text-sm font-semibold text-acct hover:bg-s2">
        <Plus className="size-4" aria-hidden="true" /> Aggiungi un esercizio solo per oggi
      </button>
      {aperta && (
        <Finestra titolo="Esercizio in più, solo per questa data" onChiudi={chiudi}>
          {aggiunte.length > 0 && (
            <ul className="mb-4 grid gap-2">
              {aggiunte.map((v, k) => (
                <li key={k} className="flex items-center gap-2 rounded-xl bg-s2 p-2.5">
                  <span className="min-w-0 flex-1">
                    <b className="font-semibold">{trovaEsercizio(v.esercizio)?.nome ?? v.esercizio}</b>
                    <span className="block text-sm text-mut">
                      {v.serie}×{v.rip}
                      {v.kg ? ` · ${numero(v.kg)} kg` : ''}
                    </span>
                  </span>
                  <button type="button" aria-label="Togli" onClick={() => void salvaPiano(conAggiunta(piano, data, null, k))} className="grid size-10 place-items-center rounded-xl text-rosso hover:bg-s3">
                    <X className="size-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!es ? (
            <>
              <label className="grid gap-1.5">
                <span className="text-sm font-semibold">Cerca l’esercizio</span>
                <input value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder="es. squat, curl…" className="min-h-11 rounded-xl border border-line bg-s1 px-3" />
              </label>
              <ul className="mt-2 grid gap-1.5">
                {trovati.map((x) => (
                  <li key={x.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setScelto(x.id)
                        setVoce({ serie: 3, rip: 10, kg: x.kgIniziale })
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl bg-s2 p-3 text-left hover:bg-s3"
                    >
                      <span className="font-semibold">{x.nome}</span>
                      <span className="text-sm text-mut">{x.gruppo}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="grid gap-3">
              <p className="font-semibold">{es.nome}</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['serie', 'Serie'],
                    ['rip', es.aTempo ? 'Secondi' : 'Ripetizioni'],
                    ['kg', 'Kg'],
                  ] as const
                ).map(([k, nome]) => (
                  <label key={k} className="grid gap-1">
                    <span className="text-sm text-mut">{nome}</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={voce[k] || ''}
                      onChange={(e) => setVoce((v) => ({ ...v, [k]: Number(e.target.value.replace(',', '.')) || 0 }))}
                      className="min-h-11 rounded-xl border border-line bg-s1 px-3 tabular-nums"
                    />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Bottone
                  variante="primario"
                  disabled={!voce.serie || !voce.rip}
                  onClick={(ev) => {
                    scoppio('💪', ev.currentTarget)
                    void salvaPiano(conAggiunta(piano, data, { esercizio: es.id, serie: voce.serie, rip: voce.rip, recupero: 90, ...(voce.kg ? { kg: voce.kg } : {}), dopo: dopoStessoGruppo(giornoDelPiano({ ...piano, aggiunte: {} }, data), es.id) }))
                    chiudi()
                  }}
                >
                  Aggiungi
                </Bottone>
                <Bottone onClick={() => setScelto(null)}>Indietro</Bottone>
              </div>
            </div>
          )}
        </Finestra>
      )}
    </>
  )
}

/** Prima di ogni cambio di giorno si tiene da parte com'era, così un tocco sbagliato si annulla. */
const CHIAVE_ANNULLA = cassetto('annulla-cambio-giorno')
async function salvaConAnnulla(prima: Piano, dopo: Piano) {
  localStorage.setItem(CHIAVE_ANNULLA, JSON.stringify({ quando: giorno(), cambi: prima.cambi ?? {}, speciali: prima.speciali }))
  await salvaPiano(dopo)
}

/** «Annulla l'ultimo cambio»: rimette i giorni com'erano prima dell'ultimo tocco (vale per la giornata). */
function Annulla({ piano }: { piano: Piano }) {
  const [, aggiorna] = useState(0)
  let salvato: { quando: string; cambi: Record<string, number>; speciali?: Piano['speciali'] } | null = null
  try {
    salvato = JSON.parse(localStorage.getItem(CHIAVE_ANNULLA) ?? 'null')
  } catch {
    salvato = null
  }
  if (!salvato || salvato.quando !== giorno() || (JSON.stringify(salvato.cambi) === JSON.stringify(piano.cambi ?? {}) && JSON.stringify(salvato.speciali ?? {}) === JSON.stringify(piano.speciali ?? {}))) return null
  const { cambi, speciali } = salvato
  return (
    <button
      type="button"
      onClick={() => {
        localStorage.removeItem(CHIAVE_ANNULLA)
        aggiorna((n) => n + 1)
        void salvaPiano({ ...piano, cambi, ...(speciali ? { speciali } : {}) })
      }}
      className="-mt-1 mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-s1 px-3 text-sm font-semibold text-acct hover:bg-s2"
    >
      <Undo2 className="size-4" aria-hidden="true" /> Annulla l’ultimo cambio
    </button>
  )
}

/** Scambio con un tocco: «oggi faccio quello di sabato». L'altro giorno prende quello di oggi. */
function ScambioVeloce({ data, piano, settimana }: { data: string; piano: Piano; settimana: string[] }) {
  const qui = giornoDelPiano(piano, data)
  const altri = settimana.filter((d) => d !== data && !eMalato(piano, d) && (giornoDelPiano(piano, d).tipo !== qui.tipo || giornoDelPiano(piano, d).nome !== qui.nome))
  if (!altri.length) return null
  return (
    <div className="mt-4 min-w-0">
      <p className="mb-1.5 text-[13px] font-semibold text-mut">Scambia con un tocco:</p>
      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {altri.map((d) => {
          const g = giornoDelPiano(piano, d)
          return (
            <button
              key={d}
              type="button"
              onClick={() => void salvaConAnnulla(piano, scambia(piano, data, d))}
              aria-label={`Scambia con ${NOMI_GIORNI[giornoSettimana(daGiorno(d))]}: ${g.nome}`}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-s1 px-3 text-sm hover:bg-s2"
            >
              <span className={clsx('size-2 rounded-full', COLORE_TIPO[g.tipo])} aria-hidden="true" />
              <b className="font-semibold">{NOMI_GIORNI[giornoSettimana(daGiorno(d))].slice(0, 3)}</b>
              <span className="max-w-36 truncate text-mut">{g.nome}</span>
            </button>
          )
        })}
        {qui.tipo !== 'riposo' && (
          <button
            type="button"
            onClick={() => void salvaConAnnulla(piano, conCambio(piano, { [data]: RIPOSO }))}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-s1 px-3 text-sm hover:bg-s2"
          >
            <span className="size-2 rounded-full bg-s3" aria-hidden="true" />
            <b className="font-semibold">Salto</b>
            <span className="text-mut">oggi riposo</span>
          </button>
        )}
      </div>
    </div>
  )
}

/** Cambiare un giorno solo per questa volta: scambiarlo con un altro della settimana, o scegliere cosa fare. */
function CambiaGiorno({ data, piano, settimana, onChiudi }: { data: string; piano: Piano; settimana: string[]; onChiudi: () => void }) {
  const fonte = fonteDelGiorno(piano, data)
  const speciale = !!piano.speciali?.[data]
  const salva = async (p: Piano) => {
    await salvaConAnnulla(piano, p)
    onChiudi()
  }
  const nomeData = (d: string) => `${NOMI_GIORNI[giornoSettimana(daGiorno(d))]} ${daGiorno(d).getDate()}`
  const riga = 'flex w-full min-w-0 items-center gap-3 rounded-xl bg-s2 p-3 text-left hover:bg-s3'
  return (
    <Finestra titolo={`Cambia ${nomeData(data).toLowerCase()}`} onChiudi={onChiudi}>
      <p className="mb-3 text-[15px] text-mut">Vale solo per questa data: la tua settimana tipo nel piano non cambia.</p>
      <h3 className="mb-2 font-semibold">Scambia con un altro giorno</h3>
      <ul className="grid grid-cols-1 gap-2">
        {settimana
          .filter((d) => d !== data && !eMalato(piano, d))
          .map((d) => {
            const g = giornoDelPiano(piano, d)
            return (
              <li key={d}>
                <button type="button" className={riga} onClick={() => void salva(scambia(piano, data, d))}>
                  <span className={clsx('size-2.5 shrink-0 rounded-full', COLORE_TIPO[g.tipo])} aria-hidden="true" />
                  <span className="w-[104px] shrink-0 font-semibold whitespace-nowrap">{nomeData(d)}</span>
                  <span className="min-w-0 flex-1 truncate">{g.nome}</span>
                </button>
              </li>
            )
          })}
      </ul>
      <h3 className="mt-4 mb-2 font-semibold">Oppure fai</h3>
      <ul className="grid grid-cols-1 gap-2">
        {[
          ...piano.giorni.map((g, i) => ({ g, i })).filter(({ g }) => g.tipo !== 'riposo'),
          {
            g: { tipo: 'riposo' as const, nome: 'Riposo', esercizi: [] },
            i: RIPOSO,
          },
        ].map(({ g, i }) => (
          <li key={i}>
            <button type="button" aria-pressed={fonte === i && !speciale} className={clsx(riga, fonte === i && !speciale && 'ring-2 ring-acc')} onClick={() => void salva(conCambio(piano, { [data]: i }))}>
              <span className={clsx('size-2.5 shrink-0 rounded-full', COLORE_TIPO[g.tipo])} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{g.nome}</span>
              {i !== RIPOSO && <span className="shrink-0 text-sm text-mut">del {NOMI_GIORNI[i].toLowerCase()}</span>}
            </button>
          </li>
        ))}
      </ul>
      {fonte !== giornoSettimana(daGiorno(data)) && (
        <Bottone className="mt-4" onClick={() => void salva(conCambio(piano, { [data]: null }))}>
          Rimetti come da piano
        </Bottone>
      )}
    </Finestra>
  )
}

/** L'allenamento di riserva di una data (es. palestra chiusa): un tocco e prende il posto di quello normale. */
function Riserva({ data, piano }: { data: string; piano: Piano }) {
  const r = piano.alternative?.[data]
  if (!r) return null
  return (
    <Card className="mb-3 grid gap-2">
      <p className="font-semibold">{r.attiva ? 'Stai usando l’alternativa senza palestra' : 'Palestra chiusa?'}</p>
      <p className="text-[15px] text-mut">{r.esercizi.map((v) => `${trovaEsercizio(v.esercizio)?.nome ?? v.esercizio} ${v.serie} × ${v.rip}${trovaEsercizio(v.esercizio)?.aTempo ? ' s' : ''}`).join(' · ')}</p>
      {r.nota && <p className="text-[15px] text-mut">{r.nota}</p>}
      <Bottone className="justify-self-start" onClick={() => void salvaPiano({ ...piano, alternative: { ...piano.alternative, [data]: { ...r, attiva: !r.attiva } } })}>
        {r.attiva ? 'La palestra è aperta: torna al piano' : 'Fai questo al suo posto'}
      </Bottone>
    </Card>
  )
}

function GiornoPalestra({ data, g }: { data: string; g: GiornoPiano }) {
  const info = useLiveQuery(async () => {
    const [sedute, storico, leggera, b, foto, mob, leggero] = await Promise.all([
      db.sedute.where('data').equals(data).toArray(),
      db.sedute
        .where('esercizio')
        .anyOf(g.esercizi.map((v) => v.esercizio))
        .toArray(),
      leggiAlleggerito(data),
      db.benessere.get(data),
      db.foto.where('tipo').equals('esercizio').toArray(),
      leggiMobilita(),
      leggiLeggeri(),
    ])
    return { sedute, storico: senzaLeggeri(storico, leggero), leggera, b, foto, mob: mob.filter((m) => m.data === data).map((m) => m.routine) }
  }, [data, g])
  const livello = useImpostazioni((s) => s.livelloMobilita)
  if (!info) return null
  const stretching = routinePronte().find((r) => r.id === `palestra-${livello}`)!
  const totali = g.esercizi.reduce((t, v) => t + Math.max(1, v.serie - (info.leggera ? 1 : 0)), 0)
  const fatte = info.sedute.reduce((t, s) => t + serieLavoro(s).length, 0)
  const serieDi = (v: VocePiano) => Math.max(1, v.serie - (info.leggera ? 1 : 0))
  // il primo esercizio non ancora finito: è lì che porta «Inizia»
  const prossimo = g.esercizi.findIndex((v) => info.sedute.filter((s) => s.esercizio === v.esercizio).reduce((t, s) => t + serieLavoro(s).length, 0) < serieDi(v))
  const finito = prossimo < 0 && fatte > 0
  const minuti = Math.round(g.esercizi.reduce((t, v) => t + serieDi(v) * (40 + v.recupero), 0) / 300) * 5

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {info.leggera === 'scarico' && <p className="text-[15px] text-mut">Settimana di scarico: pesi all’85% e una serie in meno, già calcolati qui sotto.</p>}
      {info.leggera === true && (
        <Card className="flex flex-wrap items-center gap-3 border-acc py-4">
          <TriangleAlert className="size-5 text-corsa" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-[15px]">Giornata leggera attiva: pesi al 85% e una serie in meno.</p>
          <button type="button" onClick={() => void impostaLeggera(data, false)} className={classiBottone('normale', true)}>
            Torna normale
          </button>
        </Card>
      )}
      {info.leggera === 'rientro' && <Rientro data={data} />}
      <Card className="overflow-hidden p-0!">
        <Disegno scena="palestra" className="block aspect-[390/170] w-full sm:aspect-[390/110]" />
        <div className="p-5 pt-4">
          <div className="flex items-end justify-between gap-3">
            <p>
              <b className="block font-titolo text-2xl leading-tight font-extrabold">{finito ? 'Allenamento finito!' : `${g.esercizi.length} esercizi`}</b>
              <span className="text-[15px] text-mut">
                {fatte} di {totali} serie{!fatte && ` · circa ${minuti} min`}
              </span>
            </p>
            <p className="font-titolo text-2xl font-extrabold tabular-nums">{totali ? Math.round((Math.min(fatte, totali) / totali) * 100) : 0}%</p>
          </div>
          <Bilanciere quota={totali ? fatte / totali : 0} className="mx-auto mt-3 block w-full max-w-sm" />
          {!finito && prossimo >= 0 && (
            <Link to={`/allenamento/${data}/${prossimo}`} className={clsx(classiBottone('primario'), 'mt-4 w-full')}>
              <Play className="fill-current" aria-hidden="true" /> {fatte ? `Continua: ${trovaEsercizio(g.esercizi[prossimo].esercizio)?.nome ?? ''}` : 'Inizia'}
            </Link>
          )}
        </div>
      </Card>
      <ul aria-label="Esercizi" className="-mx-[clamp(16px,3vw,40px)] flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-[clamp(16px,3vw,40px)] pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:px-0">
        {g.esercizi.map((v, i) => {
          const e = trovaEsercizio(v.esercizio)
          if (!e) return null
          const seduta = info.sedute.find((s) => s.esercizio === v.esercizio)
          const lavoro = seduta ? serieLavoro(seduta) : []
          const c = consiglioCarico(
            e,
            v,
            info.storico.filter((s) => s.esercizio === v.esercizio && s.data < data),
            info.leggera,
          )
          const foto = info.foto.filter((f) => f.rif === e.id).sort((a, b) => b.data.localeCompare(a.data))[0]
          const dolore = info.b ? avvisoDolore(e.id, info.b.dolori) : null
          const nSerie = serieDi(v)
          return (
            <li key={`${v.esercizio}-${i}`} className="w-37 shrink-0 snap-start md:w-auto">
              <Link to={`/allenamento/${data}/${i}`} className={clsx('relative flex h-full flex-col rounded-2xl border bg-s1 p-2.5 shadow-card', v.superserie ? 'border-acc/60' : 'border-line')}>
                <span className="relative block aspect-square overflow-hidden rounded-xl">
                  <FotoOFigura id={e.id} foto={foto?.immagine} modello={e.modello} muscoli={e} etichetta={e.nome} />
                  {lavoro.length >= nSerie && (
                    <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-[var(--g-costanza)] text-white" aria-hidden="true">
                      <Check className="size-4" strokeWidth={4} />
                    </span>
                  )}
                </span>
                <span className="mt-2 block font-titolo text-[16px] leading-tight font-bold">{e.nome}</span>
                <span className="mt-0.5 mb-2 block text-[14px] text-mut">
                  {nSerie} × {c.rip}
                  {e.aTempo ? ' s' : ''}
                  {c.kg ? (
                    <>
                      {' '}
                      · <b className="text-ink">{numero(lavoro.length ? Math.max(...lavoro.map((x) => x.kg)) : c.kg)} kg</b>
                    </>
                  ) : null}
                  {v.superserie && <span className="block text-[13px] font-semibold text-acct">Superserie {v.superserie}</span>}
                  {dolore && <span className="block text-[13px] text-rosso">{dolore}</span>}
                </span>
                <span className="mt-auto flex gap-1" role="img" aria-label={`${lavoro.length} serie su ${nSerie} fatte`}>
                  {Array.from({ length: nSerie }, (_, k) => (
                    <span key={k} className={clsx('h-1.5 flex-1 rounded-full', k < lavoro.length ? 'bg-acc' : 'bg-s3')} />
                  ))}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <Cyclette data={data} />
      <Link to={`/mobilita/${stretching.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-s1 p-4 shadow-card">
        <PersonStanding className="size-6 shrink-0 text-acct" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-mut">Dopo la palestra · circa {durataRoutine(stretching, trovaMovimento)} min</span>
          <span className="block font-semibold">Stretching</span>
        </span>
        {info.mob.includes(stretching.id) ? <span className="text-sm font-semibold text-acct">Fatto ✓</span> : <ChevronRight className="size-5 text-mut" aria-hidden="true" />}
      </Link>
    </div>
  )
}

/** Cyclette tranquilla dopo i pesi, per il fiato: senza correre, così i polpacci riposano. */
function Cyclette({ data }: { data: string }) {
  const fatte = useLiveQuery(leggiCyclette, [])
  if (!fatte) return null
  const fatto = fatte[data]
  const minuti = fatto ?? minutiCyclette(fatte, data)
  return (
    <Card className="flex items-center gap-3 py-4">
      <Bike className="size-6 shrink-0 text-corsa" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-mut">Dopo i pesi · per il fiato</span>
        <span className="block font-semibold">Cyclette {minuti} min</span>
        <span className="block text-[13px] text-mut">Tranquilla: devi riuscire a parlare. Ogni volta 1 minuto in più, fino a 20.</span>
      </span>
      <button
        type="button"
        aria-pressed={!!fatto}
        onClick={(e) => {
          if (!fatto) scoppio('🚴', e.currentTarget)
          void segnaCyclette(data, fatto ? 0 : minuti)
        }}
        className={classiBottone(fatto ? 'primario' : 'normale', true)}
      >
        {fatto ? 'Fatta ✓' : 'Fatta'}
      </button>
    </Card>
  )
}

function GiornoCorsa({ data, g }: { data: string; g: GiornoPiano }) {
  const livello = useImpostazioni((s) => s.livelloMobilita)
  const info = useLiveQuery(async () => {
    const [corse, piano, prog, mob, tutte, scelta, leggero] = await Promise.all([
      db.corse.where('data').equals(data).toArray(),
      leggiPiano(),
      leggiProgramma(),
      leggiMobilita(),
      db.corse.where('data').below(data).toArray(),
      leggiKmScelti(),
      leggiLeggeri(),
    ])
    return {
      corse,
      adatta: kmDiOggi(g.corsa?.tipo ?? 'facile', data, tutte, g.corsa?.km ?? 3, scelta, g.corsa?.dal, leggero, g.corsa?.fissa),
      scarico: leggero(data),
      prog: corsaDelProgramma(piano, data, prog),
      mob: mob.filter((m) => m.data === data).map((m) => m.routine),
    }
  }, [data, g.corsa?.tipo, g.corsa?.km, g.corsa?.dal, g.corsa?.fissa])
  if (!info) return null
  const fatta = info.corse[0]
  const dimmi = (x: Sensazione) => fatta && void db.corse.update(fatta.id, { sensazione: x, fatica: FATICA_DI[x] })
  const prima = routinePronte().find((r) => r.id === `dinamico-${livello}`)!
  const dopo = routinePronte().find((r) => r.id === `statico-${livello}`)!
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      {info.scarico === 'rientro' && !fatta && (
        <div className="md:col-span-2">
          <Rientro data={data} corsa />
        </div>
      )}
      <Card className="overflow-hidden border-corsa/40 p-0!">
        <Disegno scena="corsa" className="block aspect-[390/170] w-full" />
        <div className="p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0">
            {info.prog ? (
              <>
                <p className="text-[13px] text-mut">
                  {info.prog.nome} · settimana {info.prog.settimana} di {info.prog.totale}
                </p>
                <p className="font-titolo text-xl font-bold">{info.prog.seduta.testo}</p>
              </>
            ) : g.corsa?.tipo === 'ripetute' && g.corsa.testo ? (
              <>
                <p className="text-[13px] text-mut">Ripetute · {numero(info.scarico ? info.adatta.km : g.corsa.km)} km in tutto</p>
                <p className="font-titolo text-lg font-bold">{g.corsa.testo}</p>
                {info.scarico && <p className="mt-1 text-[15px] text-mut">{info.scarico === 'rientro' ? 'Rientro leggero' : 'Settimana di scarico'}: fai solo metà delle ripetute, senza tirare.</p>}
              </>
            ) : (
              <>
                <p className="text-[13px] text-mut">{NOMI_CORSA[g.corsa?.tipo ?? 'facile']}</p>
                <div className="flex items-center gap-2">
                  {!fatta && (
                    <Bottone piccolo aria-label="250 metri in meno" onClick={() => void salvaKmScelti({ data, km: Math.max(MINIMO, info.adatta.km - PASSO) })}>
                      −
                    </Bottone>
                  )}
                  <p className="pr-1 font-titolo text-4xl font-extrabold tracking-tight">{numero(info.adatta.km)} km</p>
                  {!fatta && (
                    <Bottone piccolo aria-label="250 metri in più" onClick={() => void salvaKmScelti({ data, km: Math.min(21, info.adatta.km + PASSO) })}>
                      +
                    </Bottone>
                  )}
                </div>
                <p className="mt-1 text-[15px] text-mut">{info.adatta.perche}</p>
                <p className="mt-1 text-[15px] text-mut">{g.corsa?.testo ?? 'Ritmo in cui riesci a parlare: se hai il fiatone, rallenta.'}</p>
              </>
            )}
          </div>
        </div>
        {fatta ? (
          <>
            <p className="mt-4 rounded-xl bg-s2 p-3 text-[15px]">
              <b>Fatta:</b> {numero(fatta.km)} km in {Math.round(fatta.minuti)} min · {formatoRitmo(ritmo(fatta))} /km
            </p>
            <p className="mt-3 text-[15px] font-semibold">Com’è andata?</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['facile', 'medio', 'difficile'] as const).map((x) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={sensazioneDi(fatta) === x}
                  onClick={() => dimmi(x)}
                  className={clsx('min-h-11 rounded-xl border-2 text-[15px] font-semibold capitalize', sensazioneDi(fatta) === x ? 'border-corsa bg-corsa text-corsa-ink' : 'border-line bg-s1 text-ink')}
                >
                  {x}
                </button>
              ))}
            </div>
          </>
        ) : (
          <Link to={`/corsa?data=${data}&tipo=${g.corsa?.tipo ?? 'facile'}`} className={clsx(classiBottone('primario'), 'mt-4 w-full bg-corsa text-corsa-ink')}>
            Segna la corsa
          </Link>
        )}
        </div>
      </Card>
      <div className="grid gap-3">
        {[
          { r: prima, quando: 'Prima di correre' },
          { r: dopo, quando: 'Dopo la corsa' },
        ].map(({ r, quando }) => (
          <Link key={r.id} to={`/mobilita/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-s1 p-4 shadow-card">
            <PersonStanding className="size-6 shrink-0 text-acct" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-mut">{quando}</span>
              <span className="block font-semibold">{r.tipo === 'dinamico' ? 'Riscaldamento dinamico' : 'Stretching'}</span>
            </span>
            {info.mob.includes(r.id) ? <span className="text-sm font-semibold text-acct">Fatto ✓</span> : <ChevronRight className="size-5 text-mut" aria-hidden="true" />}
          </Link>
        ))}
      </div>
    </div>
  )
}

function GiornoMobilita({ g }: { g: GiornoPiano }) {
  const livello = useImpostazioni((s) => s.livelloMobilita)
  const tutte = useLiveQuery(tutteLeRoutine, [])
  if (!tutte) return null
  const r = tutte.find((x) => x.id === (g.routine ?? `mobilita-${livello}`)) ?? tutte.find((x) => x.id === `mobilita-${livello}`)!
  return (
    <Card className="flex flex-wrap items-center gap-4">
      <PersonStanding className="size-8 text-acct" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-titolo text-xl font-bold">{r.nome}</p>
        <p className="text-[15px] text-mut">{r.descrizione}</p>
      </div>
      <Link to={`/mobilita/${r.id}`} className={classiBottone('primario')}>
        Inizia
      </Link>
    </Card>
  )
}
