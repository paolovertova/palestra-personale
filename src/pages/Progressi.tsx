import clsx from 'clsx'
import { useLiveQuery } from 'dexie-react-hooks'
import { Scarico } from '../components/oggi/Scarico'
import { Ruler, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { CartolinaSettimana } from '../components/cartolina/Cartolina'
import { Andamento } from '../components/grafici/Andamento'
import { Colonne } from '../components/grafici/Colonne'
import { GraficoLinea } from '../components/grafici/Linea'
import { Fiamma, Medaglione } from '../components/scene/Icone'
import { Conta } from '../components/ui/Conta'
import { Bottone, classiBottone } from '../components/ui/Bottone'
import { Oggetto } from '../components/tre/Oggetto'
import { Card } from '../components/ui/Card'
import { Testata } from '../components/scene/Testata'
import { Segmentato } from '../components/ui/Segmentato'
import { kgMassimo, record, serieLavoro } from '../lib/allenamento/calcoli'
import { dataBreve, daGiorno, giorno, numero, piuGiorni } from '../lib/allenamento/piano'
import { parla } from '../lib/assistente/voce'
import { medaglie, puntiForti, resoconto, serieDiGiorni, settimana } from '../lib/coach/analisi'
import { caricaDati } from '../lib/coach/dati'
import { leggiCorrezioni } from '../lib/obiettivi/anno'
import { trovaEsercizio } from '../lib/esercizi/catalogo'
import { useImpostazioni } from '../store/impostazioni'

/** Cosa c'è scritto su ogni medaglia. */
const SIGLA: Record<string, string> = { primo: '1°', dieci: '10', cinquanta: '50', record5: '5 PR', record25: '25 PR', corsa1: '1°', '5k': '5K', '10k': '10K', mezza: '21K', '100km': '100', mob10: '10', serie7: '7', serie30: '30' }

type Vista = 'andamento' | 'settimana' | 'palestra' | 'corsa' | 'medaglie'

export default function Progressi() {
  const d = useLiveQuery(() => caricaDati(), [])
  const correzioni = useLiveQuery(leggiCorrezioni, [])
  const voce = useImpostazioni((s) => s.voce)
  const [vista, setVista] = useState<Vista>('andamento')
  const [scelto, setScelto] = useState('')
  if (!d) return null

  const ora = settimana(d, d.oggi)
  const prima = settimana(d, piuGiorni(d.oggi, -7))
  const serie = serieDiGiorni(d)
  const testoResoconto = resoconto(d)

  // le ultime 8 settimane
  const otto = Array.from({ length: 8 }, (_, k) => settimana(d, piuGiorni(d.oggi, -7 * (7 - k))))

  // esercizi fatti, il più frequente per primo
  const conteggio = new Map<string, number>()
  d.sedute.filter((s) => serieLavoro(s).length).forEach((s) => conteggio.set(s.esercizio, (conteggio.get(s.esercizio) ?? 0) + 1))
  const esercizi = [...conteggio.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  const es = scelto || esercizi[0] || ''
  const storico = d.sedute.filter((s) => s.esercizio === es && serieLavoro(s).length).sort((a, b) => a.data.localeCompare(b.data))
  const med = medaglie(d)

  return (
    <>
      <Testata
        scena="progressi"
        titolo="Progressi"
        sottotitolo="Come stai andando, settimana dopo settimana."
        azioni={
          <Link to="/corpo" className={classiBottone()}>
            <Ruler aria-hidden="true" /> Peso, misure e foto
          </Link>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero titolo="Giorni di fila" valore={String(serie)} icona={<Fiamma spenta={!serie} className="size-11" />} />
        <Numero titolo="Piano della settimana" valore={`${ora.fatti}/${ora.previsti}`} icona={<Oggetto nome="bersaglio" className="w-14" />} />
        <Numero titolo="Km questa settimana" valore={numero(ora.km)} confronto={ora.km - prima.km} unita="km" icona={<Oggetto nome="scarpa" className="w-14" />} />
        <Numero titolo="Medaglie" valore={`${med.filter((m) => m.presa).length}/${med.length}`} icona={<Oggetto nome="medaglia" className="w-14" />} />
      </div>
      <div className="-mx-4 mb-4 overflow-x-auto px-4 [scrollbar-width:none] [&>div]:flex-nowrap [&_button]:shrink-0">
        <Segmentato
          etichetta="Cosa vedere"
          valore={vista}
          onCambia={setVista}
          opzioni={[
            { valore: 'andamento', etichetta: 'Andamento' },
            { valore: 'settimana', etichetta: 'Resoconto' },
            { valore: 'palestra', etichetta: 'Palestra' },
            { valore: 'corsa', etichetta: 'Corsa' },
            { valore: 'medaglie', etichetta: 'Medaglie' },
          ]}
        />
      </div>

      {vista === 'andamento' && <Andamento d={d} correzioni={correzioni ?? {}} />}
      {vista === 'settimana' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <CartolinaSettimana d={d} />
          </div>
          <div className="lg:col-span-2">
            <Scarico data={giorno()} />
          </div>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Resoconto della settimana</h2>
              {voce && (
                <Bottone piccolo onClick={() => parla(testoResoconto)}>
                  <Volume2 aria-hidden="true" /> Ascolta
                </Bottone>
              )}
            </div>
            <p className="mt-2 text-[15px] whitespace-pre-line">{testoResoconto}</p>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">I tuoi punti forti</h2>
            <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[15px]">
              {puntiForti(d).map((p) => (
                <li key={p}>{p}</li>
              ))}
              {puntiForti(d).length === 0 && <li className="list-none text-mut">Allenati qualche giorno e li scopriamo insieme.</li>}
            </ul>
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="text-lg font-bold">Piano rispettato, ultime 8 settimane</h2>
            <div className="mt-3">
              <Colonne
                descrizione="Giorni del piano fatti per settimana"
                massimo={Math.max(1, ...otto.map((s) => s.previsti))}
                barre={otto.map((s, k) => ({ chiave: s.da, breve: k === 7 ? 'ora' : `${daGiorno(s.da).getDate()}/${daGiorno(s.da).getMonth() + 1}`, etichetta: k === 7 ? 'Questa' : `Dal ${dataBreve(s.da)}`, valore: s.fatti, testo: `${s.fatti}/${s.previsti}`, dettaglio: `${s.palestra} palestra, ${s.corse} corse, ${s.mobilita} mobilità` }))}
              />
            </div>
          </Card>
        </div>
      )}

      {vista === 'palestra' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Andamento di un esercizio</h2>
              {esercizi.length > 0 && (
                <select value={es} onChange={(e) => setScelto(e.target.value)} className="min-h-11 rounded-xl border border-line bg-s1 px-3" aria-label="Esercizio">
                  {esercizi.map((id) => (
                    <option key={id} value={id}>
                      {trovaEsercizio(id)?.nome ?? id}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {storico.length >= 2 ? (
              <div className="mt-3">
                <GraficoLinea
                  conPunti
                  descrizione={`Peso massimo di ${trovaEsercizio(es)?.nome ?? es}`}
                  formattaY={(v) => numero(v)}
                  punti={storico.map((s) => ({ x: daGiorno(s.data).getTime(), y: kgMassimo(s) || Math.max(...serieLavoro(s).map((x) => x.rip)), etichetta: `${dataBreve(s.data)}: ${numero(kgMassimo(s))} kg` }))}
                />
              </div>
            ) : (
              <p className="mt-2 text-mut">Servono almeno due allenamenti dello stesso esercizio per vedere il grafico.</p>
            )}
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="text-lg font-bold">Record personali</h2>
            {esercizi.length === 0 ? (
              <p className="mt-2 text-mut">Ancora nessun allenamento segnato.</p>
            ) : (
              <table className="mt-2 w-full text-[15px]">
                <thead>
                  <tr className="text-left text-[13px] text-mut">
                    <th className="py-1 font-medium">Esercizio</th>
                    <th className="py-1 text-right font-medium">Peso</th>
                    <th className="py-1 text-right font-medium">1RM stimato</th>
                  </tr>
                </thead>
                <tbody>
                  {esercizi.map((id) => {
                    const r = record(d.sedute.filter((s) => s.esercizio === id))
                    return (
                      <tr key={id} className="border-t border-line">
                        <td className="py-2">
                          <Link to={`/esercizi/${id}`} className="font-semibold">
                            {trovaEsercizio(id)?.nome ?? id}
                          </Link>
                          {r.quando && <span className="block text-[13px] text-mut">{dataBreve(r.quando)}</span>}
                        </td>
                        <td className="py-2 text-right tabular-nums">{r.kg ? `${numero(r.kg)} kg` : '—'}</td>
                        <td className="py-2 text-right tabular-nums">{r.massimale ? `${Math.round(r.massimale)} kg` : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="text-lg font-bold">Volume per settimana</h2>
            <p className="text-[13px] text-mut">Chili sollevati in tutto (peso × ripetizioni).</p>
            <div className="mt-3">
              <Colonne descrizione="Volume per settimana" barre={otto.map((s, k) => ({ chiave: s.da, breve: k === 7 ? 'ora' : `${daGiorno(s.da).getDate()}/${daGiorno(s.da).getMonth() + 1}`, etichetta: k === 7 ? 'Questa' : `Dal ${dataBreve(s.da)}`, valore: s.volume, testo: `${numero(s.volume)} kg` }))} />
            </div>
          </Card>
        </div>
      )}

      {vista === 'corsa' && (
        <div className="grid gap-4">
          <Card>
            <h2 className="text-lg font-bold">Chilometri per settimana</h2>
            <div className="mt-3">
              <Colonne colore="var(--g-corsa)" descrizione="Km per settimana" barre={otto.map((s, k) => ({ chiave: s.da, breve: k === 7 ? 'ora' : `${daGiorno(s.da).getDate()}/${daGiorno(s.da).getMonth() + 1}`, etichetta: k === 7 ? 'Questa' : `Dal ${dataBreve(s.da)}`, valore: s.km, testo: `${numero(s.km)} km`}))} />
            </div>
            <p className="mt-3 text-[15px]">
              In tutto: <b>{numero(Math.round(d.corse.reduce((t, c) => t + c.km, 0) * 10) / 10)} km</b> in {d.corse.length} corse.
            </p>
            <Link to="/corsa" className={clsx(classiBottone(), 'mt-4 w-full')}>
              Tutte le corse, le foto e i ritmi
            </Link>
          </Card>
        </div>
      )}

      {vista === 'medaglie' && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {med.map((m, k) => (
            <li key={m.id} className={clsx('grid content-start justify-items-center gap-1.5 rounded-2xl border p-4 text-center', m.presa ? 'border-[#f5b02e]/35 bg-s1 bg-linear-to-b from-[#f5b02e]/18 to-transparent' : 'border-line bg-s1')}>
              <Medaglione presa={m.presa} i={k} testo={SIGLA[m.id] ?? '★'} className="mb-1 h-28" />
              <span className="font-semibold">{m.nome}</span>
              <span className="text-[13px] text-mut">{m.descrizione}</span>
              {m.avanzamento && <span className="text-[13px] font-semibold tabular-nums">{m.avanzamento}</span>}
              <span className="sr-only">{m.presa ? 'Presa' : 'Non ancora presa'}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-[13px] text-mut">Dati aggiornati al {dataBreve(giorno())}.</p>
    </>
  )
}

function Numero({ titolo, valore, icona, confronto, unita }: { titolo: string; valore: string; icona?: React.ReactNode; confronto?: number; unita?: string }) {
  return (
    <Card className="p-4 max-[359px]:p-3">
      <div className="flex items-center justify-between gap-2 max-[359px]:gap-1 max-[359px]:[&>*:last-child]:w-10">
        <p className="font-titolo text-[34px] max-[359px]:text-[28px] leading-none font-extrabold tracking-tight tabular-nums"><Conta testo={valore} /></p>
        {icona}
      </div>
      <p className="mt-2 text-[14px] leading-tight text-mut">{titolo}</p>
      {confronto !== undefined && confronto !== 0 && (
        <p className="text-[13px] text-mut">
          {confronto > 0 ? '+' : '−'}
          {numero(Math.abs(Math.round(confronto * 10) / 10))} {unita} sulla settimana scorsa
        </p>
      )}
    </Card>
  )
}
