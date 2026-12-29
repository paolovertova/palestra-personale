import { useState } from 'react'
import { ROSA } from '../../app/versione'
import { db, type Benessere } from '../../db/db'
import { umoreDaVoto } from '../../lib/diario/diario'
import { oreTonde } from '../../lib/diario/salute'
import { Luna } from '../scene/Icone'
import { Bottone } from '../ui/Bottone'
import { scoppio } from '../ui/Festa'
import { CerchioUmore } from './Volto'

// l'emoji che vola quando salvi, una per umore (Triste … Felice)
const UMORI_EMOJI = ['😢', '😕', '🙂', '😊', '😄']

/** «Come stai oggi?»: la fiammella da accendere. Il sonno arriva dal Garmin; nella versione rosa, che non ce l'ha, si segna qui. È un diario: non cambia l'allenamento né la corsa. */
export function CheckIn({ data, attuale, sonno, onSalvato }: { data: string; attuale?: Benessere; /** Le ore prese dal Garmin. */ sonno?: number; onSalvato: () => void }) {
  // nei giorni segnati prima del cerchio c'è solo l'umore da 1 a 5
  const [voto, setVoto] = useState<number | undefined>(attuale && (attuale.voto ?? attuale.umore * 2))
  const [ore, setOre] = useState(attuale?.sonnoOre ?? (sonno ? oreTonde(sonno) : ROSA ? 7 : undefined))

  return (
    <div className="grid gap-4">
      <CerchioUmore voto={voto} onVoto={setVoto} />
      {ROSA && ore !== undefined && (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-2xl bg-linear-to-br from-[#8a2560] to-[#c2407f] p-4 text-white">
          <Luna ore={ore} className="row-span-2 size-16 min-[360px]:size-20" />
          <span className="text-sm font-semibold" id="ore-sonno">
            Quanto hai dormito
          </span>
          <span className="flex items-center gap-1 [&>button]:border-white/20 [&>button]:bg-white/12 [&>button]:px-4 [&>button]:text-white" role="group" aria-labelledby="ore-sonno">
            <Bottone aria-label="Mezz’ora in meno" onClick={() => setOre(Math.max(0, ore - 0.5))}>
              −
            </Bottone>
            <span className="min-w-12 flex-1 text-center font-titolo text-2xl font-bold tabular-nums">{ore.toLocaleString('it-IT')} h</span>
            <Bottone aria-label="Mezz’ora in più" onClick={() => setOre(Math.min(14, ore + 0.5))}>
              +
            </Bottone>
          </span>
        </div>
      )}
      <Bottone
        variante="primario"
        className="w-full"
        disabled={!voto}
        onClick={async (ev) => {
          if (!voto) return
          const umore = umoreDaVoto(voto)
          scoppio(UMORI_EMOJI[umore - 1], ev.currentTarget)
          // sonno e fatica restano a «normale» (3): non si chiedono più
          await db.benessere.put({ sonno: 3, fatica: 3, dolori: [], ...attuale, id: data, umore, voto, ...(ore === undefined ? {} : { sonnoOre: ore }) })
          onSalvato()
        }}
      >
        Salva
      </Bottone>
    </div>
  )
}
