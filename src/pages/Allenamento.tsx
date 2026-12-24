import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Check, ChevronLeft, ChevronRight, Minus, Plus, Timer, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Figura, LegendaMuscoli, MappaMuscoli } from '../components/figure/Figura'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { scoppio } from '../components/ui/Festa'
import { db, type Sensazione, type Serie } from '../db/db'
import { aumentoPeso, bravoAumento, ripConPiuPeso, consiglioCarico, dischi, massimale, record, serieLavoro, serieProposte } from '../lib/allenamento/calcoli'
import { avvisoDolore } from '../lib/allenamento/oggi'
import { leggiAlleggerito, leggiScarichiSaltati, senzaScarico } from '../lib/allenamento/scarico'
import { dataBreve, giorno, giornoDelPiano, leggiPiano, numero } from '../lib/allenamento/piano'
import { trovaEsercizio } from '../lib/esercizi/catalogo'
import { duePosizioni } from '../lib/esercizi/disegni'
import { comprimiFoto } from '../lib/strumenti/foto'
import { useImpostazioni } from '../store/impostazioni'
import { useTimer } from '../store/timer'

/** La scheda di un esercizio del giorno: figure, consiglio, serie da spuntare, timer, dischi e storico. */
const SENSAZIONI: [Sensazione, string][] = [
  ['facile', 'Facile'],
  ['medio', 'Medio'],
  ['difficile', 'Difficile'],
]

export default function Allenamento() {
  const { data = giorno(), indice = '0' } = useParams()
  const i = Number(indice)
  const vai = useNavigate()
  const imp = useImpostazioni()
  const avviaTimer = useTimer((s) => s.avvia)

  const info = useLiveQuery(async () => {
    const piano = await leggiPiano()
    const g = giornoDelPiano(piano, data)
    const voce = g.esercizi[i]
    if (!voce) return { g, voce: undefined }
    const [storico, seduta, leggera, b, foto, saltati] = await Promise.all([
      db.sedute.where('esercizio').equals(voce.esercizio).toArray(),
      db.sedute.get(`${data}|${voce.esercizio}`),
      leggiAlleggerito(data),
      db.benessere.get(data),
      db.foto.where('rif').equals(voce.esercizio).toArray(),
      leggiScarichiSaltati(),
    ])
    return { g, voce, saltati, storico: storico.filter((s) => s.data < data).sort((a, b) => b.data.localeCompare(a.data)), seduta, leggera, b, foto: foto.filter((f) => f.tipo === 'esercizio').sort((a, b) => b.data.localeCompare(a.data))[0] }
  }, [data, i])

  const e = info?.voce ? trovaEsercizio(info.voce.esercizio) : undefined
  const consiglio = e && info?.voce ? consiglioCarico(e, info.voce, senzaScarico(info.storico ?? [], info.saltati ?? []), info.leggera) : undefined
  const [serie, setSerie] = useState<Serie[] | null>(null)
  const [note, setNote] = useState('')
  const [sens, setSens] = useState<Sensazione | undefined>()
  const [avviso, setAvviso] = useState('')

  // Al cambio di esercizio riparto dalle serie salvate o da quelle proposte
  const chiave = `${data}|${info?.voce?.esercizio ?? ''}|${info ? 'ok' : ''}`
  useEffect(() => {
    if (!info?.voce || !e || !consiglio) return
    setSerie(info.seduta?.serie ?? serieProposte(e, info.voce, consiglio, imp.riscaldamento, info.leggera))
    setNote(info.seduta?.note ?? '')
    setSens(info.seduta?.sensazione)
    setAvviso('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiave])

  if (!info) return null
  if (!info.voce || !e || !consiglio || !serie)
    return (
      <Card>
        <p>Questo esercizio non è nel piano di quel giorno.</p>
        <Link to="/" className={clsx(classiBottone('primario'), 'mt-3')}>
          Torna a Oggi
        </Link>
      </Card>
    )

  const { voce, g } = info
  const salva = (nuove: Serie[], n = note, x = sens) => {
    setSerie(nuove)
    void db.sedute.put({ id: `${data}|${e.id}`, data, esercizio: e.id, serie: nuove, note: n || undefined, ...(x ? { sensazione: x } : {}) })
  }
  const scegli = (x: Sensazione, el?: Element) => {
    const nuova = sens === x ? undefined : x
    setSens(nuova)
    salva(serie, note, nuova)
    if (!nuova) return setAvviso('')
    if (info.leggera === 'scarico') return setAvviso(`Segnato: ${nuova}. È la settimana di scarico: la prossima riparti dai tuoi carichi normali.`)
    // com'è andata: se hai alzato il peso te lo dico, e ti dico già cosa fare la prossima volta
    const veri = senzaScarico(info.storico ?? [], info.saltati ?? [])
    const su = aumentoPeso(serie, veri, voce.kg)
    const prossima = consiglioCarico(e, voce, [...veri, { id: `${data}|${e.id}`, data, esercizio: e.id, serie, sensazione: nuova }])
    const oggiKg = Math.max(0, ...serie.filter((x) => !x.riscaldamento).map((x) => x.kg))
    const dopo =
      prossima.kg > 0 && oggiKg > 0
        ? prossima.kg > oggiKg
          ? `La prossima volta ti propongo ${numero(prossima.kg)} kg.`
          : prossima.kg < oggiKg
            ? `La prossima volta scendiamo a ${numero(prossima.kg)} kg.`
            : `La prossima volta resti a ${numero(prossima.kg)} kg per consolidare.`
        : `La prossima volta: ${prossima.testo.charAt(0).toLowerCase()}${prossima.testo.slice(1)}`
    if (su) {
      scoppio(nuova === 'difficile' ? '💪' : '🏆', el)
      setAvviso(`${bravoAumento(su, nuova)} ${dopo}`)
    } else if (serieLavoro({ id: '', data, esercizio: e.id, serie }).length) setAvviso(`Segnato: ${nuova}. ${dopo}`)
  }
  const cambia = (k: number, x: Partial<Serie>) => salva(serie.map((s, j) => (j === k ? { ...s, ...x } : s)))
  // se alzi il peso di una serie, le serie dopo (non ancora fatte, con lo stesso peso) salgono con lei;
  // e con più peso le ripetizioni proposte scendono da sole (se lo riabbassi, tornano quelle del consiglio)
  const cambiaKg = (k: number, kg: number) => {
    const vecchio = serie[k].kg
    const conPeso = !e.aTempo && consiglio.kg > 0 && !serie[k].riscaldamento
    salva(
      serie.map((s, j) =>
        j === k || (j > k && !s.fatta && !s.riscaldamento && !serie[k].riscaldamento && s.kg === vecchio)
          ? { ...s, kg, ...(conPeso && !s.fatta ? { rip: ripConPiuPeso(consiglio.kg, consiglio.rip, kg) } : {}) }
          : s,
      ),
    )
  }

  // Superserie: il compagno successivo (si fa subito, senza recupero)
  const compagni = voce.superserie ? g.esercizi.map((v, j) => ({ v, j })).filter((x) => x.v.superserie === voce.superserie) : []
  const posizione = compagni.findIndex((x) => x.j === i)
  const dopo = compagni[posizione + 1] ?? (compagni.length ? compagni[0] : undefined)
  const ultimoDelGruppo = posizione === compagni.length - 1

  const spunta = (k: number) => {
    const fatta = !serie[k].fatta
    cambia(k, { fatta })
    if (!fatta) return
    const restano = serie.filter((s, j) => j !== k && !s.fatta).length
    if (compagni.length > 1 && !ultimoDelGruppo && dopo) {
      const nome = trovaEsercizio(dopo.v.esercizio)?.nome ?? ''
      setAvviso(`Superserie: passa subito a ${nome}, senza recupero.`)
      return
    }
    if (compagni.length > 1 && dopo && restano > 0) {
      const nome = trovaEsercizio(dopo.v.esercizio)?.nome ?? ''
      setAvviso(`Recupera, poi riparti da ${nome}.`)
      if (imp.timerAutomatico) avviaTimer(voce.recupero, `${nome}`)
      return
    }
    if (restano > 0 && imp.timerAutomatico && !serie[k].riscaldamento) avviaTimer(voce.recupero, `${e.nome}: serie successiva`)
    if (restano === 0) {
      const prossimo = g.esercizi[i + 1] && trovaEsercizio(g.esercizi[i + 1].esercizio)
      setAvviso(prossimo ? `Esercizio finito! Prossimo: ${prossimo.nome}.` : 'Allenamento finito, bravo!')
      if (prossimo && imp.timerAutomatico) avviaTimer(Math.max(voce.recupero, 90), prossimo.nome)
    }
  }

  const su = aumentoPeso(serie, senzaScarico(info.storico ?? [], info.saltati ?? []), voce.kg)
  const lavoro = serieLavoro({ id: '', data, esercizio: e.id, serie })
  const rmOggi = Math.max(0, ...lavoro.map((s) => massimale(s.kg, s.rip)))
  const rec = record(info.storico ?? [])
  const kgDischi = serie.find((s) => !s.fatta && !s.riscaldamento)?.kg ?? consiglio.kg
  const piatti = e.attrezzo === 'bilanciere' && kgDischi > imp.bilanciere ? dischi(kgDischi, imp.bilanciere) : null
  const dolore = info.b ? avvisoDolore(e.id, info.b.dolori) : null
  const unita = e.aTempo ? 's' : 'rip'
  let nLavoro = 0

  const aggiungiFoto = async (f: File | undefined) => {
    if (!f) return
    const immagine = await comprimiFoto(f)
    await db.foto.put({ id: `esercizio-${e.id}-${Date.now()}`, tipo: 'esercizio', rif: e.id, data: giorno(), immagine })
  }

  return (
    <>
      <nav className="mb-3 flex items-center justify-between gap-2">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1 font-semibold text-acct">
          <ChevronLeft className="size-5" aria-hidden="true" /> Oggi
        </Link>
        <p className="text-sm text-mut">
          {dataBreve(data)} · esercizio {i + 1} di {g.esercizi.length}
        </p>
      </nav>

      <header className="mb-4">
        <p className="text-mut">
          {e.gruppo}
          {voce.superserie && <span className="ml-2 rounded-full bg-acc/15 px-2 py-0.5 text-[13px] font-semibold text-acct">Superserie {voce.superserie}</span>}
        </p>
        <h1 className="text-[clamp(28px,4vw,40px)] leading-[1.1] font-extrabold">{e.nome}</h1>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Card className="p-3">
            <div className={clsx('grid gap-2', duePosizioni(e.id, e.modello) ? 'grid-cols-2' : 'grid-cols-1')}>
              {(duePosizioni(e.id, e.modello) ? (['A', 'B'] as const) : (['B'] as const)).map((p) => (
                <figure key={p} className="overflow-hidden rounded-xl bg-fig-sfondo">
                  <Figura id={e.id} modello={e.modello} posizione={p} muscoli={e} etichetta={`${e.nome}: ${p === 'A' ? 'partenza' : 'arrivo'}`} className="aspect-[200/170]" />
                  {duePosizioni(e.id, e.modello) && <figcaption className="py-1 text-center text-[13px] text-mut">{p === 'A' ? '1. Partenza' : '2. Arrivo'}</figcaption>}
                </figure>
              ))}
            </div>
            {info.foto && <img src={info.foto.immagine} alt={`La tua foto di ${e.nome}`} className="mt-2 max-h-72 w-full rounded-xl object-cover" />}
            <div className="mt-3 grid grid-cols-[110px_minmax(0,1fr)] items-center gap-3">
              <MappaMuscoli muscoli={e} />
              <LegendaMuscoli muscoli={e} />
            </div>
            <label className={clsx(classiBottone('normale', true), 'mt-3 cursor-pointer')}>
              <Camera aria-hidden="true" /> {info.foto ? 'Cambia la tua foto' : 'Aggiungi una tua foto della macchina'}
              <input type="file" accept="image/*" className="sr-only" onChange={(ev) => void aggiungiFoto(ev.target.files?.[0])} />
            </label>
          </Card>

        </div>

        <div className="grid content-start gap-4">
          <Card className={clsx(consiglio.tipo === 'sali' && 'border-acc', consiglio.tipo === 'fermo' && 'border-corsa')}>
            <p className="text-[13px] font-semibold tracking-wide text-mut uppercase">Il consiglio di oggi</p>
            <p className="mt-1 text-[17px]">{consiglio.testo}</p>
            {dolore && <p className="mt-2 text-[15px] text-rosso">{dolore}</p>}
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Le serie</h2>
              <p className="text-sm text-mut">Recupero {voce.recupero} s</p>
            </div>
            {su && (
              <p className="mt-3 rounded-xl border border-acc bg-acc/10 p-3 text-[15px]" role="status">
                <b className="font-semibold text-acct">
                  ⬆️ Hai alzato: da {numero(su.prima)} a {numero(su.ora)} kg (+{numero(su.ora - su.prima)})
                </b>
                <br />
                Serie fatte a {numero(su.ora)} kg: <b className="tabular-nums">{su.fatte} di {su.totali}</b>
                {su.fatte >= su.totali ? ' 💪 Ora dimmi com’è andata qui sotto.' : ''}
                {!e.aTempo && consiglio.kg > 0 && su.ora > consiglio.kg && su.fatte < su.totali && (
                  <span className="mt-1 block text-[13px] text-mut">Con più peso ti propongo meno ripetizioni ({ripConPiuPeso(consiglio.kg, consiglio.rip, su.ora)}): è normale, poi le fai risalire.</span>
                )}
              </p>
            )}
            <ul className="mt-3 grid gap-2">
              {serie.map((s, k) => {
                if (!s.riscaldamento) nLavoro++
                const etichetta = s.riscaldamento ? 'Risc.' : `Serie ${nLavoro}`
                return (
                  <li key={k} className={clsx('grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_48px] items-center gap-x-2 gap-y-1 rounded-xl p-2', s.fatta ? 'bg-acc/12' : 'bg-s2')}>
                    <span className={clsx('col-span-3 text-[13px] font-semibold', s.riscaldamento ? 'text-mut' : 'text-ink')}>
                      {s.riscaldamento ? 'Riscaldamento' : etichetta}
                    </span>
                    {e.kgIniziale > 0 || s.kg > 0 || (voce.kg ?? 0) > 0 ? (
                      <Numero valore={s.kg} passo={e.salto >= 5 ? 2.5 : 1.25} unita="kg" etichetta={`${etichetta}, chili`} onCambia={(kg) => cambiaKg(k, kg)} />
                    ) : (
                      <span className="text-center text-sm text-mut">corpo libero</span>
                    )}
                    <Numero valore={s.rip} passo={e.aTempo ? 5 : 1} unita={unita} etichetta={`${etichetta}, ${e.aTempo ? 'secondi' : 'ripetizioni'}`} onCambia={(rip) => cambia(k, { rip })} />
                    <button
                      type="button"
                      aria-pressed={s.fatta}
                      aria-label={`${etichetta} fatta`}
                      onClick={(ev) => {
                        if (!s.fatta) scoppio('💪', ev.currentTarget)
                        spunta(k)
                      }}
                      className={clsx('grid size-12 place-items-center rounded-xl border-2', s.fatta ? 'border-acc bg-acc text-acc-ink' : 'border-line bg-s1 text-mut')}
                    >
                      <Check className="size-6" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
            {avviso && (
              <p role="status" className="mt-3 rounded-xl bg-acc/12 p-3 font-semibold text-acct">
                {avviso}
              </p>
            )}
            <div className="mt-3">
              <p className="text-[15px] font-semibold">Com’è andata?</p>
              <p className="text-[13px] text-mut">La prossima volta il peso sale, resta uguale o scende.</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SENSAZIONI.map(([x, nome]) => (
                  <button
                    key={x}
                    type="button"
                    aria-pressed={sens === x}
                    onClick={(ev) => scegli(x, ev.currentTarget)}
                    className={clsx('min-h-11 rounded-xl border-2 text-[15px] font-semibold', sens === x ? 'border-acc bg-acc text-acc-ink' : 'border-line bg-s1 text-ink')}
                  >
                    {nome}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Bottone piccolo onClick={() => salva([...serie, { ...(serie[serie.length - 1] ?? { kg: consiglio.kg, rip: consiglio.rip }), fatta: false, riscaldamento: false }])}>
                <Plus aria-hidden="true" /> Serie
              </Bottone>
              {serie.length > 1 && (
                <Bottone piccolo onClick={() => salva(serie.slice(0, -1))}>
                  <Trash2 aria-hidden="true" /> Togli l’ultima
                </Bottone>
              )}
              <Bottone piccolo onClick={() => avviaTimer(voce.recupero, e.nome)}>
                <Timer aria-hidden="true" /> Recupero {voce.recupero} s
              </Bottone>
            </div>
            <label className="mt-3 block">
              <span className="text-sm text-mut">Note (sensazioni, regolazioni della macchina…)</span>
              <input
                value={note}
                onChange={(ev) => setNote(ev.target.value)}
                onBlur={() => salva(serie, note)}
                className="mt-1 min-h-11 w-full rounded-xl border border-line bg-s1 px-3"
                placeholder="es. sedile al 4"
              />
            </label>
          </Card>

          {piatti && (
            <Card>
              <h2 className="text-lg font-bold">Dischi per lato ({numero(kgDischi)} kg)</h2>
              <p className="mt-1 text-[15px] text-mut">Bilanciere da {imp.bilanciere} kg, poi su ogni lato:</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label={`Per lato: ${piatti.perLato.map(numero).join(' + ')} kg`}>
                {piatti.perLato.length === 0 && <span className="text-mut">nessun disco</span>}
                {piatti.perLato.map((d, j) => (
                  <span key={j} className="grid min-w-12 place-items-center rounded-lg bg-s3 px-2 font-bold tabular-nums" style={{ height: 28 + Math.min(d, 25) * 2 }}>
                    {numero(d)}
                  </span>
                ))}
              </div>
              {piatti.resto > 0 && <p className="mt-2 text-sm text-mut">Mancano {numero(piatti.resto)} kg: arrotonda al peso più vicino.</p>}
            </Card>
          )}

          <Card>
            <h2 className="text-lg font-bold">Massimale stimato</h2>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Dato titolo="Oggi" valore={rmOggi ? `${numero(Math.round(rmOggi))} kg` : '—'} />
              <Dato titolo="Il tuo record" valore={rec.massimale ? `${numero(Math.round(rec.massimale))} kg` : '—'} />
            </div>
            <p className="mt-2 text-[13px] text-mut">È il peso che, in teoria, solleveresti una volta sola (formula di Epley). Non serve provarlo davvero.</p>
          </Card>

          {(info.storico?.length ?? 0) > 0 && (
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Le ultime volte</h2>
                <Link to={`/esercizi/${e.id}`} className="text-sm font-semibold text-acct">
                  Tutto lo storico →
                </Link>
              </div>
              <ul className="mt-2 grid gap-1.5 text-[15px]">
                {info.storico!.slice(0, 4).map((s) => (
                  <li key={s.id} className="flex justify-between gap-3">
                    <span className="text-mut">{dataBreve(s.data)}</span>
                    <span className="tabular-nums">
                      {serieLavoro(s)
                        .map((x) => (x.kg ? `${numero(x.kg)}×${x.rip}` : `${x.rip}`))
                        .join('  ')}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <nav className="mt-5 flex justify-between gap-2" aria-label="Esercizi del giorno">
        <Bottone disabled={i === 0} onClick={() => vai(`/allenamento/${data}/${i - 1}`)}>
          <ChevronLeft aria-hidden="true" /> Precedente
        </Bottone>
        {i < g.esercizi.length - 1 ? (
          <Bottone variante="primario" onClick={() => vai(`/allenamento/${data}/${i + 1}`)}>
            Prossimo <ChevronRight aria-hidden="true" />
          </Bottone>
        ) : (
          <Bottone variante="primario" onClick={() => vai('/')}>
            Fine <Check aria-hidden="true" />
          </Bottone>
        )}
      </nav>
    </>
  )
}

function Dato({ titolo, valore }: { titolo: string; valore: string }) {
  return (
    <div className="rounded-xl bg-s2 p-3">
      <p className="text-[13px] text-mut">{titolo}</p>
      <p className="font-titolo text-2xl font-extrabold tabular-nums">{valore}</p>
    </div>
  )
}

/** Campo numerico con − e + grandi, comodo con le mani sudate. */
function Numero({ valore, passo, unita, etichetta, onCambia }: { valore: number; passo: number; unita: string; etichetta: string; onCambia: (v: number) => void }) {
  const [testo, setTesto] = useState(String(valore).replace('.', ','))
  useEffect(() => setTesto(String(valore).replace('.', ',')), [valore])
  const conferma = () => {
    const v = Number(testo.replace(',', '.'))
    if (Number.isFinite(v) && v >= 0) onCambia(Math.round(v * 100) / 100)
    else setTesto(String(valore).replace('.', ','))
  }
  return (
    <div className="flex items-center rounded-xl border border-line bg-s1">
      <button type="button" aria-label={`${etichetta}: meno ${String(passo).replace('.', ',')}`} onClick={() => onCambia(Math.max(0, Math.round((valore - passo) * 100) / 100))} className="grid h-11 w-8 shrink-0 place-items-center text-mut">
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <label className="flex min-w-0 flex-1 items-baseline justify-center gap-0.5">
        <span className="sr-only">{etichetta}</span>
        <input
          inputMode="decimal"
          value={testo}
          onChange={(ev) => setTesto(ev.target.value)}
          onBlur={conferma}
          onKeyDown={(ev) => ev.key === 'Enter' && (ev.target as HTMLInputElement).blur()}
          className="w-full min-w-0 bg-transparent text-center font-bold tabular-nums outline-none"
        />
        <span className="text-[11px] text-mut">{unita}</span>
      </label>
      <button type="button" aria-label={`${etichetta}: più ${String(passo).replace('.', ',')}`} onClick={() => onCambia(Math.round((valore + passo) * 100) / 100)} className="grid h-11 w-8 shrink-0 place-items-center text-mut">
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
