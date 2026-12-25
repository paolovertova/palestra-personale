import { useId } from 'react'
import { ROSA } from '../../app/versione'

/** La stella d'oro delle attività bonus. */
export function StellaOro({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff0a8" />
          <stop offset=".5" stopColor="#ffcb3d" />
          <stop offset="1" stopColor="#f08a1c" />
        </linearGradient>
      </defs>
      <path d="M24,5 L29.6,17.2 L43,18.8 L33.1,28 L35.7,41.2 L24,34.6 L12.3,41.2 L14.9,28 L5,18.8 L18.4,17.2Z" fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth="5" strokeLinejoin="round" />
      <path d="M24,8 L18.4,17.2 L5,18.8 L14.9,28 L12.3,41.2 L24,27Z" fill="#fff" opacity=".2" />
      <path d="M17,20.5 q1.4,-5 5.2,-8" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity=".85" />
    </svg>
  )
}

const DISEGNI: Record<string, React.ReactNode> = {
  scrivere: (
    <>
      <path d="M9,12 q0,-3 3,-3 h20 q3,0 3,3 v26 q0,3 -3,3 h-20 q-3,0 -3,-3Z" fill="#fff6e6" />
      <path d="M9,12 q0,-3 3,-3 h3 v32 h-3 q-3,0 -3,-3Z" fill="#e2574c" />
      <path d="M19,17 h11 M19,23 h11 M19,29 h6" stroke="#c9b79c" strokeWidth="2.2" strokeLinecap="round" />
      <g>
        <path d="M24,35 l2,-7 l12,-14 l5.5,4.6 l-12,14Z" fill="#ffc53d" />
        <path d="M38,14 l2,-2.3 q1.6,-1.6 3.4,-.1 l1.6,1.4 q1.8,1.6 .4,3.3 l-1.9,2.3Z" fill="#ff8fa3" />
        <path d="M24,35 l2,-7 l5.5,4.6Z" fill="#f7dcb4" />
        <path d="M24,35 l.8,-2.8 l2,1.7Z" fill="#33251c" />
      </g>
    </>
  ),
  leggere: (
    <>
      <path d="M5,13 q10,-4 19,2 q9,-6 19,-2 v25 q-10,-3 -19,2 q-9,-5 -19,-2Z" fill="#2f7fd6" />
      <path d="M8,11 q9,-3 16,3 v23 q-7,-5 -16,-2Z" fill="#fffaf0" />
      <path d="M40,11 q-9,-3 -16,3 v23 q7,-5 16,-2Z" fill="#f1e6d2" />
      <path d="M12,18 q4,-1 8,1.4 M12,24 q4,-1 8,1.4 M12,30 q4,-1 8,1.4 M36,18 q-4,-1 -8,1.4 M36,24 q-4,-1 -8,1.4" stroke="#c9b79c" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      <path d="M31,10 q3,-.6 5,0 v13 l-2.5,-2.4 l-2.5,2.4Z" fill="#ff5f57" />
    </>
  ),
  skincare: (
    <>
      <path d="M13,21 h18 q3,0 3,3 v14 q0,4 -4,4 h-16 q-4,0 -4,-4 v-14 q0,-3 3,-3Z" fill={ROSA ? '#f58bb0' : '#ffd9e4'} />
      <path d="M10,28 h24 v8 h-24Z" fill="#fff" />
      <path d="M22,29.4 q4,4.4 0,5.6 q-4,-1.2 0,-5.6Z" fill="#ff7fa2" />
      <path d="M17,15 h10 v6 h-10Z" fill={ROSA ? '#d9567f' : '#f7a9c0'} />
      <path d="M20.5,9 h3 v6 h-3Z M13,6.5 h11 q2,0 2,2 v1.5 h-10 q-3,0 -3,-3.5Z" fill={ROSA ? '#d9567f' : '#fff'} />
      <g fill={ROSA ? '#6cc3ee' : '#bfeaff'}><circle cx="39" cy="17" r="4" /><circle cx="35" cy="9.5" r="2.4" /><circle cx="42.4" cy="9.4" r="1.6" /></g>
      <path d="M37,16 q.5,-1.4 2,-1.6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </>
  ),
}

/** Il disegno di un'attività stella (o l'emoji scelta, per quelle aggiunte da te). */
export function IconaStella({ id, emoji, className }: { id: string; emoji?: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {DISEGNI[id] ?? (
        <text x="24" y="37" textAnchor="middle" fontSize="35">
          {emoji ?? '⭐'}
        </text>
      )}
    </svg>
  )
}
