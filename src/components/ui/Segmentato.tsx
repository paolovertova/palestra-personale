import clsx from 'clsx'
import { useLayoutEffect, useRef, useState } from 'react'

interface Opzione<T extends string> {
  valore: T
  etichetta: string
}

/** Controllo a segmenti (scelta singola), accessibile come gruppo di radio. */
export function Segmentato<T extends string>({
  opzioni,
  valore,
  onCambia,
  etichetta,
}: {
  opzioni: Opzione<T>[]
  valore: T
  onCambia: (v: T) => void
  etichetta: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [pillola, setPillola] = useState<{ left: number; top: number; width: number; height: number }>()
  // la pillola scivola sotto la voce scelta: la misuro quando cambia la scelta o la larghezza
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const misura = () => {
      const b = el.querySelector<HTMLElement>('[aria-checked=true]')
      if (b) setPillola({ left: b.offsetLeft, top: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight })
    }
    misura()
    if (typeof ResizeObserver !== 'function') return
    const o = new ResizeObserver(misura)
    o.observe(el)
    return () => o.disconnect()
  }, [valore])
  return (
    <div ref={box} role="radiogroup" aria-label={etichetta} className="relative inline-flex flex-wrap gap-1 rounded-xl bg-s2 p-1">
      {pillola && <span aria-hidden="true" className="absolute rounded-[9px] bg-s1 shadow-[0_1px_3px_#0003] transition-[left,top,width] duration-300 ease-[cubic-bezier(.3,1.25,.5,1)]" style={pillola} />}
      {opzioni.map((o) => (
        <button
          key={o.valore}
          type="button"
          role="radio"
          aria-checked={o.valore === valore}
          onClick={() => onCambia(o.valore)}
          className={clsx(
            'relative min-h-9 rounded-[9px] px-3.5 text-sm font-medium transition-colors',
            o.valore === valore ? 'text-ink' : 'text-mut hover:text-ink',
          )}
        >
          {o.etichetta}
        </button>
      ))}
    </div>
  )
}
