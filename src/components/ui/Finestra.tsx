import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Finestra modale: su telefono sale dal basso, su schermi larghi è centrata.
 * Esc o il tocco fuori la chiudono; il focus resta dentro finché è aperta.
 */
export function Finestra({ titolo, onChiudi, children }: { titolo: string; onChiudi: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prima = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('textarea, input, button:not([aria-label="Chiudi"])')?.focus()
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChiudi()
      if (e.key !== 'Tab' || !box.current) return
      const el = [...box.current.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [role="slider"]')].filter((x) => !x.hasAttribute('disabled'))
      if (el.length === 0) return
      const [primo, ultimo] = [el[0], el[el.length - 1]]
      if (e.shiftKey && document.activeElement === primo) {
        ultimo.focus()
        e.preventDefault()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        primo.focus()
        e.preventDefault()
      }
    }
    document.addEventListener('keydown', tasto)
    const scorre = document.body.style.overflow // se è aperta sopra un'altra finestra, sotto resta fermo
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tasto)
      document.body.style.overflow = scorre
      prima?.focus?.()
    }
  }, [onChiudi])

  return (
    <div className="velo fixed inset-0 z-40 grid items-end bg-black/55 sm:place-items-center sm:p-6" onPointerDown={(e) => e.target === e.currentTarget && onChiudi()}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={titolo}
        className="foglio max-h-[92dvh] w-full overflow-y-auto finestra-cielo rounded-t-[30px] border bg-s1 p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-card sm:max-w-xl sm:rounded-3xl"
      >
        <span aria-hidden="true" className="mx-auto -mt-2 mb-3 block h-1.5 w-11 rounded-full bg-ink/20 sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[22px] font-bold">{titolo}</h2>
          <button type="button" aria-label="Chiudi" onClick={onChiudi} className="grid size-11 place-items-center rounded-xl text-mut hover:bg-s2 hover:text-ink">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
