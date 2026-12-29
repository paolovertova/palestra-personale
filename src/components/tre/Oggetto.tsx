import clsx from 'clsx'
import { useRef, type CSSProperties } from 'react'

export type NomeOggetto = 'casa' | 'montagna' | 'calendario' | 'grafico' | 'kettlebell' | 'scarpa' | 'tappetino' | 'letto' | 'capsula' | 'mela' | 'cuore' | 'cartello' | 'termometro' | 'medaglia' | 'bersaglio' | 'uovo'

export const OGGETTO_DEL_GIORNO = { palestra: 'kettlebell', corsa: 'scarpa', mobilita: 'tappetino', riposo: 'letto' } as const

const FOTO = 24
/**
 * Un oggetto 3D da tenere in mano: trascinando di lato gira. È una striscia di 24 foto a giro completo (strumenti/oggetti),
 * così ce ne stanno tanti nella pagina senza pesare. Con `gira` fa un giro da solo, con `fermo` non risponde al dito.
 */
export function Oggetto({ nome, gira = false, fermo = false, className }: { nome: NomeOggetto; gira?: boolean; fermo?: boolean; className?: string }) {
  const el = useRef<HTMLSpanElement>(null)
  const presa = useRef<{ x: number; da: number; mosso: boolean } | null>(null)
  const quale = useRef(0)
  const ritorno = useRef(0)
  const mostra = (f: number) => {
    quale.current = f
    const i = ((Math.round(f) % FOTO) + FOTO) % FOTO
    if (el.current) el.current.style.backgroundPositionX = `${(i / (FOTO - 1)) * 100}%`
  }
  // lasciato andare torna piano alla posizione di partenza
  const lascia = () => {
    const p = presa.current
    presa.current = null
    if (!p?.mosso) return
    let v = quale.current
    const fine = Math.round(v / FOTO) * FOTO
    const passo = () => {
      v += (fine - v) * 0.1
      mostra(v)
      if (Math.abs(fine - v) > 0.3) ritorno.current = requestAnimationFrame(passo)
      else mostra(0)
    }
    ritorno.current = requestAnimationFrame(passo)
  }
  return (
    <span
      ref={el}
      aria-hidden="true"
      className={clsx('oggetto inline-block shrink-0', gira && 'oggetto-gira', !fermo && 'touch-pan-y', className)}
      style={{ backgroundImage: `url(${import.meta.env.BASE_URL}oggetti/${nome}.webp)` } as CSSProperties}
      {...(!fermo && {
        onPointerDown: (e) => {
          cancelAnimationFrame(ritorno.current)
          presa.current = { x: e.clientX, da: quale.current, mosso: false }
        },
        onPointerMove: (e) => {
          const p = presa.current
          if (!p) return
          const dx = e.clientX - p.x
          if (!p.mosso && Math.abs(dx) < 7) return
          if (!p.mosso) e.currentTarget.setPointerCapture(e.pointerId)
          p.mosso = true
          mostra(p.da + dx / 7)
        },
        onPointerUp: lascia,
        onPointerCancel: lascia,
        // se l'hai girato non era un tocco
        onClickCapture: (e) => {
          if (Math.abs(quale.current) < 1) return
          e.preventDefault()
          e.stopPropagation()
        },
      } satisfies React.HTMLAttributes<HTMLSpanElement>)}
    />
  )
}
