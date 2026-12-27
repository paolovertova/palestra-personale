import clsx from 'clsx'
import { useId } from 'react'
import { ROSA } from '../../app/versione'
import type { IdPasto } from '../../lib/diario/diario'
import type { GiornoPiano } from '../../lib/allenamento/piano'

/** Le cinque facce dell'umore, da Triste a Felice. */
export function Faccia({ umore, viva = false, className }: { umore: number; viva?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  const [a, b] = [['#8fa6ff', '#5468d8'], ['#8fd0ff', '#3f92d8'], ['#ffe08a', '#f0b02e'], ['#ffc27a', '#f58a2e'], ['#ffa48a', '#f0564a']][umore - 1]
  const bocca = ['M16,34 q8,-9 16,0', 'M17,33 q7,-4 14,0', 'M17,32 h14', 'M15,29 q9,9 18,0', 'M13,27 q11,16 22,0Z'][umore - 1]
  return (
    <svg viewBox="0 0 48 48" className={clsx(className, 'overflow-visible')} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <g className={viva ? `faccia-${umore}` : undefined} style={{ transformOrigin: '24px 40px' }}>
      <circle cx="24" cy="24" r="21" fill={`url(#${id})`} />
      <ellipse cx="17" cy="11" rx="8" ry="4" fill="#fff" opacity=".35" transform="rotate(-24 17 11)" />
      {umore === 5 ? <path d="M12,21 q4,-6 8,0 M28,21 q4,-6 8,0" fill="none" stroke="#2a1b3a" strokeWidth="3" strokeLinecap="round" /> : <path d="M16.5,19 v2.6 M31.5,19 v2.6" stroke="#2a1b3a" strokeWidth="4.6" strokeLinecap="round" className={viva ? 'occhi' : undefined} style={{ transformOrigin: '24px 20px' }} />}
      {umore === 1 && <path d="M12,15 l7,-2 M36,15 l-7,-2" stroke="#2a1b3a" strokeWidth="2.4" strokeLinecap="round" />}
      <path d={bocca} fill={umore === 5 ? '#2a1b3a' : 'none'} stroke="#2a1b3a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {umore === 1 && <path d="M34,25 q5,7 0,9 q-5,-2 0,-9Z" fill="#e6f4ff" className={viva ? 'lacrima' : undefined} />}
      {umore >= 4 && <g fill="#e2453a" opacity=".35"><circle cx="11" cy="28" r="3.4" /><circle cx="37" cy="28" r="3.4" /></g>}
      </g>
    </svg>
  )
}

const TINTE_PASTO: Record<IdPasto, string> = { colazione: '#7a4a2a', spuntino: '#1f6a4a', pranzo: '#a8432a', merenda: '#6a4a9a', cena: '#1c4a7a' }

/** Un piccolo disegno per ogni pasto. */
export function IconaPasto({ id, fatto = false, className }: { id: IdPasto; fatto?: boolean; className?: string }) {
  const disegni: Record<IdPasto, React.ReactNode> = {
    colazione: (
      <>
        <path className="vapore-piccolo" d="M17,13 q-3,-3 0,-6 M24,13 q-3,-3 0,-6" stroke="#ffe9d2" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".8" />
        <path d="M32,20 h3 a5.5,5.5 0 0 1 0,11 h-4" fill="none" stroke="#fff3e4" strokeWidth="3.4" />
        <path d="M10,17 h23 v12 a9,9 0 0 1 -9,9 h-5 a9,9 0 0 1 -9,-9Z" fill="#fff8ee" />
        <path d="M10,17 h23 v4 h-23Z" fill="#4a2814" />
      </>
    ),
    spuntino: (
      <>
        <path d="M24,16 q-11,-6 -14,4 q-2,13 9,20 q5,-2 10,0 q11,-7 9,-20 q-3,-10 -14,-4Z" fill="#ff5a4a" />
        <path d="M24,16 q0,-6 4,-9" stroke="#5a2f1c" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M27,11 q5,-6 10,-3 q-3,6 -10,3Z" fill="#8fe06a" />
        <path d="M14,20 q1,-3 4,-3" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity=".7" />
      </>
    ),
    pranzo: (
      <>
        <path d="M12,24 q-3,-9 6,-10 q4,-7 11,-3 q9,0 7,13Z" fill="#ffd98a" />
        <path d="M13,22 q3,-7 9,-3 q5,-8 13,2 M18,14 q5,0 6,5 M28,12 q-3,4 1,8" stroke="#e89a3a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx="21" cy="15" r="4" fill="#e0402e" />
        <circle cx="29" cy="17" r="3.2" fill="#c42f20" />
        <path d="M24,9 q5,-3 6,1 q-4,2 -6,-1Z" fill="#7ad05a" />
        <path d="M6,24 h36 q-1,14 -13,15 h-10 q-12,-1 -13,-15Z" fill="#fff8ee" />
        <path d="M8,29 h32" stroke="#ffb98a" strokeWidth="2.4" />
      </>
    ),
    merenda: (
      <>
        <path d="M24,8 a16,16 0 1 0 16,16 q-6,1 -7,-5 q-8,0 -9,-11Z" fill="#e8b070" />
        <path d="M24,8 a16,16 0 0 0 -13,25 a18,18 0 0 1 13,-25Z" fill="#ffd09a" opacity=".6" />
        <g fill="#5a2f1c"><circle cx="17" cy="20" r="2.6" /><circle cx="25" cy="25" r="2.8" /><circle cx="17" cy="30" r="2.4" /><circle cx="29" cy="33" r="2.4" /><circle cx="33" cy="26" r="1.8" /></g>
        <g fill="#e8b070"><circle cx="36" cy="12" r="2.2" /><circle cx="41" cy="16" r="1.4" /></g>
      </>
    ),
    cena: (
      <>
        <circle cx="24" cy="25" r="16" fill="#f4f8ff" />
        <circle cx="24" cy="25" r="11" fill="#dbe6f7" />
        <path d="M15,26 q1,-8 10,-8 q9,1 8,8 q-3,6 -10,5 q-7,0 -8,-5Z" fill="#ff9a6a" />
        <path d="M19,22 q3,3 1,7 M25,20 q3,4 1,9" stroke="#ffd9c2" strokeWidth="1.8" fill="none" />
        <path d="M28,32 q7,1 7,-6 q-6,0 -7,6Z M31,19 q5,0 5,5 q-5,0 -5,-5Z" fill="#6cc65a" />
      </>
    ),
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill={TINTE_PASTO[id]} />
      <g className={fatto ? 'gnam' : undefined} style={{ transformOrigin: '24px 26px' }}>
        {disegni[id]}
      </g>
    </svg>
  )
}

const TINTE_CAPSULA = [['#ff8a4c', '#ffd2b4'], ['#5cc8ff', '#d4f0ff'], ['#8b6cf5', '#ddd2ff'], ['#22a97a', '#c9f5e2'], ['#f0567a', '#ffd3de'], ['#f5b02e', '#fff0c4']]
/** Una capsula per integratore, ognuna col suo colore; quando è presa si apre. */
export function Capsula({ nome, presa, className }: { nome: string; presa: boolean; className?: string }) {
  const [c, chiaro] = TINTE_CAPSULA[[...nome].reduce((t, x) => t + x.charCodeAt(0), 0) % TINTE_CAPSULA.length]
  const apri = (v: number) => ({ transform: `translateX(${presa ? v * 4 : 0}px)`, transition: 'transform .45s cubic-bezier(.3,1.8,.5,1)' })
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill={c} opacity=".2" />
      <g transform="rotate(-40 24 24)">
        <g style={apri(-1)}>
          <path d="M24,16 h-8 a8,8 0 0 0 0,16 h8Z" fill={c} />
          <path d="M15,19.5 h6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
        </g>
        <g style={apri(1)}>
          <path d="M24,16 h8 a8,8 0 0 1 0,16 h-8Z" fill={chiaro} stroke={c} strokeWidth="1.6" />
          <path d="M27,19.5 h6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
        </g>
        {presa && <g fill={c} className="nasce"><circle cx="24" cy="21" r="1.7" /><circle cx="23.4" cy="25" r="1.4" /><circle cx="24.6" cy="28.4" r="1.6" /></g>}
      </g>
    </svg>
  )
}

/** Il disegnino di un giorno del piano: manubrio, scarpa, tappetino o luna. */
export function IconaGiorno({ tipo, viva = false, className }: { tipo: GiornoPiano['tipo']; viva?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 36 28" className={clsx(className, viva && `giorno-${tipo}`, 'overflow-visible')} aria-hidden="true">
      {tipo === 'palestra' && (
        <>
          <path d="M8,14 h20" stroke="#dfe5f7" strokeWidth="3.4" />
          <path d="M8,14 h20" stroke="#8fa0c8" strokeWidth="1.2" />
          <rect x="6" y="4" width="6" height="20" rx="2.4" fill={ROSA ? '#e0408a' : '#2f8fd8'} />
          <rect x="24" y="4" width="6" height="20" rx="2.4" fill={ROSA ? '#e0408a' : '#2f8fd8'} />
          <rect x="1.6" y="8" width="4.6" height="12" rx="2" fill={ROSA ? '#ffb3d6' : '#7ad6ff'} />
          <rect x="29.8" y="8" width="4.6" height="12" rx="2" fill={ROSA ? '#ffb3d6' : '#7ad6ff'} />
        </>
      )}
      {tipo === 'corsa' && (
        <>
          <path d="M3,8 q4,3 9,-3 l3,1 q3,8 13,9 q6,1 6,6 h-31 q-2,-7 0,-13Z" fill="#ff8a4c" />
          <path d="M2.5,21 h32 q0,4 -4,4 h-25 q-3,0 -3,-4Z" fill="#fff3e4" />
          <path d="M16,10 l3.4,-2.4 M19.4,12.6 l3.2,-2.6 M23,14.4 l2.6,-2.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5,18 q7,-1 10,-6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".7" />
        </>
      )}
      {tipo === 'mobilita' && (
        <>
          <path d="M4,20 h22 v4 h-22Z" fill="#8b6cf5" />
          <circle cx="27" cy="18" r="6.5" fill="#a78bfa" />
          <path d="M27,18 m-3.4,0 a3.4,3.4 0 1 1 3.4,3.4" fill="none" stroke="#5a3ac8" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8,17 q4,-10 10,-10 q0,8 -10,10Z" fill="#6ee7b7" />
        </>
      )}
      {tipo === 'riposo' && (
        <>
          <path d="M20,3 a11,11 0 1 0 9,17 a10,10 0 0 1 -9,-17Z" fill={ROSA ? '#e0962a' : '#ffe08a'} />
          <path d="M27,4 l1,2.4 2.4,1 -2.4,1 -1,2.4 -1,-2.4 -2.4,-1 2.4,-1Z" fill={ROSA ? '#e0962a' : '#c9b8ff'} />
        </>
      )}
    </svg>
  )
}

/** Lo scarpone sul sentiero: la camminata. */
export const IconaCamminata = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 40 34" className={className} aria-hidden="true">
    <path d="M9,3 h12 l1,10 q1,4 8,5 q7,1 7,7 v1 h-30 q-1,-12 2,-23Z" fill="#c07a3e" />
    <path d="M9,3 h12 l.4,4 h-13Z" fill="#8a5227" />
    <path d="M29,17.8 q8,1 8,7.2 v1 h-7 q1,-5 -1,-8.200Z" fill="#e09a55" />
    <path d="M6,25.5 h32 v3 q0,2.5 -2.5,2.5 h-4 l-1.5,-2 h-6 l-1.5,2 h-14 q-2.5,0 -2.5,-2.500Z" fill="#3f8f5f" />
    <path d="M16,10 l6,-1 M16.5,13.5 l6.5,-1 M18,17 l6.5,-1.5" stroke="#ffe3b8" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M10.5,9 q-1,7 -.8,13" stroke="#f0b87c" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".8" />
  </svg>
)

/** La boccetta di medicina con la pastiglia: il giorno in cui stavi male. */
export const IconaMedicina = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 36 34" className={className} aria-hidden="true">
    <rect x="7" y="1" width="15" height="6.5" rx="2" fill="#fff" stroke="#c9d2ea" strokeWidth="1" />
    <path d="M11,2.5 v3.5 M14.5,2.5 v3.5 M18,2.5 v3.5" stroke="#c9d2ea" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M7.5,7.5 h14 q3.5,2.5 3.5,6 v15.5 q0,3.5 -3.5,3.5 h-14 q-3.5,0 -3.5,-3.5 v-15.5 q0,-3.5 3.5,-6Z" fill="#f2694f" />
    <path d="M7.5,11 q-1.2,1.4 -1.2,3.5 v12" stroke="#ffb3a1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <rect x="8.5" y="14" width="13" height="13" rx="2.5" fill="#fff" />
    <path d="M15,16.5 v8 M11,20.5 h8" stroke="#e23c4e" strokeWidth="3" strokeLinecap="round" />
    <g transform="rotate(-35 28 27)">
      <rect x="21" y="23.5" width="14" height="7" rx="3.5" fill="#fff" stroke="#c9d2ea" strokeWidth=".8" />
      <path d="M28,23.5 h3.5 a3.5,3.5 0 0 1 0,7 h-3.500Z" fill="#4fb7f0" />
    </g>
  </svg>
)

/** Il bilanciere si carica di dischi man mano che spunti le serie. */
export function Bilanciere({ quota, className }: { quota: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const dischi = [[22, 30], [18, 26], [15, 22], [12, 17]]
  const accesi = quota >= 1 ? 4 : Math.floor(quota * 4)
  const colori = ['#ff8a4c', ROSA ? '#ff7eb6' : '#5cc8ff', '#8b6cf5', '#22a97a']
  return (
    <svg viewBox="0 0 320 84" className={clsx(className, 'overflow-visible')} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f7ff" />
          <stop offset="1" stopColor="#8793b8" />
        </linearGradient>
      </defs>
      <g className={quota >= 1 ? 'solleva' : undefined}>
      <rect x="4" y="38" width="312" height="8" rx="4" fill={`url(#${id})`} />
      <path d="M126,42 h22 M172,42 h22" stroke="#5a6690" strokeWidth="8" strokeDasharray="1.6 2.4" />
      {[1, -1].map((v) => (
        <g key={v} transform={v === 1 ? undefined : 'translate(320,0) scale(-1,1)'}>
          <rect x="94" y="30" width="7" height="24" rx="2.5" fill="#aab4d4" />
          {dischi.map(([w, r], i) => {
            const x = 94 - dischi.slice(0, i + 1).reduce((t, d) => t + d[0] * 0.78 + 2.5, 0)
            const si = i < accesi
            return (
              <g key={i}>
                <rect x={x} y={42 - r * 1.25} width={w * 0.78} height={r * 2.5} rx="5" fill="var(--s3)" />
                {si && (
                  <g className="infila-sx" style={{ animationDelay: `${i * 0.12}s` }}>
                    <rect x={x} y={42 - r * 1.25} width={w * 0.78} height={r * 2.5} rx="5" fill={colori[i]} />
                    <rect x={x + 2.4} y={42 - r * 1.25 + 5} width="2.6" height={r * 2.5 - 10} rx="1.3" fill="#fff" opacity=".4" />
                  </g>
                )}
              </g>
            )
          })}
        </g>
      ))}
      </g>
    </svg>
  )
}

/** L'anello della giornata: uno spicchio per obiettivo. */
export function Anello({ fatti, className }: { fatti: boolean[]; className?: string }) {
  const id = useId().replace(/:/g, '')
  const n = fatti.length
  const giro = 2 * Math.PI * 50
  const pezzo = giro / n
  const quanti = fatti.filter(Boolean).length
  const giraA = (i: number) => `rotate(${-90 + (i * 360) / n + (9.5 / giro) * 360} 64 64)`
  return (
    <svg viewBox="0 0 128 128" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fe0ff" />
          <stop offset="1" stopColor="#8b6cf5" />
        </linearGradient>
      </defs>
      {fatti.map((_, i) => (
        <circle key={i} cx="64" cy="64" r="50" fill="none" stroke="var(--s3)" strokeWidth="13" strokeLinecap="round" strokeDasharray={`${Math.max(1, pezzo - 19)} ${giro}`} transform={giraA(i)} />
      ))}
      {fatti.slice(0, quanti).map((_, i) => (
        <circle key={i} cx="64" cy="64" r="50" fill="none" stroke={`url(#${id})`} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${Math.max(1, pezzo - 19)} ${giro}`} transform={giraA(i)} className="spicchio" style={{ animationDelay: `${i * 0.13}s` }} />
      ))}
      <text x="64" y="73" textAnchor="middle" fontSize="34" fontWeight="800" fill="var(--ink)" fontFamily="var(--font-titolo)">
        <tspan key={quanti} className="sfuma">
          {quanti}
        </tspan>
        <tspan fontSize="18" fontWeight="600" fill="var(--mut)">
          /{n}
        </tspan>
      </text>
    </svg>
  )
}

/** La luna del sonno: più dormi, più è piena. */
export function Luna({ ore, className }: { ore: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const q = Math.min(1, ore / 8)
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <circle cx="40" cy="40" r="25" />
        </clipPath>
      </defs>
      <circle cx="40" cy="40" r="36" fill="#fff3c4" opacity={0.08 + q * 0.12} />
      <circle cx="40" cy="40" r="25" fill="#2b3370" />
      <g clipPath={`url(#${id})`}>
        <circle cx="40" cy="40" r="25" fill="#ffedb8" />
        <circle cx="36" cy="40" r="25.5" fill="#2b3370" style={{ transform: `translate(${-q * (q >= 1 ? 54 : 48)}px, ${-q * 4}px)`, transition: 'transform .6s cubic-bezier(.3,1.3,.5,1)' }} />
        <g fill="#e2cc8a" opacity=".7">
          <circle cx="50" cy="32" r="4.5" />
          <circle cx="54" cy="48" r="3.2" />
          <circle cx="43" cy="53" r="2.4" />
        </g>
      </g>
    </svg>
  )
}

const TINTE_MEDAGLIA: [string, string, string][] = [['#ffe28a', '#e08a10', '#f0567a'], ['#e8eefb', '#8f9dc0', '#2f8fd8'], ['#ffc9a0', '#b8602a', '#22a97a']]
/** Una medaglia col suo nastro: oro, argento o bronzo; grigia finché non la prendi. */
export function Medaglione({ presa, i, testo, className }: { presa: boolean; i: number; testo: string; className?: string }) {
  const id = useId().replace(/:/g, '')
  const [a, b, nastro] = TINTE_MEDAGLIA[i % 3]
  return (
    <svg viewBox="0 0 96 110" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={presa ? a : 'var(--s3)'} />
          <stop offset="1" stopColor={presa ? b : 'var(--s2)'} />
        </linearGradient>
        <clipPath id={`${id}k`}>
          <circle cx="48" cy="72" r="33" />
        </clipPath>
      </defs>
      <g className={presa ? 'pendola' : undefined} style={{ transformOrigin: '48px 0px' }}>
      <path d="M22,0 h22 l14,44 h-20Z" fill={presa ? nastro : 'var(--s3)'} />
      <path d="M74,0 h-22 l-14,44 h20Z" fill={presa ? nastro : 'var(--s3)'} />
      <path d="M74,0 h-22 l-14,44 h20Z" fill="#fff" opacity={presa ? 0.22 : 0.04} />
      {Array.from({ length: 16 }, (_, k) => (
        <circle key={k} cx={48 + 32 * Math.cos((k * Math.PI) / 8)} cy={72 + 32 * Math.sin((k * Math.PI) / 8)} r="6" fill={`url(#${id})`} />
      ))}
      <circle cx="48" cy="72" r="33" fill={`url(#${id})`} />
      <circle cx="48" cy="72" r="25" fill="none" stroke={presa ? '#fff' : 'var(--line)'} strokeOpacity={presa ? 0.55 : 1} strokeWidth="2" />
      <text x="48" y="80" textAnchor="middle" fontSize={testo.length > 3 ? 15 : 23} fontWeight="800" fill={presa ? '#3a2410' : 'var(--mut)'} fontFamily="var(--font-titolo)">
        {testo}
      </text>
      {presa && (
        <g clipPath={`url(#${id}k)`}>
          <g className="riflesso" style={{ animationDelay: `${1 + i * 0.35}s` }}>
            <path d="M8,30 h12 l-22,84 h-12Z" fill="#fff" opacity=".55" />
          </g>
        </g>
      )}
      </g>
    </svg>
  )
}

/** La fiamma dei giorni di fila: grigia finché non ne hai uno. */
export function Fiamma({ spenta = false, className }: { spenta?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={spenta ? 'var(--s3)' : '#ffb13d'} />
          <stop offset="1" stopColor={spenta ? 'var(--s2)' : '#ff4f3a'} />
        </linearGradient>
      </defs>
      <path d="M25,3 C27,12 39,17 39,30 A15,15 0 0 1 9,30 C9,23 13,19 15,13 C18,15 19,18 19,21 C23,17 25,11 25,3Z" fill={`url(#${id})`} />
      <path d="M25,20 C26,26 32,28 32,35 A8,8 0 0 1 16,35 C16,30 19,29 20,26 C22,27 22,29 22,30 C24,28 25,24 25,20Z" fill={spenta ? 'var(--s3)' : '#ffe08a'} className={spenta ? undefined : 'impulso-lieve'} />
    </svg>
  )
}
