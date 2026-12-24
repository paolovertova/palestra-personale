import { useId } from 'react'
import { formatoRitmo } from '../../lib/corsa/corsa'

const tra = (a: number, b: number, t: number) => a + (b - a) * t

/** Gomito tra spalla e mano: due ossa lunghe uguali, piegato in fuori. */
function gomito(sx: number, sy: number, hx: number, hy: number, osso: number, verso: number): [number, number] {
  const d = Math.min(Math.hypot(hx - sx, hy - sy), osso * 2 - 0.01) || 0.01
  const alto = Math.sqrt(osso * osso - (d * d) / 4)
  return [(sx + hx) / 2 + (verso * alto * Math.abs(hy - sy)) / d, (sy + hy) / 2 + (alto * Math.abs(hx - sx)) / d]
}

/** Un atleta visto di fronte, con le mani ferme sulla sbarra (o sulle parallele) e il corpo che sale. */
export function Atleta({ x, mani, larghezza, spalle, acceso = true, scala = 1 }: { x: number; mani: number; larghezza: number; spalle: number; acceso?: boolean; scala?: number }) {
  const id = useId().replace(/:/g, '')
  const s = scala
  const osso = 21 * s
  const braccio = (v: number) => {
    const [sx, hx] = [x + v * 12.5 * s, x + v * larghezza]
    const [gx, gy] = gomito(sx, spalle, hx, mani, osso, v)
    return `M${sx},${spalle} L${gx.toFixed(1)},${gy.toFixed(1)} L${hx},${mani}`
  }
  const pelle = acceso ? `url(#${id}p)` : 'var(--s3)'
  const abito = acceso ? `url(#${id}m)` : 'var(--s3)'
  const gambe = acceso ? '#eda884' : 'var(--s3)'
  return (
    <g>
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd2b0" />
          <stop offset="1" stopColor="#eda884" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7ad6ff" />
          <stop offset="1" stopColor="#2f8fd8" />
        </linearGradient>
      </defs>
      {/* gambe */}
      <path d={`M${x - 5 * s},${spalle + 41 * s} L${x - 6 * s},${spalle + 61 * s} L${x - 4.5 * s},${spalle + 82 * s} M${x + 5 * s},${spalle + 41 * s} L${x + 6 * s},${spalle + 61 * s} L${x + 4.5 * s},${spalle + 82 * s}`} fill="none" stroke={gambe} strokeWidth={7.5 * s} strokeLinecap="round" strokeLinejoin="round" />
      {/* pantaloncini e scarpe */}
      {acceso && (
        <>
          <path d={`M${x - 9.5 * s},${spalle + 38 * s} H${x + 9.5 * s} L${x + 11 * s},${spalle + 58 * s} H${x + 1.5 * s} L${x},${spalle + 50 * s} L${x - 1.5 * s},${spalle + 58 * s} H${x - 11 * s}Z`} fill="#20304a" stroke="#20304a" strokeWidth={2 * s} strokeLinejoin="round" />
          <path d={`M${x - 5 * s},${spalle + 85 * s} h${-3 * s} M${x + 5 * s},${spalle + 85 * s} h${3 * s}`} stroke="#ff8a4c" strokeWidth={7 * s} strokeLinecap="round" />
        </>
      )}
      {/* busto a V */}
      <path d={`M${x - 15 * s},${spalle - 2 * s} Q${x},${spalle - 8 * s} ${x + 15 * s},${spalle - 2 * s} Q${x + 14 * s},${spalle + 18 * s} ${x + 9 * s},${spalle + 40 * s} Q${x},${spalle + 45 * s} ${x - 9 * s},${spalle + 40 * s} Q${x - 14 * s},${spalle + 18 * s} ${x - 15 * s},${spalle - 2 * s}Z`} fill={abito} />
      {acceso && <path d={`M${x - 8 * s},${spalle + 9 * s} q${8 * s},${5 * s} ${16 * s},0 M${x},${spalle + 5 * s} v${28 * s}`} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth={1.4 * s} strokeLinecap="round" />}
      {/* testa */}
      <rect x={x - 3.5 * s} y={spalle - 11 * s} width={7 * s} height={9 * s} fill={pelle} />
      <circle cx={x} cy={spalle - 17 * s} r={8.5 * s} fill={pelle} />
      {acceso && <path d={`M${x - 8.7 * s},${spalle - 17 * s} a${8.7 * s},${8.7 * s} 0 0 1 ${17.4 * s},0 q${-4 * s},${-4 * s} ${-9 * s},${-3.4 * s} t${-8.4 * s},${3.4 * s}Z`} fill="#4a3226" />}
      {/* braccia */}
      <path d={`${braccio(-1)} ${braccio(1)}`} fill="none" stroke={pelle} strokeWidth={7 * s} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

const Sbarra = ({ y, da, a }: { y: number; da: number; a: number }) => (
  <g>
    <rect x={da} y={y - 3} width={a - da} height="6" rx="3" fill="var(--fig-mac)" />
    <rect x={da} y={y - 2.2} width={a - da} height="1.6" rx=".8" fill="#fff" opacity=".35" />
  </g>
)

/** Le tacche delle ripetizioni: una per ripetizione, si accendono dal basso. */
function Tacche({ x, y, alto, n, fatte }: { x: number; y: number; alto: number; n: number; fatte: number }) {
  const passo = alto / n
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x} y={y + alto - (i + 1) * passo + 1} width="15" height={Math.max(2, passo - 2)} rx={Math.min(3, passo / 3)} fill={i < fatte ? 'var(--acc)' : 'var(--s3)'} />
      ))}
    </g>
  )
}

/** Trazioni: più ti avvicini al traguardo, più l'atleta sale col mento sopra la sbarra. */
export function DisegnoTrazioni({ quota, fatte, traguardo }: { quota: number; fatte: number; traguardo: number }) {
  return (
    <svg viewBox="0 0 160 170" className="block h-auto w-full" aria-hidden="true">
      <Sbarra y={34} da={6} a={122} />
      <path d="M12,34 V164 M116,34 V164" stroke="var(--fig-mac)" strokeWidth="5" strokeLinecap="round" opacity=".45" />
      <Atleta x={64} mani={34} larghezza={27} spalle={tra(72, 42, quota)} />
      <Tacche x={138} y={14} alto={150} n={Math.min(30, traguardo)} fatte={fatte} />
    </svg>
  )
}

/** Dip: da braccia piegate in basso a braccia tese in alto. */
export function DisegnoDip({ quota, fatte, traguardo }: { quota: number; fatte: number; traguardo: number }) {
  return (
    <svg viewBox="0 0 160 170" className="block h-auto w-full" aria-hidden="true">
      <Atleta x={64} mani={82} larghezza={25} spalle={tra(74, 42, quota)} />
      {[39, 89].map((x) => (
        <g key={x}>
          <path d={`M${x},86 V162 M${x - 12},163 H${x + 12}`} stroke="var(--fig-mac)" strokeWidth="5" strokeLinecap="round" />
          <circle cx={x} cy="84" r="5.5" fill="var(--fig-mac)" />
          <circle cx={x - 1.5} cy="82.5" r="1.8" fill="#fff" opacity=".45" />
        </g>
      ))}
      <Tacche x={138} y={14} alto={150} n={Math.min(30, traguardo)} fatte={fatte} />
    </svg>
  )
}

/** Muscle up: un atleta sopra la sbarra per ogni muscle up; quelli da fare restano in ombra. */
export function DisegnoMuscleUp({ fatti, traguardo }: { fatti: number; traguardo: number }) {
  const n = Math.min(6, traguardo)
  const largo = 330 / n
  const scala = n > 4 ? 0.72 : 1
  return (
    <svg viewBox="0 0 350 160" className="block h-auto w-full" aria-hidden="true">
      <path d="M8,82 V156 M342,82 V156" stroke="var(--fig-mac)" strokeWidth="6" strokeLinecap="round" opacity=".45" />
      {Array.from({ length: n }, (_, i) => (
        <Atleta key={i} x={10 + largo * (i + 0.5)} mani={80} larghezza={21 * scala} spalle={80 - 40 * scala} acceso={i < fatti} scala={scala} />
      ))}
      <Sbarra y={82} da={0} a={350} />
    </svg>
  )
}

/** I dischi appesi alla catena: uno ogni 2,5 kg, si accendono dal basso. */
export function DisegnoZavorra({ kg, traguardo }: { kg: number; traguardo: number }) {
  const id = useId().replace(/:/g, '')
  const n = Math.min(10, Math.max(1, Math.round(traguardo / 2.5)))
  const accesi = Math.floor(kg / 2.5 + 0.01)
  const h = Math.min(17, 100 / n)
  const base = 142
  return (
    <svg viewBox="0 0 160 170" className="block h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`}>
          <stop offset="0" stopColor="#1d6fae" />
          <stop offset=".35" stopColor="#7ad6ff" />
          <stop offset="1" stopColor="#1a5f96" />
        </linearGradient>
        <linearGradient id={`${id}s`}>
          <stop offset="0" stopColor="var(--s3)" />
          <stop offset=".35" stopColor="var(--line)" />
          <stop offset="1" stopColor="var(--s3)" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="157" rx="56" ry="8" fill="#000" opacity=".22" />
      {Array.from({ length: n }, (_, i) => {
        const y = base - i * h
        const si = i < accesi
        const f = si ? `url(#${id}a)` : `url(#${id}s)`
        return (
          <g key={i}>
            <path d={`M30,${y - h + 3} v${h - 3} a50,12 0 0 0 100,0 v${-(h - 3)}Z`} fill={f} stroke={si ? '#0f4775' : 'var(--fig-mac)'} strokeOpacity={si ? 0.6 : 0.35} strokeWidth="1" />
            <ellipse cx="80" cy={y - h + 3} rx="50" ry="12" fill={si ? '#8fdcff' : 'var(--s2)'} stroke={si ? '#c9efff' : 'var(--fig-mac)'} strokeOpacity={si ? 1 : 0.55} strokeWidth="1.2" />
            <ellipse cx="80" cy={y - h + 3} rx="34" ry="7.6" fill="none" stroke={si ? '#2f8fd8' : 'var(--s3)'} strokeWidth="1.4" />
            <ellipse cx="80" cy={y - h + 3} rx="8" ry="2.6" fill="var(--s1)" />
          </g>
        )
      })}
      {/* la catena esce dal foro del disco più alto */}
      {Array.from({ length: 12 }, (_, i) => base - n * h + 1 - i * 8).filter((y) => y > -8).map((y, i) => (
        <ellipse key={y} cx="80" cy={y} rx={i % 2 ? 1.6 : 3.6} ry="5.4" fill="none" stroke="var(--fig-mac)" strokeWidth="2.2" />
      ))}
    </svg>
  )
}

/** Il cronometro: l'anello va dal ritmo di partenza ai 6:00 al km. */
export function Cronometro({ quota, ora }: { quota: number; ora: number | null }) {
  const id = useId().replace(/:/g, '')
  const R = 58
  const giro = 2 * Math.PI * R
  const angolo = quota * 360
  return (
    <svg viewBox="0 0 170 186" className="block h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffc27a" />
          <stop offset="1" stopColor="#ff6b2c" />
        </linearGradient>
      </defs>
      <rect x="77" y="4" width="16" height="16" rx="4" fill="var(--fig-mac)" />
      <rect x="70" y="2" width="30" height="8" rx="4" fill="var(--fig-mac)" />
      <rect x="132" y="28" width="12" height="16" rx="4" transform="rotate(42 138 36)" fill="var(--fig-mac)" />
      <circle cx="85" cy="102" r="76" fill="var(--fig-mac)" opacity=".35" />
      <circle cx="85" cy="102" r="70" fill="var(--s2)" />
      {Array.from({ length: 60 }, (_, i) => (
        <path key={i} d={`M85,${i % 5 ? 53 : 55} V50`} stroke="var(--mut)" strokeWidth={i % 5 ? 0.8 : 1.6} opacity={i % 5 ? 0.45 : 0.9} transform={`rotate(${i * 6} 85 102)`} />
      ))}
      <circle cx="85" cy="102" r={R + 4} fill="none" stroke="var(--s3)" strokeWidth="7" />
      {quota > 0 && <circle cx="85" cy="102" r={R + 4} fill="none" stroke={`url(#${id}c)`} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(giro * (R + 4)) / R}`} strokeDashoffset={((giro * (R + 4)) / R) * (1 - quota)} transform="rotate(-90 85 102)" />}
      <g transform={`rotate(${angolo} 85 102)`}>
        <circle cx="85" cy="40" r="6" fill="#fff" stroke="#ff7a35" strokeWidth="3" />
      </g>
      <text x="85" y="108" textAnchor="middle" fontSize="31" fontWeight="800" fill="var(--ink)" fontFamily="var(--font-titolo)">
        {ora ? formatoRitmo(ora) : '–'}
      </text>
      <text x="85" y="125" textAnchor="middle" fontSize="11.5" fill="var(--mut)">
        al km
      </text>
    </svg>
  )
}

/** La bilancia: lancetta sul peso di adesso, fascia accesa tra 78 e 80 kg. */
export function Bilancia({ peso, da, a, partenza }: { peso: number | null; da: number; a: number; partenza: number | null }) {
  const id = useId().replace(/:/g, '')
  const min = Math.floor(Math.min(da - 6, (partenza ?? da) - 1, (peso ?? da) - 1))
  const max = Math.ceil(Math.max(a + 2, (peso ?? a) + 1))
  const [cx, cy, R] = [130, 122, 92]
  const ang = (v: number) => Math.PI * (1 - (v - min) / (max - min))
  const p = (v: number, r = R) => `${(cx + r * Math.cos(ang(v))).toFixed(1)},${(cy - r * Math.sin(ang(v))).toFixed(1)}`
  const arco = (x: number, y: number, r = R) => `M${p(x, r)} A${r},${r} 0 0 1 ${p(y, r)}`
  return (
    <svg viewBox="0 0 260 142" className="block h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`}>
          <stop offset="0" stopColor="#8b6cf5" />
          <stop offset="1" stopColor="#c9b4ff" />
        </linearGradient>
      </defs>
      <path d={arco(min, max)} fill="none" stroke="var(--s3)" strokeWidth="16" strokeLinecap="round" />
      <path d={arco(da, a)} fill="none" stroke={`url(#${id}b)`} strokeWidth="16" />
      {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((v) => (
        <path key={v} d={`M${p(v, R - 14)} L${p(v, R - (v % 2 ? 18 : 21))}`} stroke="var(--mut)" strokeWidth="1.4" opacity=".6" />
      ))}
      {[da, a].map((v) => {
        const [x, y] = p(v, R + 18).split(',')
        return (
          <text key={v} x={x} y={Number(y) + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">
            {v}
          </text>
        )
      })}
      {peso !== null && (
        <g>
          <path d={`M${p(peso, 58)} L${p(peso, R + 3)}`} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
          <circle cx={p(peso).split(',')[0]} cy={p(peso).split(',')[1]} r="4.5" fill="var(--s1)" stroke="var(--ink)" strokeWidth="3" />
        </g>
      )}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="36" fontWeight="800" fill="var(--ink)" fontFamily="var(--font-titolo)">
        {peso === null ? '–' : peso.toLocaleString('it-IT', { maximumFractionDigits: 1 })}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="12" fill="var(--mut)">
        kg adesso
      </text>
    </svg>
  )
}

/** Il ciclo di cinque settimane: quattro salgono, la quinta è una valle dove si riprende fiato. */
export function DisegnoCiclo({ settimana, saltato = false }: { settimana: number | null; saltato?: boolean }) {
  const id = useId().replace(/:/g, '')
  const alte = [44, 60, 76, 92, saltato ? 92 : 30]
  return (
    <svg viewBox="0 0 320 136" className="block h-auto w-full" role="img" aria-label={settimana ? `Settimana ${settimana} di 5 del ciclo` : 'Il ciclo di cinque settimane, da iniziare'}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fdcff" />
          <stop offset="1" stopColor="#2f8fd8" />
        </linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#1fa876" />
        </linearGradient>
      </defs>
      {alte.map((h, i) => {
        const x = 8 + i * 63
        const qui = settimana === i + 1
        const passata = settimana !== null && i + 1 < settimana
        const riposo = i === 4 && !saltato
        return (
          <g key={i}>
            <rect x={x} y={112 - h} width="52" height={h} rx="12" fill={qui || passata ? `url(#${id}${riposo ? 'r' : 's'})` : 'var(--s3)'} opacity={passata ? 0.45 : 1} />
            {riposo && <path d={`M${x + 31},${112 - h - 27} a11,11 0 1 0 9,17 a9,9 0 0 1 -9,-17Z`} fill={qui ? '#6ee7b7' : 'var(--mut)'} />}
            {qui && !riposo && <circle cx={x + 26} cy={112 - h - 11} r="5" fill="var(--acc)" className="impulso-lieve" />}
            <text x={x + 26} y="131" textAnchor="middle" fontSize="12" fontWeight={qui ? 800 : 500} fill={qui ? 'var(--ink)' : 'var(--mut)'}>
              {riposo ? 'scarico' : `sett. ${i + 1}`}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
