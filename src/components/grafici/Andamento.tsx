import { TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Seduta } from '../../db/db'
import { kgMassimo } from '../../lib/allenamento/calcoli'
import { dataBreve, daGiorno, numero } from '../../lib/allenamento/piano'
import type { Dati } from '../../lib/coach/analisi'
import { formatoRitmo, ritmo } from '../../lib/corsa/corsa'
import { FORZA, PESO, RITMO_ORA, type Correzioni } from '../../lib/obiettivi/anno'
import { classiBottone } from '../ui/Bottone'
import { Card } from '../ui/Card'
import { Segmentato } from '../ui/Segmentato'
import { GraficoArea } from './Area'
import type { Punto } from './Linea'

const uno = (n: number) => numero(Math.round(n * 10) / 10)

/** I tre grafici che dicono se stai migliorando: ritmo di corsa, zavorra, peso. */
export function Andamento({ d, correzioni }: { d: Dati; correzioni: Correzioni }) {
  const [quale, setQuale] = useState<'trazioni-kg' | 'dip-kg'>('trazioni-kg')
  const corse: Punto[] = d.corse
    .filter((c) => c.km >= 1 && c.minuti > 0 && c.tipo !== 'ripetute')
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((c) => ({ x: daGiorno(c.data).getTime(), y: ritmo(c), etichetta: `${dataBreve(c.data)}: ${formatoRitmo(ritmo(c))} al km su ${numero(c.km)} km` }))
  const zavorra: Punto[] = d.sedute
    .filter((s: Seduta) => s.esercizio === (quale === 'trazioni-kg' ? 'trazioni-zavorrate' : 'dip-zavorrati') && kgMassimo(s) > 0)
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((s) => ({ x: daGiorno(s.data).getTime(), y: kgMassimo(s), etichetta: `${dataBreve(s.data)}: +${numero(kgMassimo(s))} kg` }))
  const pesi: Punto[] = d.misure
    .filter((m) => m.peso)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((m) => ({ x: daGiorno(m.id).getTime(), y: m.peso!, etichetta: `${dataBreve(m.id)}: ${uno(m.peso!)} kg` }))
  const kg = correzioni.traguardi?.[quale] || FORZA[quale].traguardo
  const diff = (p: Punto[]) => (p.length > 1 ? p[p.length - 1].y - p[0].y : 0)
  const secondi = Math.round(diff(corse) * 60)
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Riquadro
        titolo="Ritmo di corsa"
        valore={corse.length ? formatoRitmo(corse[corse.length - 1].y) : ''}
        unita="al km"
        cambio={secondi ? { testo: `${Math.abs(secondi)} secondi al km più ${secondi < 0 ? 'veloce' : 'lento'} dall’inizio`, su: secondi < 0 } : undefined}
        vuoto={{ testo: 'Segna la prima corsa e la linea parte da lì.', link: '/corsa', nome: 'Segna una corsa' }}
        punti={corse}
      >
        {corse.length > 0 && <GraficoArea punti={corse} colore="var(--g-corsa)" alContrario formatta={(v) => `${formatoRitmo(v)} al km`} descrizione="Ritmo medio delle corse, in alto è più veloce" traguardo={{ valore: RITMO_ORA, nome: 'Traguardo 6:00' }} />}
      </Riquadro>
      <Riquadro
        titolo="Zavorra"
        valore={zavorra.length ? `+${numero(zavorra[zavorra.length - 1].y)}` : ''}
        unita="kg"
        cambio={diff(zavorra) ? { testo: `${uno(Math.abs(diff(zavorra)))} kg ${diff(zavorra) > 0 ? 'in più' : 'in meno'} dall’inizio`, su: diff(zavorra) > 0 } : undefined}
        vuoto={{ testo: 'Appena segni una serie con la cintura, compare qui.', link: '/', nome: 'Vai a Oggi' }}
        punti={zavorra}
        scelta={
          <Segmentato
            etichetta="Esercizio"
            valore={quale}
            onCambia={setQuale}
            opzioni={[
              { valore: 'trazioni-kg', etichetta: 'Trazioni' },
              { valore: 'dip-kg', etichetta: 'Dip' },
            ]}
          />
        }
      >
        {zavorra.length > 0 && <GraficoArea key={quale} punti={zavorra} colore="var(--g-forza)" formatta={(v) => `+${numero(v)} kg`} descrizione={`Zavorra: ${FORZA[quale].nome}`} traguardo={{ valore: kg, nome: `Traguardo +${numero(kg)} kg` }} />}
      </Riquadro>
      <Riquadro
        titolo="Peso"
        valore={pesi.length ? uno(pesi[pesi.length - 1].y) : ''}
        unita="kg"
        cambio={Math.abs(diff(pesi)) >= 0.1 ? { testo: `${uno(Math.abs(diff(pesi)))} kg ${diff(pesi) > 0 ? 'in più' : 'in meno'} dall’inizio`, su: diff(pesi) > 0 } : undefined}
        vuoto={{ testo: 'Pesati una volta a settimana, sempre alla stessa ora.', link: '/corpo', nome: 'Segna il peso' }}
        punti={pesi}
      >
        {pesi.length > 0 && <GraficoArea punti={pesi} colore="var(--g-peso)" formatta={(v) => `${uno(v)} kg`} descrizione="Peso del corpo" fascia={{ ...PESO, nome: `Dove vuoi arrivare: ${PESO.da}-${PESO.a} kg` }} />}
      </Riquadro>
    </div>
  )
}

function Riquadro({ titolo, valore, unita, cambio, vuoto, punti, scelta, children }: { titolo: string; valore: string; unita: string; cambio?: { testo: string; su: boolean }; vuoto: { testo: string; link: string; nome: string }; punti: Punto[]; scelta?: React.ReactNode; children: React.ReactNode }) {
  const Freccia = cambio?.su ? TrendingUp : TrendingDown
  return (
    <Card>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{titolo}</h2>
        {scelta}
      </div>
      {punti.length ? (
        <>
          <p className="mt-1 font-titolo text-5xl leading-none font-extrabold tracking-tight">
            {valore} <span className="text-lg font-semibold tracking-normal text-mut">{unita}</span>
          </p>
          <p className="mt-2 mb-4 flex min-h-5 items-center gap-1.5 text-[14px] text-mut">
            {cambio && <Freccia className="size-4 text-ink" aria-hidden="true" />}
            {cambio?.testo ?? (punti.length === 1 ? 'Questo è il punto di partenza: dal prossimo si vede la linea.' : 'Stabile dall’inizio')}
          </p>
          {children}
        </>
      ) : (
        <div className="relative mt-3 overflow-hidden rounded-2xl bg-s2 p-5">
          <svg viewBox="0 0 320 110" className="absolute inset-x-0 bottom-0 w-full" aria-hidden="true">
            <path d="M0,96 C50,92 70,70 110,74 S180,54 210,46 S280,28 320,10 V110 H0Z" fill="var(--s3)" opacity=".55" />
            <path d="M0,96 C50,92 70,70 110,74 S180,54 210,46 S280,28 320,10" fill="none" stroke="var(--mut)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
          </svg>
          <div className="relative grid min-h-36 content-between justify-items-start gap-4">
            <p className="max-w-56 text-[15px]">{vuoto.testo}</p>
            <Link to={vuoto.link} className={classiBottone('normale', true)}>
              {vuoto.nome}
            </Link>
          </div>
        </div>
      )}
    </Card>
  )
}
