import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { cassetto } from '../../app/versione'
import { useCompagno } from '../../hooks/useCompagno'
import { etaDi, FORME } from '../../lib/diario/compagno'
import { useTimer } from '../../store/timer'
import { Drago3D } from '../tre/Drago3D'
import type { ScenaDrago } from '../tre/scenaDrago'
import { festeggia } from '../ui/Festa'

const POSTO = cassetto('compagno-posto')
const LIVELLO = cassetto('compagno-livello')
const GRANDE = 104
/** Mentre ti alleni si fa piccolo: lì servono i tasti. */
const PICCOLO = 76
const leggi = (chiave: string) => {
  try {
    return localStorage.getItem(chiave)
  } catch {
    return null
  }
}
const scrivi = (chiave: string, v: string) => {
  try {
    localStorage.setItem(chiave, v)
  } catch {
    /* navigazione privata: pazienza */
  }
}
/** Quanto sta distante da destra e dal basso. */
const leggiPosto = (): [number, number] => {
  const [a, b] = (leggi(POSTO) ?? '').split(',').map(Number)
  return Number.isFinite(a) && Number.isFinite(b) ? [a, b] : [6, 0]
}

/** Il draghetto che ti accompagna in tutte le schermate: lo tocchi e apri la sua pagina, lo trascini e lo sposti. */
export function Draghetto() {
  const { pathname } = useLocation()
  const vai = useNavigate()
  const c = useCompagno()
  const recupero = useTimer((s) => !!s.fine)
  const scena = useRef<ScenaDrago | null>(null)
  const presa = useRef<{ x: number; y: number; r: number; b: number; mosso: boolean } | null>(null)
  const spostato = useRef(false)
  const [[r, b], setPosto] = useState(leggiPosto)
  const [guasto, setGuasto] = useState(false)
  const livello = c?.livello
  const lato = pathname.startsWith('/allenamento/') ? PICCOLO : GRANDE

  // fa festa con te: ogni cosa completata lo fa saltare
  useEffect(() => {
    const salta = () => scena.current?.gioia()
    window.addEventListener('festa', salta)
    window.addEventListener('scoppio', salta)
    return () => {
      window.removeEventListener('festa', salta)
      window.removeEventListener('scoppio', salta)
    }
  }, [])

  useEffect(() => {
    if (!livello) return
    const prima = Number(leggi(LIVELLO)) || 0
    scrivi(LIVELLO, String(livello))
    if (!prima || livello <= prima) return
    const nuova = FORME.find((f) => f.da > prima && f.da <= livello)
    const chi = c?.nome || 'Il tuo drago'
    const t = setTimeout(() => festeggia(nuova ? `${chi} si è trasformato: ${nuova.nome}!` : `${chi} è al livello ${livello}!`), 900)
    return () => clearTimeout(t)
  }, [livello, c?.nome])

  if (!c || guasto || pathname === '/compagno') return null

  const giu = (e: PointerEvent<HTMLButtonElement>) => {
    const q = e.currentTarget.getBoundingClientRect()
    presa.current = { x: e.clientX, y: e.clientY, r: innerWidth - q.right, b: innerHeight - q.bottom, mosso: false }
    spostato.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const muove = (e: PointerEvent) => {
    const p = presa.current
    if (!p) return
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y]
    if (!p.mosso && Math.hypot(dx, dy) < 9) return
    p.mosso = spostato.current = true
    setPosto([Math.round(Math.max(0, Math.min(innerWidth - lato, p.r - dx))), Math.round(Math.max(0, Math.min(innerHeight - lato - 80, p.b - dy)))])
  }
  const su = () => {
    if (presa.current?.mosso) scrivi(POSTO, `${r},${b}`)
    presa.current = null
  }
  const sotto = recupero ? 152 : pathname === '/montagna' ? 136 : 78
  return (
    <button
      type="button"
      aria-label={`${c.nome || 'Il tuo drago'}, livello ${c.livello}: apri la sua pagina`}
      onPointerDown={giu}
      onPointerMove={muove}
      onPointerUp={su}
      onPointerCancel={su}
      onClick={() => !spostato.current && vai('/compagno')}
      className="fixed z-20 touch-none select-none [-webkit-touch-callout:none]"
      style={{ width: lato, height: lato, right: `min(${r}px, calc(100vw - ${lato}px))`, bottom: `clamp(calc(${sotto}px + env(safe-area-inset-bottom)), ${b}px, calc(100dvh - ${lato + 80}px))` }}
    >
      <Drago3D scena={scena} eta={etaDi(c.livello)} forza={Math.round(c.forza * 4) / 4} forma={c.forma} piccolo dorme={c.dorme} onErrore={() => setGuasto(true)} className="pointer-events-none size-full drop-shadow-[0_6px_8px_rgb(0_0_0/0.45)]" />
    </button>
  )
}
