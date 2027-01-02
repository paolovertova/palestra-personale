import { testo } from '../app/versione'
import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Check, ChevronLeft, ChevronRight, Flame, Minus, Plus, Timer, Trash2 } from 'lucide-react'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Cyclette } from '../components/allenamento/Cyclette'
import { AnelloRecupero } from '../components/allenamento/AnelloRecupero'
import { Bilanciere } from '../components/scene/Icone'
import { LegendaMuscoli, MappaMuscoli } from '../components/figure/Figura'
import { InMovimento } from '../components/figure/InMovimento'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { scoppio } from '../components/ui/Festa'
import { db, type Serie } from '../db/db'
import { aumentoPeso, bravoAumento, ripConPiuPeso, consiglioCarico, dischi, massimale, record, serieLavoro, serieProposte } from '../lib/allenamento/calcoli'
import { avvisoDolore } from '../lib/allenamento/oggi'
import { leggiAlleggerito, leggiLeggeri, senzaLeggeri } from '../lib/allenamento/scarico'
import { dataBreve, giorno, giornoDelPiano, leggiPiano, numero } from '../lib/allenamento/piano'
import { trovaEsercizio } from '../lib/esercizi/catalogo'
import { Voto } from '../components/ui/Voto'
import { sensazioneDelVoto } from '../lib/corsa/adattiva'
import { comprimiFoto } from '../lib/strumenti/foto'
import { useImpostazioni } from '../store/impostazioni'
import { useTimer } from '../store/timer'

/** La scheda di un esercizio del giorno: figure, consiglio, serie da spuntare, timer, dischi e storico. */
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
    const [storico, seduta, leggera, b, foto, leggero, tutte] = await Promise.all([
      db.sedute.where('esercizio').equals(voce.esercizio).toArray(),
      db.sedute.get(`${data}|${voce.esercizio}`),
      leggiAlleggerito(data),
      db.benessere.get(data),
      db.foto.where('rif').equals(voce.esercizio).toArray(),
      leggiLeggeri(),
      db.sedute.where('data').equals(data).toArray(),
    ])
    const finiti = tutte.filter((s) => s.serie.length && s.serie.every((x) => x.fatta)).map((s) => s.esercizio)
    return { g, voce, finiti, leggero, storico: storico.filter((s) => s.data < data).sort((a, b) => b.data.localeCompare(a.data)), seduta, leggera, b, foto: foto.filter((f) => f.tipo === 'esercizio').sort((a, b) => b.data.localeCompare(a.data))[0] }
  }, [data, i])

  const e = info?.voce ? trovaEsercizio(info.voce.esercizio) : undefined
  const consiglio = e && info?.voce ? consiglioCarico(e, info.voce, senzaLeggeri(info.storico ?? [], info.leggero ?? (() => false)), info.leggera) : undefined
  const [serie, setSerie] = useState<Serie[] | null>(null)
  const [note, setNote] = useState('')
  const [voto, setVoto] = useState<number | undefined>()
  const [avviso, setAvviso] = useState('')
  /** La serie toccata per rivederla; null = la prossima da fare. */
  const [toccata, setToccata] = useState<number | null>(null)

  // Al cambio di esercizio riparto dalle serie salvate o da quelle proposte
  const chiave = `${data}|${info?.voce?.esercizio ?? ''}|${info ? 'ok' : ''}`
  useEffect(() => {
    if (!info?.voce || !e || !consiglio) return
    setSerie(info.seduta?.serie ?? serieProposte(e, info.voce, consiglio, imp.riscaldamento, info.leggera))
    setNote(info.seduta?.note ?? '')
    setVoto(info.seduta?.voto)
    setAvviso('')
    setToccata(null)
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
  const salva = (nuove: Serie[], n = note, x: number | undefined = voto) => {
    // 0 = voto tolto; senza voto resta la scelta di quando c'erano facile, medio e difficile
    const sensazione = x ? sensazioneDelVoto(x) : x === 0 ? undefined : info.seduta?.sensazione
    setSerie(nuove)
    void db.sedute.put({ id: `${data}|${e.id}`, data, esercizio: e.id, serie: nuove, note: n || undefined, ...(sensazione ? { sensazione } : {}), ...(x ? { voto: x } : {}), ...(g.tipo === 'corsa' ? { mini: true } : {}) })
  }
  const scegli = (x: number | undefined, el?: Element) => {
    setVoto(x)
    salva(serie, note, x ?? 0)
    if (!x) return setAvviso('')
    const nuova = sensazioneDelVoto(x)
    if (info.leggera === 'scarico') return setAvviso(`Segnato: ${x} su 10. È la settimana di scarico: la prossima riparti dai tuoi carichi normali.`)
    if (info.leggera === 'rientro') return setAvviso(`Segnato: ${x} su 10. Era il rientro: la prossima riparti dai tuoi carichi normali.`)
    // com'è andata: se hai alzato il peso te lo dico, e ti dico già cosa fare la prossima volta
    const veri = senzaLeggeri(info.storico ?? [], info.leggero ?? (() => false))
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
    } else if (serieLavoro({ id: '', data, esercizio: e.id, serie }).length) setAvviso(`Segnato: ${x} su 10. ${dopo}`)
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
    if (restano > 0 && imp.timerAutomatico && !serie[k].riscaldamento) avviaTimer(voce.recupero, 'la prossima serie')
    if (restano === 0) {
      const prossimo = g.esercizi[i + 1] && trovaEsercizio(g.esercizi[i + 1].esercizio)
      setAvviso(prossimo ? '' : testo('Allenamento finito, bravo!'))
      if (prossimo && imp.timerAutomatico) avviaTimer(Math.max(voce.recupero, g.tipo === 'corsa' ? 0 : 90), prossimo.nome)
    }
  }

  const su = aumentoPeso(serie, senzaLeggeri(info.storico ?? [], info.leggero ?? (() => false)), voce.kg)
  const lavoro = serieLavoro({ id: '', data, esercizio: e.id, serie })
  const rmOggi = Math.max(0, ...lavoro.map((s) => massimale(s.kg, s.rip)))
  const rec = record(info.storico ?? [])
  const kgDischi = serie.find((s) => !s.fatta && !s.riscaldamento)?.kg ?? consiglio.kg
  const piatti = e.attrezzo === 'bilanciere' && kgDischi > imp.bilanciere ? dischi(kgDischi, imp.bilanciere) : null
  const dolore = info.b ? avvisoDolore(e.id, info.b.dolori) : null
  // la serie su cui stai lavorando: quella toccata, se no la prima ancora da fare
  const daFare = serie.findIndex((x) => !x.fatta)
  const qui = toccata !== null && toccata < serie.length ? toccata : daFare
  const attiva = qui >= 0 ? serie[qui] : undefined
  const nomeSerie = (k: number) => (serie[k].riscaldamento ? 'Riscaldamento' : `Serie ${serie.slice(0, k + 1).filter((x) => !x.riscaldamento).length}`)
  const totLavoro = serie.filter((x) => !x.riscaldamento).length
  const conKg = e.kgIniziale > 0 || (attiva?.kg ?? 0) > 0 || (voce.kg ?? 0) > 0
  const ultimaVolta = info.storico?.find((x) => serieLavoro(x).length)
  const tinta = TINTE[e.gruppo] ?? '#5cc8ff'

  const aggiungiFoto = async (f: File | undefined) => {
    if (!f) return
    const immagine = await comprimiFoto(f)
    await db.foto.put({ id: `esercizio-${e.id}-${Date.now()}`, tipo: 'esercizio', rif: e.id, data: giorno(), immagine })
  }

  return (
    <div className="mx-auto max-w-xl">
      <nav className="mb-3 flex items-center gap-3" aria-label="Esercizi del giorno">
        <Link to="/" aria-label="Torna a Oggi" className="grid size-11 shrink-0 place-items-center rounded-full bg-s2">
          <ChevronLeft className="size-6" aria-hidden="true" />
        </Link>
        <div className="flex min-w-0 flex-1 gap-1">
          {g.esercizi.map((v, k) => {
            const finito = info.finiti?.includes(v.esercizio) || (k === i && daFare < 0)
            return (
              <Link key={`${v.esercizio}-${k}`} to={`/allenamento/${data}/${k}`} replace aria-label={`${k + 1}. ${trovaEsercizio(v.esercizio)?.nome ?? ''}${finito ? ', finito' : ''}`} aria-current={k === i ? 'step' : undefined} className="grid h-11 min-w-0 flex-1 place-items-center">
                <span className={clsx('block w-full rounded-full transition-all', k === i ? 'h-2.5' : 'h-1.5', k !== i && !finito && 'bg-s3')} style={k === i ? { background: tinta } : finito ? { background: 'var(--g-costanza)' } : undefined} />
              </Link>
            )
          })}
        </div>
        <span className="shrink-0 text-[15px] font-semibold tabular-nums">
          {i + 1}/{g.esercizi.length}
        </span>
      </nav>

      <section className="palco overflow-hidden rounded-[32px] shadow-card" style={{ '--tinta': tinta } as CSSProperties}>
        <div className="relative px-6 pt-4 max-[359px]:px-4">
          <p className="absolute top-4 left-4 z-1 grid justify-items-start gap-1.5 text-[13px] font-semibold">
            <span className="rounded-full px-3 py-1 text-[#0b1026]" style={{ background: tinta }}>{e.gruppo}</span>
            {voce.superserie && <span className="rounded-full bg-white/15 px-3 py-1">Superserie {voce.superserie}</span>}
          </p>
          <span aria-hidden="true" className="faro absolute inset-x-[14%] top-0 h-[92%]" />
          <span aria-hidden="true" className="pedana absolute inset-x-[12%] bottom-0 h-12" />
          <div className="relative mx-auto max-w-[262px] max-[359px]:max-w-[210px] [&_figcaption]:hidden">
            <InMovimento e={e} />
          </div>
        </div>

        <header className="px-5 pt-2 text-center max-[359px]:px-4">
          <h1 className="text-[clamp(28px,8.6vw,38px)] leading-[1.04] font-extrabold text-balance">{e.nome}</h1>
          <p className="mt-1.5 text-[15px] leading-snug text-balance text-white/80">{consiglio.testo}</p>
          {dolore && <p className="mt-2 rounded-xl bg-[#ff5d5f]/20 px-3 py-2 text-[15px] font-semibold">{dolore}</p>}
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-3.5 p-4.5 max-[359px]:p-3.5">
          <ul aria-label="Le serie" className={clsx('flex flex-wrap justify-center', serie.length > 5 ? 'gap-1.5' : 'gap-2.5')}>
            {serie.map((x, k) => (
              <li key={k}>
                <button
                  type="button"
                  aria-pressed={k === qui}
                  aria-label={`${nomeSerie(k)}${x.fatta ? ', fatta' : ''}`}
                  onClick={() => setToccata(k)}
                  className={clsx('relative grid place-items-center rounded-full border-[3px] font-titolo text-lg font-extrabold tabular-nums transition-transform active:scale-90', serie.length > 5 ? 'size-11 max-[359px]:size-9.5' : 'size-12 max-[359px]:size-11', k === qui && !x.fatta && 'disco-ora', !x.fatta && k !== qui && 'border-white/20 text-white/70')}
                  style={x.fatta ? { background: tinta, borderColor: k === qui ? '#fff' : tinta, color: '#0b1026' } : k === qui ? { borderColor: tinta } : undefined}
                >
                  {/* il foro del disco */}
                  {x.fatta ? <Check className="size-5" strokeWidth={4} aria-hidden="true" /> : x.riscaldamento ? <Flame className="size-5" aria-hidden="true" /> : nomeSerie(k).slice(6)}
                </button>
              </li>
            ))}
          </ul>

          <AnelloRecupero />

          {attiva && (
            <div>
              <p className="mb-2 text-center text-[15px] font-semibold text-white/80">
                {nomeSerie(qui)}
                {!attiva.riscaldamento && ` di ${totLavoro}`}
              </p>
              <div className={clsx('grid gap-2.5', conKg ? 'grid-cols-2' : 'grid-cols-[minmax(0,1fr)]')}>
                {conKg && <Numero valore={attiva.kg} passo={e.salto >= 5 ? 2.5 : 1.25} unita="kg" etichetta={`${nomeSerie(qui)}, chili`} onCambia={(kg) => cambiaKg(qui, kg)} />}
                <Numero valore={attiva.rip} passo={e.aTempo ? 5 : 1} unita={e.aTempo ? 'secondi' : e.perGamba ? 'per gamba' : 'ripetizioni'} etichetta={`${nomeSerie(qui)}, ${e.aTempo ? 'secondi' : 'ripetizioni'}`} onCambia={(rip) => cambia(qui, { rip })} />
              </div>
              {ultimaVolta && !attiva.riscaldamento && (
                <p className="mt-2.5 text-center text-[14px] text-white/70">
                  Ultima volta: <span className="tabular-nums">{serieLavoro(ultimaVolta).map((x) => (x.kg ? `${numero(x.kg)}×${x.rip}` : x.rip)).join('  ')}</span>
                </p>
              )}
            </div>
          )}

          {attiva && !attiva.fatta && (
            <button
              type="button"
              onClick={(ev) => {
                scoppio('💪', ev.currentTarget)
                spunta(qui)
                setToccata(null)
              }}
              className="tasto-serie flex min-h-16 items-center justify-center gap-2.5 rounded-2xl font-titolo text-xl font-extrabold transition-transform active:scale-[.97]"
            >
              <Check className="size-6" strokeWidth={4} aria-hidden="true" /> {attiva.riscaldamento ? 'Riscaldamento fatto' : `${nomeSerie(qui)} fatta`}
            </button>
          )}
          {attiva?.fatta && (
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => spunta(qui)} className="min-h-12 rounded-xl bg-white/12 px-2 font-semibold active:scale-95">
                Non l’ho fatta
              </button>
              <button type="button" onClick={() => setToccata(null)} className="min-h-12 rounded-xl bg-white/12 px-2 font-semibold active:scale-95">
                Va bene così
              </button>
            </div>
          )}

          {daFare < 0 && (
            <div className="carta-su text-center">
              <Bilanciere quota={1} className="mx-auto block w-full max-w-72" />
              <p className="mt-2 font-titolo text-2xl font-extrabold">Esercizio finito!</p>
            </div>
          )}
          {su && (
            <p className="rounded-2xl bg-white/10 p-3 text-center text-[15px]" role="status">
              <b>
                Hai alzato: da {numero(su.prima)} a {numero(su.ora)} kg
              </b>
              <span className="block text-white/75 tabular-nums">
                {su.fatte} di {su.totali} serie a {numero(su.ora)} kg
              </span>
              {!e.aTempo && consiglio.kg > 0 && su.ora > consiglio.kg && su.fatte < su.totali && (
                <span className="mt-1 block text-[13px] text-white/70">Con più peso ti propongo meno ripetizioni ({ripConPiuPeso(consiglio.kg, consiglio.rip, su.ora)}): è normale, poi le fai risalire.</span>
              )}
            </p>
          )}
          {avviso && (
            <p role="status" className="rounded-2xl bg-white/10 p-3 text-center text-[15px] font-semibold">
              {avviso}
            </p>
          )}
        </div>
      </section>

      {(daFare < 0 || !!voto) && (
        <Card className="mt-4">
          <Voto voto={voto} onVoto={scegli} nota="Da 8 in su la prossima volta provi a salire, da 4 in giù resti o scendi." />
        </Card>
      )}

      {/* ultimo esercizio: manca solo la cyclette */}
      {g.tipo === 'palestra' && i === g.esercizi.length - 1 && <Cyclette data={data} className="mt-4" />}

      <nav className="mt-4 flex gap-2.5" aria-label="Cambia esercizio">
        <Bottone disabled={i === 0} aria-label="Esercizio precedente" className="min-h-14 px-4!" onClick={() => vai(`/allenamento/${data}/${i - 1}`)}>
          <ChevronLeft aria-hidden="true" />
        </Bottone>
        {i < g.esercizi.length - 1 ? (
          <Bottone variante={daFare < 0 ? 'primario' : 'normale'} className="min-h-14 min-w-0 flex-1" onClick={() => vai(`/allenamento/${data}/${i + 1}`)}>
            <span className="truncate">Prossimo: {trovaEsercizio(g.esercizi[i + 1].esercizio)?.nome ?? ''}</span> <ChevronRight aria-hidden="true" />
          </Bottone>
        ) : (
          <Bottone variante={daFare < 0 ? 'primario' : 'normale'} className="min-h-14 flex-1" onClick={() => vai('/')}>
            Fine allenamento <Check aria-hidden="true" />
          </Bottone>
        )}
      </nav>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2.5">
        <Apri titolo="Come si fa">
          <ol className="grid list-decimal gap-1.5 pl-5 text-[15px]">
            {e.passi.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          {e.errore && (
            <p className="mt-3 text-[15px]">
              <b>Errore da evitare:</b> {e.errore}
            </p>
          )}
          <div className="mt-4 grid grid-cols-[110px_minmax(0,1fr)] items-center gap-3 max-[359px]:text-[14px]">
            <MappaMuscoli muscoli={e} />
            <LegendaMuscoli muscoli={e} />
          </div>
        </Apri>

        <Apri titolo="Serie, recupero e note">
          <div className="flex flex-wrap gap-2">
            <Bottone piccolo onClick={() => salva([...serie, { ...(serie[serie.length - 1] ?? { kg: consiglio.kg, rip: consiglio.rip }), fatta: false, riscaldamento: false }])}>
              <Plus aria-hidden="true" /> Serie
            </Bottone>
            {serie.length > 1 && (
              <Bottone
                piccolo
                onClick={() => {
                  setToccata(null)
                  salva(serie.slice(0, -1))
                }}
              >
                <Trash2 aria-hidden="true" /> Togli l’ultima
              </Bottone>
            )}
            <Bottone piccolo onClick={() => avviaTimer(voce.recupero, e.nome)}>
              <Timer aria-hidden="true" /> Recupero {voce.recupero} s
            </Bottone>
          </div>
          <label className="mt-3 block">
            <span className="text-sm text-mut">Note (sensazioni, regolazioni della macchina…)</span>
            <input value={note} onChange={(ev) => setNote(ev.target.value)} onBlur={() => salva(serie, note)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-s1 px-3" placeholder="es. sedile al 4" />
          </label>
          {info.foto && <img src={info.foto.immagine} alt={`La tua foto di ${e.nome}`} className="mt-3 max-h-72 w-full rounded-xl object-cover" />}
          <label className={clsx(classiBottone('normale', true), 'mt-3 cursor-pointer max-[359px]:whitespace-normal')}>
            <Camera aria-hidden="true" /> {info.foto ? 'Cambia la tua foto' : 'Aggiungi una tua foto della macchina'}
            <input type="file" accept="image/*" className="sr-only" onChange={(ev) => void aggiungiFoto(ev.target.files?.[0])} />
          </label>
        </Apri>

        {piatti && (
          <Apri titolo={`Dischi per lato (${numero(kgDischi)} kg)`}>
            <p className="text-[15px] text-mut">Bilanciere da {imp.bilanciere} kg, poi su ogni lato:</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label={`Per lato: ${piatti.perLato.map(numero).join(' + ')} kg`}>
              {piatti.perLato.length === 0 && <span className="text-mut">nessun disco</span>}
              {piatti.perLato.map((d, j) => (
                <span key={j} className="grid min-w-12 place-items-center rounded-lg bg-s3 px-2 font-bold tabular-nums" style={{ height: 28 + Math.min(d, 25) * 2 }}>
                  {numero(d)}
                </span>
              ))}
            </div>
            {piatti.resto > 0 && <p className="mt-2 text-sm text-mut">Mancano {numero(piatti.resto)} kg: arrotonda al peso più vicino.</p>}
          </Apri>
        )}

        <Apri titolo="Record e ultime volte">
          <div className="grid grid-cols-2 gap-3">
            <Dato titolo="Massimale oggi" valore={rmOggi ? `${numero(Math.round(rmOggi))} kg` : '—'} />
            <Dato titolo="Il tuo record" valore={rec.massimale ? `${numero(Math.round(rec.massimale))} kg` : '—'} />
          </div>
          <p className="mt-2 text-[13px] text-mut">Il massimale è il peso che, in teoria, solleveresti una volta sola (formula di Epley). Non serve provarlo davvero.</p>
          {(info.storico?.length ?? 0) > 0 && (
            <ul className="mt-3 grid gap-1.5 text-[15px]">
              {info.storico!.slice(0, 4).map((x) => (
                <li key={x.id} className="flex justify-between gap-3">
                  <span className="text-mut">{dataBreve(x.data)}</span>
                  <span className="tabular-nums">
                    {serieLavoro(x)
                      .map((y) => (y.kg ? `${numero(y.kg)}×${y.rip}` : `${y.rip}`))
                      .join('  ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to={`/esercizi/${e.id}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-acct">
            Tutto lo storico
          </Link>
        </Apri>
      </div>
    </div>
  )
}

/** Il colore del faro, per gruppo muscolare. */
const TINTE: Record<string, string> = { Petto: '#ff9466', Schiena: '#5cc8ff', Spalle: '#b39dff', Gambe: '#4fe0a0', Tricipiti: '#ffc857', Bicipiti: '#ffc857', Addome: '#ff8fc0' }

function Apri({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-line bg-s1">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
        {titolo}
        <ChevronRight className="size-5 shrink-0 text-mut transition-transform group-open:rotate-90" aria-hidden="true" />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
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
    <div className="rounded-3xl bg-white/10 p-2.5 text-center">
      <label className="block">
        <span className="sr-only">{etichetta}</span>
        <input
          inputMode="decimal"
          value={testo}
          onChange={(ev) => setTesto(ev.target.value)}
          onFocus={(ev) => ev.target.select()}
          onBlur={conferma}
          onKeyDown={(ev) => ev.key === 'Enter' && (ev.target as HTMLInputElement).blur()}
          className="w-full min-w-0 rounded-xl bg-transparent text-center font-titolo text-[50px] leading-[1.1] font-extrabold tracking-tight tabular-nums outline-none focus:bg-white/10 max-[359px]:text-[40px]"
        />
        <span aria-hidden="true" className="block text-[13px] text-white/70">{unita}</span>
      </label>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" aria-label={`${etichetta}: meno ${String(passo).replace('.', ',')}`} onClick={() => onCambia(Math.max(0, Math.round((valore - passo) * 100) / 100))} className="grid h-12 place-items-center rounded-2xl bg-white/12 transition-transform active:scale-90">
          <Minus className="size-5" strokeWidth={3} aria-hidden="true" />
        </button>
        <button type="button" aria-label={`${etichetta}: più ${String(passo).replace('.', ',')}`} onClick={() => onCambia(Math.round((valore + passo) * 100) / 100)} className="grid h-12 place-items-center rounded-2xl bg-white/12 transition-transform active:scale-90">
          <Plus className="size-5" strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
