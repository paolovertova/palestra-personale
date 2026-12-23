import { useRef } from 'react'
import { useNavigate } from 'react-router'

/**
 * Tenendo premuto il logo per 2 secondi si apre la cassaforte (sezione nascosta).
 * Un tocco normale continua a portare a Oggi.
 */
export function usaPressioneLunga(destinazione = '/cassaforte', ms = 2000) {
  const naviga = useNavigate()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const scattata = useRef(false)
  const ferma = () => clearTimeout(timer.current)
  return {
    onPointerDown: () => {
      scattata.current = false
      ferma()
      timer.current = setTimeout(() => {
        scattata.current = true
        navigator.vibrate?.(30)
        naviga(destinazione)
      }, ms)
    },
    onPointerUp: ferma,
    onPointerLeave: ferma,
    onPointerCancel: ferma,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: (e: React.MouseEvent) => {
      if (scattata.current) e.preventDefault()
    },
    style: { WebkitTouchCallout: 'none', userSelect: 'none' } as React.CSSProperties,
    draggable: false,
  }
}
