import type { ReactNode } from 'react'
import type { TipoImpegno } from '../../lib/diario/tipiImpegno'

/** I disegni degli appuntamenti, 48×48. */
const DISEGNI: Record<TipoImpegno, ReactNode> = {
  medico: (
    <>
      <path d="M24,42 C8,31 5,22 7,15 C10,6 20,6 24,14 C28,6 38,6 41,15 C43,22 40,31 24,42Z" fill="#fff" />
      <path d="M24,42 C40,31 43,22 41,15 C39.5,10.5 36,8 32.5,8 C38,18 34,32 24,42Z" fill="#ffd3dc" />
      <path d="M8,25 h8 l3,-7 l5,13 l4,-9 l2,3 h10" fill="none" stroke="#e23b5c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  compleanno: (
    <>
      <path d="M7,27 q0,-5 5,-5 h24 q5,0 5,5 v14 h-34Z" fill="#fff" />
      <path d="M7,27 q0,-5 5,-5 h24 q5,0 5,5 v3 q-3,5 -6,0 q-3,6 -6,0 q-3,5 -5,0 q-3,6 -6,0 q-3,5 -5,0 q-3,4 -6,0Z" fill="#ff5fa8" />
      <path d="M14,22 v-8 M24,22 v-8 M34,22 v-8" stroke="#ffe27a" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M14,11 q-3,-3 0,-7 q3,4 0,7 M24,11 q-3,-3 0,-7 q3,4 0,7 M34,11 q-3,-3 0,-7 q3,4 0,7" fill="#ffb02e" />
    </>
  ),
  studio: (
    <>
      <rect x="7" y="32" width="34" height="9" rx="2.5" fill="#ff7a59" />
      <path d="M12,34.5 h29 v4 h-29Z" fill="#fff" />
      <rect x="10" y="22" width="30" height="9" rx="2.5" fill="#ffd062" />
      <path d="M10,24.5 h25 v4 h-25Z" fill="#fff" />
      <path d="M24,5 L43,12.5 L24,20 L5,12.500Z" fill="#fff" />
      <path d="M39,14 v7" stroke="#ffd062" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  lavoro: (
    <>
      <path d="M17,14 v-4 q0,-3 3,-3 h8 q3,0 3,3 v4" fill="none" stroke="#fff" strokeWidth="3.5" />
      <rect x="5" y="14" width="38" height="27" rx="5" fill="#fff" />
      <path d="M5,19 q0,-5 5,-5 h28 q5,0 5,5 v5 q-19,8 -38,0Z" fill="#7a4322" />
      <rect x="20" y="23" width="8" height="7" rx="2" fill="#ffd062" />
    </>
  ),
  tavola: (
    <>
      <circle cx="24" cy="25" r="16" fill="#fff" />
      <circle cx="24" cy="25" r="10.5" fill="#ffe9d2" />
      <path d="M24,16 L32,31 Q24,34.5 16,31Z" fill="#ffc94a" />
      <path d="M16,31 q8,4 16,0 l1,2.5 q-9,4.5 -18,0Z" fill="#c96a2c" />
      <circle cx="22.5" cy="25" r="2" fill="#e2402f" /><circle cx="26.5" cy="28.5" r="2" fill="#e2402f" />
      <path d="M4,8 v8 q0,3 2.5,3 v21 M9,8 v8 q0,3 -2.5,3 M44,40 V8 q-5,3 -5,13 h5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  viaggio: (
    <>
      <path d="M4,36 q9,-7 17,-2 t23,-3 v9 q0,3 -3,3 h-34 q-3,0 -3,-3Z" fill="#2fae8a" />
      <path d="M42,8 q3,3 -2,7 l-7,6 l3,14 l-3.5,2.5 l-6,-12 l-7,5.5 l.5,5 l-2.5,2 l-3.5,-6.5 l-7,-2.5 l2,-2.5 l5,-.5 l5.5,-7 l-12,-6 l2.5,-3.5 l14,3 l7,-6.5 q5,-4 8,-1Z" fill="#fff" />
    </>
  ),
  sport: (
    <>
      <ellipse cx="19" cy="18" rx="13" ry="14" transform="rotate(-35 19 18)" fill="none" stroke="#fff" strokeWidth="3.5" />
      <path d="M10,12 l15,15 M15,7.5 l15,13 M7,19 l12,12 M10,26 L26,8 M16,30 L31,14" stroke="#fff" strokeWidth="1.3" opacity=".75" />
      <path d="M28,28 l12,14" stroke="#ff9a4c" strokeWidth="5" strokeLinecap="round" />
      <circle cx="37" cy="13" r="6.5" fill="#e7f25a" />
      <path d="M31.5,10 q5,3 4.5,9 M38.5,7 q0,5 5,7" fill="none" stroke="#fff" strokeWidth="1.5" />
    </>
  ),
  amici: (
    <>
      <circle cx="24" cy="24" r="15" fill="#fff" />
      <path d="M9,24 h30 M24,9 v30 M12,15.5 q12,6 24,0 M12,32.5 q12,-6 24,0 M24,9 q-12,15 0,30 M24,9 q12,15 0,30" fill="none" stroke="#a78bff" strokeWidth="1.8" />
      <path d="M24,2 v7" stroke="#fff" strokeWidth="2.5" />
      <path d="M6,6 l1.5,3.5 l3.5,1.5 l-3.5,1.5 l-1.5,3.5 l-1.5,-3.5 l-3.5,-1.5 l3.5,-1.500Z M42,32 l1.5,3.5 l3.5,1.5 l-3.5,1.5 l-1.5,3.5 l-1.5,-3.5 l-3.5,-1.5 l3.5,-1.500Z" fill="#ffe27a" />
    </>
  ),
  auto: (
    <>
      <path d="M10,22 l4,-9 q1.5,-3 5,-3 h10 q3.5,0 5,3 l4,9Z" fill="#cfe6ff" />
      <path d="M5,28 q0,-6 6,-6 h26 q6,0 6,6 v8 h-38Z" fill="#fff" />
      <path d="M24,10 v12" stroke="#fff" strokeWidth="2.5" />
      <circle cx="11.5" cy="29" r="2.8" fill="#ffd062" /><circle cx="36.5" cy="29" r="2.8" fill="#ffd062" />
      <path d="M9,36 h7 v3 q0,2 -2,2 h-3 q-2,0 -2,-2Z M32,36 h7 v3 q0,2 -2,2 h-3 q-2,0 -2,-2Z" fill="#26304d" />
      <path d="M18,30 h12" stroke="#9fb4d8" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  casa: (
    <>
      <path d="M9,17 h30 l-3,22 q-.4,3 -3.5,3 h-17 q-3,0 -3.5,-3Z" fill="#fff" />
      <path d="M16,20 v-6 q0,-8 8,-8 t8,8 v6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M24,36 C15,30 15,24 19.5,23.5 Q23,23.5 24,27 Q25,23.5 28.5,23.5 C33,24 33,30 24,36Z" fill="#ff6b5c" />
    </>
  ),
  altro: (
    <>
      <rect x="8" y="9" width="32" height="33" rx="6" fill="#fff" />
      <path d="M8,15 q0,-6 6,-6 h20 q6,0 6,6 v4 h-32Z" fill="#ff7a59" />
      <path d="M16,5 v8 M32,5 v8" stroke="#ffd062" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M24,22 l2.5,5 l5.5,.8 l-4,3.9 l1,5.5 l-5,-2.6 l-5,2.6 l1,-5.5 l-4,-3.9 l5.5,-.8Z" fill="#ffc53d" />
    </>
  ),
}

export const IconaImpegno = ({ tipo, className }: { tipo: TipoImpegno; className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    {DISEGNI[tipo]}
  </svg>
)
