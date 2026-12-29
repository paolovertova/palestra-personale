import { useId, useRef, type ReactNode, type CSSProperties } from 'react'
import { ROSA } from '../../app/versione'
import { usaRosa } from './rosa'
import { usaVisibile } from '../ui/movimento'
import { Corridore } from './Corridore'
import { GUERRIERO, Persona, SDRAIATO } from './Persona'

/** I paesaggi dell'app, disegnati a mano in SVG: ognuno è largo 390 e alto 230. */
export type Scena = 'corsa' | 'mobilita' | 'cibo' | 'integratori' | 'coach' | 'progressi' | 'palestra' | 'riposo' | 'cielo' | 'stagione'

/** Il colore che continua a sinistra della scena sugli schermi larghi. */
const FONDI: Record<Scena, string> = { corsa: '#2b1740', mobilita: '#0f3b46', cibo: '#123528', integratori: '#241a52', coach: '#0d2a55', progressi: '#2a1b4d', palestra: '#121a38', riposo: '#0c1233', cielo: '#14204a', stagione: '#1a2450' }
export const FONDO = Object.fromEntries(Object.entries(FONDI).map(([s, c]) => [s, ROSA ? '#ffb5d3' : c])) as Record<Scena, string>

const Sfumatura = ({ id, colori }: { id: string; colori: string[] }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    {colori.map((c, i) => (
      <stop key={i} offset={i / (colori.length - 1)} stopColor={c} />
    ))}
  </linearGradient>
)
const Alone = ({ id, colore }: { id: string; colore: string }) => (
  <radialGradient id={id}>
    <stop offset="0" stopColor={colore} stopOpacity=".85" />
    <stop offset=".35" stopColor={colore} stopOpacity=".3" />
    <stop offset="1" stopColor={colore} stopOpacity="0" />
  </radialGradient>
)
/** Un numero tra 0 e 1 che sembra a caso ma è sempre lo stesso. */
const caso = (i: number) => Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5) % 1
const Stelle = ({ n = 26, alto = 110 }: { n?: number; alto?: number }) => (
  <g fill="#fff">
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={caso(i) * 390} cy={caso(i + 50) * alto} r={0.6 + ((i * 7) % 5) * 0.2} className="stella" style={{ animationDelay: `${(i % 7) * 0.6}s` }} />
    ))}
  </g>
)
const Nuvola = ({ x, y, s = 1, colore = '#fff', o = 0.85 }: { x: number; y: number; s?: number; colore?: string; o?: number }) => (
  <g className="nuvola-va" style={{ animationDuration: `${16 + s * 12}s`, animationDelay: `${-(x % 13)}s` }}>
    <path transform={`translate(${x},${y}) scale(${s})`} d="M0,0 h58 a11,11 0 0 0 -3,-21 a17,17 0 0 0 -31,-6 a13,13 0 0 0 -20,9 a9.5,9.5 0 0 0 -4,18Z" fill={colore} opacity={o} />
  </g>
)
const Abete = ({ x, y, s = 1, c, neve = false }: { x: number; y: number; s?: number; c: string; neve?: boolean }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0,-42 L9,-25 5,-25 13,-11 8,-11 16,4 -16,4 -8,-11 -13,-11 -5,-25 -9,-25Z M-2,4 h4 v7 h-4Z" fill={c} />
    {neve && <path d="M0,-42 L6,-31 2,-28 -1,-31 -4,-28 -6,-31Z M-9,-17 L-5,-25 5,-25 9,-17 4,-19 0,-15 -5,-19Z" fill="#fff" opacity=".9" />}
  </g>
)

/** Un pezzo del disegno che si muove: la classe è in index.css, il ritardo in secondi. */
const Vivo = ({ c, d = 0, o, children }: { c: string; d?: number; o?: string; children: ReactNode }) => (
  <g className={c} style={{ animationDelay: `${d}s`, transformOrigin: o }}>
    {children}
  </g>
)
/** Ogni tanto passa una stella cadente. */
const Cadente = ({ x, y, d = 3 }: { x: number; y: number; d?: number }) => (
  <g transform={`translate(${x},${y}) rotate(24)`}>
    <Vivo c="cadente" d={d}>
      <path d="M0,0 h38" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="38" r="1.8" fill="#fff" />
    </Vivo>
  </g>
)

type Pezzi = { u: (n: string) => string; id: string }

function Corsa({ u, id }: Pezzi) {
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#3a1c4e', '#a03a6a', '#ff7a52', '#ffc97a']} />
        <Sfumatura id={`${id}m`} colori={['#ff9a6a', '#8a3a78', '#3a1c4e']} />
        <Alone id={`${id}a`} colore="#fff0b8" />
      </defs>
      <rect width="390" height="150" fill={u('c')} />
      <circle cx="262" cy="118" r="92" fill={u('a')} />
      <circle cx="262" cy="118" r="30" fill="#fff3cf" />
      <Nuvola x={40} y={62} s={0.9} colore="#ffb59a" o={0.4} />
      <Nuvola x={318} y={48} s={0.7} colore="#ffc9a8" o={0.45} />
      <path d="M0,140 L40,118 74,130 118,98 160,128 196,140 236,150 H0Z" fill="#7a2f66" />
      <path d="M0,146 L52,132 96,140 130,130 176,146 200,152 H0Z" fill="#5a2359" />
      <rect y="146" width="390" height="44" fill={u('m')} />
      <g stroke="#ffe2b0" strokeLinecap="round" strokeWidth="2" opacity=".8">
        {[[246, 152, 34], [238, 158, 46], [250, 164, 26], [232, 170, 58], [252, 176, 20]].map(([x, y, w]) => (
          <Vivo key={y} c="luccica" d={-y / 7} o="262px 160px">
            <path d={`M${x},${y} h${w}`} />
          </Vivo>
        ))}
      </g>
      <Vivo c="barca">
        <path d="M300,104 l0,-22 l14,22Z M297,106 h20 l-4,5 h-12Z" transform="translate(-170,44)" fill="#ffe9d2" opacity=".9" />
      </Vivo>
      <path d="M0,184 Q200,174 390,184 V230 H0Z" fill="#2b1740" />
      <path d="M0,194 Q200,184 390,194 V230 H0Z" fill="#46305e" />
      <path d="M0,208 Q200,198 390,208" fill="none" stroke="#ffd9a8" strokeWidth="2.6" strokeDasharray="22 16" opacity=".75" className="strada" />
      {[24, 356].map((x, i) => (
        <g key={x} className="palma" style={{ transform: `translateX(${x}px)`, animationDelay: `${-1.1 - i * 4.5}s` }}>
          <g transform="translate(0,190)">
          <path d="M0,0 Q4,-40 -2,-74" stroke="#24123a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M-2,-74 q-22,-14 -36,6 q18,-8 36,-6 q-14,-26 -34,-20 q20,2 34,20 q2,-26 24,-26 q-16,8 -24,26 q24,-14 36,8 q-18,-10 -36,-8 q14,8 12,28 q-6,-18 -12,-28Z" fill="#24123a" />
          </g>
        </g>
      ))}
      <Vivo c="corre-ombra" o="284px 206px">
        <ellipse cx="284" cy="206" rx="24" ry="3.4" fill="#1a0d2b" opacity=".6" />
      </Vivo>
      <Corridore x={284} y={206} scala={1.24} />
    </>
  )
}

function Mobilita({ u, id }: Pezzi) {
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#0f4a5a', '#3f9a94', '#c9e8b8', '#fff0c4']} />
        <Alone id={`${id}a`} colore="#fffbe0" />
        <Sfumatura id={`${id}p`} colori={['#2f8f74', '#0f4a48']} />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <Vivo c="alone" o="286px 112px">
        <circle cx="286" cy="112" r="104" fill={u('a')} />
      </Vivo>
      {[[90, 62, 0], [112, 72, 0.3], [70, 76, 0.6]].map(([x, y, d]) => (
        <Vivo key={x} c="uccello" d={d}>
          <path d={`M${x - 7},${y - 3} q4,-3 7,2 q3,-5 7,-2`} fill="none" stroke="#0f4a5a" strokeWidth="2" strokeLinecap="round" />
        </Vivo>
      ))}
      <circle cx="286" cy="112" r="24" fill="#fffbe6" />
      <path d="M0,150 L48,104 86,130 140,78 196,134 236,116 292,150 340,112 390,142 V230 H0Z" fill="#5fae9f" opacity=".75" />
      <path d="M0,166 Q60,136 120,158 T250,156 T390,152 V230 H0Z" fill="#2f8579" />
      {[8, 30, 52, 78, 104, 336, 358, 382].map((x, i) => (
        <Abete key={x} x={x} y={176 + (i % 3) * 4} s={1 + (i % 3) * 0.3} c={i % 2 ? '#17605c' : '#125250'} />
      ))}
      <rect y="150" width="390" height="26" fill="#eafbe8" opacity=".16" />
      <path d="M0,186 Q190,168 390,186 V230 H0Z" fill={u('p')} />
      <path d="M216,203 h140 l12,9 h-164Z" fill="#8b6cf5" />
      <path d="M204,212 h164 v3 h-164Z" fill="#6a4bd8" />
      <Vivo c="respira" o="286px 208px">
        <Persona posa={GUERRIERO} x={286} y={208} scala={1.28} />
      </Vivo>
      {[[120, 206], [150, 214], [96, 218], [176, 200]].map(([x, y]) => (
        <path key={x} className="dondola" style={{ transformOrigin: `${x}px ${y}px`, animationDuration: '3.4s', animationDelay: `${-x / 40}s` }} d={`M${x},${y} q-3,-9 -6,-11 M${x},${y} q0,-10 1,-14 M${x},${y} q4,-8 7,-10`} stroke="#6fd0a0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ))}
    </>
  )
}

function Cibo({ u, id }: Pezzi) {
  const foglia = (x: number, y: number, r: number, c: string) => <path key={`${x}${y}`} transform={`translate(${x},${y}) rotate(${r})`} d="M0,0 q-15,-14 -6,-36 q3,-6 6,-10 q3,4 6,10 q9,22 -6,36Z" fill={c} />
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#1c5a40', '#123528']} />
        <radialGradient id={`${id}b`}>
          <stop offset=".7" stopColor="#fdf6ea" />
          <stop offset="1" stopColor="#e2d3bb" />
        </radialGradient>
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <g opacity=".1" stroke="#fff" strokeWidth="14">
        {[-40, 40, 120, 200, 280, 360, 440].map((x) => (
          <path key={x} d={`M${x},-10 l-80,250`} />
        ))}
      </g>
      <ellipse cx="282" cy="126" rx="102" ry="100" fill="#06190f" opacity=".35" />
      <circle cx="278" cy="114" r="98" fill={u('b')} />
      <circle cx="278" cy="114" r="79" fill="#23392d" />
      <circle cx="278" cy="114" r="79" fill="none" stroke="#c9b696" strokeWidth="3" />
      {/* insalata */}
      {[[232, 100, -70, '#3f9a4f'], [240, 82, -40, '#63bd5a'], [262, 66, -10, '#3f9a4f'], [222, 118, -100, '#63bd5a'], [246, 96, -55, '#8fd36a']].map(([x, y, r, c]) => foglia(x as number, y as number, r as number, c as string)).map((f, i) => (
        <Vivo key={i} c="nasce" d={0.35 + i * 0.06}>
          {f}
        </Vivo>
      ))}
      {/* riso */}
      <Vivo c="nasce" d={0.6}>
      <path d="M282,46 a69,69 0 0 1 62,48 q-26,20 -54,8 q-16,-26 -8,-56Z" fill="#fbf4e4" />
      {Array.from({ length: 26 }, (_, i) => (
        <rect key={i} x={290 + ((i * 17) % 42)} y={58 + ((i * 11) % 36)} width="6" height="2.6" rx="1.3" fill="#dccfb2" transform={`rotate(${(i * 47) % 180} ${293 + ((i * 17) % 42)} ${59 + ((i * 11) % 36)})`} />
      ))}
      </Vivo>
      {/* salmone */}
      {[0, 1, 2, 3].map((i) => (
        <Vivo key={i} c="nasce" d={0.75 + i * 0.07}>
        <g transform={`translate(${302 + i * 9},${112 + i * 13}) rotate(-24)`}>
          <rect x="-6" y="-8" width="38" height="17" rx="7" fill="#ff8a5c" />
          <path d="M2,-7 q5,7 0,15 M12,-7 q5,7 0,15 M22,-7 q5,7 0,15" stroke="#ffd0b4" strokeWidth="1.8" fill="none" />
        </g>
        </Vivo>
      ))}
      {/* avocado */}
      {[0, 1, 2].map((i) => (
        <Vivo key={i} c="nasce" d={0.95 + i * 0.07}>
          <path transform={`translate(${226 + i * 15},${142 + i * 9}) rotate(${-30 + i * 12})`} d="M0,18 q-10,-20 6,-34 q14,14 6,34 q-6,6 -12,0Z" fill="#d9e88a" stroke="#4f8a3a" strokeWidth="2.6" />
        </Vivo>
      ))}
      {/* uovo */}
      <Vivo c="nasce" d={1.15}>
      <path d="M262,104 q16,-10 28,2 q12,16 -2,28 q-18,10 -30,-4 q-8,-16 4,-26Z" fill="#fffdf6" />
      <circle cx="274" cy="119" r="10" fill="#ffb92e" />
      <circle cx="271" cy="116" r="3" fill="#ffe08a" />
      </Vivo>
      {/* pomodorini */}
      {[[262, 162], [282, 172], [300, 178]].map(([x, y]) => (
        <Vivo key={x} c="nasce" d={1.2 + (x - 262) / 300}>
          <circle cx={x} cy={y} r="9.5" fill="#f0483e" />
          <circle cx={x - 3} cy={y - 3} r="2.6" fill="#ff9d94" />
        </Vivo>
      ))}
      <g fill="#fff6dd">
        {[[270, 88], [250, 124], [306, 100], [318, 160], [246, 150], [288, 150]].map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx="2" ry="1.2" />
        ))}
      </g>
      {/* il vapore del riso */}
      {[250, 280, 312].map((x, i) => (
        <Vivo key={x} c="vapore" d={1.6 + i * 1.1}>
          <path d={`M${x},86 q-9,-14 0,-27 t0,-27`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        </Vivo>
      ))}
      {/* forchetta */}
      <path d="M160,46 v24 q0,10 9,11 v78 q0,6 4,6 t4,-6 v-78 q9,-1 9,-11 v-24 M169,46 v22 M177,46 v22" transform="translate(-12,4)" fill="none" stroke="#e7efe9" strokeWidth="4.4" strokeLinecap="round" />
    </>
  )
}

function Integratori({ u, id }: Pezzi) {
  const barattolo = (x: number, w: number, h: number, c: string, t: string, tappo: string) => (
    <Vivo c="cade" d={0.1 + (x - 196) / 700}>
    <g transform={`translate(${x},${186 - h})`}>
      <rect x="5" y="-17" width={w - 10} height="19" rx="4" fill={tappo} />
      <path d={Array.from({ length: Math.floor((w - 16) / 6) }, (_, i) => `M${11 + i * 6},-13 v11`).join('')} stroke="#000" strokeOpacity=".18" strokeWidth="1.6" />
      <rect width={w} height={h} rx="11" fill={c} />
      <rect y={h * 0.26} width={w} height={h * 0.5} fill="#fff" opacity=".93" />
      <circle cx={w / 2} cy={h * 0.46} r={h * 0.12} fill={t} />
      <rect x={w * 0.24} y={h * 0.64} width={w * 0.52} height="3.4" rx="1.7" fill="#c3bfdc" />
      <rect x="6" y="6" width="5" height={h - 14} rx="2.5" fill="#fff" opacity=".3" />
    </g>
    </Vivo>
  )
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#241a52', '#5a3aa8', '#a06be0']} />
        <Alone id={`${id}a`} colore="#ffd9f4" />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <circle cx="280" cy="110" r="150" fill={u('a')} opacity=".6" />
      {[[40, 60, 20], [120, 34, -30], [84, 118, 60], [170, 92, 15], [356, 38, -20]].map(([x, y, r], i) => (
        <Vivo key={x} c="galleggia" d={-i * 1.3} o={`${x}px ${y}px`}>
        <g transform={`translate(${x},${y}) rotate(${r})`} opacity=".5">
          <rect x="-17" y="-7" width="34" height="14" rx="7" fill="#fff" />
          <path d="M0,-7 h10 a7,7 0 0 1 0,14 h-10Z" fill={['#ff8a4c', '#5cc8ff', '#6ee7b7'][i % 3]} />
        </g>
        </Vivo>
      ))}
      <rect y="186" width="390" height="10" fill="#f0c9a0" />
      <rect y="196" width="390" height="34" fill="#3a2478" />
      <rect y="196" width="390" height="8" fill="#000" opacity=".18" />
      {barattolo(196, 58, 88, '#ff8a4c', '#ff8a4c', '#fff1e4')}
      {barattolo(262, 66, 112, '#2f8fd8', '#2f8fd8', '#0d2a55')}
      {barattolo(336, 44, 70, '#22a97a', '#22a97a', '#dff7ec')}
      {[[176, 180, 0, '#ff8a4c'], [158, 180, 0, '#5cc8ff'], [167, 168, 24, '#6ee7b7']].map(([x, y, r, c], i) => (
        <Vivo key={x as number} c="cade" d={0.55 + i * 0.12}>
        <g transform={`translate(${x},${y}) rotate(${r})`}>
          <rect x="-12" y="-6" width="24" height="12" rx="6" fill="#fff" />
          <path d="M0,-6 h6 a6,6 0 0 1 0,12 h-6Z" fill={c as string} />
        </g>
        </Vivo>
      ))}
    </>
  )
}

function CoachRobot({ u, id }: Pezzi) {
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#0d2a55', '#1d5fa8', '#5cc8ff']} />
        <Sfumatura id={`${id}r`} colori={['#ffffff', '#c5d8ee']} />
        <Alone id={`${id}a`} colore="#d6f1ff" />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <circle cx="284" cy="120" r="140" fill={u('a')} opacity=".55" />
      <g fill="none" stroke="#fff" opacity=".14" strokeWidth="2">
        {[0, 1, 2].map((i) => (
          <circle key={i} cx="284" cy="230" r="224" className="onda" style={{ transformOrigin: '284px 230px', transform: `scale(${0.54 + i * 0.23})`, animationDelay: `${-i * 2}s` }} />
        ))}
      </g>
      {/* fumetti con i grafici */}
      <Vivo c="nasce" d={0.7}>
      <g transform="translate(150,44)">
        <path d="M0,10 a10,10 0 0 1 10,-10 h52 a10,10 0 0 1 10,10 v28 a10,10 0 0 1 -10,10 l6,12 -20,-12 h-38 a10,10 0 0 1 -10,-10Z" fill="#fff" opacity=".94" />
        {[[13, 10], [26, 16], [39, 13], [52, 24]].map(([x, h], i) => (
          <Vivo key={x} c="barretta" d={i * 0.25} o={`${x}px 38px`}>
            <path d={`M${x},36 v${-h}`} stroke="#2f8fd8" strokeWidth="7" strokeLinecap="round" />
          </Vivo>
        ))}
      </g>
      </Vivo>
      {/* corpo */}
      <path d="M226,230 q0,-58 58,-58 t58,58Z" fill={u('r')} />
      <path d="M262,176 l22,24 22,-24" fill="none" stroke="#ff8a4c" strokeWidth="4" />
      <circle cx="284" cy="206" r="9" fill="#ff8a4c" />
      <rect x="289" y="201" width="13" height="7" rx="2" fill="#ff8a4c" />
      <circle cx="284" cy="206" r="3.4" fill="#a8480f" />
      {/* testa */}
      <Vivo c="testa-robot" o="284px 170px">
      <path d="M284,62 v-16" stroke="#dfeaf6" strokeWidth="5" strokeLinecap="round" />
      <circle cx="284" cy="42" r="7" fill="#ffb92e" className="impulso-lieve" />
      <rect x="218" y="100" width="14" height="32" rx="7" fill="#8fb4d8" />
      <rect x="336" y="100" width="14" height="32" rx="7" fill="#8fb4d8" />
      <rect x="226" y="62" width="116" height="104" rx="38" fill={u('r')} />
      <path d="M226,94 q0,-32 38,-32 h40 q38,0 38,32Z" fill="#ff8a4c" opacity=".95" />
      <path d="M226,94 h116 v-8 h-116Z" fill="#d9622a" />
      <rect x="240" y="102" width="88" height="48" rx="22" fill="#0b1c3c" />
      <Vivo c="occhi" o="284px 122px">
        <path d="M258,126 q7,-11 14,0 M296,126 q7,-11 14,0" fill="none" stroke="#7ad6ff" strokeWidth="5" strokeLinecap="round" />
      </Vivo>
      <path d="M277,136 q7,6 14,0" fill="none" stroke="#7ad6ff" strokeWidth="3.6" strokeLinecap="round" />
      </Vivo>
    </>
  )
}

function Progressi({ u, id }: Pezzi) {
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#2a1b4d', '#6a3590', '#e0709a']} />
        <Alone id={`${id}a`} colore="#ffe9a8" />
        <clipPath id={`${id}k`}>
          <path d="M244,50 h76 q2,62 -28,78 v18 h-20 v-18 q-30,-16 -28,-78Z" />
        </clipPath>
        <linearGradient id={`${id}o`}>
          <stop offset="0" stopColor="#e89a1c" />
          <stop offset=".4" stopColor="#ffe28a" />
          <stop offset="1" stopColor="#e08a10" />
        </linearGradient>
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <Stelle n={18} alto={90} />
      <circle cx="282" cy="92" r="130" fill={u('a')} opacity=".8" />
      <g fill="#fff3c4" opacity=".16" className="raggi" style={{ transformOrigin: '282px 92px' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M282,92 l-10,-170 h20Z" transform={`rotate(${i * 30} 282 92)`} />
        ))}
      </g>
      <path d="M190,196 h58 v34 h-58Z" fill="#8a4aa8" />
      <path d="M248,172 h68 v58 h-68Z" fill="#a95cc4" />
      <path d="M316,206 h58 v24 h-58Z" fill="#743c94" />
      <path d="M190,196 h58 v5 h-58Z M248,172 h68 v5 h-68Z M316,206 h58 v5 h-58Z" fill="#fff" opacity=".3" />
      {[[219, 220, '2'], [282, 204, '1'], [345, 226, '3']].map(([x, y, t]) => (
        <text key={t} x={x} y={y} textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff" fontFamily="var(--font-titolo)">
          {t}
        </text>
      ))}
      {/* coppa */}
      <Vivo c="cade" d={0.25}>
      <path d="M246,64 q-28,-2 -24,22 q4,24 34,26 M318,64 q28,-2 24,22 q-4,24 -34,26" fill="none" stroke={u('o')} strokeWidth="8" strokeLinecap="round" />
      <path d="M244,50 h76 q2,62 -28,78 v18 h-20 v-18 q-30,-16 -28,-78Z" fill={u('o')} />
      <path d="M258,146 h48 l6,26 h-60Z" fill="#5a2f1c" />
      <path d="M262,154 h40 v9 h-40Z" fill="#ffd36a" />
      <ellipse cx="282" cy="50" rx="38" ry="7" fill="#c9780c" />
      <path d="M282,68 l6,12.6 13.8,1.8 -10,9.6 2.5,13.7 -12.3,-6.7 -12.3,6.7 2.5,-13.7 -10,-9.6 13.8,-1.8Z" fill="#fff6d6" />
      <path d="M254,62 q0,30 10,44" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".6" />
      <g clipPath={u('k')}>
        <Vivo c="riflesso" d={1.4}>
          <path d="M226,30 h16 l-30,120 h-16Z" fill="#fff" opacity=".6" />
        </Vivo>
      </g>
      </Vivo>
      {[[206, 40, '#5cc8ff'], [226, 24, '#ff8a4c'], [352, 34, '#6ee7b7'], [334, 18, '#ffd36a'], [368, 72, '#ff8a4c'], [188, 84, '#ffd36a']].map(([x, y, c], i) => (
        <Vivo key={i} c="coriandolino" d={-i * 1.15} o={`${x}px ${y}px`}>
          <rect x={x as number} y={y as number} width="7" height="11" rx="2" fill={c as string} transform={`rotate(${i * 37} ${x} ${y})`} />
        </Vivo>
      ))}
    </>
  )
}

function Palestra({ u, id }: Pezzi) {
  const disco = (x: number, r: number, w: number, c: string) => (
    <g className={x < 280 ? 'infila-sx' : 'infila-dx'} style={{ animationDelay: `${0.3 + (38 - r) * 0.022}s` }}>
      <rect x={x} y={124 - r} width={w} height={r * 2} rx="4.5" fill={c} />
      <rect x={x + 2} y={124 - r + 4} width="2.6" height={r * 2 - 8} rx="1.3" fill="#fff" opacity=".35" />
    </g>
  )
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#121a38', '#26356e']} />
        <Sfumatura id={`${id}f`} colori={['#2a2a63', '#8a4a78', '#ff8f5a']} />
        <Sfumatura id={`${id}l`} colori={['#fff0c9', '#fff0c900']} />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <rect x="196" y="18" width="172" height="86" rx="10" fill={u('f')} />
      <path d="M196,104 V84 h14 v-18 h16 v26 h12 v-36 h18 v30 h14 v-14 h20 v22 h14 v-44 h16 v30 h14 v-16 h18 v22 h16 v18Z" fill="#2b2158" />
      {['M216,72 h3 M314,68 h3', 'M244,64 h3 M340,78 h3', 'M250,72 h3 M308,60 h3'].map((d, i) => (
        <path key={d} d={d} stroke="#ffd98a" strokeWidth="3" className="stella" style={{ animationDelay: `${i * 1.7}s` }} />
      ))}
      <rect x="196" y="18" width="172" height="86" rx="10" fill="none" stroke="#3d4d92" strokeWidth="5" />
      <path d="M282,18 v86" stroke="#3d4d92" strokeWidth="4" />
      <path d="M110,0 h44 l46,196 h-136Z" fill={u('l')} opacity=".18" />
      <rect x="110" width="44" height="6" fill="#ffe9b8" />
      <g fill="#fff0c9">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={104 + caso(i) * 62} cy={70 + caso(i + 9) * 110} r="1.3" className="pulviscolo" style={{ animationDelay: `${-i * 0.9}s` }} />
        ))}
      </g>
      <rect y="186" width="390" height="44" fill="#0d1329" />
      <path d="M0,186 h390" stroke="#3d4d92" strokeWidth="2" />
      {/* rastrelliera e bilanciere */}
      <path d="M226,186 V62 M338,186 V62 M212,186 h28 M324,186 h28" stroke="#6b7bc0" strokeWidth="7" strokeLinecap="round" />
      <path d="M226,132 h12 v-10 M338,132 h-12 v-10" stroke="#6b7bc0" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M150,124 H384" stroke="#dfe5f7" strokeWidth="5" strokeLinecap="round" />
      {disco(196, 38, 13, '#ff8a4c')}
      {disco(181, 30, 13, '#5cc8ff')}
      {disco(168, 20, 11, '#8b6cf5')}
      {disco(355, 38, 13, '#ff8a4c')}
      {disco(370, 30, 13, '#5cc8ff')}
      {/* manubri a terra */}
      {[88, 268].map((x) => (
        <g key={x} transform={`translate(${x},186)`}>
          <path d="M-14,-11 h28" stroke="#c5cdea" strokeWidth="5" />
          <rect x="-26" y="-22" width="13" height="22" rx="4" fill="#4a5aa8" />
          <rect x="13" y="-22" width="13" height="22" rx="4" fill="#4a5aa8" />
        </g>
      ))}
    </>
  )
}

/** Un'onda larga `p` ripetuta oltre i bordi: spostandola di `p` il giro non si vede. */
const onda = (y: number, a: number, p: number) => `M${-p * 2},${y} ${`q${p / 4},${-a} ${p / 2},0 t${p / 2},0 `.repeat(Math.ceil(390 / p) + 4)}V240 H${-p * 2}Z`
/** Una foglia di palma dalla base alla punta, con le foglioline ai lati che si accorciano verso la fine. */
function palma(lungo: number, giu: number) {
  const punto = (t: number) => [t * lungo, -Math.sin(t * Math.PI * 0.62) * lungo * 0.3 + t * t * giu]
  const l: string[] = []
  for (let i = 1; i <= 20; i++) {
    const t = i / 20
    const [x, y] = punto(t)
    const [px, py] = punto(t - 0.02)
    const verso = Math.atan2(y - py, x - px)
    const m = lungo * 0.36 * Math.sin(Math.PI * (0.2 + t * 0.7))
    for (const v of [-1, 1]) {
      // ogni fogliolina parte inclinata in avanti e si piega verso il basso
      const a = verso + v * (1.05 - t * 0.55)
      const [fx, fy] = [x + Math.cos(a) * m, y + Math.sin(a) * m + m * 0.2]
      const [mx, my] = [x + Math.cos(a) * m * 0.5, y + Math.sin(a) * m * 0.5]
      const [nx, ny] = [-Math.sin(a) * 2.1, Math.cos(a) * 2.1]
      l.push(`M${x.toFixed(1)},${y.toFixed(1)} Q${(mx + nx).toFixed(1)},${(my + ny).toFixed(1)} ${fx.toFixed(1)},${fy.toFixed(1)} Q${(mx - nx).toFixed(1)},${(my - ny).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}Z`)
    }
  }
  const [cx, cy] = punto(0.5)
  const [fx, fy] = punto(1)
  return { foglie: l.join(''), nervo: `M0,0 Q${(cx * 2 - fx / 2).toFixed(1)},${(cy * 2 - fy / 2).toFixed(1)} ${fx.toFixed(1)},${fy.toFixed(1)}` }
}
const PALME = [
  { x: -8, y: 34, l: 104, giu: 74, r: 14, s: 1, d: 0, c: '#1b1547' },
  { x: -10, y: 52, l: 92, giu: 84, r: 42, s: 1, d: -1.6, c: '#120f36' },
  { x: 398, y: 38, l: 98, giu: 78, r: 20, s: -1, d: -0.9, c: '#1b1547' },
  { x: 400, y: 58, l: 84, giu: 76, r: 48, s: -1, d: -2.6, c: '#120f36' },
].map((p) => ({ ...p, ...palma(p.l, p.giu) }))
const ERBA = [[6, 46, -12], [16, 62, 4], [27, 44, 15], [38, 30, 26], [352, 28, -26], [362, 44, -14], [374, 60, -3], [385, 46, 11]]
/** Il ragazzo visto di spalle: prima tutte le sagome col filo d'oro del sole, poi i colori sopra. */
const SPALLE: { d: string; c: string }[] = [
  // gambe incrociate
  { d: 'M177,168 C158,166 137,172 127,181 C120,189 128,196 142,197 C160,199 180,197 195,197 C210,197 230,199 248,197 C262,196 270,189 263,181 C253,172 232,166 213,168Z', c: 'pant' },
  // braccia
  { d: 'M166,136 C162,146 156,155 151,162 C146,169 141,174 137,178 C138,182 143,182 146,180 C152,174 158,168 162,161 C167,153 171,146 173,138Z', c: 'pelle' },
  { d: 'M224,136 C228,146 234,155 239,162 C244,169 249,174 253,178 C252,182 247,182 244,180 C238,174 232,168 228,161 C223,153 219,146 217,138Z', c: 'pelle' },
  // collo e maglietta
  { d: 'M188.500,96 V111 Q195,117 201.500,111 V96Z', c: 'pelle' },
  { d: 'M188,108 C184,112 177,113.500 173,116 C169,119 169,124 170,130 C172,140 174,148 174.500,156 C175,164 174.500,169 174,173 C188,177 202,177 216,173 C215.500,169 215,164 215.500,156 C216,148 218,140 220,130 C221,124 221,119 217,116 C213,113.500 206,112 202,108 Q195,113.500 188,108Z', c: 'tela' },
  { d: 'M174,115.500 C167,117 164,124 161.500,134 C160.800,137 161,138 163,139 C166,140.500 170,141 173,140.500 C175,134 176,126 176,120Z', c: 'tela' },
  { d: 'M216,115.500 C223,117 226,124 228.500,134 C229.200,137 229,138 227,139 C224,140.500 220,141 217,140.500 C215,134 214,126 214,120Z', c: 'tela' },
  // orecchie e testa
  { d: 'M183.500,86 c-3.200,-1.600 -4.200,2 -3.200,5 c.8,2.600 2.600,4 4.200,3.400Z M206.500,86 c3.200,-1.600 4.200,2 3.200,5 c-.8,2.600 -2.600,4 -4.200,3.400Z', c: 'pelle' },
  { d: 'M183,88 C180,82 181,74 185,70 C184,67 188,64 191,65.500 C194,61.500 200,62.500 201,65 C205,63.500 209,68 207.500,71 C211,75 210,83 207,88 C206.500,94 204,99.500 201,101 L198.500,99.500 L196,102 L193,99.500 L190,101.500 C186,99 183.500,94 183,88Z', c: 'capelli' },
]
/** Il riposo: un ragazzo che medita davanti al mare al tramonto. I cerchi di luce respirano piano: si possono seguire. */
function Medita({ u, id }: Pezzi) {
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#141849', '#4a3488', '#b9558c', '#ffa877', '#ffcf93']} />
        <Sfumatura id={`${id}m`} colori={['#f59a86', '#a2589c', '#4b3a88', '#1d1b54']} />
        <Sfumatura id={`${id}s`} colori={['#fff8d6', '#ffd58a', '#ff9f6b']} />
        <Sfumatura id={`${id}i`} colori={['#8a5599', '#d97f8c']} />
        <Sfumatura id={`${id}r`} colori={['#5a4a8e', '#1c1a4a', '#100e30']} />
        <Sfumatura id={`${id}pelle`} colori={['#f6cbae', '#e2a288']} />
        <Sfumatura id={`${id}pant`} colori={['#2a2f6b', '#171a45']} />
        <Sfumatura id={`${id}capelli`} colori={['#7a4e38', '#4a2c26']} />
        <Sfumatura id={`${id}tela`} colori={['#a9e0f5', '#5fa9d2']} />
        <linearGradient id={`${id}o`} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="194">
          <stop offset="0" stopColor="#ffdf9c" />
          <stop offset="1" stopColor="#ffb98a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}a`}>
          <stop offset=".25" stopColor="#ffe6a8" stopOpacity=".85" />
          <stop offset=".55" stopColor="#ffb274" stopOpacity=".3" />
          <stop offset="1" stopColor="#ff9a70" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="390" height="172" fill={u('c')} />
      <Stelle n={30} alto={84} />
      <circle cx="195" cy="116" r="128" fill={u('a')} />
      <g fill="none" stroke="#fff3cc">
        {[66, 80, 95].map((r, i) => (
          <Vivo key={r} c="respiro-luce" d={i * 0.35} o="195px 116px">
            <circle cx="195" cy="116" r={r} opacity={0.55 - i * 0.17} strokeWidth={1.3 - i * 0.2} />
          </Vivo>
        ))}
      </g>
      <circle cx="195" cy="116" r="53" fill={u('s')} />
      <g fill="#ffd9c0">
        <Nuvola x={52} y={104} s={0.62} colore="#ffc6b0" o={0.5} />
        <Nuvola x={290} y={88} s={0.75} colore="#ffb9b0" o={0.42} />
      </g>
      <path d="M-5,166 L22,146 L40,152 L66,128 L88,146 L104,143 L138,166Z M262,166 L292,148 L308,152 L338,122 L360,142 L395,134 V166Z" fill={u('i')} opacity=".9" />
      {/* tre gabbiani lontani */}
      {[[92, 82, 1], [112, 74, 0.8], [286, 68, 0.9]].map(([x, y, k], i) => (
        <Vivo key={x} c="gabbiano" d={-i * 2.3}>
          <path d={`M${x - 7 * k},${y - 2 * k} q${4 * k},${-3 * k} ${7 * k},${2 * k} q${3 * k},${-5 * k} ${7 * k},${-2 * k}`} fill="none" stroke="#3a2462" strokeWidth="1.5" strokeLinecap="round" />
        </Vivo>
      ))}
      {/* il mare, a strati che vanno in versi diversi */}
      <rect y="164" width="390" height="66" fill={u('m')} />
      <g className="mare" style={{ '--p': '48px', animationDuration: '6s' } as CSSProperties}>
        <path d={onda(176, 3, 48)} fill="#a8609f" opacity=".42" />
      </g>
      <g className="mare" style={{ '--p': '-70px', animationDuration: '7.5s' } as CSSProperties}>
        <path d={onda(188, 4.5, 70)} fill="#5b4596" opacity=".6" />
        <path d={onda(188, 4.5, 70)} fill="none" stroke="#ffd9b8" strokeWidth=".9" opacity=".45" />
      </g>
      <g fill="#fff0b8">
        {Array.from({ length: 22 }, (_, i) => {
          const y = 167 + i * 2.8
          const w = (10 + caso(i + 60) * 34) * (1 - i / 34)
          return (
            <Vivo key={i} c="luccichio" d={-caso(i + 8) * 3} o={`195px ${y}px`}>
              <rect x={195 + (caso(i + 30) - 0.5) * (70 + i * 7) - w / 2} y={y} width={w} height={1.3 + i * 0.05} rx=".8" opacity={0.95 - i * 0.025} />
            </Vivo>
          )
        })}
      </g>
      {/* lo scoglio con la schiuma intorno */}
      <path d="M76,240 C82,214 98,202 122,197 C150,190 240,190 268,197 C292,202 308,214 314,240Z" fill={u('r')} />
      <path d="M118,198.500 C150,190 240,190 272,198.500 C244,204 146,204 118,198.500Z" fill="#8b74bb" opacity=".75" />
      <path d="M134,208 l-14,22 M176,206 l5,24 M252,208 l16,22" stroke="#0c0a28" strokeWidth="1.6" opacity=".4" />
      <g className="mare" style={{ '--p': '90px', animationDuration: '8s' } as CSSProperties}>
        <path d={onda(214, 6, 90)} fill="#2c2a6c" opacity=".9" />
        <path d={onda(214, 6, 90)} fill="none" stroke="#ffe4cf" strokeWidth="1.500" opacity=".6" />
      </g>
      <g className="mare" style={{ '--p': '-120px', animationDuration: '9s' } as CSSProperties}>
        <path d={onda(224, 5, 120)} fill="#1a1a50" />
        <path d={onda(224, 5, 120)} fill="none" stroke="#c9b6ff" strokeWidth="1.100" opacity=".4" />
      </g>
      <ellipse cx="195" cy="196.500" rx="72" ry="4" fill="#0f0d30" opacity=".5" />
      <Vivo c="petto" o="195px 196px">
        <g fill="none" stroke={u('o')} strokeWidth="3" strokeLinejoin="round">
          {SPALLE.map(({ d }) => (
            <path key={d} d={d} />
          ))}
        </g>
        {SPALLE.map(({ d, c }) => (
          <path key={d} d={d} fill={u(c)} />
        ))}
        {/* il colletto e due pieghe morbide della maglietta */}
        <path d="M188,108.500 Q195,114.500 202,108.500" fill="none" stroke="#3f86ad" strokeWidth="1.600" strokeLinecap="round" />
        <path d="M173,140 C174,134 175,128 175,123 M217,140 C216,134 215,128 215,123 M177,165 q5,3 10,3 M213,162 q-4,4 -9,5" fill="none" stroke="#3f86ad" strokeWidth="1" strokeLinecap="round" opacity=".5" />
        <path d="M134,184 q24,-8 46,2 M256,184 q-24,-8 -46,2" fill="none" stroke="#7a86d8" strokeWidth="1.2" strokeLinecap="round" opacity=".55" />
        <path d="M187,72 q3,5 1,11 M194,68 q2,7 0,14 M201,70 q3,6 1,13 M190,88 q2,4 1,8 M200,87 q0,5 -2,8" fill="none" stroke="#a87855" strokeWidth="1.1" strokeLinecap="round" opacity=".65" />
      </Vivo>
      {/* davanti: le palme e l'erba mosse dal vento */}
      {PALME.map((p) => (
        <g key={p.x} transform={`translate(${p.x},${p.y}) scale(${p.s},1) rotate(${p.r})`}>
          <g className="palma" style={{ animationDelay: `${p.d}s` }}>
            <path d={p.foglie} fill={p.c} />
            <path d={p.nervo} fill="none" stroke={p.c} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </g>
      ))}
      {ERBA.map(([x, h, k], i) => (
        <Vivo key={x} c="stelo" d={-i * 0.7} o={`${x}px 234px`}>
          <path d={`M${x - 4.5},236 Q${x + k * 0.1 - 4},${236 - h * 0.55} ${x + k},${236 - h} Q${x + k * 0.35 + 6},${236 - h * 0.5} ${x + 4.5},236Z`} fill={i % 2 ? '#0d0b2c' : '#171341'} />
        </Vivo>
      ))}
    </>
  )
}

function Riposo({ u, id }: Pezzi) {
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={['#0c1233', '#2a2f74', '#6a55a8']} />
        <Alone id={`${id}a`} colore="#e6e2ff" />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <Stelle />
      <circle cx="310" cy="54" r="70" fill={u('a')} opacity=".6" />
      <path d="M318,28 a27,27 0 1 0 22,42 a23,23 0 0 1 -22,-42Z" fill="#fff3cf" />
      <Cadente x={60} y={24} />
      <path d="M0,176 Q90,146 190,170 T390,160 V230 H0Z" fill="#1c2258" />
      <path d="M0,200 Q120,184 240,198 T390,192 V230 H0Z" fill="#121742" />
      <path d="M178,204 C182,160 172,120 180,84 M366,204 C362,160 372,120 364,84" stroke="#0a0e2c" strokeWidth="10" fill="none" strokeLinecap="round" />
      {[[180, 74], [364, 74]].map(([x, y]) => (
        <g key={x} fill="#0f1540">
          <circle cx={x} cy={y} r="30" />
          <circle cx={x - 22} cy={y + 12} r="20" />
          <circle cx={x + 22} cy={y + 12} r="20" />
        </g>
      ))}
      <g className="dondola" style={{ transformOrigin: '272px 118px' }}>
        <path d="M184,120 L212,150 M360,120 L332,150" stroke="#ffd9a8" strokeWidth="2" />
        <Persona posa={SDRAIATO} x={272} y={168} scala={1.12} />
        <path d="M208,148 Q272,204 336,148 Q326,190 272,190 T208,148Z" fill="#ff8a4c" />
        <path d="M216,158 Q272,204 328,158" stroke="#ffd0a8" strokeWidth="3" fill="none" opacity=".7" />
      </g>
      {[0, 1, 2].map((i) => (
        <Vivo key={i} c="zeta" d={i * 1.2}>
          <text x="222" y="136" fontSize="15" fontWeight="800" fill="#c9d2ff" fontFamily="var(--font-titolo)">
            z
          </text>
        </Vivo>
      ))}
    </>
  )
}

export const CIELI = {
  alba: { cielo: ['#2a3f8a', '#b06a9a', '#ffb38a', '#ffe6b8'], astro: [288, 128, '#fff2cc'], monti: ['#8a78b8', '#5a5a9a', '#34407a', '#1c2656'] },
  giorno: { cielo: ['#1f74c8', '#58aee8', '#bfe6fa'], astro: [304, 54, '#fff6cf'], monti: ['#8fb8dc', '#5a90c4', '#2f6fa0', '#174a72'] },
  tramonto: { cielo: ['#2a1f5a', '#8a3a7a', '#ff7f5a', '#ffd08a'], astro: [250, 126, '#fff0c0'], monti: ['#8a4a86', '#5f3676', '#3a2560', '#1f1642'] },
  notte: { cielo: ['#070b22', '#18225a', '#3d3a80'], astro: [308, 56, '#fdf6dc'], monti: ['#39407e', '#262d66', '#181e4c', '#0c1130'] },
} as const
export type Momento = keyof typeof CIELI
export const momentoDi = (ora: number): Momento => (ora >= 6 && ora < 9 ? 'alba' : ora >= 9 && ora < 16 ? 'giorno' : ora >= 16 && ora < 19 ? 'tramonto' : 'notte')

/** Il cielo di Oggi: cambia con l'ora, e d'inverno nevica. */
function Cielo({ u, id, momento, mese, giorno }: Pezzi & { momento: Momento; mese: number; giorno?: number }) {
  const c = CIELI[momento]
  const [ax, ay, ac] = c.astro
  const neve = [11, 0, 1].includes(mese)
  const g = giorno ?? new Date().getDate()
  const festa = mese === 11 && g >= 8 && g <= 30 ? 'natale' : (mese === 11 && g === 31) || (mese === 0 && g === 1) ? 'capodanno' : mese === 0 && g <= 6 ? 'natale' : null
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={[...c.cielo]} />
        <Alone id={`${id}a`} colore={ac} />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      {momento === 'notte' && <Stelle n={34} />}
      {momento === 'notte' && !neve && <Cadente x={60} y={26} />}
      <Vivo c="sorge">
      <Vivo c="alone" o={`${ax}px ${ay}px`}>
        <circle cx={ax} cy={ay} r="86" fill={u('a')} opacity={momento === 'notte' ? 0.45 : 0.9} />
      </Vivo>
      <circle cx={ax} cy={ay} r="21" fill={ac} />
      {momento === 'notte' && (
        <g fill="#e2d8b4" opacity=".7">
          <circle cx={ax - 6} cy={ay - 5} r="4.4" />
          <circle cx={ax + 7} cy={ay + 4} r="3" />
          <circle cx={ax - 2} cy={ay + 9} r="2.2" />
        </g>
      )}
      </Vivo>
      {momento !== 'notte' && (
        <>
          <Nuvola x={196} y={62} s={0.8} o={0.55} />
          <Nuvola x={26} y={44} s={0.6} o={0.4} />
          <Nuvola x={332} y={92} s={0.7} o={0.45} />
        </>
      )}
      <path d="M0,150 L44,108 76,128 128,74 168,112 206,92 262,146 312,96 352,128 390,104 V230 H0Z" fill={c.monti[0]} />
      {neve && <path d="M128,74 L106,97 116,94 124,103 134,93 146,100 151,96Z M312,96 L296,112 306,110 314,117 324,110 332,112Z M206,92 L190,100 200,102 208,108 218,104Z" fill="#fff" opacity=".9" />}
      <path d="M0,172 L52,136 104,162 170,124 224,162 286,134 336,160 390,138 V230 H0Z" fill={c.monti[1]} />
      <path d="M0,186 Q80,160 170,180 T390,172 V230 H0Z" fill={c.monti[2]} />
      {[196, 220, 240, 268, 300, 322, 350, 374].map((x, i) => (
        <Abete key={x} x={x} y={188 + (i % 3) * 5} s={0.85 + ((i * 5) % 4) * 0.16} c={c.monti[3]} neve={neve} />
      ))}
      {festa === 'natale' && (
        <g transform="translate(92,197)">
          <Abete x={0} y={0} s={2.3} c={c.monti[3]} neve />
          <path d="M-14,-46 q14,9 28,0 M-24,-17 q24,13 48,0" fill="none" stroke="#ffe7a0" strokeWidth="1.2" opacity=".7" />
          {[[-12, -45, 0], [0, -41, 1], [12, -45, 2], [-20, -15, 3], [-8, -11, 0], [8, -11, 2], [20, -15, 1], [-3, -66, 3], [6, -29, 0], [-9, -28, 2]].map(([x, y, k], i) => (
            <g key={i} className="stella" style={{ animationDelay: `${i * 0.45}s`, animationDuration: '2.4s' }}>
              <circle cx={x} cy={y} r="6" fill={['#ff5d5f', '#ffd84a', '#5cc8ff', '#6ee7b7'][k]} opacity=".3" />
              <circle cx={x} cy={y} r="2.8" fill={['#ff5d5f', '#ffd84a', '#5cc8ff', '#6ee7b7'][k]} />
            </g>
          ))}
          <path d="M0,-112 l3.6,7.6 8.4,1 -6.2,5.7 1.6,8.2 -7.4,-4 -7.4,4 1.6,-8.2 -6.2,-5.7 8.4,-1Z" fill="#ffd84a" />
        </g>
      )}
      {festa === 'capodanno' &&
        [[92, 62, '#ffd84a', 34], [186, 40, '#5cc8ff', 28], [246, 82, '#ff7aa8', 24], [44, 104, '#6ee7b7', 20]].map(([x, y, col, r], i) => (
          <g key={i} transform={`translate(${x},${y})`} stroke={col as string} strokeWidth="2.4" strokeLinecap="round">
            <Vivo c="fuoco" d={i * 0.7}>
            {Array.from({ length: 12 }, (_, k) => (
              <path key={k} d={`M0,${-(r as number) * 0.35} V${-(r as number)}`} transform={`rotate(${k * 30})`} />
            ))}
            </Vivo>
          </g>
        ))}
      {/* la baita con la finestra accesa */}
      <g transform="translate(284,196)">
        {[0, 1, 2].map((i) => (
          <Vivo key={i} c="fumo" d={i * 1.6}>
            <circle cx="13" cy="-44" r="4.5" fill="#fff" />
          </Vivo>
        ))}
        <path d="M9,-42 h8 v14 l-8,-6Z" fill={c.monti[3]} />
        <path d="M-22,0 v-20 l22,-17 22,17 v20Z" fill={c.monti[3]} />
        <path d="M-27,-18 L0,-39 27,-18" fill="none" stroke={neve ? '#fff' : '#3a2a4a'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-7" y="-19" width="14" height="12" rx="2" fill="#ffd27a" />
        <path d="M0,-19 v12 M-7,-13 h14" stroke={c.monti[3]} strokeWidth="1.6" />
      </g>
      <path d="M0,204 Q120,186 230,200 T390,194 V230 H0Z" fill={neve ? (momento === 'notte' ? '#5d6bb0' : '#e9f0ff') : c.monti[3]} opacity={neve ? 0.95 : 1} />
      {neve && (
        <g fill="#fff">
          {Array.from({ length: 30 }, (_, i) => (
            <circle key={i} cx={caso(i) * 400} cy={-6} r={1 + (i % 3) * 0.7} className="fiocco" style={{ animationDelay: `${-((i * 1.37) % 9)}s`, animationDuration: `${8 + (i % 4) * 1.6}s` }} />
          ))}
        </g>
      )}
    </>
  )
}

/** L'albero del calendario: ogni mese ha la sua stagione. */
function Stagione({ u, id, mese }: Pezzi & { mese: number }) {
  const s = [11, 0, 1].includes(mese) ? 0 : mese < 5 ? 1 : mese < 8 ? 2 : 3
  const cielo = [['#1a2450', '#4a63b0', '#c3d4f5'], ['#3a6ab8', '#9fc8ee', '#ffe3ec'], ['#0f6fb8', '#4fb4e8', '#fff0bf'], ['#5a2f6a', '#d9664a', '#ffd08a']][s]
  const prato = [['#f2f6ff', '#c9d6f2'], ['#7fc96a', '#3f9a5a'], ['#6fbf4a', '#2f8a4a'], ['#d99a3a', '#a8602a']][s]
  const chioma = [[], ['#ffc4d8', '#ff9dbd', '#ffe0ea'], ['#4fb04f', '#2f8f45', '#7fd06a'], ['#ff8f3a', '#e05a2a', '#ffc04a']][s]
  return (
    <>
      <defs>
        <Sfumatura id={`${id}c`} colori={cielo} />
        <Sfumatura id={`${id}p`} colori={prato} />
        <Alone id={`${id}a`} colore="#fff6d6" />
      </defs>
      <rect width="390" height="230" fill={u('c')} />
      <circle cx="150" cy="70" r="70" fill={u('a')} opacity=".7" />
      <circle cx="150" cy="70" r="17" fill="#fff8de" />
      <Nuvola x={40} y={66} s={0.8} o={0.6} />
      <Nuvola x={320} y={42} s={0.6} o={0.5} />
      <path d="M0,170 Q70,132 150,160 T300,150 T390,158 V230 H0Z" fill={prato[1]} opacity=".7" />
      <path d="M0,192 Q150,166 390,190 V230 H0Z" fill={u('p')} />
      <path d="M270,196 C276,170 272,150 270,128 M272,150 C262,136 250,130 240,112 M272,142 C284,126 296,124 304,104 M270,130 C268,112 272,100 270,82 M250,126 C246,118 236,116 228,116 M292,122 C300,116 310,118 318,112" fill="none" stroke={s === 0 ? '#3a2f55' : '#5a3a2f'} strokeWidth="8" strokeLinecap="round" />
      {s === 0 && <path d="M236,106 l6,8 M226,112 h8 M300,100 l6,4 M312,108 h9 M267,78 h7" stroke="#fff" strokeWidth="5" strokeLinecap="round" />}
      <g className="dondola" style={{ transformOrigin: '270px 190px', animationDuration: '7s' }}>
      {chioma.length > 0 &&
        [[270, 74, 34], [238, 92, 28], [302, 92, 28], [252, 60, 24], [290, 58, 24], [222, 108, 20], [320, 106, 20], [270, 100, 26]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={chioma[i % 3]} />)}
      </g>
      {(s === 1 || s === 3) &&
        Array.from({ length: 9 }, (_, i) => (
          <Vivo key={i} c="foglia-cade" d={-i * 0.9}>
            <ellipse cx={212 + caso(i) * 116} cy={96 + caso(i + 20) * 24} rx="4" ry="2.4" fill={chioma[i % 3]} />
          </Vivo>
        ))}
      {s === 0 && <g fill="#fff">{Array.from({ length: 24 }, (_, i) => <circle key={i} cx={caso(i) * 400} cy={-6} r={1.2 + (i % 3) * 0.7} className="fiocco" style={{ animationDelay: `${-((i * 1.7) % 9)}s` }} />)}</g>}
      {(s === 1 || s === 3) && [[226, 178], [246, 190], [300, 186], [318, 176], [332, 192], [204, 194], [286, 200]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="2.2" fill={chioma[i % 3]} transform={`rotate(${i * 40} ${x} ${y})`} />)}
      {s === 2 && [[214, 200], [330, 198], [346, 206], [198, 208]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.4" fill={['#fff', '#ffd84a'][i % 2]} />)}
    </>
  )
}

export function Disegno({ scena, momento = 'giorno', mese = 0, giorno, className }: { scena: Scena; momento?: Momento; mese?: number; giorno?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  const ref = useRef<SVGSVGElement>(null)
  const visibile = usaVisibile(ref)
  usaRosa(ref)
  const p: Pezzi = { id, u: (n) => `url(#${id}${n})` }
  const quale: Record<Scena, () => ReactNode> = {
    corsa: () => <Corsa {...p} />,
    mobilita: () => <Mobilita {...p} />,
    cibo: () => <Cibo {...p} />,
    integratori: () => <Integratori {...p} />,
    coach: () => <CoachRobot {...p} />,
    progressi: () => <Progressi {...p} />,
    palestra: () => <Palestra {...p} />,
    riposo: () => (ROSA ? <Riposo {...p} /> : <Medita {...p} />),
    cielo: () => <Cielo {...p} momento={momento} mese={mese} giorno={giorno} />,
    stagione: () => <Stagione {...p} mese={mese} />,
  }
  return (
    <svg ref={ref} viewBox="0 0 390 230" preserveAspectRatio="xMidYMax slice" className={`scena ${visibile ? '' : 'ferma'} ${className ?? ''}`} aria-hidden="true">
      {quale[scena]()}
    </svg>
  )
}
