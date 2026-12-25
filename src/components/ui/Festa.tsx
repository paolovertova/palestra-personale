import { useEffect, useState } from 'react'
import { StellaOro } from '../scene/Stella'

/** Fa partire i coriandoli 3D da qualsiasi punto dell'app, con un messaggio. */
export const festeggia = (messaggio: string) => window.dispatchEvent(new CustomEvent('festa', { detail: messaggio }))

/** `emoji` vuota = la stella d'oro disegnata, con le schegge dorate. */
type Scoppio = { n: number; emoji: string; x: number; y: number }

/**
 * Piccola animazione 3D nel punto toccato: l'emoji gira su se stessa come una moneta e vola su,
 * mentre tanti pezzetti colorati schizzano via ruotando nello spazio.
 * `da` è l'elemento toccato (di solito e.currentTarget); senza, parte dal centro dello schermo.
 */
export const scoppio = (emoji: string, da?: Element | null) => {
  const r = da?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : window.innerWidth / 2
  const y = r ? r.top + r.height / 2 : window.innerHeight / 2
  navigator.vibrate?.(20)
  window.dispatchEvent(new CustomEvent('scoppio', { detail: { emoji, x, y } }))
}

/** Come `scoppio`, ma con la stella d'oro delle attività bonus. */
export const scoppioStella = (da?: Element | null) => scoppio('', da)

const ORO = ['#ffe58a', '#ffcb3d', '#f59a23', '#fff6d0']
const COLORI = ['var(--acc)', 'var(--corsa)', '#a78bfa', '#facc15', '#34d399', '#f472b6']

/** Coriandoli che girano in 3D e un messaggio che si ribalta al centro dello schermo. */
export function Festa() {
  const [festa, setFesta] = useState<{ n: number; testo: string } | null>(null)
  const [scoppi, setScoppi] = useState<Scoppio[]>([])
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const via = (e: Event) => {
      setFesta({ n: Date.now(), testo: (e as CustomEvent<string>).detail })
      navigator.vibrate?.([30, 40, 60])
      clearTimeout(t)
      t = setTimeout(() => setFesta(null), 2800)
    }
    const pop = (e: Event) => {
      const d = (e as CustomEvent<Omit<Scoppio, 'n'>>).detail
      const s = { ...d, n: Date.now() + Math.random() }
      setScoppi((v) => [...v.slice(-3), s])
      setTimeout(() => setScoppi((v) => v.filter((x) => x.n !== s.n)), 1300)
    }
    window.addEventListener('festa', via)
    window.addEventListener('scoppio', pop)
    return () => {
      window.removeEventListener('festa', via)
      window.removeEventListener('scoppio', pop)
      clearTimeout(t)
    }
  }, [])
  return (
    <>
      {scoppi.map((s) => (
        <div key={s.n} className="scena-3d pointer-events-none fixed z-50" style={{ left: s.x, top: s.y }} aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => {
            const angolo = (i / 14) * Math.PI * 2
            const raggio = 55 + (i % 3) * 18
            return (
              <span
                key={i}
                className="scheggia-3d"
                style={
                  {
                    background: s.emoji ? COLORI[i % COLORI.length] : ORO[i % ORO.length],
                    '--dx': `${Math.round(Math.cos(angolo) * raggio)}px`,
                    '--dy': `${Math.round(Math.sin(angolo) * raggio) - 20}px`,
                    '--dz': `${((i * 47) % 160) - 80}px`,
                    '--asse': `${(i % 3) - 1}, 1, ${(i % 2) * 2 - 1}`,
                    animationDelay: `${(i % 4) * 25}ms`,
                  } as React.CSSProperties
                }
              />
            )
          })}
          <span className="moneta-3d">{s.emoji || <StellaOro className="size-20" />}</span>
        </div>
      ))}
      {festa && (
        <div key={festa.n} className="scena-3d pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-live="assertive">
          {Array.from({ length: 56 }, (_, i) => (
            <span
              key={i}
              className="coriandolo"
              style={
                {
                  left: `${(i * 37) % 100}%`,
                  background: COLORI[i % COLORI.length],
                  '--dx': `${((i * 53) % 120) - 60}px`,
                  '--giro': `${540 + ((i * 97) % 900)}deg`,
                  '--asse': `${(i % 5) - 2}, ${1 + (i % 3)}, ${(i % 4) - 1.5}`,
                  animationDelay: `${(i % 12) * 40}ms`,
                  animationDuration: `${1700 + ((i * 131) % 900)}ms`,
                } as React.CSSProperties
              }
            />
          ))}
          <p className="festa-testo absolute inset-x-4 top-[38%] mx-auto max-w-sm rounded-2xl bg-s1/95 px-5 py-4 text-center font-titolo text-2xl font-extrabold shadow-card">{festa.testo}</p>
        </div>
      )}
    </>
  )
}
