import { useEffect, useState } from 'react'

/** Fa partire i coriandoli da qualsiasi punto dell'app, con un messaggio. */
export const festeggia = (messaggio: string) => window.dispatchEvent(new CustomEvent('festa', { detail: messaggio }))

const COLORI = ['var(--acc)', 'var(--corsa)', '#a78bfa', '#facc15', '#34d399', '#f472b6']

/** Coriandoli e un messaggio al centro dello schermo per un paio di secondi. */
export function Festa() {
  const [festa, setFesta] = useState<{ n: number; testo: string } | null>(null)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const via = (e: Event) => {
      setFesta({ n: Date.now(), testo: (e as CustomEvent<string>).detail })
      navigator.vibrate?.([30, 40, 60])
      clearTimeout(t)
      t = setTimeout(() => setFesta(null), 2600)
    }
    window.addEventListener('festa', via)
    return () => {
      window.removeEventListener('festa', via)
      clearTimeout(t)
    }
  }, [])
  if (!festa) return null
  return (
    <div key={festa.n} className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-live="assertive">
      {Array.from({ length: 48 }, (_, i) => (
        <span
          key={i}
          className="coriandolo"
          style={
            {
              left: `${(i * 37) % 100}%`,
              background: COLORI[i % COLORI.length],
              '--dx': `${((i * 53) % 120) - 60}px`,
              '--giro': `${(i * 97) % 720}deg`,
              animationDelay: `${(i % 12) * 40}ms`,
              animationDuration: `${1600 + ((i * 131) % 900)}ms`,
            } as React.CSSProperties
          }
        />
      ))}
      <p className="festa-testo absolute inset-x-4 top-[38%] mx-auto max-w-sm rounded-2xl bg-s1/95 px-5 py-4 text-center font-titolo text-2xl font-extrabold shadow-card">{festa.testo}</p>
    </div>
  )
}
