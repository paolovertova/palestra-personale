import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { volumeSeduta, serieLavoro } from '../../lib/allenamento/calcoli'
import { dataLunga, numero, type TipoGiorno } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { formatoDurata, formatoRitmo, NOMI_CORSA, ritmo } from '../../lib/corsa/corsa'
import type { Appuntamento } from '../../lib/diario/calendario'
import { PASTI } from '../../lib/diario/diario'
import { festaDi } from '../../lib/diario/feste'
import type { GiornoMese } from '../../lib/diario/mese'
import { rifCorsa } from '../../lib/diario/ricordi'
import { leggiPianoCibo, pastiDelPiano } from '../../lib/diario/pianoCibo'
import { trovaEsercizio } from '../../lib/esercizi/catalogo'
import { Figura } from '../figure/Figura'
import { ListaPasti } from '../cibo/ListaPasti'
import { TastoCamminata } from '../oggi/Camminata'
import { ListaIntegratori } from '../oggi/ListaIntegratori'
import { TastoMalato } from '../oggi/Malato'
import { FotoUscita } from '../oggi/Ricordi'
import { TastoVoto } from '../oggi/VotoCorsa'
import { TessereStella } from '../oggi/Stelle'
import { IconaMedicina, IconaPasto } from '../scene/Icone'
import { useCompagno } from '../../hooks/useCompagno'
import { Disegno, FONDO, momentoDi, type Scena } from '../scene/Scene'
import { Bottone, classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { RigaAppuntamento } from './RigaAppuntamento'

const SCENA: Record<TipoGiorno, Scena> = { palestra: 'palestra', corsa: 'corsa', mobilita: 'mobilita', riposo: 'riposo' }

/** Il giorno toccato nel calendario: il suo disegno, l'allenamento, i pasti e gli appuntamenti. */
export function Giornata({ x, d, oggi, impegni, onNuovo, onModifica }: { x: GiornoMese; d: Dati; oggi: string; impegni: Appuntamento[]; onNuovo: () => void; onModifica: (a: Appuntamento) => void }) {
  const cibo = useLiveQuery(leggiPianoCibo, [])
  const pasti = pastiDelPiano(cibo, x.data)
  const conPasti = PASTI.filter((p) => pasti?.[p.id]?.length)
  const festa = festaDi(x.data)
  const drago = useCompagno()
  const scena: Scena = festa ? 'cielo' : SCENA[x.tipo]
  const corse = d.corse.filter((c) => c.data === x.data)
  const sedute = d.sedute.filter((s) => s.data === x.data && serieLavoro(s).length)
  const cambiato = x.fatto && x.tipo !== x.g.tipo
  const titolo = x.pausa ?? (cambiato ? { palestra: 'Palestra', corsa: 'Corsa', mobilita: 'Mobilità', riposo: 'Riposo' }[x.tipo] : x.gara ? `Gara${x.g.corsa ? ` · ${numero(x.g.corsa.km)} km` : ''}` : x.g.nome)
  return (
    <Card className="overflow-hidden p-0!">
      <div className="sotto-scena relative text-white" style={{ background: FONDO[scena] }}>
        <div className="relative overflow-hidden">
          <Disegno scena={scena} drago={drago?.forma ?? 0} momento={festa ? 'notte' : momentoDi(new Date().getHours())} mese={Number(x.data.slice(5, 7)) - 1} giorno={Number(x.data.slice(8))} className="block aspect-[390/170] w-full" />
          <div className="absolute inset-x-0 -bottom-px h-16" style={{ background: `linear-gradient(0deg, ${FONDO[scena]}, transparent)` }} />
        </div>
        <div className="relative px-5 pt-1 pb-4">
          <p className="text-[14px] font-semibold text-white/80 first-letter:uppercase">
            {x.data === oggi ? 'Oggi, ' : ''}
            {dataLunga(x.data)}
            {festa && ` · ${festa.nome}`}
          </p>
          <h2 className="flex items-center gap-2.5 font-titolo text-[28px] leading-tight font-extrabold">
            {x.malato && <IconaMedicina className="h-9 shrink-0" />}
            {titolo}
          </h2>
          {x.malato && <p className="mt-1 text-[15px] text-white/80">Quello che non hai fatto non pesa.</p>}
          {x.fatto && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#178a62] px-3 py-1 text-[14px] font-semibold">
              <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Fatto
            </p>
          )}
        </div>
      </div>
      <div className="grid gap-5 p-5">
        {corse.map((c) => (
          <div key={c.id} className="grid gap-3">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <b className="font-titolo text-4xl font-extrabold tracking-tight">{numero(c.km)} km</b>
              <span className="text-mut">
                in {formatoDurata(c.minuti)}, {formatoRitmo(ritmo(c))} al km
              </span>
            </p>
            <TastoVoto corsa={c} />
            <FotoUscita rif={rifCorsa(c.id)} data={c.data} />
          </div>
        ))}
        {sedute.length > 0 && (
          <p className="flex flex-wrap items-baseline gap-x-3">
            <b className="font-titolo text-4xl font-extrabold tracking-tight">{sedute.reduce((t, s) => t + serieLavoro(s).length, 0)} serie</b>
            <span className="text-mut">{numero(Math.round(sedute.reduce((t, s) => t + volumeSeduta(s), 0)))} kg sollevati in tutto</span>
          </p>
        )}
        {!x.fatto && x.g.tipo === 'corsa' && (
          <p className="text-[15px] text-mut">
            {x.gara ? 'Il giorno che aspettavi: parti piano e goditela.' : `${NOMI_CORSA[x.g.corsa?.tipo ?? 'facile']}. ${x.g.corsa?.fissa ? `${numero(x.g.corsa.km)} km, a ritmo tranquillo.` : 'I km li decide l’app dalle tue ultime corse.'}`}
          </p>
        )}
        {x.g.tipo === 'palestra' && !cambiato && (
          <ul className="-mx-5 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 [scrollbar-width:none]">
            {x.g.esercizi.map((v, i) => {
              const e = trovaEsercizio(v.esercizio)
              return e ? (
                <li key={i} className="w-28 shrink-0 snap-start">
                  <Figura id={e.id} modello={e.modello} muscoli={e} etichetta="" className="aspect-square rounded-2xl" />
                  <span className="mt-1.5 block text-[13px] leading-tight font-semibold">{e.nome}</span>
                  <span className="block text-[13px] text-mut">
                    {v.serie} × {v.rip}
                    {e.aTempo ? ' s' : ''}
                  </span>
                </li>
              ) : null
            })}
          </ul>
        )}
        {x.data < oggi && conPasti.length > 0 && (
          <div>
            <h3 className="mb-2 text-[15px] font-bold">Cosa hai mangiato</h3>
            <ListaPasti data={x.data} compatta />
          </div>
        )}
        {x.data < oggi && !!d.integratori?.length && (
          <div>
            <h3 className="mb-2 text-[15px] font-bold">Integratori presi</h3>
            <ListaIntegratori data={x.data} compatta />
          </div>
        )}
        {x.data >= oggi && conPasti.length > 0 && (
          <div>
            <h3 className="mb-2 text-[15px] font-bold">Cosa mangi</h3>
            <ul className="grid gap-2">
              {conPasti.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <IconaPasto id={p.id} className="size-9 shrink-0" />
                  <span className="line-clamp-2 min-w-0 flex-1 text-[14px] leading-snug">{pasti![p.id]!.join(' · ')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {x.data <= oggi && (
          <div>
            <h3 className="mb-2 text-[15px] font-bold">Stelle bonus</h3>
            <TessereStella data={x.data} />
          </div>
        )}
        {impegni.length > 0 && (
          <div>
            <h3 className="mb-2 text-[15px] font-bold">Appuntamenti</h3>
            <ul className="grid gap-2">
              {impegni.map((a) => (
                <RigaAppuntamento key={a.id} a={a} data={x.data} onModifica={() => onModifica(a)} />
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {x.data === oggi && (
            <Link to="/" className={classiBottone('primario')}>
              Apri Oggi <ArrowRight aria-hidden="true" />
            </Link>
          )}
          <Bottone onClick={onNuovo}>
            <Plus aria-hidden="true" /> Appuntamento
          </Bottone>
          {x.data <= oggi && <TastoCamminata data={x.data} />}
          {x.data <= oggi && <TastoMalato data={x.data} malato={x.malato} passato={x.data < oggi} />}
        </div>
      </div>
    </Card>
  )
}
