import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, ChevronLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { NuovoEsercizio } from '../components/esercizi/NuovoEsercizio'
import { Figura, LegendaMuscoli, MappaMuscoli } from '../components/figure/Figura'
import { GraficoLinea } from '../components/grafici/Linea'
import { Bottone } from '../components/ui/Bottone'
import { Card } from '../components/ui/Card'
import { db } from '../db/db'
import { kgMassimo, massimaleSeduta, record, serieLavoro } from '../lib/allenamento/calcoli'
import { dataBreve, daGiorno, giorno, numero } from '../lib/allenamento/piano'
import { trovaEsercizio } from '../lib/esercizi/catalogo'
import { haDuePosizioni } from '../lib/esercizi/figure'
import { CREDITI_DISEGNI, LICENZA_DISEGNI, haDisegno } from '../lib/esercizi/disegni'
import { comprimiFoto } from '../lib/strumenti/foto'
import NonTrovata from './NonTrovata'

const ATTREZZI = { macchina: 'Macchina', bilanciere: 'Bilanciere', manubri: 'Manubri', cavo: 'Cavi', 'corpo libero': 'Corpo libero' }

export default function EsercizioDettaglio() {
  const { id = '' } = useParams()
  const [modifica, setModifica] = useState(false)
  const dati = useLiveQuery(async () => {
    const [sedute, foto, personale] = await Promise.all([db.sedute.where('esercizio').equals(id).toArray(), db.foto.where('rif').equals(id).toArray(), db.esercizi.get(id)])
    return { sedute: sedute.filter((s) => serieLavoro(s).length).sort((a, b) => a.data.localeCompare(b.data)), foto: foto.filter((f) => f.tipo === 'esercizio').sort((a, b) => b.data.localeCompare(a.data)), personale }
  }, [id])
  const e = trovaEsercizio(id)
  if (!dati) return null
  if (!e) return <NonTrovata />
  const rec = record(dati.sedute)
  const punti = dati.sedute.map((s) => ({ x: daGiorno(s.data).getTime(), y: e.aTempo || !kgMassimo(s) ? Math.max(...serieLavoro(s).map((x) => x.rip)) : kgMassimo(s), etichetta: `${dataBreve(s.data)}: ${serieLavoro(s).map((x) => (x.kg ? `${numero(x.kg)}×${x.rip}` : x.rip)).join(', ')}` }))
  const conPeso = e.kgIniziale > 0 && !e.aTempo

  const aggiungiFoto = async (f: File | undefined) => {
    if (!f) return
    await db.foto.put({ id: `esercizio-${e.id}-${Date.now()}`, tipo: 'esercizio', rif: e.id, data: giorno(), immagine: await comprimiFoto(f) })
  }

  return (
    <>
      <Link to="/esercizi" className="mb-3 inline-flex min-h-11 items-center gap-1 font-semibold text-acct">
        <ChevronLeft className="size-5" aria-hidden="true" /> Esercizi
      </Link>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-mut">
            {e.gruppo} · {ATTREZZI[e.attrezzo]}
          </p>
          <h1 className="text-[clamp(28px,4vw,40px)] leading-[1.1] font-extrabold">{e.nome}</h1>
        </div>
        {dati.personale && (
          <Bottone onClick={() => setModifica(true)}>
            <Pencil aria-hidden="true" /> Modifica
          </Bottone>
        )}
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <Card className="p-3">
            <div className={(haDuePosizioni(e.modello) || haDisegno(e.id)) ? 'grid grid-cols-2 gap-2' : ''}>
              {((haDuePosizioni(e.modello) || haDisegno(e.id)) ? (['A', 'B'] as const) : (['B'] as const)).map((p) => (
                <figure key={p} className="overflow-hidden rounded-xl bg-fig-sfondo">
                  <Figura id={e.id} modello={e.modello} posizione={p} muscoli={e} etichetta={`${e.nome}: ${p === 'A' ? 'partenza' : 'arrivo'}`} />
                  {(haDuePosizioni(e.modello) || haDisegno(e.id)) && <figcaption className="py-1 text-center text-[13px] text-mut">{p === 'A' ? '1. Partenza' : '2. Arrivo'}</figcaption>}
                </figure>
              ))}
            </div>
            {haDisegno(e.id) && (
              <a href={LICENZA_DISEGNI} target="_blank" rel="noreferrer" className="mt-1 block text-right text-[11px] text-mut">
                {CREDITI_DISEGNI}
              </a>
            )}
            <div className="mt-3 grid grid-cols-[110px_minmax(0,1fr)] items-center gap-3">
              <MappaMuscoli muscoli={e} />
              <LegendaMuscoli muscoli={e} />
            </div>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Come si fa</h2>
            <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-[15px]">
              {e.passi.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
            {e.errore && (
              <p className="mt-3 rounded-xl bg-s2 p-3 text-[15px]">
                <b>Errore tipico:</b> {e.errore}
              </p>
            )}
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Le tue foto</h2>
            <p className="mt-1 text-[15px] text-mut">Fotografa la macchina della tua palestra (e magari le regolazioni): la vedrai al posto della figura.</p>
            {dati.foto.length > 0 && (
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {dati.foto.map((f) => (
                  <li key={f.id} className="relative">
                    <img src={f.immagine} alt={`Foto del ${dataBreve(f.data)}`} className="aspect-square w-full rounded-xl object-cover" />
                    <button type="button" aria-label="Elimina la foto" onClick={() => confirm('Eliminare questa foto?') && void db.foto.delete(f.id)} className="absolute top-1.5 right-1.5 grid size-10 place-items-center rounded-full bg-black/60 text-white">
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-s2 px-4 font-semibold">
              <Camera className="size-5" aria-hidden="true" /> Aggiungi una foto
              <input type="file" accept="image/*" className="sr-only" onChange={(ev) => void aggiungiFoto(ev.target.files?.[0])} />
            </label>
          </Card>
        </div>

        <div className="grid content-start gap-4">
          <Card>
            <h2 className="text-lg font-bold">I tuoi record</h2>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <Dato titolo={conPeso ? 'Peso massimo' : 'Migliore'} valore={conPeso ? (rec.kg ? `${numero(rec.kg)} kg` : '—') : punti.length ? `${Math.max(...punti.map((p) => p.y))}${e.aTempo ? ' s' : ''}` : '—'} />
              <Dato titolo="Massimale stimato" valore={conPeso && rec.massimale ? `${numero(Math.round(rec.massimale))} kg` : '—'} />
              <Dato titolo="Sedute" valore={String(dati.sedute.length)} />
            </div>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">{conPeso ? 'Peso nel tempo' : e.aTempo ? 'Secondi nel tempo' : 'Ripetizioni nel tempo'}</h2>
            {punti.length >= 2 ? (
              <div className="mt-3">
                <GraficoLinea punti={punti} conPunti formattaY={(v) => numero(v)} descrizione={`Andamento di ${e.nome}`} />
              </div>
            ) : (
              <p className="mt-2 text-mut">Il grafico compare dopo due allenamenti.</p>
            )}
          </Card>
          {dati.sedute.length > 0 && (
            <Card>
              <h2 className="text-lg font-bold">Storico</h2>
              <ul className="mt-2 grid gap-1.5 text-[15px]">
                {[...dati.sedute].reverse().map((s) => (
                  <li key={s.id} className="flex justify-between gap-3 border-b border-line pb-1.5 last:border-0">
                    <span className="text-mut">{dataBreve(s.data)}</span>
                    <span className="text-right tabular-nums">
                      {serieLavoro(s).map((x) => (x.kg ? `${numero(x.kg)}×${x.rip}` : x.rip)).join('  ')}
                      {massimaleSeduta(s) > 0 && conPeso && <span className="ml-2 text-[13px] text-mut">(1RM ≈ {Math.round(massimaleSeduta(s))})</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      {modifica && dati.personale && <NuovoEsercizio categoria="palestra" attuale={dati.personale} onChiudi={() => setModifica(false)} />}
    </>
  )
}

function Dato({ titolo, valore }: { titolo: string; valore: string }) {
  return (
    <div className="rounded-xl bg-s2 p-3">
      <p className="text-[12px] leading-tight text-mut">{titolo}</p>
      <p className="mt-1 font-titolo text-xl font-extrabold tabular-nums">{valore}</p>
    </div>
  )
}
