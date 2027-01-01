import { useLiveQuery } from 'dexie-react-hooks'
import { Check } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { cassetto, ROSA } from '../../app/versione'
import { eMalato, giorno, giornoDelPiano } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { integratoriCompleti, obiettiviDelGiorno, obiettiviDellaSettimana, type Obiettivo } from '../../lib/diario/obiettivi'
import { pianoRispettato } from '../../lib/diario/pianoCibo'
import { leggiSalute } from '../../lib/diario/salute'
import { ListaPasti } from '../cibo/ListaPasti'
import { StellaOro } from '../scene/Stella'
import { Oggetto, OGGETTO_DEL_GIORNO } from '../tre/Oggetto'
import { Card } from '../ui/Card'
import { festeggia } from '../ui/Festa'
import { Finestra } from '../ui/Finestra'
import { UMORI } from '../../lib/diario/diario'
import { Acqua } from './Acqua'
import { CheckIn } from './CheckIn'
import { DalGarmin } from './DalGarmin'
import { ListaIntegratori } from './ListaIntegratori'
import { TessereStella } from './Stelle'

const FESTA = cassetto('festa-giornata')
const giorniSu = (n: number, su: number) => `Questa settimana ${n} ${n === 1 ? 'giorno' : 'giorni'} su ${su}`

/** Tutta la giornata in quattro tondi: l'anello si riempie, un tocco apre quello che c'è da spuntare. */
export function LaGiornata({ d, onAllenamento }: { d: Dati; onAllenamento: () => void }) {
  const oggi = giorno(d.oggi)
  const [aperto, setAperto] = useState<Obiettivo['id'] | null>(null)
  const salute = useLiveQuery(() => leggiSalute(oggi), [oggi])
  const malato = eMalato(d.piano, oggi)
  const lista = obiettiviDelGiorno(d, oggi)
  const sett = obiettiviDellaSettimana(d)
  const tutti = !malato && lista.every((o) => o.fatto)
  const integratori = integratoriCompleti(d, oggi)
  const cibo = pianoRispettato(d.pianoCibo, d.ciboFatti, oggi)
  const come = d.benessere.find((b) => b.id === oggi)
  const g = giornoDelPiano(d.piano, oggi)
  const allenamento = lista.find((o) => o.id === 'allenamento')

  // la festa una volta sola al giorno, quando l'ultimo obiettivo si completa
  useEffect(() => {
    if (!tutti || localStorage.getItem(FESTA) === oggi) return
    localStorage.setItem(FESTA, oggi)
    festeggia('Giornata perfetta! 🏆')
  }, [tutti, oggi])

  const conto = (x: { fatti: number; totale: number }) => (x.fatti >= x.totale ? 'Fatto' : `${x.fatti} di ${x.totale}`)
  return (
    <Card>
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold">{tutti ? 'Giornata perfetta' : 'La tua giornata'}</h2>
        <span className="shrink-0 text-[14px] text-mut">
          {sett.allenamenti.fatti} su {sett.allenamenti.previsti} <span aria-hidden="true">in settimana</span>
          <span className="sr-only">allenamenti fatti in settimana</span>
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {allenamento && (
          <Tondo nome={g.tipo === 'riposo' ? 'Riposo' : g.tipo === 'corsa' ? 'Corsa' : g.tipo === 'mobilita' ? 'Mobilità' : 'Palestra'} stato={allenamento.fatto ? (g.tipo === 'riposo' ? 'Recupera' : 'Fatto') : 'Da fare'} quota={allenamento.fatto ? 1 : 0} onApri={onAllenamento}>
            <Oggetto nome={OGGETTO_DEL_GIORNO[g.tipo]} className="w-13" />
          </Tondo>
        )}
        <Tondo nome="Integratori" stato={integratori.totale ? conto({ fatti: integratori.presi, totale: integratori.totale }) : 'Nessuno'} quota={integratori.totale ? integratori.presi / integratori.totale : 0} onApri={() => setAperto('integratori')}>
          <Oggetto nome="capsula" className="w-12" />
        </Tondo>
        <Tondo nome="Pasti" stato={cibo ? conto(cibo) : 'Liberi'} quota={cibo ? cibo.fatti / cibo.totale : 0} onApri={() => setAperto('cibo')}>
          <Oggetto nome="mela" className="w-11" />
        </Tondo>
        <Tondo nome="Come stai" stato={come ? UMORI[come.umore - 1] : 'Da dire'} quota={come ? 1 : 0} onApri={() => setAperto('umore')}>
          <Oggetto nome="cuore" className="w-11" />
        </Tondo>
      </div>
      {!ROSA && <DalGarmin data={oggi} malato={malato} />}
      {!ROSA && <Acqua data={oggi} />}
      <h3 className="mt-5 mb-2.5 flex items-center gap-1.5 text-[15px] font-semibold">
        <StellaOro className="size-5" /> Stelle bonus
      </h3>
      <TessereStella data={oggi} />

      {aperto === 'integratori' && (
        <Finestra titolo="Integratori di oggi" onChiudi={() => setAperto(null)}>
          <ListaIntegratori data={oggi} compatta />
          <p className="mt-3 flex items-center justify-between gap-3 text-[14px] text-mut">
            {sett.integratori.passati > 0 ? giorniSu(sett.integratori.giorni, sett.integratori.passati) : ''}
            <Link to="/integratori" className="inline-flex min-h-11 items-center font-semibold text-acct">
              Tutti gli integratori
            </Link>
          </p>
        </Finestra>
      )}
      {aperto === 'cibo' && (
        <Finestra titolo="I pasti di oggi" onChiudi={() => setAperto(null)}>
          <ListaPasti data={oggi} compatta />
          <p className="mt-3 flex items-center justify-between gap-3 text-[14px] text-mut">
            {sett.cibo.passati > 0 ? giorniSu(sett.cibo.giorni, sett.cibo.passati) : ''}
            <Link to="/cibo" className="inline-flex min-h-11 items-center font-semibold text-acct">
              Tutta la settimana
            </Link>
          </p>
        </Finestra>
      )}
      {aperto === 'umore' && (
        <Finestra titolo="Come stai oggi?" onChiudi={() => setAperto(null)}>
          <CheckIn data={oggi} attuale={come} sonno={salute?.sonnoOre} onSalvato={() => setAperto(null)} />
        </Finestra>
      )}
    </Card>
  )
}

function Tondo({ nome, stato, quota, onApri, children }: { nome: string; stato: string; quota: number; onApri: () => void; children: ReactNode }) {
  const fatto = quota >= 1
  return (
    <button type="button" onClick={onApri} className="grid min-w-0 justify-items-center rounded-2xl py-1 text-center transition-transform active:scale-94">
      <span className="relative grid size-17 place-items-center max-[359px]:size-14.5">
        <svg viewBox="0 0 68 68" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="34" cy="34" r="30" fill="var(--s2)" stroke="var(--s3)" strokeWidth="5" />
          <circle cx="34" cy="34" r="30" fill="none" stroke={fatto ? 'var(--g-costanza)' : 'var(--acc)'} strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={`${quota} 2`} opacity={quota ? 1 : 0} className="transition-[stroke-dasharray] duration-700" />
        </svg>
        <span className="relative">{children}</span>
        {fatto && (
          <span className="spunta absolute -right-0.5 bottom-0 grid size-6 place-items-center rounded-full bg-[var(--g-costanza)] text-white ring-3 ring-s1" aria-hidden="true">
            <Check className="size-3.5" strokeWidth={4} />
          </span>
        )}
      </span>
      <span className="mt-1.5 text-[13px] leading-tight font-semibold max-[359px]:text-[11.5px] max-[359px]:tracking-tight">{nome}</span>
      <span className="text-[12px] leading-tight text-mut tabular-nums">{stato}</span>
    </button>
  )
}
