import { ROSA } from '../../app/versione'
import clsx from 'clsx'
import { Check } from 'lucide-react'
import { useRef } from 'react'
import { daGiorno, dataLunga, NOMI_GIORNI, type TipoGiorno } from '../../lib/allenamento/piano'
import { festaDi } from '../../lib/diario/feste'
import type { GiornoMese } from '../../lib/diario/mese'
import { IconaGiorno, IconaMedicina } from '../scene/Icone'
import { StellaOro } from '../scene/Stella'

/** Il colore di ogni tipo di giorno: riempie la casella quando l'hai fatto. */
export const TINTA: Record<TipoGiorno, [string, string]> = {
  palestra: ROSA ? ['#d63d86', '#7a1f56'] : ['#1f78c4', '#123f7a'],
  corsa: ['#d9622a', '#7a2f3a'],
  mobilita: ['#7a5ae0', '#3f2f8a'],
  riposo: ['#2f3a72', '#1a2148'],
}

/** Il mese come un album: una casella disegnata per ogni giorno. Si cambia mese anche trascinando col dito. */
export function Mese({ giorni, vuoti, oggi, scelto, verso, impegni, stelle, onScegli, onMese }: { giorni: GiornoMese[]; vuoti: number; oggi: string; scelto: string; verso: number; impegni: (data: string) => number; stelle: (data: string) => number; onScegli: (data: string) => void; onMese: (n: number) => void }) {
  const inizio = useRef<{ x: number; y: number } | null>(null)
  const strisciato = useRef(false)
  return (
    <div
      className="touch-pan-y overflow-hidden"
      onPointerDown={(e) => {
        inizio.current = { x: e.clientX, y: e.clientY }
        strisciato.current = false
      }}
      onPointerUp={(e) => {
        const p = inizio.current
        inizio.current = null
        if (!p || Math.abs(e.clientX - p.x) < 60 || Math.abs(e.clientY - p.y) > 50) return
        strisciato.current = true
        onMese(e.clientX < p.x ? 1 : -1)
      }}
      onClickCapture={(e) => {
        if (strisciato.current) e.stopPropagation()
      }}
    >
      <div className="grid grid-cols-7 gap-1.5 pb-1.5 text-center text-[12px] font-semibold text-mut" aria-hidden="true">
        {NOMI_GIORNI.map((g) => (
          <span key={g}>{g.slice(0, 3)}</span>
        ))}
      </div>
      <div key={giorni[0].data} className={clsx('grid grid-cols-7 gap-1.5 p-0.5', verso > 0 ? 'mese-avanti' : verso < 0 ? 'mese-indietro' : undefined)}>
        {giorni.map((x, i) => (
          <Casella key={x.data} x={x} colonna={i === 0 ? vuoti + 1 : undefined} oggi={oggi} scelto={scelto === x.data} impegni={impegni(x.data)} stelle={stelle(x.data)} onScegli={() => onScegli(x.data)} />
        ))}
      </div>
    </div>
  )
}

function Casella({ x, colonna, oggi, scelto, impegni, stelle, onScegli }: { x: GiornoMese; colonna?: number; oggi: string; scelto: boolean; impegni: number; stelle: number; onScegli: () => void }) {
  const festa = festaDi(x.data)
  const passato = x.data < oggi
  const [a, b] = TINTA[x.tipo]
  const nome = x.pausa ?? x.g.nome
  return (
    <button
      type="button"
      aria-pressed={scelto}
      aria-current={x.data === oggi ? 'date' : undefined}
      aria-label={`${dataLunga(x.data)}: ${nome}${x.fatto ? ', fatto' : ''}${festa ? `, ${festa.nome}` : ''}${stelle ? `, ${stelle} ${stelle === 1 ? 'stella' : 'stelle'}` : ''}${impegni ? `, ${impegni} ${impegni === 1 ? 'appuntamento' : 'appuntamenti'}` : ''}`}
      onClick={onScegli}
      className={clsx(
        'relative grid h-[62px] content-between justify-items-center rounded-2xl pt-1.5 pb-2 transition-[scale] duration-150 active:scale-92 sm:h-[74px]',
        !x.fatto && (passato ? 'bg-s2/45' : 'bg-s2'),
        stelle > 0 && 'casella-stella',
        scelto ? 'outline-2 outline-ink' : x.data === oggi && 'outline-2 outline-acc',
      )}
      style={{ gridColumnStart: colonna, background: x.fatto ? `linear-gradient(160deg, ${a}, ${b})` : undefined }}
    >
      <span className={clsx('font-titolo text-[15px] leading-none font-bold tabular-nums', x.fatto ? 'text-white' : x.data === oggi ? 'text-acct' : passato && 'text-mut')}>{daGiorno(x.data).getDate()}</span>
      {x.malato ? (
        <IconaMedicina className="h-7 sm:h-8" />
      ) : festa ? (
        <span className="text-[22px] leading-none" aria-hidden="true">
          {festa.emoji}
        </span>
      ) : x.gara ? (
        <Coppetta />
      ) : (
        <IconaGiorno tipo={x.tipo} viva={x.data === oggi} className={clsx('h-6 sm:h-7', passato && !x.fatto && 'opacity-35 grayscale', !passato && x.tipo === 'riposo' && 'opacity-60')} />
      )}
      {x.fatto && (
        <span className="absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-[#22a97a] text-white ring-2 ring-s1" aria-hidden="true">
          <Check className="size-2.5" strokeWidth={5} />
        </span>
      )}
      {stelle > 0 && (
        <span className="stella-mese absolute -top-2.5 -left-2" aria-hidden="true">
          <StellaOro className="size-5" />
          {stelle > 1 && <b className="absolute inset-0 grid place-items-center pt-px text-[10px] leading-none font-extrabold text-[#5a3200]">{stelle}</b>}
        </span>
      )}
      {impegni > 0 && <span className="absolute bottom-[3px] h-[3px] w-5 rounded-full bg-[#ffd36a]" aria-hidden="true" />}
    </button>
  )
}

/** Il giorno di gara. */
const Coppetta = () => (
  <svg viewBox="0 0 36 28" className="h-7" aria-hidden="true">
    <path d="M11,5 q-7,0 -6,5 q1,5 8,5 M25,5 q7,0 6,5 q-1,5 -8,5" fill="none" stroke="#f0a52a" strokeWidth="2.6" />
    <path d="M10,2 h16 q0,14 -6,16 v4 h-4 v-4 q-6,-2 -6,-16Z" fill="#ffcf5a" />
    <path d="M11.5,22 h13 v4 h-13Z" fill="#b8702a" />
    <path d="M13,5 q0,7 3,10" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity=".7" />
  </svg>
)
